    /* =====================================================================
       子关卡 1-2：草木灰除苦卤（salt-2-ash.js）
       - 单工位 3D 透明反应缸 + 木质草木灰滤碱斗 + 竹管导流 + 洁净陶罐 + 共享 3D 主角
       - 确定性坐标哈希 MC 程序化像素纹理（草地/石基/木料/草木灰/沉淀絮块/陶罐/黄铜）
       - 两段式工艺：阶段 A 滴加草木灰碱液（3~5 勺达标，>=6 勺过碱翻车）→ 阶段 B 按住平稳撇清（防搅浑沉淀）
       - 与 1-1（salt-1-filter.js）及 1-3（day2-salt.js Step 3）无缝衔接，兼容调试模式
       ===================================================================== */

    const salt2Lab = {
      ashCount: 0,
      overdosed: false,
      decantProg: 0,        // 0 -> 1
      decantTarget: 0,      // 当前目标进度（每次轻点 +0.25，4 勺满）
      scoopCount: 0,        // 已平稳撇取勺数（0 -> 4）
      decantAnimLeft: 0,    // 当前单勺竹管导流动画剩余时间（约 0.65 秒）
      turbulence: 0,        // 0 -> 1
      stirCooldown: 0,      // 秒，>0 表示沉淀被搅浑等待重新落底
      stirCount: 0,         // 本局搅浑次数，超过 2 次记 1 次 app.saltMistakes
      stirMistakeLogged: false,
      passed: false,
      alkaliDrops: [],      // 漏斗滴落的金黄色碱液方块
      flocs: [],            // 缸内白色絮状沉淀方块
      chuteDrops: [],       // 竹管流动清液粒子
      camYaw: -0.34,
      camPitch: 0.36,
      targetYaw: -0.34,
      targetPitch: 0.36,
      dragging: false,
      dragLastX: 0,
      dragLastY: 0,
      heroAction: 'idle',
      heroActUntil: 0,
      rafId: null,
      lastTs: 0,
      w: 560,
      h: 360,
      bound: false
    };

    function recordSalt2Mistake() {
      if (typeof app !== 'undefined') {
        app.saltMistakes = (app.saltMistakes || 0) + 1;
      }
    }

    function initSalt2Lab() {
      salt2Lab.ashCount = 0;
      salt2Lab.overdosed = false;
      salt2Lab.decantProg = 0;
      salt2Lab.decantTarget = 0;
      salt2Lab.scoopCount = 0;
      salt2Lab.decantAnimLeft = 0;
      salt2Lab.turbulence = 0;
      salt2Lab.stirCooldown = 0;
      salt2Lab.stirCount = 0;
      salt2Lab.stirMistakeLogged = false;
      salt2Lab.passed = false;
      salt2Lab.alkaliDrops = [];
      salt2Lab.flocs = [];
      salt2Lab.chuteDrops = [];
      salt2Lab.heroAction = 'idle';
      salt2Lab.heroActUntil = 0;
      renderSalt2Controls();
    }

    function resizeSalt2Canvas() {
      const canvas = document.getElementById('salt2-canvas');
      if (!canvas) return;
      const wrap = canvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      salt2Lab.w = rect.width;
      salt2Lab.h = rect.height;
      // CSS 与 JS 双保险锁死画布显示尺寸，防止高分屏 DPR 撑破容器
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function bindSalt2Events() {
      if (salt2Lab.bound) return;
      const canvas = document.getElementById('salt2-canvas');
      if (!canvas) return;
      salt2Lab.bound = true;

      const startDrag = (x, y) => {
        salt2Lab.dragging = true;
        salt2Lab.dragLastX = x;
        salt2Lab.dragLastY = y;
        canvas.style.cursor = 'grabbing';
      };
      const moveDrag = (x, y) => {
        if (!salt2Lab.dragging) return;
        const dx = x - salt2Lab.dragLastX;
        const dy = y - salt2Lab.dragLastY;
        salt2Lab.dragLastX = x;
        salt2Lab.dragLastY = y;
        salt2Lab.targetYaw += dx * 0.009;
        salt2Lab.targetPitch = Math.max(0.14, Math.min(0.68, salt2Lab.targetPitch + dy * 0.006));
      };
      const endDrag = () => {
        salt2Lab.dragging = false;
        canvas.style.cursor = 'grab';
      };

      canvas.addEventListener('mousedown', e => startDrag(e.clientX, e.clientY));
      window.addEventListener('mousemove', e => moveDrag(e.clientX, e.clientY));
      window.addEventListener('mouseup', endDrag);
      canvas.addEventListener('touchstart', e => {
        if (e.touches.length === 1) {
          e.preventDefault();
          startDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false });
      canvas.addEventListener('touchmove', e => {
        if (e.touches.length === 1 && salt2Lab.dragging) {
          e.preventDefault();
          moveDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false });
      canvas.addEventListener('touchend', endDrag);

      window.addEventListener('resize', () => {
        if (app.stage === 4 && typeof saltLab !== 'undefined' && saltLab.step === 2) {
          resizeSalt2Canvas();
        }
      });

      const btnAsh = document.getElementById('btn-salt2-ash');
      if (btnAsh) btnAsh.addEventListener('click', addSalt2AshScoop);

      const btnReset = document.getElementById('btn-salt2-reset');
      if (btnReset) btnReset.addEventListener('click', resetSalt2Brine);

      const btnDecant = document.getElementById('btn-salt2-decant');
      if (btnDecant) {
        btnDecant.addEventListener('click', scoopSalt2Decant);
      }
    }

    function addSalt2AshScoop() {
      if (salt2Lab.passed || salt2Lab.overdosed) return;
      if (salt2Lab.decantProg > 0.02) return; // 已开始撇清则锁定滴碱
      if (typeof hideSaltFeedback === 'function') hideSaltFeedback();

      salt2Lab.ashCount += 1;
      salt2Lab.heroAction = 'work';
      salt2Lab.heroActUntil = performance.now() + 900;

      // 漏斗滴落金黄色碱液方块（K2CO3）
      for (let i = 0; i < 6; i++) {
        salt2Lab.alkaliDrops.push({
          x: -2.4 + (Math.random() - 0.5) * 0.42,
          y: 5.05 + i * 0.16,
          z: -0.2 + (Math.random() - 0.5) * 0.42,
          vy: 4.8 + Math.random() * 1.4,
          s: 0.24 + Math.random() * 0.08,
          c: i % 2 === 0 ? '#f3c64f' : '#e0a92d'
        });
      }

      // 在反应缸液面下生成一批白色絮状沉淀方块（Mg(OH)2 / CaCO3）
      const spawnCount = salt2Lab.ashCount <= 5 ? 14 : 10;
      for (let i = 0; i < spawnCount; i++) {
        salt2Lab.flocs.push({
          x: -2.4 + (Math.random() - 0.5) * 2.1,
          y: 3.1 + Math.random() * 0.9,
          z: -0.2 + (Math.random() - 0.5) * 2.1,
          vy: 0.55 + Math.random() * 0.45,
          vx: (Math.random() - 0.5) * 0.28,
          vz: (Math.random() - 0.5) * 0.28,
          targetY: 1.15 + Math.min(0.85, salt2Lab.ashCount * 0.14) * Math.random(),
          s: 0.22 + Math.random() * 0.12,
          c: i % 3 === 0 ? '#f4f8fa' : (i % 3 === 1 ? '#e2ecf0' : '#cfdce2')
        });
      }

      // 同步顶部苦卤 Mg2+ 仪表
      if (typeof saltLab !== 'undefined') {
        saltLab.ashCount = salt2Lab.ashCount;
        const mgMap = [95, 72, 46, 18, 12, 10];
        saltLab.mgLevel = salt2Lab.ashCount <= 5 ? mgMap[salt2Lab.ashCount] : 10;
        if (typeof updateSaltUI === 'function') updateSaltUI();
      }
      if (typeof kickGears === 'function') kickGears(8);

      // 过量判定（>= 6 勺翻车）
      if (salt2Lab.ashCount >= 6) {
        salt2Lab.overdosed = true;
        salt2Lab.decantAnimLeft = 0;
        salt2Lab.heroAction = 'panic';
        salt2Lab.heroActUntil = performance.now() + 3600;
        recordSalt2Mistake();
        const canvas = document.getElementById('salt2-canvas');
        if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'smoke', 22);
        if (typeof kickGears === 'function') kickGears(-14);
        if (typeof setSaltFeedback === 'function') {
          setSaltFeedback(
            'fail',
            '💥 草木灰碱液加过头了！',
            '卤水呈强碱性（pH 过高），熬出来的盐又涩又烧嘴、强烈刺激肠胃。点击「重配卤水」，把滴加量精准控制在 3～5 勺让苦卤沉淀达标即可。',
            `
              <button type="button" class="ghost-btn" onclick="openPrinciple('salt')">📖 查看原理</button>
              <button type="button" class="cta-btn" style="padding:9px 20px; font-size:13px;" onclick="resetSalt2Brine()">↺ 重配卤水</button>
            `
          );
        }
      }

      renderSalt2Controls();
    }

    function resetSalt2Brine() {
      if (typeof hideSaltFeedback === 'function') hideSaltFeedback();
      initSalt2Lab();
      if (typeof saltLab !== 'undefined') {
        saltLab.ashCount = 0;
        saltLab.mgLevel = 95;
        saltLab.mud = 0;
        if (typeof updateSaltUI === 'function') updateSaltUI();
      }
    }

    function scoopSalt2Decant() {
      if (salt2Lab.passed || salt2Lab.overdosed) return;
      if (salt2Lab.ashCount < 3) {
        salt2Lab.heroAction = 'panic';
        salt2Lab.heroActUntil = performance.now() + 1400;
        if (typeof setSaltFeedback === 'function') {
          setSaltFeedback(
            'fail',
            '⏳ 苦卤还没除干净',
            '苦卤还没除干净，继续滴加到 3～5 勺让沉淀充分析出，再开始分次撇取上层清液。',
            ''
          );
        }
        return;
      }
      if (salt2Lab.stirCooldown > 0) return;
      if (typeof hideSaltFeedback === 'function') hideSaltFeedback();

      // 每次轻点增加 38% 扰动；若连续狂点顶满 100% 则搅浑沉淀
      salt2Lab.turbulence = Math.min(1, salt2Lab.turbulence + 0.38);
      if (salt2Lab.turbulence >= 1) {
        triggerSalt2StirUp();
        return;
      }

      salt2Lab.scoopCount = Math.min(4, salt2Lab.scoopCount + 1);
      salt2Lab.decantTarget = Math.min(1, salt2Lab.scoopCount * 0.25);
      salt2Lab.decantAnimLeft = 0.65;
      salt2Lab.heroAction = 'work';
      salt2Lab.heroActUntil = performance.now() + 750;
      if (typeof kickGears === 'function') kickGears(6);
      renderSalt2Controls();
    }

    function triggerSalt2StirUp() {
      salt2Lab.decantAnimLeft = 0;
      salt2Lab.decantTarget = salt2Lab.decantProg;
      salt2Lab.turbulence = 1;
      salt2Lab.stirCooldown = 1.5;
      salt2Lab.stirCount += 1;
      salt2Lab.heroAction = 'panic';
      salt2Lab.heroActUntil = performance.now() + 1900;

      // 缸底沉淀被水流重新冲起
      salt2Lab.flocs.forEach(f => {
        f.y = 1.3 + Math.random() * 2.3;
        f.vy = -(0.6 + Math.random() * 1.1);
        f.vx = (Math.random() - 0.5) * 1.1;
        f.vz = (Math.random() - 0.5) * 1.1;
      });
      // 若累计搅浑超过 2 次记 1 次失误
      if (salt2Lab.stirCount > 2 && !salt2Lab.stirMistakeLogged) {
        salt2Lab.stirMistakeLogged = true;
        recordSalt2Mistake();
      }

      const canvas = document.getElementById('salt2-canvas');
      if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'smoke', 12);
      if (typeof kickGears === 'function') kickGears(-10);

      if (typeof setSaltFeedback === 'function') {
        setSaltFeedback(
          'fail',
          '🌊 连续狂点把缸底沉淀搅浑了！',
          '水流扰动太大，把刚沉实的白色沉淀重新冲了起来！稍等 1.5 秒待沉淀落底，等水面微澜平复再轻点下一勺。',
          ''
        );
      }
      renderSalt2Controls();
    }

    function finishSalt2Pass() {
      salt2Lab.passed = true;
      salt2Lab.decantAnimLeft = 0;
      salt2Lab.scoopCount = 4;
      salt2Lab.decantTarget = 1;
      salt2Lab.decantProg = 1;
      salt2Lab.turbulence = 0;
      salt2Lab.heroAction = 'happy';
      salt2Lab.heroActUntil = performance.now() + 5000;

      if (typeof saltLab !== 'undefined') {
        saltLab.mud = 0;
        saltLab.mgLevel = 10;
        saltLab.ashCount = salt2Lab.ashCount;
        if (typeof updateSaltUI === 'function') updateSaltUI();
      }

      const canvas = document.getElementById('salt2-canvas');
      if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'steam', 24);
      if (typeof kickGears === 'function') kickGears(18);
      renderSalt2Controls();

      if (typeof setSaltFeedback === 'function') {
        setSaltFeedback(
          'pass',
          '✓ 1-2 通关 · 收获：脱苦清卤',
          '草木灰里的碳酸钾（K₂CO₃）把致泻的 Mg²⁺、Ca²⁺ 转化为不溶性白色沉淀，再借平稳撇清完成固液分离，终于得到清澈不苦的精制卤水！',
          `
            <button type="button" class="ghost-btn" onclick="openPrinciple('salt')">📖 查看原理</button>
            <button type="button" class="cta-btn" style="padding:10px 22px; font-size:13.5px;" onclick="completeSalt2AndGoStep3()">进入 1-3：控火分段捞盐 →</button>
          `
        );
      }
    }

    function completeSalt2AndGoStep3() {
      if (typeof hideSaltFeedback === 'function') hideSaltFeedback();
      if (typeof saltLab !== 'undefined') {
        saltLab.mud = 0;
        saltLab.filterProg = 1;
        saltLab.mgLevel = 10;
        saltLab.ashCount = salt2Lab.ashCount || 4;
        saltLab.fire = 0;
        saltLab.evap = 0;
        saltLab.ended = false;
        saltLab.failedType = null;
        saltLab.step = 3;
        if (typeof initSalt3Lab === 'function') initSalt3Lab();
        if (typeof updateSaltUI === 'function') updateSaltUI();
        requestAnimationFrame(() => {
          if (typeof enterSalt3Lab === 'function') enterSalt3Lab();
          else if (typeof enterSaltLab === 'function') enterSaltLab();
        });
      }
    }

    function renderSalt2Controls() {
      const countEl = document.getElementById('salt2-ash-count');
      const pillEl = document.getElementById('salt2-phase-pill');
      const hintEl = document.getElementById('salt2-canvas-hint');
      const btnAsh = document.getElementById('btn-salt2-ash');
      const btnDecant = document.getElementById('btn-salt2-decant');
      const stageBPanel = document.getElementById('salt2-phase-b');
      const turbBar = document.getElementById('salt2-turb-bar');
      const turbVal = document.getElementById('salt2-turb-val');
      const decantBar = document.getElementById('salt2-decant-bar');
      const decantVal = document.getElementById('salt2-decant-val');

      const inOptimal = salt2Lab.ashCount >= 3 && salt2Lab.ashCount <= 5 && !salt2Lab.overdosed;

      if (countEl) countEl.textContent = String(salt2Lab.ashCount);

      if (pillEl) {
        if (salt2Lab.passed) {
          pillEl.textContent = '✓ 已收获脱苦清卤';
        } else if (salt2Lab.overdosed) {
          pillEl.textContent = '⚠ 碱液过量 · 请重配';
        } else if (salt2Lab.stirCooldown > 0) {
          pillEl.textContent = '🌊 沉淀被搅浑 · 沉降中…';
        } else if (inOptimal) {
          pillEl.textContent = '✓ 沉淀达标 · 准备撇清';
        } else {
          pillEl.textContent = `阶段 A · 已加 ${salt2Lab.ashCount} 勺（目标 3~5 勺）`;
        }
      }

      if (hintEl) {
        if (salt2Lab.passed) {
          hintEl.textContent = '脱苦清卤已装满陶罐！点击下方按钮进入 1-3 控火捞盐';
        } else if (salt2Lab.overdosed) {
          hintEl.textContent = '强碱翻车：请点击下方「重配卤水」，控制在 3～5 勺';
        } else if (salt2Lab.stirCooldown > 0) {
          hintEl.textContent = '沉淀正在重新落底，稍等 1.5 秒再轻点撇取…';
        } else if (inOptimal) {
          hintEl.textContent = '✓ 苦卤已沉淀达标，轻点分次撇取 4 勺清液（等水面平复再舀下一勺）';
        } else {
          hintEl.textContent = '可拖动 360° 旋转视角 · 先滴加 3～5 勺草木灰碱液沉淀苦卤';
        }
      }

      if (btnAsh) {
        btnAsh.disabled = salt2Lab.passed || salt2Lab.overdosed || salt2Lab.decantProg > 0.02;
      }

      const isFlowing = salt2Lab.decantAnimLeft > 0 && salt2Lab.stirCooldown <= 0;
      if (stageBPanel) {
        stageBPanel.classList.toggle('is-ready', inOptimal && !salt2Lab.passed);
        stageBPanel.classList.toggle('is-holding', isFlowing);
      }

      if (btnDecant) {
        btnDecant.disabled = salt2Lab.passed || salt2Lab.overdosed || salt2Lab.stirCooldown > 0;
        btnDecant.classList.toggle('is-locked', !inOptimal && !salt2Lab.passed);
        btnDecant.classList.toggle('is-holding', isFlowing);
        if (salt2Lab.passed) {
          btnDecant.textContent = '✓ 清液已撇取完成（4/4）';
        } else if (salt2Lab.stirCooldown > 0) {
          btnDecant.textContent = '⏳ 等待沉淀重新落底…';
        } else if (isFlowing) {
          btnDecant.textContent = `💧 正在平稳导流…（${salt2Lab.scoopCount}/4）`;
        } else {
          btnDecant.textContent = `🥄 轻舀一勺清液（${salt2Lab.scoopCount}/4）`;
        }
      }

      const turbPct = Math.round(salt2Lab.turbulence * 100);
      if (turbBar) {
        turbBar.style.width = `${turbPct}%`;
        turbBar.style.background = turbPct >= 82 ? '#d9574a' : (turbPct >= 55 ? '#e0a93b' : '#58b88d');
      }
      if (turbVal) {
        turbVal.textContent = salt2Lab.stirCooldown > 0
          ? '翻浑!'
          : (turbPct >= 82 ? `${turbPct}% 危险` : (turbPct >= 55 ? `${turbPct}% 警戒` : `${turbPct}% 平稳`));
      }

      const decantPct = Math.round(salt2Lab.decantProg * 100);
      if (decantBar) decantBar.style.width = `${decantPct}%`;
      if (decantVal) decantVal.textContent = `${decantPct}%`;
    }

    // ---------- 确定性坐标哈希 MC 程序化像素纹理（稳定不闪烁） ----------
    function salt2Hash(u, v, seed) {
      let n = Math.imul(u * 374761393 + v * 668265263 + seed * 1442695041, 1274126177);
      n = (n ^ (n >>> 13)) * 1274126177;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    }

    const SALT2_TEX_PALETTES = {
      wood: ['#8f663e', '#7c5633', '#a0754a', '#6d4a2b'],
      ash: ['#a7adb2', '#8c9398', '#bfc5c9', '#777e84'],
      floc: ['#f2f7f9', '#dce7ec', '#ffffff', '#cad9e0'],
      ceramic: ['#b86d46', '#a45d39', '#c97e56', '#8d4c2c'],
      brass: ['#d8ae5e', '#c09446', '#e7c378', '#9f7734'],
      grass: ['#649746', '#56863b', '#75a854', '#4d7a34'],
      stone: ['#7c868e', '#6d777f', '#8c969e', '#5f6870']
    };

    function drawSalt2ProceduralFace(ctx, pts, texType, shade, seed) {
      const pal = SALT2_TEX_PALETTES[texType];
      if (!pal) return;
      const grid = (texType === 'wood' || texType === 'ceramic') ? 5 : 4;
      const [p0, p1, p2, p3] = pts;

      const bilerp = (u, v) => {
        const ax = p0.x + (p1.x - p0.x) * u;
        const ay = p0.y + (p1.y - p0.y) * u;
        const bx = p3.x + (p2.x - p3.x) * u;
        const by = p3.y + (p2.y - p3.y) * u;
        return { x: ax + (bx - ax) * v, y: ay + (by - ay) * v };
      };

      for (let iu = 0; iu < grid; iu++) {
        for (let iv = 0; iv < grid; iv++) {
          let h;
          if (texType === 'wood') {
            h = salt2Hash(iu, Math.floor(iv / 2), seed);
          } else if (texType === 'ceramic') {
            h = salt2Hash(Math.floor(iu / 2), iv, seed);
          } else {
            h = salt2Hash(iu, iv, seed);
          }
          const idx = Math.min(pal.length - 1, Math.floor(h * pal.length));
          const u0 = iu / grid, u1 = (iu + 1) / grid;
          const v0 = iv / grid, v1 = (iv + 1) / grid;
          const q0 = bilerp(u0, v0);
          const q1 = bilerp(u1, v0);
          const q2 = bilerp(u1, v1);
          const q3 = bilerp(u0, v1);

          ctx.beginPath();
          ctx.moveTo(q0.x, q0.y);
          ctx.lineTo(q1.x, q1.y);
          ctx.lineTo(q2.x, q2.y);
          ctx.lineTo(q3.x, q3.y);
          ctx.closePath();
          ctx.fillStyle = pal[idx];
          ctx.fill();
        }
      }

      if (shade > 0) {
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.closePath();
        ctx.fillStyle = `rgba(6, 14, 24, ${shade})`;
        ctx.fill();
      }
    }

    // ---------- 3D 单工位草木灰除苦卤场景绘制 ----------
    function drawSalt2Scene(ts) {
      const canvas = document.getElementById('salt2-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = salt2Lab.w;
      const h = salt2Lab.h;

      ctx.clearRect(0, 0, w, h);

      // 深蓝工程蓝图背景
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.25, 16, w * 0.5, h * 0.55, Math.max(w, h) * 0.8);
      bg.addColorStop(0, '#1e3c5a');
      bg.addColorStop(0.56, '#13273d');
      bg.addColorStop(1, '#0b1420');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 蓝图格网
      ctx.strokeStyle = 'rgba(108,168,222,0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 28) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 28) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      // 保守相机构图：经 360° 全角度验证，桌面与手机上下左右留白均 >= 13%
      const cosY = Math.cos(salt2Lab.camYaw), sinY = Math.sin(salt2Lab.camYaw);
      const cosP = Math.cos(salt2Lab.camPitch), sinP = Math.sin(salt2Lab.camPitch);
      const safe = typeof getFull3DSafeBox === 'function'
        ? getFull3DSafeBox(w, h)
        : { safeH: h, safeCy: h * 0.49 };
      const scale = Math.min(Math.min(w / 17.5, safe.safeH / 13.5), 42);
      const cx = w * 0.50;
      const cy = safe.safeCy;
      const camX = 0.0, camY = 2.7, camZ = 0;

      function proj(x, y, z) {
        const dx = x - camX, dy = y - camY, dz = z - camZ;
        const rx = dx * cosY - dz * sinY;
        const rz = dx * sinY + dz * cosY;
        const ry = dy * cosP - rz * sinP;
        const depth = dy * sinP + rz * cosP;
        return { x: cx + rx * scale, y: cy - ry * scale, d: depth };
      }

      const faces = [];
      function addBox(x, y, z, bw, bh, bd, cTop, cLeft, cRight, alpha = 1, stroke = null, layer = 1, texType = null, useBoxDepth = false) {
        const p000 = proj(x, y, z);
        const p100 = proj(x + bw, y, z);
        const p010 = proj(x, y + bh, z);
        const p110 = proj(x + bw, y + bh, z);
        const p001 = proj(x, y, z + bd);
        const p101 = proj(x + bw, y, z + bd);
        const p011 = proj(x, y + bh, z + bd);
        const p111 = proj(x + bw, y + bh, z + bd);

        const seed = Math.round(x * 31 + y * 17 + z * 13);
        const boxCenterD = useBoxDepth ? proj(x + bw * 0.5, y + bh * 0.5, z + bd * 0.5).d : null;
        const pushFace = (pts, col, shade, faceId) => {
          // Canvas 2D Y 轴向下，背面剔除统一为 cross <= 0
          const cross = (pts[1].x - pts[0].x) * (pts[2].y - pts[0].y) - (pts[1].y - pts[0].y) * (pts[2].x - pts[0].x);
          if (cross <= 0) return;
          const depth = useBoxDepth ? boxCenterD : (pts[0].d + pts[1].d + pts[2].d + pts[3].d) * 0.25;
          faces.push({ pts, col, alpha, stroke, depth, layer, texType, shade, seed: seed + faceId * 97 });
        };

        pushFace([p010, p110, p111, p011], cTop, 0.0, 1);
        pushFace([p001, p011, p111, p101], cRight, 0.12, 2);
        pushFace([p100, p101, p111, p110], cRight, 0.18, 3);
        pushFace([p000, p010, p011, p001], cLeft, 0.28, 4);
        pushFace([p000, p100, p110, p010], cLeft, 0.32, 5);
      }

      // 1. 草地石基座（layer 0）
      addBox(-6.0, -0.7, -3.5, 12.0, 0.55, 7.0, '#727c84', '#5c666e', '#677179', 1, 'rgba(20,30,42,0.28)', 0, 'stone');
      addBox(-5.8, -0.15, -3.3, 11.6, 0.16, 6.6, '#659847', '#4f7a36', '#5a8a3e', 1, 'rgba(20,36,18,0.22)', 0, 'grass');

      // 2. 左侧主装置：木质底座台 + 3D 透明反应缸（中心 x = -2.4, z = -0.2）
      const vx = -2.4, vz = -0.2;
      // 底座木台
      addBox(vx - 1.7, 0.0, vz - 1.7, 3.4, 0.85, 3.4, '#8f663e', '#6f4c2c', '#7f5935', 1, 'rgba(42,24,10,0.35)', 1, 'wood');
      // 支撑漏斗的侧边木架立柱 + 横梁
      addBox(vx - 2.05, 0.0, vz - 0.22, 0.36, 7.05, 0.44, '#8c623b', '#6d4a2b', '#7b5432', 1, 'rgba(38,22,10,0.32)', 1, 'wood');
      addBox(vx - 2.05, 6.72, vz - 0.2, 2.35, 0.34, 0.40, '#9a6e45', '#76502f', '#875d38', 1, 'rgba(38,22,10,0.32)', 1, 'wood');

      // 透明反应缸四角黄铜柱与上下黄铜箍
      const rHalf = 1.48;
      const vatB = 0.85, vatH = 3.55;
      const cornerOffs = [
        [vx - rHalf, vz - rHalf],
        [vx + rHalf - 0.2, vz - rHalf],
        [vx - rHalf, vz + rHalf - 0.2],
        [vx + rHalf - 0.2, vz + rHalf - 0.2]
      ];
      cornerOffs.forEach(([px, pz]) => {
        addBox(px, vatB, pz, 0.20, vatH, 0.20, '#d9b060', '#a9813a', '#c39a4d', 1, 'rgba(60,40,12,0.3)', 1, 'brass');
      });
      // 上下黄铜环箍
      [vatB, vatB + vatH - 0.18].forEach(hy => {
        addBox(vx - rHalf, hy, vz - rHalf, rHalf * 2, 0.18, 0.18, '#e1ba6c', '#aa8138', '#c89e4f', 1, null, 2, 'brass');
        addBox(vx - rHalf, hy, vz + rHalf - 0.18, rHalf * 2, 0.18, 0.18, '#e1ba6c', '#aa8138', '#c89e4f', 1, null, 2, 'brass');
        addBox(vx - rHalf, hy, vz - rHalf + 0.18, 0.18, 0.18, rHalf * 2 - 0.36, '#e1ba6c', '#aa8138', '#c89e4f', 1, null, 2, 'brass');
        addBox(vx + rHalf - 0.18, hy, vz - rHalf + 0.18, 0.18, 0.18, rHalf * 2 - 0.36, '#e1ba6c', '#aa8138', '#c89e4f', 1, null, 2, 'brass');
      });

      // 缸底沉实白色沉淀层（随滴加勺数增厚；搅浑时变薄并散成悬浮絮块）
      const settleRatio = salt2Lab.stirCooldown > 0 ? 0.35 : 1.0;
      const precipH = Math.min(0.88, salt2Lab.ashCount * 0.16) * settleRatio;
      if (precipH > 0.05) {
        addBox(
          vx - 1.24, vatB + 0.08, vz - 1.24,
          2.48, precipH, 2.48,
          '#f5fafc', '#cddbe2', '#e0ebf0',
          0.95, 'rgba(180,200,210,0.35)', 1, 'floc'
        );
      }

      // 反应缸内卤水液柱（随撇清进度下降）
      const liqBottom = vatB + 0.08 + precipH * 0.85;
      const liqTop = Math.max(liqBottom + 0.35, vatB + 3.22 - salt2Lab.decantProg * 1.95);
      const liqH = Math.max(0.25, liqTop - liqBottom);
      let liqTopC = '#79c4e8', liqSideC = '#5ca9d0', liqAlpha = 0.56;
      if (salt2Lab.overdosed) {
        liqTopC = '#d98f3c'; liqSideC = '#b87025'; liqAlpha = 0.78;
      } else if (salt2Lab.stirCooldown > 0 || salt2Lab.turbulence > 0.82) {
        liqTopC = '#dce8ec'; liqSideC = '#b8ccd4'; liqAlpha = 0.82;
      } else if (salt2Lab.ashCount >= 3) {
        liqTopC = '#6bd8c8'; liqSideC = '#4db9aa'; liqAlpha = 0.62;
      }
      addBox(
        vx - 1.26, liqBottom, vz - 1.26,
        2.52, liqH, 2.52,
        liqTopC, liqSideC, liqSideC,
        liqAlpha, 'rgba(200,240,255,0.22)', 1
      );

      // 缸内下沉 / 翻涌的 3D 白色絮状沉淀方块
      salt2Lab.flocs.forEach(f => {
        addBox(f.x - f.s * 0.5, f.y, f.z - f.s * 0.5, f.s, f.s, f.s, f.c, '#cfdce2', '#e2ecf0', 0.92, null, 2);
      });

      // 透明玻璃外壁（layer 2，淡雅高光）
      addBox(
        vx - rHalf + 0.06, vatB + 0.14, vz - rHalf + 0.06,
        rHalf * 2 - 0.12, vatH - 0.28, rHalf * 2 - 0.12,
        'rgba(180,228,252,0.12)', 'rgba(130,192,226,0.14)', 'rgba(160,214,242,0.12)',
        1, 'rgba(200,236,255,0.24)', 2
      );

      // 3. 上方 3D 木质草木灰滤碱斗（y: 5.15 .. 7.15）
      addBox(vx - 0.34, 5.15, vz - 0.34, 0.68, 0.45, 0.68, '#7e5835', '#614125', '#704d2e', 1, 'rgba(32,18,8,0.35)', 1, 'wood');
      addBox(vx - 0.78, 5.60, vz - 0.78, 1.56, 0.58, 1.56, '#8e653d', '#6d4a2b', '#7d5633', 1, 'rgba(32,18,8,0.32)', 1, 'wood');
      addBox(vx - 1.15, 6.18, vz - 1.15, 2.30, 0.72, 2.30, '#9c7146', '#76512f', '#895f39', 1, 'rgba(32,18,8,0.32)', 1, 'wood');
      // 斗内草木灰层
      addBox(vx - 0.96, 6.72, vz - 0.96, 1.92, 0.28, 1.92, '#b3b9be', '#8c9398', '#9fa6ab', 1, 'rgba(50,55,60,0.28)', 2, 'ash');

      // 漏斗滴落的金黄色碱液方块
      salt2Lab.alkaliDrops.forEach(dr => {
        addBox(dr.x - dr.s * 0.5, dr.y, dr.z - dr.s * 0.5, dr.s, dr.s * 1.25, dr.s, dr.c, '#cf9923', dr.c, 0.96, null, 2);
      });

      // 4. 导流竹管 + 活动木塞（连接左侧反应缸与右侧陶罐）
      addBox(vx + rHalf - 0.08, 2.48, vz - 0.24, 2.28, 0.36, 0.48, '#8fa356', '#6b7e3c', '#7d9048', 1, 'rgba(36,48,18,0.34)', 1, 'wood');
      // 活动木塞：按住撇清时抬起
      const isDecantFlowing = salt2Lab.decantAnimLeft > 0 && salt2Lab.stirCooldown <= 0;
      const stopperY = isDecantFlowing ? 3.16 : 2.74;
      addBox(vx + rHalf + 0.35, stopperY, vz - 0.20, 0.36, 0.55, 0.40, '#c99352', '#9e6d36', '#b38044', 1, 'rgba(50,30,10,0.38)', 2, 'wood');

      // 撇清时的流动清液水柱与液滴
      if (isDecantFlowing) {
        addBox(vx + rHalf, 2.66, vz - 0.14, 2.24, 0.14, 0.28, '#79e4d4', '#55c6b6', '#65d5c5', 0.88, null, 2);
        addBox(vx + rHalf + 2.08, 1.15, vz - 0.14, 0.22, 1.55, 0.24, '#79e4d4', '#55c6b6', '#65d5c5', 0.85, null, 2);
      }
      salt2Lab.chuteDrops.forEach(dr => {
        addBox(dr.x - dr.s * 0.5, dr.y, dr.z - dr.s * 0.5, dr.s, dr.s, dr.s, '#8cf0e0', '#58c9b8', '#72dfce', 0.92, null, 2);
      });

      // 5. 右侧接液装置：3D 洁净陶罐（中心 x = 2.05, z = -0.2）
      const jx = 2.05, jz = -0.2;
      addBox(jx - 1.25, 0.0, jz - 1.25, 2.50, 0.32, 2.50, '#7d878f', '#606970', '#6f7880', 1, 'rgba(20,28,36,0.32)', 1, 'stone');
      // 陶罐本体（底座 + 四壁，中间透出清卤液面）
      const jarB = 0.32, jarH = 2.25, jHalf = 1.08;
      addBox(jx - jHalf, jarB, jz - jHalf, jHalf * 2, 0.22, jHalf * 2, '#b96e47', '#8f4d2d', '#a65e3a', 1, 'rgba(58,28,12,0.32)', 1, 'ceramic');
      addBox(jx - jHalf, jarB + 0.22, jz - jHalf, jHalf * 2, jarH - 0.22, 0.22, '#be734c', '#92502f', '#ab623d', 1, 'rgba(58,28,12,0.28)', 1, 'ceramic');
      addBox(jx - jHalf, jarB + 0.22, jz - jHalf + 0.22, 0.22, jarH - 0.22, jHalf * 2 - 0.44, '#be734c', '#92502f', '#ab623d', 1, 'rgba(58,28,12,0.28)', 1, 'ceramic');
      addBox(jx + jHalf - 0.22, jarB + 0.22, jz - jHalf + 0.22, 0.22, jarH - 0.22, jHalf * 2 - 0.44, '#be734c', '#92502f', '#ab623d', 1, 'rgba(58,28,12,0.28)', 1, 'ceramic');
      // 前壁做成半高观察窗，方便看到右侧清液上升
      addBox(jx - jHalf, jarB + 0.22, jz + jHalf - 0.22, jHalf * 2, 0.72, 0.22, '#be734c', '#92502f', '#ab623d', 1, 'rgba(58,28,12,0.28)', 2, 'ceramic');
      // 陶罐口沿
      addBox(jx - jHalf - 0.08, jarB + jarH - 0.20, jz - jHalf - 0.08, (jHalf + 0.08) * 2, 0.22, 0.22, '#cf845b', '#9f5b38', '#b96f48', 1, null, 2, 'ceramic');
      addBox(jx - jHalf - 0.08, jarB + jarH - 0.20, jz + jHalf - 0.14, (jHalf + 0.08) * 2, 0.22, 0.22, '#cf845b', '#9f5b38', '#b96f48', 1, null, 2, 'ceramic');

      // 陶罐内上升的「脱苦清卤」
      if (salt2Lab.decantProg > 0.01) {
        const jLiqH = Math.max(0.14, salt2Lab.decantProg * (jarH - 0.55));
        addBox(
          jx - jHalf + 0.24, jarB + 0.24, jz - jHalf + 0.24,
          (jHalf - 0.24) * 2, jLiqH, (jHalf - 0.24) * 2,
          '#7de8d8', '#52c2b2', '#64d4c4',
          0.84, 'rgba(205,255,248,0.28)', 1
        );
      }

      // 6. 前景 3D 方块主角（站在陶罐右前方，实时切换动作）
      if (typeof addVoxelProtagonist === 'function') {
        const curAct = ts < salt2Lab.heroActUntil
          ? salt2Lab.heroAction
          : (salt2Lab.passed ? 'happy' : (isDecantFlowing ? 'work' : 'idle'));
        const addHeroBox = (x, y, z, bw, bh, bd, cTop, cLeft, cRight, alpha = 1, stroke = null, layer = 1) =>
          addBox(x, y, z, bw, bh, bd, cTop, cLeft, cRight, alpha, stroke, layer, null, true);
        addVoxelProtagonist(addHeroBox, 4.35, 0.0, 1.15, ts, { walking: false, action: curAct });
      }

      // 3 层画家算法排序绘制
      faces.sort((a, b) => (a.layer - b.layer) || (a.depth - b.depth));
      for (let i = 0; i < faces.length; i++) {
        const f = faces[i];
        ctx.save();
        ctx.globalAlpha = f.alpha;
        if (f.texType && SALT2_TEX_PALETTES[f.texType]) {
          drawSalt2ProceduralFace(ctx, f.pts, f.texType, f.shade, f.seed);
        } else {
          ctx.beginPath();
          ctx.moveTo(f.pts[0].x, f.pts[0].y);
          ctx.lineTo(f.pts[1].x, f.pts[1].y);
          ctx.lineTo(f.pts[2].x, f.pts[2].y);
          ctx.lineTo(f.pts[3].x, f.pts[3].y);
          ctx.closePath();
          ctx.fillStyle = f.col;
          ctx.fill();
        }
        if (f.stroke) {
          ctx.beginPath();
          ctx.moveTo(f.pts[0].x, f.pts[0].y);
          ctx.lineTo(f.pts[1].x, f.pts[1].y);
          ctx.lineTo(f.pts[2].x, f.pts[2].y);
          ctx.lineTo(f.pts[3].x, f.pts[3].y);
          ctx.closePath();
          ctx.strokeStyle = f.stroke;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function salt2Loop(ts) {
      if (app.stage !== 4 || (typeof saltLab !== 'undefined' && saltLab.step !== 2)) {
        salt2Lab.rafId = null;
        return;
      }
      const dt = Math.min(0.05, (ts - salt2Lab.lastTs) / 1000);
      salt2Lab.lastTs = ts;

      // 相机阻尼跟随
      const lerp = 1 - Math.exp(-7.5 * dt);
      salt2Lab.camYaw += (salt2Lab.targetYaw - salt2Lab.camYaw) * lerp;
      salt2Lab.camPitch += (salt2Lab.targetPitch - salt2Lab.camPitch) * lerp;

      // 漏斗碱液滴落更新
      salt2Lab.alkaliDrops.forEach(dr => { dr.y -= dr.vy * dt; });
      salt2Lab.alkaliDrops = salt2Lab.alkaliDrops.filter(dr => dr.y > 3.6);

      // 缸内白色絮状沉淀下沉 / 搅浑上浮更新
      salt2Lab.flocs.forEach(f => {
        if (salt2Lab.stirCooldown > 0) {
          f.y = Math.min(3.85, Math.max(1.15, f.y - f.vy * dt));
          f.vy += 1.6 * dt; // 逐渐转回下沉
        } else if (f.y > f.targetY) {
          f.y = Math.max(f.targetY, f.y - Math.max(0.35, f.vy) * dt);
        }
        f.x = Math.max(-3.45, Math.min(-1.35, f.x + f.vx * dt));
        f.z = Math.max(-1.25, Math.min(0.85, f.z + f.vz * dt));
        f.vx *= Math.exp(-2.8 * dt);
        f.vz *= Math.exp(-2.8 * dt);
      });
      if (salt2Lab.flocs.length > 64) {
        salt2Lab.flocs.splice(0, salt2Lab.flocs.length - 64);
      }

      // 搅浑冷却 & 轻点分次撇清动画
      let uiDirty = false;
      if (salt2Lab.stirCooldown > 0) {
        salt2Lab.stirCooldown = Math.max(0, salt2Lab.stirCooldown - dt);
        salt2Lab.turbulence = Math.max(0, salt2Lab.turbulence - 0.58 * dt);
        uiDirty = true;
      } else {
        // 扰动度平时按 48%/秒 平稳回落
        if (salt2Lab.turbulence > 0) {
          salt2Lab.turbulence = Math.max(0, salt2Lab.turbulence - 0.48 * dt);
          uiDirty = true;
        }
        if (salt2Lab.decantAnimLeft > 0 && !salt2Lab.passed && !salt2Lab.overdosed) {
          const prevAnim = salt2Lab.decantAnimLeft;
          salt2Lab.decantAnimLeft = Math.max(0, salt2Lab.decantAnimLeft - dt);
          const remain = Math.max(0, salt2Lab.decantTarget - salt2Lab.decantProg);
          const rate = prevAnim > 0 ? (remain / prevAnim) : remain;
          salt2Lab.decantProg = salt2Lab.decantAnimLeft <= 0
            ? salt2Lab.decantTarget
            : Math.min(salt2Lab.decantTarget, salt2Lab.decantProg + rate * dt);
          uiDirty = true;

          // 生成竹管清液飞溅粒子
          if (Math.random() < 0.55) {
            salt2Lab.chuteDrops.push({
              x: 1.25 + (Math.random() - 0.5) * 0.28,
              y: 2.55,
              z: -0.2 + (Math.random() - 0.5) * 0.24,
              vy: 3.4 + Math.random() * 1.2,
              s: 0.16 + Math.random() * 0.07
            });
          }

          if (salt2Lab.decantProg >= 0.999) {
            finishSalt2Pass();
          }
        }
      }

      salt2Lab.chuteDrops.forEach(dr => { dr.y -= dr.vy * dt; });
      salt2Lab.chuteDrops = salt2Lab.chuteDrops.filter(dr => dr.y > 0.75);

      if (uiDirty) renderSalt2Controls();

      drawSalt2Scene(ts);
      salt2Lab.rafId = requestAnimationFrame(salt2Loop);
    }

    function enterSalt2Lab() {
      bindSalt2Events();
      resizeSalt2Canvas();
      renderSalt2Controls();
      if (!salt2Lab.rafId) {
        salt2Lab.lastTs = performance.now();
        salt2Lab.rafId = requestAnimationFrame(salt2Loop);
      }
    }
