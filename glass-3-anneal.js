    /* =====================================================================
       第 2 关子关卡 2-3：塑形与阶梯退火（glass-3-anneal.js）
       - 单工位 3D 阶梯退火窑（半透明剖面 + 活动控温风口挡板）+ 3D 像素玻璃烧瓶 + 共享 3D 主角
       - 确定性坐标哈希 MC 程序化像素纹理（耐火砖/黄铜挡板/草地/石基）
       - 控风口阶梯缓冷（600℃ -> 40℃ 释放热应力）+ 急冷吹风炸裂陷阱 + 炸裂透明碎渣粒子
       - 第 2 关三子关（2-1 + 2-2 + 2-3）统一 1~3 星结算、存档、点亮 P2/P3/C3 并回传大地图
       ===================================================================== */

    const glass3Lab = {
      temp: 600,            // 600℃ -> 40℃
      stress: 0,            // 0 -> 100（热应力，满 100 炸裂）
      ventLevel: 0,         // 0: 微开（稳温）, 1: 半开（缓冷）, 2: 全开（急冷）
      shattered: false,
      passed: false,
      earnedStars: 0,
      heatCubes: [],        // 窑内飘动的暖橙热气方块
      shards: [],           // 急冷炸裂飞散的像素玻璃碎渣方块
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

    const GLASS3_VENT_LABELS = ['微开（稳温）', '半开（缓冷）', '全开（急冷）'];

    function initGlass3Lab() {
      glass3Lab.temp = 600;
      glass3Lab.stress = 0;
      glass3Lab.ventLevel = 0;
      glass3Lab.shattered = false;
      glass3Lab.passed = false;
      glass3Lab.earnedStars = 0;
      glass3Lab.heatCubes = [];
      glass3Lab.shards = [];
      glass3Lab.heroAction = 'idle';
      glass3Lab.heroActUntil = 0;
      renderGlass3Controls();
    }

    function resizeGlass3Canvas() {
      const canvas = document.getElementById('glass3-canvas');
      if (!canvas) return;
      const wrap = canvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      glass3Lab.w = rect.width;
      glass3Lab.h = rect.height;
      // CSS 与 JS 双保险锁死画布显示尺寸
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function bindGlass3Events() {
      if (glass3Lab.bound) return;
      const canvas = document.getElementById('glass3-canvas');
      if (!canvas) return;
      glass3Lab.bound = true;

      const startDrag = (x, y) => {
        glass3Lab.dragging = true;
        glass3Lab.dragLastX = x;
        glass3Lab.dragLastY = y;
        canvas.style.cursor = 'grabbing';
      };
      const moveDrag = (x, y) => {
        if (!glass3Lab.dragging) return;
        const dx = x - glass3Lab.dragLastX;
        const dy = y - glass3Lab.dragLastY;
        glass3Lab.dragLastX = x;
        glass3Lab.dragLastY = y;
        glass3Lab.targetYaw += dx * 0.009;
        glass3Lab.targetPitch = Math.max(0.14, Math.min(0.68, glass3Lab.targetPitch + dy * 0.006));
      };
      const endDrag = () => {
        glass3Lab.dragging = false;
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
        if (e.touches.length === 1 && glass3Lab.dragging) {
          e.preventDefault();
          moveDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false });
      canvas.addEventListener('touchend', endDrag);

      window.addEventListener('resize', () => {
        if (app.stage === 'glass' && typeof glass1Lab !== 'undefined' && glass1Lab.step === 3) {
          resizeGlass3Canvas();
        }
      });

      const btnUp = document.getElementById('btn-glass3-vent-up');
      if (btnUp) btnUp.addEventListener('click', () => adjustGlass3Vent(1));

      const btnDown = document.getElementById('btn-glass3-vent-down');
      if (btnDown) btnDown.addEventListener('click', () => adjustGlass3Vent(-1));

      const btnTrap = document.getElementById('btn-glass3-trap');
      if (btnTrap) btnTrap.addEventListener('click', () => triggerGlass3Shatter(true));
    }

    function adjustGlass3Vent(delta) {
      if (glass3Lab.passed || glass3Lab.shattered) return;
      if (typeof hideGlassFeedback === 'function') hideGlassFeedback();
      glass3Lab.ventLevel = Math.max(0, Math.min(2, glass3Lab.ventLevel + delta));
      glass3Lab.heroAction = 'work';
      glass3Lab.heroActUntil = performance.now() + 700;
      if (typeof kickGears === 'function') kickGears(delta > 0 ? 5 : -4);
      renderGlass3Controls();
    }

    function resetGlass3FromShatter() {
      if (typeof hideGlassFeedback === 'function') hideGlassFeedback();
      initGlass3Lab();
    }

    function triggerGlass3Shatter(fromTrap = false) {
      if (glass3Lab.shattered || glass3Lab.passed) return;
      glass3Lab.shattered = true;
      glass3Lab.stress = 100;
      glass3Lab.heroAction = 'panic';
      glass3Lab.heroActUntil = performance.now() + 4000;
      if (typeof recordGlassMistake === 'function') recordGlassMistake();

      // 3D 烧瓶「啪」一声炸裂成 28 块飞散的透明像素碎渣
      for (let i = 0; i < 28; i++) {
        const ang = (i / 28) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 2.0 + Math.random() * 2.8;
        glass3Lab.shards.push({
          x: -0.4 + (Math.random() - 0.5) * 0.9,
          y: 1.5 + Math.random() * 1.4,
          z: -0.2 + (Math.random() - 0.5) * 0.9,
          vx: Math.cos(ang) * spd,
          vy: 1.8 + Math.random() * 2.6,
          vz: Math.sin(ang) * spd,
          s: 0.16 + Math.random() * 0.12,
          c: i % 3 === 0 ? '#d8f4ff' : (i % 3 === 1 ? '#9adbf5' : '#ffcf94'),
          life: 1
        });
      }

      const canvas = document.getElementById('glass3-canvas');
      if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'smoke', 24);
      if (typeof kickGears === 'function') kickGears(-16);
      renderGlass3Controls();

      const reason = fromTrap
        ? '急着取出吹冷风导致玻璃内外温差过大，热应力瞬间把它炸成了满地碎渣！必须关在退火窑里阶梯缓冷。'
        : '风口开太大导致降温过急，玻璃内外收缩不均、热应力冲破极限当场炸裂！高温段请先保持微开或间歇半开稳住热应力。';

      if (typeof setGlassFeedback === 'function') {
        setGlassFeedback(
          'fail',
          '💥 翻车：热应力爆表，玻璃烧瓶炸裂了！',
          reason,
          `
            <button type="button" class="ghost-btn" onclick="openPrinciple('glass')">📖 查看退火原理</button>
            <button type="button" class="cta-btn" style="padding:9px 20px; font-size:13px;" onclick="resetGlass3FromShatter()">↺ 重新吹制入窑</button>
          `
        );
      }
    }

    function finishGlass3Victory() {
      glass3Lab.passed = true;
      glass3Lab.temp = 40;
      glass3Lab.stress = 0;
      glass3Lab.heroAction = 'happy';
      glass3Lab.heroActUntil = performance.now() + 6000;

      // 统一计算第 2 关 1~3 星（读取 2-1 + 2-2 + 2-3 累计 app.glassMistakes）
      const mistakes = typeof app !== 'undefined' ? Number(app.glassMistakes || 0) : 0;
      const earnedStars = mistakes === 0 ? 3 : (mistakes === 1 ? 2 : 1);
      const starLabel = earnedStars === 3 ? '完美工艺' : (earnedStars === 2 ? '稳健达标' : '成功通关');
      const starIcons = '★'.repeat(earnedStars) + '☆'.repeat(3 - earnedStars);
      glass3Lab.earnedStars = earnedStars;

      if (typeof app !== 'undefined') {
        app.stageGlassPassed = true;
        if (app.unlocked && typeof app.unlocked.add === 'function') {
          app.unlocked.add('P2');
          app.unlocked.add('P3');
          app.unlocked.add('C3');
        }
        if (!app.mapStars) app.mapStars = { tutorial: 0, salt: 0, ors: 0, glass: 0 };
        app.mapStars.glass = Math.max(app.mapStars.glass || 0, earnedStars);
      }

      if (typeof saveGame === 'function') saveGame();
      if (typeof updateStepper === 'function') updateStepper();

      const canvas = document.getElementById('glass3-canvas');
      if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'steam', 30);
      if (typeof kickGears === 'function') kickGears(24);
      renderGlass3Controls();

      if (typeof setGlassFeedback === 'function') {
        setGlassFeedback(
          'pass',
          `✓ 第 2 关通关 · 透明玻璃烧瓶完好出窑！ <span class="salt3-star-badge">${starIcons} ${starLabel}</span>`,
          `从开局“河沙土窑翻车”到亲手烧出晶莹剔透的化学玻璃烧瓶！本关三步（2-1/2-2/2-3）累计失误 <strong>${mistakes}</strong> 次，获得 <strong>${earnedStars} 颗星</strong>。<br><span style="color:var(--emerald-bright);">✓ 你已跨过古代材料与高温双门槛，正式点亮科技节点 P2 / P3 / C3！</span>`,
          `
            <button type="button" class="cta-btn" style="padding:10px 22px; font-size:13.5px;" onclick="goToStage('map')">🗺 返回大地图 →</button>
            <button type="button" class="ghost-btn" onclick="openTreeModal()">🗺 查看三轨科技树</button>
            <button type="button" class="ghost-btn" onclick="openPrinciple('glass')">📖 查看烧玻璃原理</button>
          `
        );
      }
    }

    function renderGlass3Controls() {
      const statusPill = document.getElementById('glass3-status-pill');
      const hintEl = document.getElementById('glass3-canvas-hint');
      const tempBar = document.getElementById('glass3-temp-bar');
      const tempVal = document.getElementById('glass3-temp-val');
      const stressBar = document.getElementById('glass3-stress-bar');
      const stressVal = document.getElementById('glass3-stress-val');
      const ventPill = document.getElementById('glass3-vent-pill');
      const btnUp = document.getElementById('btn-glass3-vent-up');
      const btnDown = document.getElementById('btn-glass3-vent-down');
      const btnTrap = document.getElementById('btn-glass3-trap');

      const tInt = Math.round(glass3Lab.temp);
      const sInt = Math.round(glass3Lab.stress);

      if (statusPill) {
        if (glass3Lab.passed) {
          statusPill.textContent = '✓ 退火完成 · 晶莹烧瓶出窑';
        } else if (glass3Lab.shattered) {
          statusPill.textContent = '💥 热应力炸裂 · 请重新吹制';
        } else {
          statusPill.textContent = `玻璃 ${tInt}℃ · 风口：${GLASS3_VENT_LABELS[glass3Lab.ventLevel]}`;
        }
      }

      if (hintEl) {
        if (glass3Lab.passed) {
          hintEl.textContent = '退火应力彻底释放！冰蓝透明玻璃烧瓶完好出窑！';
        } else if (glass3Lab.shattered) {
          hintEl.textContent = '烧瓶已炸裂成碎渣，点击下方「重新吹制入窑」再来一次';
        } else if (sInt >= 68) {
          hintEl.textContent = '⚠ 热应力警戒！立刻点「关小风口」让内外温差平衡下来';
        } else if (tInt <= 320 && glass3Lab.ventLevel === 0) {
          hintEl.textContent = '已度过高温敏感段（<320℃），可适当「调大风口」至半开加快缓冷';
        } else {
          hintEl.textContent = '可拖动 360° 旋转视角 · 盯紧热应力条，将烧瓶从 600℃ 平稳降至 40℃';
        }
      }

      const tempPct = Math.max(0, Math.min(100, ((glass3Lab.temp - 40) / (600 - 40)) * 100));
      if (tempBar) {
        tempBar.style.width = `${tempPct}%`;
        tempBar.style.background = tInt > 360 ? '#e87846' : (tInt > 160 ? '#e3b654' : '#6ed6e8');
      }
      if (tempVal) tempVal.textContent = `${tInt}℃ → 40℃`;

      if (stressBar) {
        stressBar.style.width = `${sInt}%`;
        stressBar.style.background = sInt >= 70 ? '#df584b' : (sInt >= 42 ? '#e3ad42' : '#58bd92');
      }
      if (stressVal) {
        stressVal.textContent = sInt >= 70 ? `${sInt}% 急冷警戒!` : (sInt >= 42 ? `${sInt}% 偏高` : `${sInt}% 安全缓冷`);
      }

      if (ventPill) {
        ventPill.innerHTML = `风口档位：<strong>${GLASS3_VENT_LABELS[glass3Lab.ventLevel]}</strong>`;
      }

      if (btnUp) btnUp.disabled = glass3Lab.passed || glass3Lab.shattered || glass3Lab.ventLevel >= 2;
      if (btnDown) btnDown.disabled = glass3Lab.passed || glass3Lab.shattered || glass3Lab.ventLevel <= 0;
      if (btnTrap) btnTrap.disabled = glass3Lab.passed || glass3Lab.shattered;
    }

    // ---------- 确定性坐标哈希 MC 程序化像素纹理 ----------
    function glass3Hash(u, v, seed) {
      let n = Math.imul(u * 374761393 + v * 668265263 + seed * 1442695041, 1274126177);
      n = (n ^ (n >>> 13)) * 1274126177;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    }

    const GLASS3_TEX_PALETTES = {
      brick: ['#965645', '#804738', '#a86553', '#6e3c2f'],
      stone: ['#7c858d', '#687179', '#8c959d', '#5a6269'],
      brass: ['#d8ae5e', '#c09446', '#e7c378', '#9f7734'],
      grass: ['#649746', '#56863b', '#75a854', '#4d7a34']
    };

    function drawGlass3ProceduralFace(ctx, pts, texType, shade, seed) {
      const pal = GLASS3_TEX_PALETTES[texType];
      if (!pal) return;
      const grid = texType === 'brick' ? 5 : 4;
      const [p0, p1, p2, p3] = pts;

      const bilerp = (u, v) => {
        const ax = p0.x + (p1.x - p0.x) * u, ay = p0.y + (p1.y - p0.y) * u;
        const bx = p3.x + (p2.x - p3.x) * u, by = p3.y + (p2.y - p3.y) * u;
        return { x: ax + (bx - ax) * v, y: ay + (by - ay) * v };
      };

      for (let iu = 0; iu < grid; iu++) {
        for (let iv = 0; iv < grid; iv++) {
          const h = texType === 'brick'
            ? glass3Hash(Math.floor((iu + (iv % 2)) / 2), iv, seed)
            : glass3Hash(iu, iv, seed);
          const idx = Math.min(pal.length - 1, Math.floor(h * pal.length));
          const u0 = iu / grid, u1 = (iu + 1) / grid, v0 = iv / grid, v1 = (iv + 1) / grid;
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

    function lerpRgb(c1, c2, t) {
      const u = Math.max(0, Math.min(1, t));
      const r = Math.round(c1[0] + (c2[0] - c1[0]) * u);
      const g = Math.round(c1[1] + (c2[1] - c1[1]) * u);
      const b = Math.round(c1[2] + (c2[2] - c1[2]) * u);
      return `rgb(${r},${g},${b})`;
    }

    // ---------- 3D 阶梯退火窑与透明烧瓶绘制 ----------
    function drawGlass3Scene(ts) {
      const canvas = document.getElementById('glass3-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = glass3Lab.w;
      const h = glass3Lab.h;

      ctx.clearRect(0, 0, w, h);

      const tNorm = Math.max(0, Math.min(1, (glass3Lab.temp - 40) / 560));
      const bg = ctx.createRadialGradient(w * 0.48, h * 0.42, 20, w * 0.5, h * 0.52, Math.max(w, h) * 0.85);
      bg.addColorStop(0, tNorm > 0.5 ? '#2e2d3b' : '#1b3d52');
      bg.addColorStop(0.58, '#132539');
      bg.addColorStop(1, '#0b1420');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(108,168,222,0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 28) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
      for (let gy = 0; gy < h; gy += 28) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

      const cosY = Math.cos(glass3Lab.camYaw), sinY = Math.sin(glass3Lab.camYaw);
      const cosP = Math.cos(glass3Lab.camPitch), sinP = Math.sin(glass3Lab.camPitch);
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

      // 2. 中央 3D 阶梯退火窑（中心 x = -0.4, z = -0.2）
      const ax = -0.4, az = -0.2;
      // 石砌退火窑底座 + 耐火后/左/右壁
      addBox(ax - 2.2, 0.0, az - 1.8, 4.4, 0.65, 3.6, '#7c858d', '#5c666e', '#6d777f', 1, 'rgba(20,26,32,0.34)', 1, 'stone');
      addBox(ax - 2.2, 0.65, az - 1.8, 4.4, 3.65, 0.42, '#965645', '#6e3c2f', '#82493a', 1, 'rgba(40,18,14,0.3)', 1, 'brick');
      addBox(ax - 2.2, 0.65, az - 1.38, 0.42, 3.65, 3.18, '#965645', '#6e3c2f', '#82493a', 1, 'rgba(40,18,14,0.3)', 1, 'brick');
      addBox(ax + 1.78, 0.65, az - 1.38, 0.42, 3.65, 3.18, '#965645', '#6e3c2f', '#82493a', 1, 'rgba(40,18,14,0.3)', 1, 'brick');
      // 窑顶框 + 活动黄铜风口挡板（随 ventLevel 0/1/2 打开）
      addBox(ax - 2.2, 4.30, az - 1.8, 1.35, 0.34, 3.6, '#874c3d', '#643529', '#754133', 1, null, 2, 'brick');
      addBox(ax + 0.85, 4.30, az - 1.8, 1.35, 0.34, 3.6, '#874c3d', '#643529', '#754133', 1, null, 2, 'brick');
      // 活动风口挡板：微开贴合，半开上抬半格，全开大开
      const damperLift = glass3Lab.ventLevel === 2 ? 0.85 : (glass3Lab.ventLevel === 1 ? 0.38 : 0.06);
      const damperShift = glass3Lab.ventLevel === 2 ? 0.65 : (glass3Lab.ventLevel === 1 ? 0.25 : 0.0);
      addBox(ax - 0.85 + damperShift, 4.42 + damperLift, az - 1.2, 1.70, 0.18, 2.4, '#e0b765', '#aa8138', '#c69c4c', 1, 'rgba(54,36,12,0.4)', 2, 'brass');
      // 侧面副风口挡板
      addBox(ax - 2.38, 2.2 + damperLift * 0.7, az - 0.55, 0.18, 0.95, 1.10, '#e0b765', '#aa8138', '#c69c4c', 1, null, 2, 'brass');

      // 中央托盘
      addBox(ax - 1.15, 0.65, az - 1.05, 2.30, 0.22, 2.10, '#727c84', '#565f66', '#646d75', 1, null, 1, 'stone');

      // 3. 中央 3D 像素玻璃烧瓶（通红 600℃ -> 暖琥珀 -> 冰蓝晶莹透明 40℃）
      if (!glass3Lab.shattered) {
        const cHotTop = [255, 118, 72], cCoolTop = [176, 240, 255];
        const cHotSide = [232, 82, 46], cCoolSide = [124, 214, 244];
        const fTop = lerpRgb(cCoolTop, cHotTop, tNorm);
        const fSide = lerpRgb(cCoolSide, cHotSide, tNorm);
        const fAlpha = 0.56 + tNorm * 0.36;
        const fStroke = tNorm > 0.35 ? 'rgba(255,210,165,0.62)' : 'rgba(220,250,255,0.82)';

        // 烧瓶圆底主体 + 锥肩 + 长颈 + 瓶口
        addBox(ax - 0.78, 0.88, az - 0.78, 1.56, 1.24, 1.56, fTop, fSide, fSide, fAlpha, fStroke, 1);
        addBox(ax - 0.56, 2.12, az - 0.56, 1.12, 0.42, 1.12, fTop, fSide, fSide, fAlpha, fStroke, 1);
        addBox(ax - 0.28, 2.54, az - 0.28, 0.56, 0.96, 0.56, fTop, fSide, fSide, fAlpha, fStroke, 1);
        addBox(ax - 0.38, 3.50, az - 0.38, 0.76, 0.16, 0.76, fTop, fSide, fSide, Math.min(1, fAlpha + 0.14), fStroke, 2);
      }

      // 窑内飘动热气方块 & 炸裂透明像素碎渣
      glass3Lab.heatCubes.forEach(hc => {
        addBox(hc.x - hc.s * 0.5, hc.y, hc.z - hc.s * 0.5, hc.s, hc.s, hc.s, hc.c, hc.c, hc.c, hc.life * 0.52, null, 2);
      });
      glass3Lab.shards.forEach(sh => {
        addBox(sh.x - sh.s * 0.5, sh.y, sh.z - sh.s * 0.5, sh.s, sh.s, sh.s, sh.c, '#8fd4f0', sh.c, Math.max(0.2, sh.life * 0.92), 'rgba(230,250,255,0.7)', 2);
      });

      // 正面半透明观察玻璃门（layer 2）
      addBox(ax - 1.78, 0.65, az + 1.72, 3.56, 3.65, 0.08, 'rgba(195,235,255,0.10)', 'rgba(165,215,244,0.10)', 'rgba(180,226,250,0.10)', 1, 'rgba(215,242,255,0.26)', 2);

      // 4. 前景 3D 方块主角
      if (typeof addVoxelProtagonist === 'function') {
        const curAct = ts < glass3Lab.heroActUntil
          ? glass3Lab.heroAction
          : (glass3Lab.passed ? 'happy' : (glass3Lab.shattered ? 'panic' : 'idle'));
        const addHeroBox = (x, y, z, bw, bh, bd, cTop, cLeft, cRight, alpha = 1, stroke = null, layer = 1) =>
          addBox(x, y, z, bw, bh, bd, cTop, cLeft, cRight, alpha, stroke, layer, null, true);
        addVoxelProtagonist(addHeroBox, 4.15, 0.0, 1.15, ts, { walking: false, action: curAct });
      }

      // 3 层画家算法绘制
      faces.sort((a, b) => (a.layer - b.layer) || (a.depth - b.depth));
      for (let i = 0; i < faces.length; i++) {
        const f = faces[i];
        ctx.save();
        ctx.globalAlpha = f.alpha;
        if (f.texType && GLASS3_TEX_PALETTES[f.texType]) {
          drawGlass3ProceduralFace(ctx, f.pts, f.texType, f.shade, f.seed);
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

    function glass3Loop(ts) {
      if (app.stage !== 'glass' || (typeof glass1Lab !== 'undefined' && glass1Lab.step !== 3)) {
        glass3Lab.rafId = null;
        return;
      }
      const dt = Math.min(0.05, (ts - glass3Lab.lastTs) / 1000);
      glass3Lab.lastTs = ts;

      const lerp = 1 - Math.exp(-7.5 * dt);
      glass3Lab.camYaw += (glass3Lab.targetYaw - glass3Lab.camYaw) * lerp;
      glass3Lab.camPitch += (glass3Lab.targetPitch - glass3Lab.camPitch) * lerp;

      // 阶梯退火物理模拟（600℃ -> 40℃，全程约 14~18 秒）
      if (!glass3Lab.passed && !glass3Lab.shattered) {
        const highZone = glass3Lab.temp > 320;
        let coolRate = 16;
        let stressDelta = -18;

        if (highZone) {
          // 600℃ ~ 320℃ 高温退火敏感段
          if (glass3Lab.ventLevel === 0) { coolRate = 22; stressDelta = -22; }
          else if (glass3Lab.ventLevel === 1) { coolRate = 40; stressDelta = 8; }
          else { coolRate = 62; stressDelta = 20; }
        } else {
          // 320℃ ~ 40℃ 稳定缓冷段
          if (glass3Lab.ventLevel === 0) { coolRate = 18; stressDelta = -26; }
          else if (glass3Lab.ventLevel === 1) { coolRate = 42; stressDelta = -14; }
          else { coolRate = 64; stressDelta = 10; }
        }

        glass3Lab.temp = Math.max(40, glass3Lab.temp - coolRate * dt);
        glass3Lab.stress = Math.max(0, Math.min(100, glass3Lab.stress + stressDelta * dt));

        // 暖橙热气方块
        if (glass3Lab.temp > 120 && Math.random() < 0.25) {
          glass3Lab.heatCubes.push({
            x: -0.4 + (Math.random() - 0.5) * 2.2,
            y: 1.4 + Math.random() * 1.6,
            z: -0.2 + (Math.random() - 0.5) * 1.8,
            vy: 0.9 + glass3Lab.ventLevel * 0.55,
            s: 0.18 + Math.random() * 0.08,
            c: glass3Lab.temp > 320 ? '#ff9d5c' : '#a6dff2',
            life: 1
          });
        }

        if (glass3Lab.stress >= 100) {
          triggerGlass3Shatter(false);
        } else if (glass3Lab.temp <= 40) {
          finishGlass3Victory();
        } else {
          renderGlass3Controls();
        }
      }

      glass3Lab.heatCubes.forEach(hc => { hc.y += hc.vy * dt; hc.life -= 0.55 * dt; });
      glass3Lab.heatCubes = glass3Lab.heatCubes.filter(hc => hc.life > 0 && hc.y < 5.6);

      glass3Lab.shards.forEach(sh => {
        sh.x += sh.vx * dt;
        sh.y = Math.max(0.05, sh.y + sh.vy * dt);
        sh.z += sh.vz * dt;
        sh.vy -= 7.8 * dt;
        if (sh.y <= 0.06) { sh.vx *= 0.82; sh.vz *= 0.82; }
        sh.life -= 0.35 * dt;
      });
      glass3Lab.shards = glass3Lab.shards.filter(sh => sh.life > 0);

      drawGlass3Scene(ts);
      glass3Lab.rafId = requestAnimationFrame(glass3Loop);
    }

    function enterGlass3Lab(reset = false) {
      bindGlass3Events();
      if (reset || glass3Lab.passed || glass3Lab.shattered) {
        initGlass3Lab();
      } else {
        renderGlass3Controls();
      }
      resizeGlass3Canvas();
      if (!glass3Lab.rafId) {
        glass3Lab.lastTs = performance.now();
        glass3Lab.rafId = requestAnimationFrame(glass3Loop);
      }
    }
