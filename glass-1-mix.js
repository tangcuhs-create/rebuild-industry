    /* =====================================================================
       第 2 关子关卡 2-1：原料甄选与配比（glass-1-mix.js）
       - 单工位 3D 木质配料工作台 + 耐火陶质坩埚（剖面可见逐层加料）+ 两侧矿料木箱 + 共享 3D 主角
       - 确定性坐标哈希 MC 程序化像素纹理（普通河沙/低铁白石英砂/草木灰纯碱/石灰石粉/木台/陶土/草地）
       - 挑料配比（满 5 勺为一锅）：3 份低铁白石英砂 + 1 份草木灰/纯碱 + 1 份石灰石粉为黄金配比
       - 预留 completeGlass1AndGoStep2() 衔接下一轮 2-2 高温熔融
       ===================================================================== */

    const GLASS1_MATERIALS = [
      {
        id: 'river',
        name: '普通河沙',
        short: '河沙',
        hint: '随处可见，微黄夹杂暗铁点',
        tex: 'river',
        cTop: '#cbb278',
        cLeft: '#9e854e',
        cRight: '#b69c62',
        iconSvg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="#c9ae72"/><rect x="2" y="2" width="3" height="2" fill="#dfc78e"/><rect x="9" y="3" width="2" height="2" fill="#6f5830"/><rect x="4" y="7" width="2" height="2" fill="#5e4a28"/><rect x="11" y="8" width="3" height="2" fill="#e1ca93"/><rect x="2" y="11" width="3" height="3" fill="#a88c53"/><rect x="8" y="12" width="2" height="2" fill="#584323"/><rect x="12" y="12" width="2" height="2" fill="#8b703d"/></svg>`
      },
      {
        id: 'quartz',
        name: '低铁白石英砂',
        short: '白石英砂',
        hint: '纯白细腻，SiO₂ 玻璃骨架',
        tex: 'quartz',
        cTop: '#f5f9fc',
        cLeft: '#d5e0e8',
        cRight: '#e6eff5',
        iconSvg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="#eaf2f7"/><rect x="2" y="2" width="3" height="3" fill="#ffffff"/><rect x="8" y="3" width="4" height="2" fill="#ffffff"/><rect x="4" y="7" width="3" height="3" fill="#d3e0e8"/><rect x="10" y="7" width="3" height="3" fill="#ffffff"/><rect x="2" y="12" width="4" height="2" fill="#dce7ef"/><rect x="9" y="12" width="4" height="2" fill="#ffffff"/></svg>`
      },
      {
        id: 'soda',
        name: '草木灰 / 纯碱',
        short: '纯碱',
        hint: '助熔剂，将 1700℃ 熔点拉低至 1300℃',
        tex: 'soda',
        cTop: '#cfd4d8',
        cLeft: '#a6aeb5',
        cRight: '#bbc2c8',
        iconSvg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="#bfc6cc"/><rect x="1" y="2" width="4" height="3" fill="#dfe4e8"/><rect x="7" y="2" width="3" height="2" fill="#9ea6ad"/><rect x="11" y="4" width="3" height="3" fill="#dce1e6"/><rect x="3" y="7" width="4" height="3" fill="#aeb6bd"/><rect x="9" y="9" width="4" height="3" fill="#e2e6ea"/><rect x="2" y="12" width="5" height="2" fill="#9ca4ab"/></svg>`
      },
      {
        id: 'limestone',
        name: '石灰石粉',
        short: '石灰石',
        hint: '稳定剂，防止成品遇水溶解',
        tex: 'limestone',
        cTop: '#b7bec2',
        cLeft: '#8f979c',
        cRight: '#a3abb0',
        iconSvg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="#a8b0b5"/><rect x="2" y="2" width="4" height="4" fill="#c7cfd4"/><rect x="8" y="2" width="5" height="3" fill="#8b9499"/><rect x="2" y="8" width="5" height="3" fill="#959ea3"/><rect x="9" y="7" width="4" height="4" fill="#cdd4d9"/><rect x="4" y="12" width="5" height="2" fill="#7d868c"/><rect x="11" y="12" width="3" height="2" fill="#c3cbd0"/></svg>`
      }
    ];

    const glass1Lab = {
      step: 1,              // 第 2 关当前子步：1(原料配比) / 2(高温熔融) / 3(阶梯退火)
      scoops: [],           // 长度 0~5，元素为 'river' | 'quartz' | 'soda' | 'limestone'
      dropOffsets: [0, 0, 0, 0, 0],
      outcome: null,        // null | 'pass' | 'river' | 'no_soda' | 'no_lime' | 'ratio'
      passed: false,
      particles: [],        // 下落颗粒 / 欢呼微光 / 失败黑烟
      camYaw: -0.36,
      camPitch: 0.36,
      targetYaw: -0.36,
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

    function recordGlassMistake() {
      if (typeof app !== 'undefined') {
        app.glassMistakes = Number(app.glassMistakes || 0) + 1;
      }
    }

    function setGlassFeedback(type, head, text, actionsHtml = '') {
      const fb = document.getElementById('glass-feedback');
      if (!fb) return;
      fb.classList.remove('hidden', 'is-pass', 'is-fail');
      fb.classList.add(type === 'pass' ? 'is-pass' : 'is-fail');
      fb.innerHTML = `
        <div class="result-head">${head}</div>
        <div class="result-text">${text}</div>
        ${actionsHtml ? `<div class="result-actions">${actionsHtml}</div>` : ''}
      `;
      if (window.innerWidth <= 768 && typeof fb.scrollIntoView === 'function') {
        requestAnimationFrame(() => fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
      }
    }

    function hideGlassFeedback() {
      const fb = document.getElementById('glass-feedback');
      if (fb) fb.classList.add('hidden');
    }

    function initGlass1Lab(resetMistakes = false) {
      if (resetMistakes && typeof app !== 'undefined') {
        app.glassMistakes = 0;
      }
      glass1Lab.step = 1;
      glass1Lab.scoops = [];
      glass1Lab.dropOffsets = [0, 0, 0, 0, 0];
      glass1Lab.outcome = null;
      glass1Lab.passed = false;
      glass1Lab.particles = [];
      glass1Lab.heroAction = 'idle';
      glass1Lab.heroActUntil = 0;
      hideGlassFeedback();
      renderGlass1Controls();
    }

    function resizeGlass1Canvas() {
      const canvas = document.getElementById('glass1-canvas');
      if (!canvas) return;
      const wrap = canvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      glass1Lab.w = rect.width;
      glass1Lab.h = rect.height;
      // CSS 与 JS 双保险锁死画布尺寸，防止高分屏 DPR 撑破容器
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function bindGlass1Events() {
      if (glass1Lab.bound) return;
      const canvas = document.getElementById('glass1-canvas');
      if (!canvas) return;
      glass1Lab.bound = true;

      const startDrag = (x, y) => {
        glass1Lab.dragging = true;
        glass1Lab.dragLastX = x;
        glass1Lab.dragLastY = y;
        canvas.style.cursor = 'grabbing';
      };
      const moveDrag = (x, y) => {
        if (!glass1Lab.dragging) return;
        const dx = x - glass1Lab.dragLastX;
        const dy = y - glass1Lab.dragLastY;
        glass1Lab.dragLastX = x;
        glass1Lab.dragLastY = y;
        glass1Lab.targetYaw += dx * 0.009;
        glass1Lab.targetPitch = Math.max(0.14, Math.min(0.68, glass1Lab.targetPitch + dy * 0.006));
      };
      const endDrag = () => {
        glass1Lab.dragging = false;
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
        if (e.touches.length === 1 && glass1Lab.dragging) {
          e.preventDefault();
          moveDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false });
      canvas.addEventListener('touchend', endDrag);

      window.addEventListener('resize', () => {
        if (app.stage === 'glass' && glass1Lab.step === 1) {
          resizeGlass1Canvas();
        }
      });

      const btnVerify = document.getElementById('btn-glass1-verify');
      if (btnVerify) btnVerify.addEventListener('click', verifyGlass1Batch);

      const btnUndo = document.getElementById('btn-glass1-undo');
      if (btnUndo) {
        btnUndo.addEventListener('click', () => {
          if (glass1Lab.passed || glass1Lab.scoops.length === 0) return;
          hideGlassFeedback();
          glass1Lab.outcome = null;
          glass1Lab.scoops.pop();
          renderGlass1Controls();
        });
      }

      const btnClear = document.getElementById('btn-glass1-clear');
      if (btnClear) {
        btnClear.addEventListener('click', () => {
          if (glass1Lab.passed) return;
          initGlass1Lab(false);
        });
      }

      // 调试模式下点击第 2 关顶部步骤条可一键秒切 2-1 / 2-2 / 2-3
      document.querySelectorAll('#glass-steps .lab-step').forEach(el => {
        el.addEventListener('click', () => {
          if (typeof app === 'undefined' || !app.devMode) return;
          const targetStep = Number(el.dataset.gstep);
          showGlassSubstage(targetStep, true);
          if (typeof showDevToast === 'function') showDevToast(`🔧 已直达第 2 关步骤 2-${targetStep}`);
        });
      });
    }

    function addGlass1Scoop(matId) {
      if (glass1Lab.passed) return;
      if (glass1Lab.scoops.length >= 5) return;
      hideGlassFeedback();
      glass1Lab.outcome = null;

      const idx = glass1Lab.scoops.length;
      glass1Lab.scoops.push(matId);
      glass1Lab.dropOffsets[idx] = 2.6;
      glass1Lab.heroAction = 'work';
      glass1Lab.heroActUntil = performance.now() + 800;

      const mat = GLASS1_MATERIALS.find(m => m.id === matId);
      const col = mat ? mat.cTop : '#e6eff5';
      for (let i = 0; i < 10; i++) {
        glass1Lab.particles.push({
          type: 'drop',
          x: (Math.random() - 0.5) * 1.4,
          y: 4.5 + Math.random() * 1.3,
          z: -0.1 + (Math.random() - 0.5) * 1.2,
          vy: -(3.6 + Math.random() * 1.4),
          s: 0.16 + Math.random() * 0.08,
          c: col,
          life: 1
        });
      }

      if (typeof kickGears === 'function') kickGears(6);
      renderGlass1Controls();
    }

    function verifyGlass1Batch() {
      if (glass1Lab.passed || glass1Lab.scoops.length < 5) return;

      const counts = { river: 0, quartz: 0, soda: 0, limestone: 0 };
      glass1Lab.scoops.forEach(id => { counts[id] = (counts[id] || 0) + 1; });

      const canvas = document.getElementById('glass1-canvas');

      // 黄金配比：3 份低铁白石英砂 + 1 份草木灰/纯碱 + 1 份石灰石粉
      if (counts.river === 0 && counts.quartz === 3 && counts.soda === 1 && counts.limestone === 1) {
        glass1Lab.outcome = 'pass';
        glass1Lab.passed = true;
        glass1Lab.heroAction = 'happy';
        glass1Lab.heroActUntil = performance.now() + 5000;

        for (let i = 0; i < 18; i++) {
          glass1Lab.particles.push({
            type: 'spark',
            x: (Math.random() - 0.5) * 2.0,
            y: 3.4 + Math.random() * 0.8,
            z: -0.1 + (Math.random() - 0.5) * 1.6,
            vy: 1.0 + Math.random() * 0.9,
            s: 0.18 + Math.random() * 0.10,
            c: i % 2 === 0 ? '#fff6c8' : '#e0f4ff',
            life: 1
          });
        }

        if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'steam', 24);
        if (typeof kickGears === 'function') kickGears(18);
        renderGlass1Controls();

        setGlassFeedback(
          'pass',
          '✓ 2-1 通关 · 收获：低铁钠钙玻璃配合料',
          '以 3 份低铁白石英砂（SiO₂）构成透明骨架，配 1 份草木灰/纯碱把 1700℃ 熔点拉低至 1300℃，再加 1 份石灰石粉防止成品遇水溶解——这才是标准透明钠钙玻璃的科学配比！',
          `
            <button type="button" class="ghost-btn" onclick="openPrinciple('glass')">📖 查看烧玻璃原理</button>
            <button type="button" class="cta-btn" style="padding:10px 22px; font-size:13.5px;" onclick="completeGlass1AndGoStep2()">进入 2-2：双动鼓风高温熔融 →</button>
          `
        );
        return;
      }

      // 翻车分支
      recordGlassMistake();
      glass1Lab.heroAction = 'panic';
      glass1Lab.heroActUntil = performance.now() + 3200;

      for (let i = 0; i < 16; i++) {
        glass1Lab.particles.push({
          type: 'smoke',
          x: (Math.random() - 0.5) * 1.8,
          y: 3.6 + Math.random() * 0.7,
          z: -0.1 + (Math.random() - 0.5) * 1.5,
          vy: 1.1 + Math.random() * 0.7,
          s: 0.30 + Math.random() * 0.16,
          c: counts.river > 0 ? '#5b6c52' : '#4a525a',
          life: 1
        });
      }

      if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'smoke', 22);
      if (typeof kickGears === 'function') kickGears(-14);

      let head = '';
      let body = '';
      if (counts.river > 0) {
        glass1Lab.outcome = 'river';
        head = '💥 翻车：河沙含铁杂质太高！';
        body = '直接进窑只会烧出一坨浑浊发绿的脆渣，请全部清空并改用低铁白石英砂。';
      } else if (counts.soda === 0) {
        glass1Lab.outcome = 'no_soda';
        head = '💥 翻车：缺少助熔剂！';
        body = '纯石英砂熔点高达 1700℃，没有草木灰/纯碱把熔点拉下来，土窑根本烧不化。';
      } else if (counts.limestone === 0) {
        glass1Lab.outcome = 'no_lime';
        head = '💥 翻车：缺少稳定剂！';
        body = '只用石英砂和碱烧出来的是「水玻璃」（硅酸钠），一碰水就会慢慢溶解。';
      } else {
        glass1Lab.outcome = 'ratio';
        head = '⚠ 配比失衡！';
        body = '标准透明钠钙玻璃以石英砂为主体（约 70%），试试 <strong>3 份白石英砂 + 1 份纯碱 + 1 份石灰石</strong> 的黄金配比。';
      }

      renderGlass1Controls();
      setGlassFeedback(
        'fail',
        head,
        body,
        `
          <button type="button" class="ghost-btn" onclick="openPrinciple('glass')">📖 查看烧玻璃原理</button>
          <button type="button" class="cta-btn" style="padding:9px 20px; font-size:13px;" onclick="initGlass1Lab(false)">🗑 清空重配</button>
        `
      );
    }

    function showGlassSubstage(step, resetStep = false) {
      hideGlassFeedback();
      glass1Lab.step = step;
      const w1 = document.getElementById('glass1-stage-wrap');
      const w2 = document.getElementById('glass2-stage-wrap');
      const w3 = document.getElementById('glass3-stage-wrap');
      if (w1) w1.classList.toggle('hidden', step !== 1);
      if (w2) w2.classList.toggle('hidden', step !== 2);
      if (w3) w3.classList.toggle('hidden', step !== 3);

      document.querySelectorAll('#glass-steps .lab-step').forEach(el => {
        const st = Number(el.dataset.gstep);
        el.classList.toggle('is-now', st === step);
        el.classList.toggle('is-done', st < step || (typeof app !== 'undefined' && app.stageGlassPassed));
      });

      if (step === 1) {
        enterGlass1Lab(resetStep);
      } else if (step === 2 && typeof enterGlass2Lab === 'function') {
        enterGlass2Lab(resetStep);
      } else if (step === 3 && typeof enterGlass3Lab === 'function') {
        enterGlass3Lab(resetStep);
      }
    }

    function completeGlass1AndGoStep2() {
      if (typeof enterGlass2Lab === 'function') {
        showGlassSubstage(2, true);
        return;
      }
      if (typeof goToStage === 'function') goToStage('map');
    }

    function renderGlass1Controls() {
      const grid = document.getElementById('glass1-material-grid');
      const countPill = document.getElementById('glass1-scoop-pill');
      const ratioPill = document.getElementById('glass1-ratio-pill');
      const hintEl = document.getElementById('glass1-canvas-hint');
      const btnVerify = document.getElementById('btn-glass1-verify');
      const btnUndo = document.getElementById('btn-glass1-undo');
      const btnClear = document.getElementById('btn-glass1-clear');

      // 顶部步骤条高亮
      document.querySelectorAll('#glass-steps .lab-step').forEach(el => {
        const st = Number(el.dataset.gstep);
        el.classList.toggle('is-now', st === glass1Lab.step);
        el.classList.toggle('is-done', st < glass1Lab.step || (st === 1 && glass1Lab.passed));
      });

      const n = glass1Lab.scoops.length;
      const counts = { river: 0, quartz: 0, soda: 0, limestone: 0 };
      glass1Lab.scoops.forEach(id => { counts[id] = (counts[id] || 0) + 1; });

      if (countPill) {
        countPill.textContent = glass1Lab.passed ? '✓ 配合料达标（5/5 勺）' : `已投料 ${n}/5 勺`;
      }

      if (ratioPill) {
        if (n === 0) {
          ratioPill.textContent = '当前配比：空坩埚（共需 5 勺）';
        } else {
          const parts = [];
          GLASS1_MATERIALS.forEach(m => {
            if (counts[m.id] > 0) parts.push(`${m.short} ${counts[m.id]}`);
          });
          ratioPill.textContent = `当前配比：${parts.join(' · ')}`;
        }
      }

      if (hintEl) {
        if (glass1Lab.passed) {
          hintEl.textContent = '低铁钠钙玻璃配合料已备齐，静待 2-2 高温入窑熔融！';
        } else if (n < 5) {
          hintEl.textContent = `可拖动 360° 旋转视角 · 点击下方原料向坩埚加料（还差 ${5 - n} 勺）`;
        } else {
          hintEl.textContent = '5 勺原料已装满坩埚！点击下方「核验配料 · 准备入窑」';
        }
      }

      if (grid) {
        grid.innerHTML = GLASS1_MATERIALS.map(m => {
          const c = counts[m.id] || 0;
          const disabled = glass1Lab.passed || n >= 5;
          return `
            <button type="button" class="glass1-mat-card ${c > 0 ? 'has-count' : ''}" data-mat="${m.id}" ${disabled ? 'disabled' : ''}>
              <span class="glass1-mat-icon">${m.iconSvg}</span>
              <span class="glass1-mat-info">
                <span class="glass1-mat-name">${m.name}${c > 0 ? ` <em class="glass1-mat-badge">×${c}</em>` : ''}</span>
                <span class="glass1-mat-hint">${m.hint}</span>
              </span>
            </button>
          `;
        }).join('');

        grid.querySelectorAll('.glass1-mat-card').forEach(btn => {
          btn.addEventListener('click', () => addGlass1Scoop(btn.dataset.mat));
        });
      }

      if (btnVerify) {
        btnVerify.disabled = glass1Lab.passed || n < 5;
        btnVerify.textContent = glass1Lab.passed
          ? '✓ 配合料已核验通过'
          : (n < 5 ? `🧪 核验配料 · 准备入窑（还差 ${5 - n} 勺）` : '🧪 核验配料 · 准备入窑');
      }
      if (btnUndo) btnUndo.disabled = glass1Lab.passed || n === 0;
      if (btnClear) btnClear.disabled = glass1Lab.passed || n === 0;
    }

    // ---------- 确定性坐标哈希 MC 程序化像素纹理 ----------
    function glass1Hash(u, v, seed) {
      let n = Math.imul(u * 374761393 + v * 668265263 + seed * 1442695041, 1274126177);
      n = (n ^ (n >>> 13)) * 1274126177;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    }

    const GLASS1_TEX_PALETTES = {
      river: ['#cbb278', '#b89d60', '#dfc78e', '#765f35'],
      quartz: ['#f8fcff', '#e7f1f8', '#ffffff', '#d6e3ec'],
      soda: ['#cfd5da', '#b9c1c8', '#dfe5ea', '#a2abb3'],
      limestone: ['#b5bdc2', '#9ea7ad', '#c8d0d5', '#889197'],
      mixed_gold: ['#fff6d2', '#eef6fc', '#ffe9a8', '#ffffff'],
      slag_green: ['#6a7c58', '#526342', '#7a8c67', '#425235'],
      wood: ['#8f663e', '#785330', '#9f7449', '#674627'],
      clay: ['#9f5c3d', '#864a2f', '#b26c4b', '#733d25'],
      grass: ['#649746', '#56863b', '#75a854', '#4d7a34'],
      stone: ['#7c858d', '#687179', '#8c959d', '#5a6269']
    };

    function drawGlass1ProceduralFace(ctx, pts, texType, shade, seed) {
      const pal = GLASS1_TEX_PALETTES[texType];
      if (!pal) return;
      const grid = (texType === 'wood' || texType === 'clay') ? 5 : 4;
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
            h = glass1Hash(iu, Math.floor(iv / 2), seed);
          } else {
            h = glass1Hash(iu, iv, seed);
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

    // ---------- 3D 原料甄选与配比工作台绘制 ----------
    function drawGlass1Scene(ts) {
      const canvas = document.getElementById('glass1-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = glass1Lab.w;
      const h = glass1Lab.h;

      ctx.clearRect(0, 0, w, h);

      // 深蓝工程蓝图背景（带微暖陶窑氛围）
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.3, 18, w * 0.5, h * 0.55, Math.max(w, h) * 0.8);
      bg.addColorStop(0, glass1Lab.passed ? '#294558' : '#1e3852');
      bg.addColorStop(0.58, '#132539');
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

      // 保守相机构图：经 360° 验证，桌面与手机上下左右留白均 >= 17%
      const cosY = Math.cos(glass1Lab.camYaw), sinY = Math.sin(glass1Lab.camYaw);
      const cosP = Math.cos(glass1Lab.camPitch), sinP = Math.sin(glass1Lab.camPitch);
      const safe = typeof getFull3DSafeBox === 'function'
        ? getFull3DSafeBox(w, h)
        : { safeH: h, safeCy: h * 0.49 };
      const scale = Math.min(Math.min(w / 17.5, safe.safeH / 13.5), 42);
      const cx = w * 0.50;
      const cy = safe.safeCy;
      const camX = 0.0, camY = 2.4, camZ = 0;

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

      // 2. 两侧像素矿料堆与木箱（4 种原料实景陈列）
      // 左侧后：低铁白石英砂木箱
      addBox(-5.0, 0.0, -2.2, 1.8, 0.85, 1.8, '#8f663e', '#6c4a2a', '#7e5835', 1, 'rgba(34,20,10,0.32)', 1, 'wood');
      addBox(-4.8, 0.82, -2.0, 1.4, 0.36, 1.4, '#f5f9fc', '#d5e0e8', '#e6eff5', 1, null, 1, 'quartz');
      // 左侧前：普通河沙堆
      addBox(-4.9, 0.0, 0.3, 1.7, 0.52, 1.6, '#cbb278', '#9e854e', '#b69c62', 1, 'rgba(54,42,20,0.28)', 1, 'river');
      addBox(-4.5, 0.50, 0.6, 0.95, 0.32, 0.95, '#d6bd84', '#a78d54', '#bfa56c', 1, null, 1, 'river');
      // 右侧后：纯碱木箱 + 石灰石堆
      addBox(2.8, 0.0, -2.4, 1.5, 0.78, 1.5, '#8f663e', '#6c4a2a', '#7e5835', 1, 'rgba(34,20,10,0.32)', 1, 'wood');
      addBox(3.0, 0.76, -2.2, 1.1, 0.30, 1.1, '#cfd4d8', '#a6aeb5', '#bbc2c8', 1, null, 1, 'soda');
      addBox(4.45, 0.0, -2.1, 1.1, 0.65, 1.2, '#b7bec2', '#8f979c', '#a3abb0', 1, 'rgba(30,36,42,0.28)', 1, 'limestone');

      // 3. 中央 3D 木质配料工作台（x: -2.2 .. 2.2, y: 0 .. 1.35, z: -1.5 .. 1.3）
      [
        [-2.05, -1.35],
        [1.75, -1.35],
        [-2.05, 0.95],
        [1.75, 0.95]
      ].forEach(([lx, lz]) => {
        addBox(lx, 0.0, lz, 0.30, 1.12, 0.30, '#8b623b', '#694728', '#795331', 1, 'rgba(34,20,10,0.32)', 1, 'wood');
      });
      addBox(-2.25, 1.12, -1.55, 4.50, 0.26, 2.95, '#9d7247', '#75502e', '#885f39', 1, 'rgba(34,20,10,0.34)', 1, 'wood');

      // 4. 台面正中：大号 3D 耐火陶质坩埚（剖面透明窗可见 5 层原料堆叠）
      const cx0 = 0.0, cz0 = -0.1, cB = 1.38, cH = 2.72, cHalf = 1.32;
      // 坩埚底座 + 后/左/右耐火陶壁
      addBox(cx0 - cHalf, cB, cz0 - cHalf, cHalf * 2, 0.22, cHalf * 2, '#9f5c3d', '#7a4128', '#8d4f33', 1, 'rgba(46,20,10,0.34)', 1, 'clay');
      addBox(cx0 - cHalf, cB + 0.22, cz0 - cHalf, cHalf * 2, cH - 0.22, 0.24, '#aa6444', '#82472d', '#965638', 1, 'rgba(46,20,10,0.3)', 1, 'clay');
      addBox(cx0 - cHalf, cB + 0.22, cz0 - cHalf + 0.24, 0.24, cH - 0.22, cHalf * 2 - 0.48, '#aa6444', '#82472d', '#965638', 1, 'rgba(46,20,10,0.3)', 1, 'clay');
      addBox(cx0 + cHalf - 0.24, cB + 0.22, cz0 - cHalf + 0.24, 0.24, cH - 0.22, cHalf * 2 - 0.48, '#aa6444', '#82472d', '#965638', 1, 'rgba(46,20,10,0.3)', 1, 'clay');
      // 前壁低沿 + 透明剖面观察窗
      addBox(cx0 - cHalf, cB + 0.22, cz0 + cHalf - 0.24, cHalf * 2, 0.36, 0.24, '#aa6444', '#82472d', '#965638', 1, 'rgba(46,20,10,0.3)', 2, 'clay');
      addBox(cx0 - cHalf + 0.20, cB + 0.58, cz0 + cHalf - 0.16, cHalf * 2 - 0.40, cH - 0.68, 0.08, 'rgba(205,238,255,0.14)', 'rgba(170,218,244,0.12)', 'rgba(182,226,250,0.12)', 1, 'rgba(220,244,255,0.28)', 2);

      // 坩埚内部原料层（每勺占 0.42 高度，最多 5 层）
      if (glass1Lab.passed) {
        // 通关：5 层均匀混合并泛出淡淡金白微光
        const pulse = 0.90 + 0.10 * Math.sin(ts * 0.006);
        addBox(cx0 - 1.02, cB + 0.24, cz0 - 1.02, 2.04, 2.15, 2.04, '#fff6d2', '#dde9f2', '#f2f7fb', pulse, 'rgba(255,235,160,0.55)', 1, 'mixed_gold');
      } else if (glass1Lab.outcome === 'river') {
        // 混入河沙翻车：浑浊发绿废渣
        addBox(cx0 - 1.02, cB + 0.24, cz0 - 1.02, 2.04, 2.10, 2.04, '#6a7c58', '#48583a', '#5b6c4a', 0.96, 'rgba(40,54,30,0.45)', 1, 'slag_green');
      } else {
        glass1Lab.scoops.forEach((matId, idx) => {
          const mat = GLASS1_MATERIALS.find(m => m.id === matId);
          if (!mat) return;
          const ly = cB + 0.24 + idx * 0.43 + (glass1Lab.dropOffsets[idx] || 0);
          addBox(cx0 - 1.02, ly, cz0 - 1.02, 2.04, 0.40, 2.04, mat.cTop, mat.cLeft, mat.cRight, 0.96, 'rgba(25,38,52,0.22)', 1, mat.tex);
        });
      }

      // 粒子（下落原料颗粒 / 金白欢呼微光 / 失败黑烟）
      glass1Lab.particles.forEach(p => {
        addBox(p.x - p.s * 0.5, p.y, p.z - p.s * 0.5, p.s, p.s, p.s, p.c, p.c, p.c, Math.max(0.15, p.life * 0.88), null, 2);
      });

      // 5. 前景 3D 方块主角
      if (typeof addVoxelProtagonist === 'function') {
        const curAct = ts < glass1Lab.heroActUntil
          ? glass1Lab.heroAction
          : (glass1Lab.passed ? 'happy' : 'idle');
        const addHeroBox = (x, y, z, bw, bh, bd, cTop, cLeft, cRight, alpha = 1, stroke = null, layer = 1) =>
          addBox(x, y, z, bw, bh, bd, cTop, cLeft, cRight, alpha, stroke, layer, null, true);
        addVoxelProtagonist(addHeroBox, 4.2, 0.0, 1.15, ts, { walking: false, action: curAct });
      }

      // 3 层画家算法绘制
      faces.sort((a, b) => (a.layer - b.layer) || (a.depth - b.depth));
      for (let i = 0; i < faces.length; i++) {
        const f = faces[i];
        ctx.save();
        ctx.globalAlpha = f.alpha;
        if (f.texType && GLASS1_TEX_PALETTES[f.texType]) {
          drawGlass1ProceduralFace(ctx, f.pts, f.texType, f.shade, f.seed);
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

    function glass1Loop(ts) {
      if (app.stage !== 'glass' || glass1Lab.step !== 1) {
        glass1Lab.rafId = null;
        return;
      }
      const dt = Math.min(0.05, (ts - glass1Lab.lastTs) / 1000);
      glass1Lab.lastTs = ts;

      const lerp = 1 - Math.exp(-7.5 * dt);
      glass1Lab.camYaw += (glass1Lab.targetYaw - glass1Lab.camYaw) * lerp;
      glass1Lab.camPitch += (glass1Lab.targetPitch - glass1Lab.camPitch) * lerp;

      for (let i = 0; i < 5; i++) {
        if (glass1Lab.dropOffsets[i] > 0.01) {
          glass1Lab.dropOffsets[i] *= Math.exp(-10 * dt);
        } else {
          glass1Lab.dropOffsets[i] = 0;
        }
      }

      glass1Lab.particles.forEach(p => {
        p.y += p.vy * dt;
        p.life -= (p.type === 'drop' ? 1.4 : 0.55) * dt;
      });
      glass1Lab.particles = glass1Lab.particles.filter(p => p.life > 0 && p.y > 1.5 && p.y < 6.4);

      drawGlass1Scene(ts);
      glass1Lab.rafId = requestAnimationFrame(glass1Loop);
    }

    function enterGlass1Lab(resetAll = false) {
      bindGlass1Events();
      if (resetAll || glass1Lab.passed) {
        initGlass1Lab(true);
      } else {
        renderGlass1Controls();
      }
      resizeGlass1Canvas();
      if (!glass1Lab.rafId) {
        glass1Lab.lastTs = performance.now();
        glass1Lab.rafId = requestAnimationFrame(glass1Loop);
      }
    }
