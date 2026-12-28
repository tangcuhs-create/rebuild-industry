    /* =====================================================================
       第 2 关子关卡 2-2：双动鼓风与高温熔融（glass-2-melt.js）
       - 单工位 3D 透明剖面双动活塞风箱 + 石砌风管 + 3D 耐火砖高温窑（剖面可见坩埚熔融与气泡排净）+ 共享 3D 主角
       - 确定性坐标哈希 MC 程序化像素纹理（木料/耐火砖/陶土/白石英砂/炽热玻璃液/草地/石基）
       - 两段式工艺：阶段 A 选装双动风箱（含单向皮囊短剧陷阱）→ 阶段 B 节奏推拉鼓风冲破 1300℃+ 并完成 100% 澄清排泡
       ===================================================================== */

    const glass2Lab = {
      bellowsType: 'none',  // 'none' | 'single_fail' | 'double'
      temp: 680,            // 680℃ -> 1350℃
      clarity: 0,           // 0 -> 100%（>= 1300℃ 时排净气泡）
      pistonPos: 0,         // -1 .. +1
      pistonTarget: -0.7,
      pistonDir: 1,
      pumpFlash: 0,
      passed: false,
      airCubes: [],         // 风管冲入窑膛的天蓝氧气方块
      sparks: [],           // 窑顶飞溅火星
      bubbles: [],          // 坩埚内待排净的气泡方块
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

    function initGlass2Lab() {
      glass2Lab.bellowsType = 'none';
      glass2Lab.temp = 680;
      glass2Lab.clarity = 0;
      glass2Lab.pistonPos = -0.6;
      glass2Lab.pistonTarget = -0.6;
      glass2Lab.pistonDir = 1;
      glass2Lab.pumpFlash = 0;
      glass2Lab.passed = false;
      glass2Lab.airCubes = [];
      glass2Lab.sparks = [];
      glass2Lab.bubbles = [];
      glass2Lab.heroAction = 'idle';
      glass2Lab.heroActUntil = 0;
      renderGlass2Controls();
    }

    function resizeGlass2Canvas() {
      const canvas = document.getElementById('glass2-canvas');
      if (!canvas) return;
      const wrap = canvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      glass2Lab.w = rect.width;
      glass2Lab.h = rect.height;
      // CSS 与 JS 双保险锁死画布显示尺寸
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function bindGlass2Events() {
      if (glass2Lab.bound) return;
      const canvas = document.getElementById('glass2-canvas');
      if (!canvas) return;
      glass2Lab.bound = true;

      const startDrag = (x, y) => {
        glass2Lab.dragging = true;
        glass2Lab.dragLastX = x;
        glass2Lab.dragLastY = y;
        canvas.style.cursor = 'grabbing';
      };
      const moveDrag = (x, y) => {
        if (!glass2Lab.dragging) return;
        const dx = x - glass2Lab.dragLastX;
        const dy = y - glass2Lab.dragLastY;
        glass2Lab.dragLastX = x;
        glass2Lab.dragLastY = y;
        glass2Lab.targetYaw += dx * 0.009;
        glass2Lab.targetPitch = Math.max(0.14, Math.min(0.68, glass2Lab.targetPitch + dy * 0.006));
      };
      const endDrag = () => {
        glass2Lab.dragging = false;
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
        if (e.touches.length === 1 && glass2Lab.dragging) {
          e.preventDefault();
          moveDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false });
      canvas.addEventListener('touchend', endDrag);

      window.addEventListener('resize', () => {
        if (app.stage === 'glass' && typeof glass1Lab !== 'undefined' && glass1Lab.step === 2) {
          resizeGlass2Canvas();
        }
      });

      const btnAssemble = document.getElementById('btn-glass2-assemble');
      if (btnAssemble) btnAssemble.addEventListener('click', assembleGlass2DoubleBellows);

      const btnTrap = document.getElementById('btn-glass2-trap');
      if (btnTrap) btnTrap.addEventListener('click', triggerGlass2SingleTrap);

      const btnPump = document.getElementById('btn-glass2-pump');
      if (btnPump) btnPump.addEventListener('click', pumpGlass2Bellows);
    }

    function assembleGlass2DoubleBellows() {
      if (glass2Lab.passed) return;
      if (typeof hideGlassFeedback === 'function') hideGlassFeedback();
      glass2Lab.bellowsType = 'double';
      glass2Lab.heroAction = 'work';
      glass2Lab.heroActUntil = performance.now() + 900;
      if (typeof kickGears === 'function') kickGears(12);
      renderGlass2Controls();
    }

    function triggerGlass2SingleTrap() {
      if (glass2Lab.passed || glass2Lab.bellowsType === 'double') return;
      glass2Lab.bellowsType = 'single_fail';
      glass2Lab.temp = 780;
      glass2Lab.heroAction = 'panic';
      glass2Lab.heroActUntil = performance.now() + 3400;
      if (typeof recordGlassMistake === 'function') recordGlassMistake();

      // 单向漏风逃逸粒子
      for (let i = 0; i < 10; i++) {
        glass2Lab.airCubes.push({
          x: -2.4 + (Math.random() - 0.5) * 1.2,
          y: 1.6 + Math.random() * 0.5,
          z: -0.2 + (Math.random() - 0.5) * 0.8,
          vx: -1.6 - Math.random() * 1.0,
          vy: 0.9 + Math.random() * 0.6,
          s: 0.18,
          life: 1
        });
      }

      const canvas = document.getElementById('glass2-canvas');
      if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'smoke', 20);
      if (typeof kickGears === 'function') kickGears(-14);
      renderGlass2Controls();

      if (typeof setGlassFeedback === 'function') {
        setGlassFeedback(
          'fail',
          '💥 翻车：单向皮囊吸气就断风！',
          '单向皮囊拉回吸气时炉火瞬间回落，窑温死死卡在 780℃，根本冲不破 1000℃，坩埚里只烧出一坨松散砂块。必须换装「双动活塞风箱」实现推拉双向连续供氧！',
          `
            <button type="button" class="ghost-btn" onclick="openPrinciple('glass')">📖 查看高温鼓风原理</button>
            <button type="button" class="cta-btn" style="padding:9px 20px; font-size:13px;" onclick="assembleGlass2DoubleBellows()">⚙️ 立即换装双动活塞风箱</button>
          `
        );
      }
    }

    function pumpGlass2Bellows() {
      if (glass2Lab.passed || glass2Lab.bellowsType !== 'double') return;
      if (typeof hideGlassFeedback === 'function') hideGlassFeedback();

      glass2Lab.pistonDir *= -1;
      glass2Lab.pistonTarget = glass2Lab.pistonDir * 0.78;
      glass2Lab.pumpFlash = 0.25;
      glass2Lab.temp = Math.min(1350, glass2Lab.temp + 68);
      glass2Lab.heroAction = 'work';
      glass2Lab.heroActUntil = performance.now() + 700;

      // 喷出天蓝氧气方块冲入右侧耐火窑
      for (let i = 0; i < 6; i++) {
        glass2Lab.airCubes.push({
          x: -0.9 + i * 0.18,
          y: 0.85 + (Math.random() - 0.5) * 0.24,
          z: -0.2 + (Math.random() - 0.5) * 0.24,
          vx: 4.8 + Math.random() * 1.4,
          vy: (Math.random() - 0.5) * 0.3,
          s: 0.20 + Math.random() * 0.06,
          life: 1
        });
      }

      // 窑顶飞溅火星
      for (let i = 0; i < 7; i++) {
        glass2Lab.sparks.push({
          x: 1.85 + (Math.random() - 0.5) * 1.4,
          y: 4.65 + Math.random() * 0.3,
          z: -0.2 + (Math.random() - 0.5) * 1.2,
          vx: (Math.random() - 0.5) * 1.1,
          vy: 1.8 + Math.random() * 1.3,
          s: 0.14 + Math.random() * 0.06,
          c: glass2Lab.temp >= 1300 ? '#c8f1ff' : '#ffd257',
          life: 1
        });
      }

      if (typeof kickGears === 'function') kickGears(8);
      renderGlass2Controls();
    }

    function finishGlass2Pass() {
      glass2Lab.passed = true;
      glass2Lab.clarity = 100;
      glass2Lab.heroAction = 'happy';
      glass2Lab.heroActUntil = performance.now() + 5000;

      const canvas = document.getElementById('glass2-canvas');
      if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'steam', 24);
      if (typeof kickGears === 'function') kickGears(18);
      renderGlass2Controls();

      if (typeof setGlassFeedback === 'function') {
        setGlassFeedback(
          'pass',
          '✓ 2-2 通关 · 收获：无气泡炽热玻璃液',
          '双动活塞风箱靠四组活门实现推拉双向不间断鼓风，硬生生把耐火砖窑顶破 1320℃ 蓝白炽焰区，把配合料彻底熔成纯净无气泡的炽热玻璃液！',
          `
            <button type="button" class="ghost-btn" onclick="openPrinciple('glass')">📖 查看高温熔融原理</button>
            <button type="button" class="cta-btn" style="padding:10px 22px; font-size:13.5px;" onclick="completeGlass2AndGoStep3()">进入 2-3：塑形与阶梯退火 →</button>
          `
        );
      }
    }

    function completeGlass2AndGoStep3() {
      if (typeof hideGlassFeedback === 'function') hideGlassFeedback();
      if (typeof showGlassSubstage === 'function') {
        showGlassSubstage(3, true);
      } else if (typeof enterGlass3Lab === 'function') {
        if (typeof glass1Lab !== 'undefined') glass1Lab.step = 3;
        enterGlass3Lab(true);
      }
    }

    function renderGlass2Controls() {
      const statusPill = document.getElementById('glass2-status-pill');
      const hintEl = document.getElementById('glass2-canvas-hint');
      const phaseA = document.getElementById('glass2-phase-a');
      const phaseB = document.getElementById('glass2-phase-b');
      const btnPump = document.getElementById('btn-glass2-pump');
      const tempBar = document.getElementById('glass2-temp-bar');
      const tempVal = document.getElementById('glass2-temp-val');
      const clarBar = document.getElementById('glass2-clarity-bar');
      const clarVal = document.getElementById('glass2-clarity-val');

      const tInt = Math.round(glass2Lab.temp);
      const cInt = Math.round(glass2Lab.clarity);
      const isDouble = glass2Lab.bellowsType === 'double';

      if (phaseA) phaseA.classList.toggle('hidden', isDouble);
      if (phaseB) phaseB.classList.toggle('hidden', !isDouble);

      if (statusPill) {
        if (glass2Lab.passed) {
          statusPill.textContent = '✓ 熔融澄清完成（100%）';
        } else if (!isDouble) {
          statusPill.textContent = glass2Lab.bellowsType === 'single_fail' ? '⚠ 单向断风 · 卡死 780℃' : '阶段 A · 请选择鼓风装置';
        } else if (tInt >= 1300) {
          statusPill.textContent = `🔥 蓝白炽焰 ${tInt}℃ · 排泡 ${cInt}%`;
        } else {
          statusPill.textContent = `窑温 ${tInt}℃（目标 1300℃+）`;
        }
      }

      if (hintEl) {
        if (glass2Lab.passed) {
          hintEl.textContent = '无气泡炽热玻璃液已备好！点击下方按钮进入 2-3 阶梯退火';
        } else if (!isDouble) {
          hintEl.textContent = '可拖动 360° 旋转视角 · 先在下方选择鼓风装置接入耐火窑';
        } else if (tInt >= 1300) {
          hintEl.textContent = '🔥 已突破 1300℃ 澄清温度！保持节奏鼓风排净最后气泡';
        } else {
          hintEl.textContent = '连续点击「推拉双动风箱鼓风」，一口气把窑温冲破 1300℃！';
        }
      }

      if (btnPump) {
        btnPump.disabled = glass2Lab.passed || !isDouble;
        btnPump.textContent = glass2Lab.passed
          ? '✓ 玻璃液已完全澄清'
          : (tInt >= 1300 ? '🔥 保持鼓风排泡！（连续点击）' : '💨 推拉双动风箱鼓风！（连续点击冲温）');
      }

      const tempPct = Math.max(0, Math.min(100, ((glass2Lab.temp - 680) / (1350 - 680)) * 100));
      if (tempBar) {
        tempBar.style.width = `${tempPct}%`;
        tempBar.style.background = tInt >= 1300 ? '#79dcff' : (tInt >= 1000 ? '#f0b849' : '#d96b3c');
      }
      if (tempVal) {
        tempVal.textContent = `${tInt}℃` + (tInt >= 1300 ? ' 蓝白炽焰' : (tInt >= 1000 ? ' 金黄烈焰' : ''));
      }

      if (clarBar) clarBar.style.width = `${cInt}%`;
      if (clarVal) clarVal.textContent = `${cInt}%`;
    }

    // ---------- 确定性坐标哈希 MC 程序化像素纹理 ----------
    function glass2Hash(u, v, seed) {
      let n = Math.imul(u * 374761393 + v * 668265263 + seed * 1442695041, 1274126177);
      n = (n ^ (n >>> 13)) * 1274126177;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    }

    const GLASS2_TEX_PALETTES = {
      brick: ['#a6513c', '#8e4230', '#b85f48', '#793626'],
      stone: ['#7c858d', '#687179', '#8c959d', '#5a6269'],
      wood: ['#8f663e', '#785330', '#9f7449', '#674627'],
      brass: ['#d8ae5e', '#c09446', '#e7c378', '#9f7734'],
      clay: ['#9f5c3d', '#864a2f', '#b26c4b', '#733d25'],
      quartz: ['#f5f9fc', '#e2ecf3', '#ffffff', '#cfdce6'],
      grass: ['#649746', '#56863b', '#75a854', '#4d7a34']
    };

    function drawGlass2ProceduralFace(ctx, pts, texType, shade, seed) {
      const pal = GLASS2_TEX_PALETTES[texType];
      if (!pal) return;
      const grid = (texType === 'wood' || texType === 'brick') ? 5 : 4;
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
          const h = texType === 'brick'
            ? glass2Hash(Math.floor((iu + (iv % 2)) / 2), iv, seed)
            : (texType === 'wood' ? glass2Hash(iu, Math.floor(iv / 2), seed) : glass2Hash(iu, iv, seed));
          const idx = Math.min(pal.length - 1, Math.floor(h * pal.length));
          const u0 = iu / grid, u1 = (iu + 1) / grid;
          const v0 = iv / grid, v1 = (iv + 1) / grid;
          const q0 = bilerp(u0, v0), q1 = bilerp(u1, v0), q2 = bilerp(u1, v1), q3 = bilerp(u0, v1);

          ctx.beginPath();
          ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y);
          ctx.lineTo(q2.x, q2.y); ctx.lineTo(q3.x, q3.y);
          ctx.closePath();
          ctx.fillStyle = pal[idx];
          ctx.fill();
        }
      }

      if (shade > 0) {
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
        ctx.closePath();
        ctx.fillStyle = `rgba(6, 14, 24, ${shade})`;
        ctx.fill();
      }
    }

    // ---------- 3D 双动鼓风与高温熔融场景绘制 ----------
    function drawGlass2Scene(ts) {
      const canvas = document.getElementById('glass2-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = glass2Lab.w;
      const h = glass2Lab.h;

      ctx.clearRect(0, 0, w, h);

      const tNorm = Math.max(0, Math.min(1, (glass2Lab.temp - 680) / 670));
      const bg = ctx.createRadialGradient(w * 0.58, h * 0.45, 20, w * 0.5, h * 0.52, Math.max(w, h) * 0.85);
      bg.addColorStop(0, tNorm > 0.85 ? '#26465e' : (tNorm > 0.4 ? '#352b28' : '#1e354d'));
      bg.addColorStop(0.58, '#132438');
      bg.addColorStop(1, '#0b1420');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(108,168,222,0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 28) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
      for (let gy = 0; gy < h; gy += 28) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

      const cosY = Math.cos(glass2Lab.camYaw), sinY = Math.sin(glass2Lab.camYaw);
      const cosP = Math.cos(glass2Lab.camPitch), sinP = Math.sin(glass2Lab.camPitch);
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
        const p000 = proj(x, y, z), p100 = proj(x + bw, y, z);
        const p010 = proj(x, y + bh, z), p110 = proj(x + bw, y + bh, z);
        const p001 = proj(x, y, z + bd), p101 = proj(x + bw, y, z + bd);
        const p011 = proj(x, y + bh, z + bd), p111 = proj(x + bw, y + bh, z + bd);
        const seed = Math.round(x * 31 + y * 17 + z * 13);
        const boxCenterD = useBoxDepth ? proj(x + bw * 0.5, y + bh * 0.5, z + bd * 0.5).d : null;
        const pushFace = (pts, col, shade, faceId) => {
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

      // 2. 左侧装置：风箱木架 + 3D 透明剖面双动活塞风箱（中心 x = -2.4, z = -0.2）
      const bx = -2.4, bz = -0.2;
      addBox(bx - 1.75, 0.0, bz - 1.15, 3.50, 0.55, 2.30, '#8f663e', '#6b492a', '#7c5633', 1, 'rgba(34,20,10,0.34)', 1, 'wood');
      // 石砌风管（直通右侧耐火窑）
      addBox(bx + 1.55, 0.55, bz - 0.36, 1.45, 0.62, 0.72, '#7d878f', '#5f6870', '#6e777f', 1, 'rgba(20,28,36,0.34)', 1, 'stone');

      if (glass2Lab.bellowsType === 'double') {
        // 双动风箱箱体底/后/左右端板
        addBox(bx - 1.55, 0.55, bz - 0.95, 3.10, 0.18, 1.90, '#9c7146', '#75502e', '#885f39', 1, null, 1, 'wood');
        addBox(bx - 1.55, 0.73, bz - 0.95, 3.10, 1.55, 0.18, '#8f663e', '#6b492a', '#7c5633', 1, null, 1, 'wood');
        addBox(bx - 1.55, 0.73, bz - 0.77, 0.22, 1.55, 1.54, '#9c7146', '#75502e', '#885f39', 1, null, 1, 'wood');
        addBox(bx + 1.33, 0.73, bz - 0.77, 0.22, 1.55, 1.54, '#9c7146', '#75502e', '#885f39', 1, null, 1, 'wood');
        // 顶部透明观察框 + 4 组双向黄铜活门
        addBox(bx - 1.55, 2.28, bz - 0.95, 3.10, 0.16, 1.90, 'rgba(185,228,252,0.18)', 'rgba(140,198,232,0.16)', 'rgba(160,214,242,0.16)', 1, 'rgba(210,240,255,0.32)', 2);
        const flapLift = glass2Lab.pumpFlash > 0 ? 0.22 : 0.04;
        [-0.95, 0.65].forEach((fx, idx) => {
          const openA = (glass2Lab.pistonDir > 0 ? idx === 0 : idx === 1) ? flapLift : 0.02;
          addBox(bx + fx, 2.40 + openA, bz - 0.30, 0.36, 0.10, 0.60, '#e3ba68', '#b0863a', '#c99e4e', 1, null, 2, 'brass');
          addBox(bx + fx, 0.76, bz + 0.50, 0.36, 0.10 + (0.24 - openA), 0.24, '#e3ba68', '#b0863a', '#c99e4e', 1, null, 2, 'brass');
        });
        // 往复滑动的 3D 活塞块 + 推拉木杆
        const px = bx + glass2Lab.pistonPos * 0.95;
        addBox(px - 0.22, 0.78, bz - 0.72, 0.44, 1.44, 1.44, '#d9b060', '#a9813a', '#c39a4d', 1, 'rgba(50,34,12,0.38)', 1, 'brass');
        addBox(px - 2.35, 1.38, bz - 0.14, 2.15, 0.24, 0.28, '#9c7146', '#75502e', '#885f39', 1, null, 2, 'wood');
        addBox(px - 2.52, 1.18, bz - 0.48, 0.22, 0.64, 0.96, '#c79658', '#986b36', '#b18046', 1, null, 2, 'wood');
        // 正面半透明玻璃剖面
        addBox(bx - 1.33, 0.73, bz + 0.85, 2.66, 1.55, 0.10, 'rgba(185,228,252,0.12)', 'rgba(140,198,232,0.12)', 'rgba(160,214,242,0.12)', 1, 'rgba(205,238,255,0.28)', 2);
      } else if (glass2Lab.bellowsType === 'single_fail') {
        // 单向皮囊（微弱鼓动）
        const squeeze = 0.8 + 0.2 * Math.sin(ts * 0.008);
        addBox(bx - 1.1, 0.58, bz - 0.75, 2.2, 1.05 * squeeze, 1.5, '#8c6044', '#69442e', '#7b5239', 1, 'rgba(40,22,12,0.35)', 1, 'wood');
      } else {
        // 未装配前空架提示框
        addBox(bx - 1.45, 0.60, bz - 0.85, 2.90, 1.55, 1.70, 'rgba(214,171,98,0.08)', 'rgba(214,171,98,0.08)', 'rgba(214,171,98,0.08)', 1, 'rgba(235,193,114,0.38)', 2);
      }

      // 3. 右侧装置：3D 耐火砖高温窑（中心 x = 1.75, z = -0.2，正面留剖面观测口）
      const kx = 1.75, kz = -0.2;
      // 窑底 + 后/左/右耐火砖壁
      addBox(kx - 1.55, 0.0, kz - 1.55, 3.10, 0.36, 3.10, '#7c858d', '#5c666e', '#6d777f', 1, 'rgba(20,26,32,0.34)', 1, 'stone');
      addBox(kx - 1.55, 0.36, kz - 1.55, 3.10, 3.95, 0.45, '#a6513c', '#7c3929', '#924633', 1, 'rgba(42,18,12,0.32)', 1, 'brick');
      addBox(kx - 1.55, 0.36, kz - 1.10, 0.45, 3.95, 2.65, '#a6513c', '#7c3929', '#924633', 1, 'rgba(42,18,12,0.32)', 1, 'brick');
      addBox(kx + 1.10, 0.36, kz - 1.10, 0.45, 3.95, 2.65, '#a6513c', '#7c3929', '#924633', 1, 'rgba(42,18,12,0.32)', 1, 'brick');
      // 窑顶收口烟囱
      addBox(kx - 1.35, 4.30, kz - 1.35, 2.70, 0.42, 2.70, '#8d4331', '#6b3021', '#7d3a29', 1, 'rgba(42,18,12,0.34)', 2, 'brick');
      // 正面下沿低挡砖（留出大剖面观测窗）
      addBox(kx - 1.10, 0.36, kz + 1.12, 2.20, 0.48, 0.42, '#a6513c', '#7c3929', '#924633', 1, null, 2, 'brick');

      // 窑底随窑温变色的 3D 火焰方块（680℃暗橙红 -> 1000℃金黄 -> 1320℃+蓝白炽焰）
      const flameCount = glass2Lab.temp >= 1300 ? 6 : (glass2Lab.temp >= 1000 ? 5 : 3);
      for (let i = 0; i < flameCount; i++) {
        const fh = (0.45 + tNorm * 0.95) * (0.8 + 0.25 * Math.sin(ts * 0.022 + i * 2.3));
        const fx = kx - 0.78 + (i / Math.max(1, flameCount - 1)) * 1.56;
        const fz = kz + 0.2 * Math.sin(ts * 0.015 + i);
        let fTop = '#e0662b', fSide = '#b8421a';
        if (glass2Lab.temp >= 1300) {
          fTop = '#e6fbff'; fSide = '#7bd9ff';
        } else if (glass2Lab.temp >= 1000) {
          fTop = '#ffe97d'; fSide = '#f09e2e';
        }
        addBox(fx - 0.18, 0.38, fz - 0.18, 0.36, fh, 0.36, fTop, fSide, fSide, 0.95, null, 1);
      }

      // 窑内耐火坩埚（架于火焰上方 y = 1.45 .. 3.45）
      addBox(kx - 0.92, 1.45, kz - 0.92, 1.84, 1.85, 1.84, '#9f5c3d', '#7a4128', '#8d4f33', 1, 'rgba(46,20,10,0.34)', 1, 'clay');
      // 坩埚内原料 -> 炽热玻璃液（随温度由白砂逐渐转为发亮炽热液态玻璃）
      if (glass2Lab.temp >= 1220) {
        const glowTop = glass2Lab.clarity >= 95 ? '#fff8dc' : '#ffd98a';
        const glowSide = glass2Lab.clarity >= 95 ? '#ffe7a0' : '#f2aa46';
        addBox(kx - 0.74, 2.55, kz - 0.74, 1.48, 0.82, 1.48, glowTop, glowSide, glowSide, 0.96, 'rgba(255,250,220,0.65)', 2);
      } else {
        addBox(kx - 0.74, 2.55, kz - 0.74, 1.48, 0.76, 1.48, '#f5f9fc', '#cfdce6', '#e2ecf3', 0.98, null, 2, 'quartz');
      }

      // 氧气流方块、火星、坩埚气泡
      glass2Lab.airCubes.forEach(a => {
        addBox(a.x - a.s * 0.5, a.y, a.z - a.s * 0.5, a.s, a.s, a.s, '#8ce8ff', '#4cbce6', '#6bd3f5', a.life * 0.9, null, 2);
      });
      glass2Lab.sparks.forEach(sp => {
        addBox(sp.x - sp.s * 0.5, sp.y, sp.z - sp.s * 0.5, sp.s, sp.s, sp.s, sp.c, sp.c, sp.c, sp.life * 0.95, null, 2);
      });
      glass2Lab.bubbles.forEach(b => {
        addBox(b.x - b.s * 0.5, b.y, b.z - b.s * 0.5, b.s, b.s, b.s, '#ffffff', '#d4f2ff', '#eaf8ff', b.life * 0.85, null, 2);
      });

      // 4. 前景 3D 方块主角
      if (typeof addVoxelProtagonist === 'function') {
        const curAct = ts < glass2Lab.heroActUntil
          ? glass2Lab.heroAction
          : (glass2Lab.passed ? 'happy' : 'idle');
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
        if (f.texType && GLASS2_TEX_PALETTES[f.texType]) {
          drawGlass2ProceduralFace(ctx, f.pts, f.texType, f.shade, f.seed);
        } else {
          ctx.beginPath();
          ctx.moveTo(f.pts[0].x, f.pts[0].y); ctx.lineTo(f.pts[1].x, f.pts[1].y);
          ctx.lineTo(f.pts[2].x, f.pts[2].y); ctx.lineTo(f.pts[3].x, f.pts[3].y);
          ctx.closePath();
          ctx.fillStyle = f.col;
          ctx.fill();
        }
        if (f.stroke) {
          ctx.beginPath();
          ctx.moveTo(f.pts[0].x, f.pts[0].y); ctx.lineTo(f.pts[1].x, f.pts[1].y);
          ctx.lineTo(f.pts[2].x, f.pts[2].y); ctx.lineTo(f.pts[3].x, f.pts[3].y);
          ctx.closePath();
          ctx.strokeStyle = f.stroke;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function glass2Loop(ts) {
      if (app.stage !== 'glass' || (typeof glass1Lab !== 'undefined' && glass1Lab.step !== 2)) {
        glass2Lab.rafId = null;
        return;
      }
      const dt = Math.min(0.05, (ts - glass2Lab.lastTs) / 1000);
      glass2Lab.lastTs = ts;

      const lerp = 1 - Math.exp(-7.5 * dt);
      glass2Lab.camYaw += (glass2Lab.targetYaw - glass2Lab.camYaw) * lerp;
      glass2Lab.camPitch += (glass2Lab.targetPitch - glass2Lab.camPitch) * lerp;
      glass2Lab.pistonPos += (glass2Lab.pistonTarget - glass2Lab.pistonPos) * (1 - Math.exp(-12 * dt));
      if (glass2Lab.pumpFlash > 0) glass2Lab.pumpFlash = Math.max(0, glass2Lab.pumpFlash - dt);

      let uiDirty = false;
      if (glass2Lab.bellowsType === 'double' && !glass2Lab.passed) {
        // 缓慢自然散热
        if (glass2Lab.temp > 680) {
          glass2Lab.temp = Math.max(680, glass2Lab.temp - 22 * dt);
          uiDirty = true;
        }
        // >= 1300℃ 进入澄清排泡
        if (glass2Lab.temp >= 1300) {
          glass2Lab.clarity = Math.min(100, glass2Lab.clarity + 26 * dt);
          uiDirty = true;
          if (Math.random() < 0.35 * (1 - glass2Lab.clarity / 110)) {
            glass2Lab.bubbles.push({
              x: 1.75 + (Math.random() - 0.5) * 1.1,
              y: 3.32,
              z: -0.2 + (Math.random() - 0.5) * 1.1,
              vy: 0.9 + Math.random() * 0.5,
              s: 0.14 + Math.random() * 0.06,
              life: 1
            });
          }
          if (glass2Lab.clarity >= 100) {
            finishGlass2Pass();
          }
        }
      }

      glass2Lab.airCubes.forEach(a => { a.x += a.vx * dt; a.y += a.vy * dt; a.life -= 1.4 * dt; });
      glass2Lab.airCubes = glass2Lab.airCubes.filter(a => a.life > 0 && a.x < 2.2);

      glass2Lab.sparks.forEach(sp => { sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= 0.9 * dt; });
      glass2Lab.sparks = glass2Lab.sparks.filter(sp => sp.life > 0 && sp.y < 6.4);

      glass2Lab.bubbles.forEach(b => { b.y += b.vy * dt; b.life -= 0.85 * dt; });
      glass2Lab.bubbles = glass2Lab.bubbles.filter(b => b.life > 0);

      if (uiDirty) renderGlass2Controls();

      drawGlass2Scene(ts);
      glass2Lab.rafId = requestAnimationFrame(glass2Loop);
    }

    function enterGlass2Lab(reset = false) {
      bindGlass2Events();
      if (reset || glass2Lab.passed) {
        initGlass2Lab();
      } else {
        renderGlass2Controls();
      }
      resizeGlass2Canvas();
      if (!glass2Lab.rafId) {
        glass2Lab.lastTs = performance.now();
        glass2Lab.rafId = requestAnimationFrame(glass2Loop);
      }
    }
