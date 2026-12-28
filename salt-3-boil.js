    /* =====================================================================
       子关卡 1-3：控火分段捞盐（salt-3-boil.js）
       - 单工位 3D 石砌柴火灶 + 透明剖面大陶锅 + 右侧沥水竹筐（带滴水盆）+ 共享 3D 主角
       - 确定性坐标哈希 MC 程序化像素纹理（石灶/木柴/陶锅/竹筐/雪白盐堆/草地）
       - 热惯性控火（添柴/撤柴）+ 68%~90% 黄金窗口分段捞盐（0/3 -> 3/3）+ >90% 过烧翻车
       - 第 1 关三子关（1-1 + 1-2 + 1-3）统一 1~3 星结算、存档、解锁 ORS 急诊台副本
       ===================================================================== */

    const salt3Lab = {
      targetFire: 0,        // 0, 25, 50, 75, 100
      thermalFire: 0,       // 实际热惯性火候（平滑跟随 targetFire）
      evap: 0,              // 0 -> 100 蒸发浓缩度
      scoopedCount: 0,      // 0 -> 3 筐
      overheated: false,
      passed: false,
      earnedStars: 0,
      bubbles: [],          // 锅内沸腾气泡
      steams: [],           // 上升白汽方块
      smokes: [],           // 过烧黑烟方块
      flyingSalt: [],       // 捞盐飞入竹筐的雪白盐晶粒子
      motherDrops: [],      // 竹筐底部滴落的残留苦卤母液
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

    function recordSalt3Mistake() {
      if (typeof app !== 'undefined') {
        app.saltMistakes = (app.saltMistakes || 0) + 1;
      }
    }

    function initSalt3Lab() {
      salt3Lab.targetFire = 0;
      salt3Lab.thermalFire = 0;
      salt3Lab.evap = 0;
      salt3Lab.scoopedCount = 0;
      salt3Lab.overheated = false;
      salt3Lab.passed = false;
      salt3Lab.earnedStars = 0;
      salt3Lab.bubbles = [];
      salt3Lab.steams = [];
      salt3Lab.smokes = [];
      salt3Lab.flyingSalt = [];
      salt3Lab.motherDrops = [];
      salt3Lab.heroAction = 'idle';
      salt3Lab.heroActUntil = 0;
      renderSalt3Controls();
    }

    function resizeSalt3Canvas() {
      const canvas = document.getElementById('salt3-canvas');
      if (!canvas) return;
      const wrap = canvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      salt3Lab.w = rect.width;
      salt3Lab.h = rect.height;
      // CSS 与 JS 双保险锁死画布显示尺寸，防止高分屏 DPR 撑破容器
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function bindSalt3Events() {
      if (salt3Lab.bound) return;
      const canvas = document.getElementById('salt3-canvas');
      if (!canvas) return;
      salt3Lab.bound = true;

      const startDrag = (x, y) => {
        salt3Lab.dragging = true;
        salt3Lab.dragLastX = x;
        salt3Lab.dragLastY = y;
        canvas.style.cursor = 'grabbing';
      };
      const moveDrag = (x, y) => {
        if (!salt3Lab.dragging) return;
        const dx = x - salt3Lab.dragLastX;
        const dy = y - salt3Lab.dragLastY;
        salt3Lab.dragLastX = x;
        salt3Lab.dragLastY = y;
        salt3Lab.targetYaw += dx * 0.009;
        salt3Lab.targetPitch = Math.max(0.14, Math.min(0.68, salt3Lab.targetPitch + dy * 0.006));
      };
      const endDrag = () => {
        salt3Lab.dragging = false;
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
        if (e.touches.length === 1 && salt3Lab.dragging) {
          e.preventDefault();
          moveDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false });
      canvas.addEventListener('touchend', endDrag);

      window.addEventListener('resize', () => {
        if (app.stage === 4 && typeof saltLab !== 'undefined' && saltLab.step === 3) {
          resizeSalt3Canvas();
        }
      });

      const btnUp = document.getElementById('btn-salt3-fire-up');
      if (btnUp) btnUp.addEventListener('click', () => adjustSalt3Fire(25));

      const btnDown = document.getElementById('btn-salt3-fire-down');
      if (btnDown) btnDown.addEventListener('click', () => adjustSalt3Fire(-25));

      const btnScoop = document.getElementById('btn-salt3-scoop');
      if (btnScoop) btnScoop.addEventListener('click', scoopSalt3Basket);

      const btnReset = document.getElementById('btn-salt3-reset');
      if (btnReset) btnReset.addEventListener('click', resetSalt3Pot);

      const btnPrin = document.getElementById('btn-salt3-principle');
      if (btnPrin) btnPrin.addEventListener('click', () => {
        if (typeof openPrinciple === 'function') openPrinciple('salt');
      });
    }

    function adjustSalt3Fire(delta) {
      if (salt3Lab.passed || salt3Lab.overheated) return;
      if (typeof hideSaltFeedback === 'function') hideSaltFeedback();
      salt3Lab.targetFire = Math.max(0, Math.min(100, salt3Lab.targetFire + delta));
      salt3Lab.heroAction = 'work';
      salt3Lab.heroActUntil = performance.now() + 800;
      if (typeof kickGears === 'function') kickGears(delta > 0 ? 6 : -4);
      renderSalt3Controls();
    }

    function resetSalt3Pot() {
      if (typeof hideSaltFeedback === 'function') hideSaltFeedback();
      initSalt3Lab();
      if (typeof saltLab !== 'undefined') {
        saltLab.evap = 0;
        saltLab.fire = 0;
        saltLab.ended = false;
        saltLab.failedType = null;
        if (typeof updateSaltUI === 'function') updateSaltUI();
      }
    }

    function scoopSalt3Basket() {
      if (salt3Lab.passed || salt3Lab.overheated) return;

      const evapInt = Math.round(salt3Lab.evap);
      if (salt3Lab.evap < 68) {
        salt3Lab.heroAction = 'work';
        salt3Lab.heroActUntil = performance.now() + 900;
        if (typeof setSaltFeedback === 'function') {
          setSaltFeedback(
            'fail',
            '⏳ 还没到饱和析出窗口',
            `当前浓缩度只有 ${evapInt}%，氯化钠还没饱和析出，再添柴熬一会儿（接近 68% 时记得提前撤柴压火）！`,
            ''
          );
        }
        return;
      }

      if (salt3Lab.evap > 90) {
        triggerSalt3Overheat();
        return;
      }

      // 68% ~ 90% 黄金捞盐窗口
      if (typeof hideSaltFeedback === 'function') hideSaltFeedback();
      salt3Lab.scoopedCount = Math.min(3, salt3Lab.scoopedCount + 1);
      salt3Lab.heroAction = 'happy';
      salt3Lab.heroActUntil = performance.now() + 1200;

      // 飞入竹筐的雪白盐晶粒子（弧线从大陶锅飞向右侧竹筐）
      for (let i = 0; i < 14; i++) {
        salt3Lab.flyingSalt.push({
          t: -i * 0.03,
          sx: -2.0 + (Math.random() - 0.5) * 1.4,
          sy: 2.8 + Math.random() * 0.5,
          sz: -0.2 + (Math.random() - 0.5) * 1.2,
          ex: 1.95 + (Math.random() - 0.5) * 1.1,
          ey: 2.0 + salt3Lab.scoopedCount * 0.28 + Math.random() * 0.25,
          ez: -0.2 + (Math.random() - 0.5) * 1.0,
          s: 0.20 + Math.random() * 0.10
        });
      }

      // 竹筐底部滴落少量残留苦卤母液
      for (let i = 0; i < 8; i++) {
        salt3Lab.motherDrops.push({
          x: 1.95 + (Math.random() - 0.5) * 0.9,
          y: 1.55 - Math.random() * 0.25,
          z: -0.2 + (Math.random() - 0.5) * 0.8,
          vy: 2.2 + Math.random() * 1.0,
          s: 0.14 + Math.random() * 0.05
        });
      }

      const canvas = document.getElementById('salt3-canvas');
      if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'steam', 14);
      if (typeof kickGears === 'function') kickGears(12);

      if (salt3Lab.scoopedCount >= 3) {
        finishSalt3Victory();
      } else {
        renderSalt3Controls();
      }
    }

    function triggerSalt3Overheat() {
      if (salt3Lab.overheated || salt3Lab.passed) return;
      salt3Lab.overheated = true;
      salt3Lab.targetFire = 0;
      salt3Lab.heroAction = 'panic';
      salt3Lab.heroActUntil = performance.now() + 4000;
      recordSalt3Mistake();

      // 生成黑烟方块
      for (let i = 0; i < 18; i++) {
        salt3Lab.smokes.push({
          x: -2.0 + (Math.random() - 0.5) * 1.9,
          y: 4.1 + Math.random() * 0.8,
          z: -0.2 + (Math.random() - 0.5) * 1.9,
          vy: 1.1 + Math.random() * 0.8,
          s: 0.34 + Math.random() * 0.18,
          life: 1
        });
      }

      if (typeof saltLab !== 'undefined') {
        saltLab.evap = Math.round(salt3Lab.evap);
        saltLab.ended = true;
        saltLab.failedType = 'overheat';
        if (typeof updateSaltUI === 'function') updateSaltUI();
      }

      const canvas = document.getElementById('salt3-canvas');
      if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'smoke', 26);
      if (typeof kickGears === 'function') kickGears(-16);
      renderSalt3Controls();

      if (typeof setSaltFeedback === 'function') {
        setSaltFeedback(
          'fail',
          '💥 烧干过头，苦卤全析出了！',
          '贪心熬干会把致泻的氯化镁（MgCl₂）锁进盐里，吃下去会引发剧烈渗透性腹泻。点「重来一锅」，在 68%～90% 析出雪白盐晶时果断压火捞盐并倒掉母液！',
          `
            <button type="button" class="ghost-btn" onclick="openPrinciple('salt')">📖 查看原理</button>
            <button type="button" class="cta-btn" style="padding:9px 20px; font-size:13px;" onclick="resetSalt3Pot()">↺ 重来一锅</button>
          `
        );
      }
    }

    function finishSalt3Victory() {
      salt3Lab.passed = true;
      salt3Lab.targetFire = 0;
      salt3Lab.heroAction = 'happy';
      salt3Lab.heroActUntil = performance.now() + 6000;

      // 统一 1~3 星结算（读取 1-1 + 1-2 + 1-3 累计 app.saltMistakes）
      const mistakes = typeof app !== 'undefined' ? Number(app.saltMistakes || 0) : 0;
      const earnedStars = mistakes === 0 ? 3 : (mistakes === 1 ? 2 : 1);
      const starLabel = earnedStars === 3 ? '完美工艺' : (earnedStars === 2 ? '合格提纯' : '艰难过关');
      const starIcons = '★'.repeat(earnedStars) + '☆'.repeat(3 - earnedStars);
      salt3Lab.earnedStars = earnedStars;

      if (typeof app !== 'undefined') {
        app.stage4Passed = true;
        if (app.unlocked && typeof app.unlocked.add === 'function') {
          app.unlocked.add('C1');
          app.unlocked.add('C2');
        }
        if (!app.mapStars) app.mapStars = { tutorial: 0, salt: 0, ors: 0, glass: 0 };
        app.mapStars.salt = Math.max(app.mapStars.salt || 0, earnedStars);
      }

      if (typeof saltLab !== 'undefined') {
        saltLab.evap = Math.round(salt3Lab.evap);
        saltLab.ended = true;
        saltLab.failedType = null;
        if (typeof updateSaltUI === 'function') updateSaltUI();
      }
      if (typeof saveGame === 'function') saveGame();
      if (typeof updateStepper === 'function') updateStepper();

      const canvas = document.getElementById('salt3-canvas');
      if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'steam', 30);
      if (typeof kickGears === 'function') kickGears(24);
      renderSalt3Controls();

      if (typeof setSaltFeedback === 'function') {
        setSaltFeedback(
          'pass',
          `✓ 第 1 关通关 · 收获雪白精盐！ <span class="salt3-star-badge">${starIcons} ${starLabel}</span>`,
          `利用氯化钠（NaCl）与氯化镁（MgCl₂）的溶解度差，在 68%～90% 黄金窗口分段捞盐并舍弃残余苦卤母液！本关三步（1-1/1-2/1-3）累计失误 <strong>${mistakes}</strong> 次，获得 <strong>${earnedStars} 颗星</strong>。<br><span style="color:var(--emerald-bright);">✓ 科技节点 C1 / C2 已点亮 · 支线副本「ORS 急诊台」已解锁！</span>`,
          `
            <button type="button" class="cta-btn" style="padding:10px 22px; font-size:13.5px;" onclick="goToStage('map')">🗺 返回大地图（已解锁 ORS 急诊台）→</button>
            <button type="button" class="ghost-btn" onclick="goToStage(5)">💧 直接前往 ORS 急诊台</button>
            <button type="button" class="ghost-btn" onclick="openPrinciple('salt')">📖 查看制盐原理</button>
          `
        );
      }
    }

    function getSalt3FireText(f) {
      if (f <= 5) return '熄火';
      if (f <= 35) return '文火';
      if (f <= 78) return '中火';
      return '猛火';
    }

    function renderSalt3Controls() {
      const firePill = document.getElementById('salt3-fire-pill');
      const stagePill = document.getElementById('salt3-status-pill');
      const hintEl = document.getElementById('salt3-canvas-hint');
      const btnUp = document.getElementById('btn-salt3-fire-up');
      const btnDown = document.getElementById('btn-salt3-fire-down');
      const btnScoop = document.getElementById('btn-salt3-scoop');
      const gaugePtr = document.getElementById('salt3-gauge-ptr');
      const gaugeVal = document.getElementById('salt3-gauge-val');

      const evapPct = Math.round(salt3Lab.evap);
      const inGolden = salt3Lab.evap >= 68 && salt3Lab.evap <= 90 && !salt3Lab.overheated && !salt3Lab.passed;

      if (firePill) {
        const fLabel = getSalt3FireText(salt3Lab.targetFire);
        firePill.innerHTML = `火候：<strong>${fLabel}（${salt3Lab.targetFire}%）</strong> · 浓缩 <strong>${evapPct}%</strong>`;
      }

      if (stagePill) {
        if (salt3Lab.passed) {
          stagePill.textContent = `✓ 已收获 3/3 筐雪白精盐`;
        } else if (salt3Lab.overheated) {
          stagePill.textContent = '💥 过烧翻车 · 苦卤析出';
        } else if (inGolden) {
          stagePill.textContent = `✨ 黄金窗口（${evapPct}%）· 快捞盐！`;
        } else {
          stagePill.textContent = `已捞 ${salt3Lab.scoopedCount}/3 筐 · 浓缩 ${evapPct}%`;
        }
      }

      if (hintEl) {
        if (salt3Lab.passed) {
          hintEl.textContent = '3 筐雪白精盐全部收齐，残余苦卤已弃去！';
        } else if (salt3Lab.overheated) {
          hintEl.textContent = '锅底烧干结出灰黄苦卤硬块！点下方「重来一锅」重新控火';
        } else if (inGolden) {
          hintEl.textContent = '✨ 进入 68%～90% 黄金窗口！撤柴稳火并连捞 3 筐精盐';
        } else if (salt3Lab.evap >= 55) {
          hintEl.textContent = '即将进入 68% 黄金窗口，注意热惯性，可提前撤柴压火';
        } else {
          hintEl.textContent = '可拖动 360° 旋转视角 · 先点「添柴旺火」将卤水浓缩至 68%～90%';
        }
      }

      if (btnUp) btnUp.disabled = salt3Lab.passed || salt3Lab.overheated || salt3Lab.targetFire >= 100;
      if (btnDown) btnDown.disabled = salt3Lab.passed || salt3Lab.overheated || salt3Lab.targetFire <= 0;

      if (btnScoop) {
        btnScoop.disabled = salt3Lab.passed || salt3Lab.overheated;
        btnScoop.classList.toggle('is-golden', inGolden);
        if (salt3Lab.passed) {
          btnScoop.textContent = '✓ 已捞满 3/3 筐雪白精盐';
        } else {
          btnScoop.textContent = `🥄 捞出雪白精盐（${salt3Lab.scoopedCount}/3 筐）`;
        }
      }

      // 更新右侧竖向浓缩标尺
      const clamped = Math.max(0, Math.min(100, salt3Lab.evap));
      if (gaugePtr) gaugePtr.style.bottom = `${clamped}%`;
      if (gaugeVal) {
        gaugeVal.textContent = `${evapPct}%`;
        gaugeVal.style.color = clamped > 90 ? '#ff7c6e' : (clamped >= 68 ? '#6ce6ba' : '#cfe3f5');
      }
    }

    // ---------- 确定性坐标哈希 MC 程序化像素纹理 ----------
    function salt3Hash(u, v, seed) {
      let n = Math.imul(u * 374761393 + v * 668265263 + seed * 1442695041, 1274126177);
      n = (n ^ (n >>> 13)) * 1274126177;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    }

    const SALT3_TEX_PALETTES = {
      stone: ['#7c858d', '#687179', '#8c959d', '#5a6269'],
      stove: ['#6c7278', '#595f65', '#7b8187', '#4c5258'],
      pot: ['#a65d3b', '#8f4d2f', '#ba6e49', '#7a4025'],
      wood: ['#8f663e', '#785330', '#9f7449', '#674627'],
      bamboo: ['#b99b56', '#a48745', '#cbae66', '#8d7337'],
      salt: ['#ffffff', '#edf4f8', '#f7fbff', '#dce8ef'],
      bitter: ['#c6b162', '#a89248', '#d4c074', '#8f7b3a'],
      grass: ['#649746', '#56863b', '#75a854', '#4d7a34']
    };

    function drawSalt3ProceduralFace(ctx, pts, texType, shade, seed) {
      const pal = SALT3_TEX_PALETTES[texType];
      if (!pal) return;
      const grid = (texType === 'bamboo' || texType === 'wood') ? 5 : 4;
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
          if (texType === 'bamboo') {
            h = (iu + iv) % 2 === 0 ? salt3Hash(iu, iv, seed) * 0.55 : 0.45 + salt3Hash(iu, iv, seed) * 0.55;
          } else if (texType === 'wood') {
            h = salt3Hash(iu, Math.floor(iv / 2), seed);
          } else {
            h = salt3Hash(iu, iv, seed);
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

    // ---------- 3D 控火分段捞盐场景绘制 ----------
    function drawSalt3Scene(ts) {
      const canvas = document.getElementById('salt3-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = salt3Lab.w;
      const h = salt3Lab.h;

      ctx.clearRect(0, 0, w, h);

      // 深蓝工程蓝图背景（带灶火微暖氛围）
      const bg = ctx.createRadialGradient(w * 0.42, h * 0.55, 18, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
      bg.addColorStop(0, salt3Lab.thermalFire > 15 ? '#263a4e' : '#1e3c5a');
      bg.addColorStop(0.55, '#13273d');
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

      // 保守相机构图：经 360° 验证，上下左右留白均 >= 14%，右侧为竖向浓缩标尺留足空间
      const cosY = Math.cos(salt3Lab.camYaw), sinY = Math.sin(salt3Lab.camYaw);
      const cosP = Math.cos(salt3Lab.camPitch), sinP = Math.sin(salt3Lab.camPitch);
      const safe = typeof getFull3DSafeBox === 'function'
        ? getFull3DSafeBox(w, h)
        : { safeH: h, safeCy: h * 0.49 };
      const scale = Math.min(Math.min(w / 17.5, safe.safeH / 13.5), 42);
      const cx = w * 0.47;
      const cy = safe.safeCy;
      const camX = 0.0, camY = 2.5, camZ = 0;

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
      addBox(-5.8, -0.7, -3.4, 11.6, 0.55, 6.8, '#727c84', '#5c666e', '#677179', 1, 'rgba(20,30,42,0.28)', 0, 'stone');
      addBox(-5.6, -0.15, -3.2, 11.2, 0.16, 6.4, '#659847', '#4f7a36', '#5a8a3e', 1, 'rgba(20,36,18,0.22)', 0, 'grass');

      // 2. 中央偏左主装置：3D 石砌柴火土灶 + 透明剖面大陶锅（中心 x = -2.0, z = -0.2）
      const sx = -2.0, sz = -0.2;
      // 灶底与左右后石壁（正面留出灶膛开口）
      addBox(sx - 1.7, 0.0, sz - 1.7, 3.4, 0.28, 3.4, '#6b7278', '#52585e', '#5f656b', 1, 'rgba(18,22,28,0.34)', 1, 'stove');
      addBox(sx - 1.7, 0.28, sz - 1.7, 3.4, 1.62, 0.65, '#727980', '#585e64', '#666d73', 1, 'rgba(18,22,28,0.3)', 1, 'stove');
      addBox(sx - 1.7, 0.28, sz - 1.05, 0.72, 1.62, 2.75, '#727980', '#585e64', '#666d73', 1, 'rgba(18,22,28,0.3)', 1, 'stove');
      addBox(sx + 0.98, 0.28, sz - 1.05, 0.72, 1.62, 2.75, '#727980', '#585e64', '#666d73', 1, 'rgba(18,22,28,0.3)', 1, 'stove');
      // 灶膛门楣
      addBox(sx - 0.98, 1.42, sz + 1.05, 1.96, 0.48, 0.65, '#7c838a', '#5f666c', '#6e757c', 1, 'rgba(18,22,28,0.3)', 2, 'stove');

      // 灶膛内木柴块
      addBox(sx - 0.72, 0.30, sz - 0.4, 1.44, 0.26, 0.34, '#6c492b', '#4d321c', '#5c3d23', 1, null, 1, 'wood');
      addBox(sx - 0.58, 0.38, sz + 0.15, 1.16, 0.26, 0.32, '#7d5634', '#583b22', '#6b482b', 1, null, 1, 'wood');

      // 随火候跳动的 3D 火焰方块（文火暗橙 -> 中火金黄 -> 猛火亮黄）
      if (salt3Lab.thermalFire > 2) {
        const fNorm = salt3Lab.thermalFire / 100;
        const count = Math.max(2, Math.round(2 + fNorm * 5));
        for (let i = 0; i < count; i++) {
          const wob = Math.sin(ts * 0.014 + i * 1.9) * 0.18;
          const fh = (0.35 + fNorm * 0.72) * (0.78 + 0.28 * Math.sin(ts * 0.02 + i * 2.7));
          const fx = sx - 0.62 + (i / Math.max(1, count - 1)) * 1.24 + wob * 0.3;
          const fz = sz + 0.15 + Math.cos(ts * 0.012 + i * 2.1) * 0.38;
          const cTop = fNorm > 0.7 ? '#fff18c' : (fNorm > 0.35 ? '#ffc247' : '#e0722b');
          const cSide = fNorm > 0.7 ? '#ffad33' : (fNorm > 0.35 ? '#e67d22' : '#b8471c');
          addBox(fx - 0.17, 0.52, fz - 0.17, 0.34, fh, 0.34, cTop, cSide, cSide, 0.94, null, 2);
        }
      }

      // 大陶锅（坐于灶台 y = 1.9 .. 4.15，前壁透明剖面便于观察沸腾与盐晶）
      const potB = 1.90, potH = 2.25, pHalf = 1.52;
      // 锅底 + 后/左/右陶壁
      addBox(sx - pHalf, potB, sz - pHalf, pHalf * 2, 0.20, pHalf * 2, '#9e5636', '#7a3f25', '#8d4b2d', 1, 'rgba(46,20,10,0.34)', 1, 'pot');
      addBox(sx - pHalf, potB + 0.20, sz - pHalf, pHalf * 2, potH - 0.20, 0.24, '#ad613e', '#86472a', '#9b5535', 1, 'rgba(46,20,10,0.3)', 1, 'pot');
      addBox(sx - pHalf, potB + 0.20, sz - pHalf + 0.24, 0.24, potH - 0.20, pHalf * 2 - 0.48, '#ad613e', '#86472a', '#9b5535', 1, 'rgba(46,20,10,0.3)', 1, 'pot');
      addBox(sx + pHalf - 0.24, potB + 0.20, sz - pHalf + 0.24, 0.24, potH - 0.20, pHalf * 2 - 0.48, '#ad613e', '#86472a', '#9b5535', 1, 'rgba(46,20,10,0.3)', 1, 'pot');
      // 锅口前缘低矮围边 + 半透明剖面窗
      addBox(sx - pHalf, potB + 0.20, sz + pHalf - 0.24, pHalf * 2, 0.42, 0.24, '#ad613e', '#86472a', '#9b5535', 1, 'rgba(46,20,10,0.3)', 2, 'pot');
      addBox(sx - pHalf + 0.22, potB + 0.62, sz + pHalf - 0.16, pHalf * 2 - 0.44, potH - 0.72, 0.08, 'rgba(200,240,255,0.16)', 'rgba(170,224,248,0.14)', 'rgba(180,232,252,0.14)', 1, 'rgba(215,244,255,0.28)', 2);

      // 锅内卤水液柱（随蒸发降低；过烧时干涸为灰黄苦卤硬块）
      if (salt3Lab.overheated) {
        addBox(sx - pHalf + 0.26, potB + 0.22, sz - pHalf + 0.26, (pHalf - 0.26) * 2, 0.48, (pHalf - 0.26) * 2, '#cbb667', '#9c8740', '#b59f53', 1, 'rgba(80,68,26,0.36)', 1, 'bitter');
      } else {
        const liqH = Math.max(0.28, (1 - salt3Lab.evap / 118) * 1.72);
        const liqTopC = salt3Lab.evap >= 68 ? '#9bf0e4' : '#74d6ca';
        const liqSideC = salt3Lab.evap >= 68 ? '#6bd4c6' : '#50b8ac';
        addBox(
          sx - pHalf + 0.26, potB + 0.22, sz - pHalf + 0.26,
          (pHalf - 0.26) * 2, liqH, (pHalf - 0.26) * 2,
          liqTopC, liqSideC, liqSideC,
          0.66, 'rgba(210,255,248,0.24)', 1
        );

        // 接近 / 进入黄金窗口后，锅底析出雪白立方体 NaCl 盐晶方块
        if (salt3Lab.evap >= 60) {
          const crysCount = Math.min(12, Math.floor((salt3Lab.evap - 56) / 3));
          for (let i = 0; i < crysCount; i++) {
            const cxOff = ((i * 53) % 100 / 100 - 0.5) * 1.9;
            const czOff = ((i * 79 + 19) % 100 / 100 - 0.5) * 1.9;
            const cs = 0.22 + (i % 3) * 0.06;
            addBox(sx + cxOff - cs * 0.5, potB + 0.24, sz + czOff - cs * 0.5, cs, cs, cs, '#ffffff', '#dbe8f0', '#eef5fa', 0.96, 'rgba(180,205,220,0.4)', 2, 'salt');
          }
        }
      }

      // 沸腾气泡 / 上升白汽 / 过烧黑烟
      salt3Lab.bubbles.forEach(b => {
        addBox(b.x - b.s * 0.5, b.y, b.z - b.s * 0.5, b.s, b.s, b.s, '#eafffd', '#b2f0e8', '#cff7f2', 0.82, null, 2);
      });
      salt3Lab.steams.forEach(st => {
        addBox(st.x - st.s * 0.5, st.y, st.z - st.s * 0.5, st.s, st.s, st.s, '#f2f9ff', '#cfe0ee', '#e1eef8', st.life * 0.56, null, 2);
      });
      salt3Lab.smokes.forEach(sm => {
        addBox(sm.x - sm.s * 0.5, sm.y, sm.z - sm.s * 0.5, sm.s, sm.s, sm.s, '#4c5258', '#2e3338', '#3c4248', sm.life * 0.78, null, 2);
      });

      // 3. 右侧收获装置：木架 + 3D 沥水竹筐 + 底部接滴水木盆（中心 x = 1.95, z = -0.2）
      const bx = 1.95, bz = -0.2;
      // 底部接滴水木盆
      addBox(bx - 1.05, 0.0, bz - 1.05, 2.10, 0.40, 2.10, '#8e653d', '#6b492a', '#7c5633', 1, 'rgba(38,22,10,0.34)', 1, 'wood');
      addBox(bx - 0.86, 0.34, bz - 0.86, 1.72, 0.10, 1.72, '#6ca9b8', '#4f8896', '#5c97a6', 0.72, null, 1);
      // 竹筐四条木支撑腿
      [
        [bx - 0.92, bz - 0.92],
        [bx + 0.72, bz - 0.92],
        [bx - 0.92, bz + 0.72],
        [bx + 0.72, bz + 0.72]
      ].forEach(([lx, lz]) => {
        addBox(lx, 0.38, lz, 0.20, 1.18, 0.20, '#8d643c', '#694728', '#7b5532', 1, 'rgba(36,20,10,0.3)', 1, 'wood');
      });
      // 3D 像素沥水竹筐本体（y: 1.52 .. 2.86）
      const bkB = 1.52, bkH = 1.32, bkHalf = 1.02;
      addBox(bx - bkHalf, bkB, bz - bkHalf, bkHalf * 2, 0.18, bkHalf * 2, '#b99b56', '#8f7437', '#a68946', 1, 'rgba(60,46,18,0.34)', 1, 'bamboo');
      addBox(bx - bkHalf, bkB + 0.18, bz - bkHalf, bkHalf * 2, bkH - 0.18, 0.18, '#c2a45e', '#93783a', '#ad904c', 1, 'rgba(60,46,18,0.3)', 1, 'bamboo');
      addBox(bx - bkHalf, bkB + 0.18, bz - bkHalf + 0.18, 0.18, bkH - 0.18, bkHalf * 2 - 0.36, '#c2a45e', '#93783a', '#ad904c', 1, 'rgba(60,46,18,0.3)', 1, 'bamboo');
      addBox(bx + bkHalf - 0.18, bkB + 0.18, bz - bkHalf + 0.18, 0.18, bkH - 0.18, bkHalf * 2 - 0.36, '#c2a45e', '#93783a', '#ad904c', 1, 'rgba(60,46,18,0.3)', 1, 'bamboo');
      // 前壁略矮便于看清雪白精盐堆叠
      addBox(bx - bkHalf, bkB + 0.18, bz + bkHalf - 0.18, bkHalf * 2, 0.68, 0.18, '#c2a45e', '#93783a', '#ad904c', 1, 'rgba(60,46,18,0.3)', 2, 'bamboo');

      // 竹筐内堆起的雪白精盐堆（随 scoopedCount 1 -> 2 -> 3 明显增高）
      if (salt3Lab.scoopedCount >= 1) {
        const moundH = 0.32 + salt3Lab.scoopedCount * 0.34;
        addBox(bx - 0.80, bkB + 0.18, bz - 0.80, 1.60, moundH, 1.60, '#ffffff', '#dde9f0', '#eef5fa', 1, 'rgba(180,206,222,0.36)', 1, 'salt');
      }
      if (salt3Lab.scoopedCount >= 2) {
        addBox(bx - 0.56, bkB + 0.18 + 0.32 + salt3Lab.scoopedCount * 0.34, bz - 0.56, 1.12, 0.34, 1.12, '#ffffff', '#e4eff5', '#f3f8fc', 1, 'rgba(180,206,222,0.34)', 1, 'salt');
      }
      if (salt3Lab.scoopedCount >= 3) {
        addBox(bx - 0.32, bkB + 1.84, bz - 0.32, 0.64, 0.28, 0.64, '#ffffff', '#e8f2f7', '#f7fbff', 1, 'rgba(180,206,222,0.32)', 1, 'salt');
      }

      // 飞向竹筐的雪白盐晶 + 竹筐滴落的母液
      salt3Lab.flyingSalt.forEach(fs => {
        if (fs.t < 0 || fs.t > 1) return;
        const u = fs.t;
        const fx = fs.sx + (fs.ex - fs.sx) * u;
        const fz = fs.sz + (fs.ez - fs.sz) * u;
        const fy = fs.sy + (fs.ey - fs.sy) * u + Math.sin(u * Math.PI) * 2.1;
        addBox(fx - fs.s * 0.5, fy, fz - fs.s * 0.5, fs.s, fs.s, fs.s, '#ffffff', '#dce9f2', '#eef6fb', 0.96, null, 2);
      });
      salt3Lab.motherDrops.forEach(dr => {
        addBox(dr.x - dr.s * 0.5, dr.y, dr.z - dr.s * 0.5, dr.s, dr.s * 1.2, dr.s, '#99cdd8', '#6da7b5', '#82bac6', 0.85, null, 2);
      });

      // 4. 前景 3D 方块主角
      if (typeof addVoxelProtagonist === 'function') {
        const curAct = ts < salt3Lab.heroActUntil
          ? salt3Lab.heroAction
          : (salt3Lab.passed ? 'happy' : (salt3Lab.overheated ? 'panic' : 'idle'));
        const addHeroBox = (x, y, z, bw, bh, bd, cTop, cLeft, cRight, alpha = 1, stroke = null, layer = 1) =>
          addBox(x, y, z, bw, bh, bd, cTop, cLeft, cRight, alpha, stroke, layer, null, true);
        addVoxelProtagonist(addHeroBox, 4.35, 0.0, 1.15, ts, { walking: false, action: curAct });
      }

      // 3 层画家算法绘制
      faces.sort((a, b) => (a.layer - b.layer) || (a.depth - b.depth));
      for (let i = 0; i < faces.length; i++) {
        const f = faces[i];
        ctx.save();
        ctx.globalAlpha = f.alpha;
        if (f.texType && SALT3_TEX_PALETTES[f.texType]) {
          drawSalt3ProceduralFace(ctx, f.pts, f.texType, f.shade, f.seed);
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

    function salt3Loop(ts) {
      if (app.stage !== 4 || (typeof saltLab !== 'undefined' && saltLab.step !== 3)) {
        salt3Lab.rafId = null;
        return;
      }
      const dt = Math.min(0.05, (ts - salt3Lab.lastTs) / 1000);
      salt3Lab.lastTs = ts;

      // 相机平滑跟随
      const lerp = 1 - Math.exp(-7.5 * dt);
      salt3Lab.camYaw += (salt3Lab.targetYaw - salt3Lab.camYaw) * lerp;
      salt3Lab.camPitch += (salt3Lab.targetPitch - salt3Lab.camPitch) * lerp;

      // 热惯性火候平滑跟随（约 1 秒惯性）
      const fireLerp = 1 - Math.exp(-2.6 * dt);
      salt3Lab.thermalFire += (salt3Lab.targetFire - salt3Lab.thermalFire) * fireLerp;
      if (Math.abs(salt3Lab.thermalFire - salt3Lab.targetFire) < 0.25) {
        salt3Lab.thermalFire = salt3Lab.targetFire;
      }

      // 蒸发浓缩推进
      if (!salt3Lab.passed && !salt3Lab.overheated && salt3Lab.thermalFire > 0.5) {
        const rate = (salt3Lab.thermalFire / 100) * 10.2;
        salt3Lab.evap = Math.min(100, salt3Lab.evap + rate * dt);

        if (typeof saltLab !== 'undefined') {
          saltLab.evap = salt3Lab.evap;
          saltLab.fire = Math.round(salt3Lab.thermalFire);
          const evapEl = document.getElementById('salt-val-evap');
          const evapBar = document.getElementById('salt-bar-evap');
          const evapInt = Math.round(salt3Lab.evap);
          if (evapEl) evapEl.textContent = `${evapInt}%`;
          if (evapBar) {
            evapBar.style.width = `${evapInt}%`;
            evapBar.style.background = evapInt > 90 ? '#d26255' : (evapInt >= 68 ? '#60b393' : '#6fa8dc');
          }
        }

        // 沸腾气泡与白汽生成
        if (Math.random() < (salt3Lab.thermalFire / 100) * 0.42) {
          salt3Lab.bubbles.push({
            x: -2.0 + (Math.random() - 0.5) * 1.9,
            y: 2.3 + Math.random() * 0.6,
            z: -0.2 + (Math.random() - 0.5) * 1.9,
            vy: 1.0 + Math.random() * 0.6,
            s: 0.14 + Math.random() * 0.08
          });
        }
        if (Math.random() < (salt3Lab.thermalFire / 100) * 0.34) {
          salt3Lab.steams.push({
            x: -2.0 + (Math.random() - 0.5) * 1.8,
            y: 3.9 + Math.random() * 0.3,
            z: -0.2 + (Math.random() - 0.5) * 1.8,
            vy: 1.2 + Math.random() * 0.7,
            s: 0.24 + Math.random() * 0.14,
            life: 1
          });
        }

        if (salt3Lab.evap > 90) {
          triggerSalt3Overheat();
        } else {
          renderSalt3Controls();
        }
      }

      // 粒子动画更新
      salt3Lab.bubbles.forEach(b => { b.y += b.vy * dt; });
      salt3Lab.bubbles = salt3Lab.bubbles.filter(b => b.y < 3.8);

      salt3Lab.steams.forEach(st => { st.y += st.vy * dt; st.life -= 0.45 * dt; });
      salt3Lab.steams = salt3Lab.steams.filter(st => st.life > 0 && st.y < 6.4);

      if (salt3Lab.overheated && Math.random() < 0.18) {
        salt3Lab.smokes.push({
          x: -2.0 + (Math.random() - 0.5) * 1.7,
          y: 4.0,
          z: -0.2 + (Math.random() - 0.5) * 1.7,
          vy: 1.0 + Math.random() * 0.5,
          s: 0.30 + Math.random() * 0.16,
          life: 1
        });
      }
      salt3Lab.smokes.forEach(sm => { sm.y += sm.vy * dt; sm.life -= 0.42 * dt; });
      salt3Lab.smokes = salt3Lab.smokes.filter(sm => sm.life > 0 && sm.y < 6.5);

      salt3Lab.flyingSalt.forEach(fs => { fs.t += 1.65 * dt; });
      salt3Lab.flyingSalt = salt3Lab.flyingSalt.filter(fs => fs.t <= 1.05);

      salt3Lab.motherDrops.forEach(dr => { dr.y -= dr.vy * dt; });
      salt3Lab.motherDrops = salt3Lab.motherDrops.filter(dr => dr.y > 0.38);

      drawSalt3Scene(ts);
      salt3Lab.rafId = requestAnimationFrame(salt3Loop);
    }

    function enterSalt3Lab() {
      bindSalt3Events();
      resizeSalt3Canvas();
      renderSalt3Controls();
      if (!salt3Lab.rafId) {
        salt3Lab.lastTs = performance.now();
        salt3Lab.rafId = requestAnimationFrame(salt3Loop);
      }
    }
