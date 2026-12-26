    /* -------------------------------------------------------------------------
       10.7 DAY 04 · 3D 像素方块基准尺与双动风箱高温窑引擎 (#stage-bellows)
    ------------------------------------------------------------------------- */
    const belCanvas = document.getElementById('bellows-canvas');
    const belCtx = belCanvas.getContext('2d');
    const belLab = {
      step: 1,              // 1: 秒摆定基准尺, 2: 装双动风箱, 3: 节奏鼓风破 1300℃
      pendLen: 60,          // cm (目标 95~104 cm -> 半周期 0.98~1.02s)
      pendAngle: 0,
      bellowsBuilt: false,
      pistonPos: 0,         // -1 ~ +1
      pistonDir: 1,
      pistonVel: 0,
      temp: 680,            // ℃ (目标 >= 1320℃)
      ended: false,
      failedType: null,
      overviewMode: false,
      heroX: -11,
      camYaw: -0.50,
      camPitch: 0.42,
      targetYaw: -0.50,
      targetPitch: 0.42,
      camX: -11,
      camY: 3.9,
      camZoom: 1.16,
      dragging: false,
      dragLastX: 0,
      dragLastY: 0,
      airCubes: [],         // 蓝色氧气流方块
      flames: [],           // 窑内 3D 火焰（橙 -> 金 -> 蓝白高温焰）
      sparks: [],           // 窑口飞溅火星方块
      rafId: null,
      lastTs: 0,
      w: 560,
      h: 340
    };

    function calcHalfPeriod(cm) {
      // T/2 = pi * sqrt(L / g)
      return Math.PI * Math.sqrt((cm / 100) / 9.81);
    }

    function initBellowsLab(resetAll = true) {
      if (resetAll) {
        belLab.step = 1;
        belLab.pendLen = 60;
        belLab.bellowsBuilt = false;
        belLab.pistonPos = 0;
        belLab.pistonDir = 1;
        belLab.pistonVel = 0;
        belLab.temp = 680;
        belLab.ended = false;
        belLab.failedType = null;
        belLab.overviewMode = false;
        belLab.heroX = -11;
        belLab.airCubes = [];
        belLab.flames = [];
        belLab.sparks = [];
      }
      const sl = document.getElementById('bel-len-slider');
      if (sl) sl.value = String(belLab.pendLen);
      updateBelCamBtn();
      updateBelUI();
    }

    function updateBelCamBtn() {
      const btn = document.getElementById('btn-bel-cam-mode');
      if (btn) btn.textContent = belLab.overviewMode ? '🔍 聚焦当前工位' : '🌐 全景总览';
    }

    document.getElementById('btn-bel-cam-mode').addEventListener('click', () => {
      belLab.overviewMode = !belLab.overviewMode;
      updateBelCamBtn();
    });

    (function bindBelOrbit() {
      const wrap = belCanvas.parentElement;
      const startDrag = (x, y) => {
        belLab.dragging = true;
        belLab.dragLastX = x;
        belLab.dragLastY = y;
        wrap.style.cursor = 'grabbing';
      };
      const moveDrag = (x, y) => {
        if (!belLab.dragging) return;
        const dx = x - belLab.dragLastX;
        const dy = y - belLab.dragLastY;
        belLab.dragLastX = x;
        belLab.dragLastY = y;
        belLab.targetYaw += dx * 0.009;
        belLab.targetPitch = Math.max(0.22, Math.min(0.76, belLab.targetPitch + dy * 0.006));
      };
      const endDrag = () => {
        belLab.dragging = false;
        wrap.style.cursor = 'grab';
      };
      belCanvas.addEventListener('mousedown', e => startDrag(e.clientX, e.clientY));
      window.addEventListener('mousemove', e => moveDrag(e.clientX, e.clientY));
      window.addEventListener('mouseup', endDrag);
      belCanvas.addEventListener('touchstart', e => {
        if (e.touches.length === 1) startDrag(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      belCanvas.addEventListener('touchmove', e => {
        if (e.touches.length === 1 && belLab.dragging) moveDrag(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      belCanvas.addEventListener('touchend', endDrag);
    })();

    function enterBellowsLab() {
      resizeBelCanvas();
      updateBelUI();
      if (!belLab.rafId) {
        belLab.lastTs = performance.now();
        belLab.rafId = requestAnimationFrame(belLoop);
      }
    }

    function resizeBelCanvas() {
      if (!belCanvas) return;
      const wrap = belCanvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      belLab.w = rect.width;
      belLab.h = rect.height;
      belCanvas.width = Math.round(rect.width * dpr);
      belCanvas.height = Math.round(rect.height * dpr);
      belCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', () => {
      if (app.stage === 6) resizeBelCanvas();
    });

    function setBelFeedback(type, head, text, actionsHtml = '') {
      const fb = document.getElementById('bel-feedback');
      if (!fb) return;
      fb.classList.remove('hidden', 'is-pass', 'is-fail');
      fb.classList.add(type === 'pass' ? 'is-pass' : 'is-fail');
      fb.innerHTML = `
        <div class="result-head">${head}</div>
        <div class="result-text">${text}</div>
        ${actionsHtml ? `<div class="result-actions">${actionsHtml}</div>` : ''}
      `;
    }

    function hideBelFeedback() {
      const fb = document.getElementById('bel-feedback');
      if (fb) fb.classList.add('hidden');
    }

    function updateBelUI() {
      document.querySelectorAll('#bellows-steps .lab-step').forEach(el => {
        const st = Number(el.dataset.bstep);
        el.classList.toggle('is-now', st === belLab.step);
        el.classList.toggle('is-done', st < belLab.step || (belLab.ended && !belLab.failedType));
      });

      document.getElementById('bel-ctrl-1').classList.toggle('hidden', belLab.step !== 1);
      document.getElementById('bel-ctrl-2').classList.toggle('hidden', belLab.step !== 2);
      document.getElementById('bel-ctrl-3').classList.toggle('hidden', belLab.step !== 3);

      const hp = calcHalfPeriod(belLab.pendLen);
      const isGoodLen = belLab.pendLen >= 94 && belLab.pendLen <= 105;
      document.getElementById('bel-val-period').textContent = `${hp.toFixed(2)} s`;
      const pBar = document.getElementById('bel-bar-period');
      pBar.style.width = `${Math.min(100, Math.round((hp / 1.3) * 100))}%`;
      pBar.style.background = isGoodLen ? '#60b393' : '#6ca8de';

      document.getElementById('bel-len-label').textContent = `${belLab.pendLen} cm`;

      const airVal = document.getElementById('bel-val-air');
      const airBar = document.getElementById('bel-bar-air');
      if (!belLab.bellowsBuilt) {
        airVal.textContent = '未装配';
        airBar.style.width = '10%';
        airBar.style.background = '#5d7389';
      } else {
        const speedPct = Math.min(100, Math.max(25, Math.round(Math.abs(belLab.pistonVel) * 32 + 25)));
        airVal.textContent = belLab.step === 3 ? '双动连续' : '已就绪';
        airBar.style.width = `${speedPct}%`;
        airBar.style.background = '#60b393';
      }

      const t = Math.round(belLab.temp);
      document.getElementById('bel-val-temp').textContent = `${t} ℃`;
      const tBar = document.getElementById('bel-bar-temp');
      tBar.style.width = `${Math.min(100, Math.max(12, Math.round(((t - 500) / 950) * 100)))}%`;
      tBar.style.background = t >= 1300 ? '#78d8ff' : (t >= 1000 ? '#f0b84c' : '#df9f4c');

      const tag = document.getElementById('bel-canvas-tag');
      const hint = document.getElementById('bel-canvas-hint');
      const swingsPerMin = Math.round(60 / hp);
      if (belLab.step === 1) {
        tag.textContent = 'STATION 01 // 3D 秒摆与 1 分钟水漏校时台';
        hint.textContent = isGoodLen
          ? `✓ 1 分钟水漏流完刚好摆 ${swingsPerMin} 下（= 1.00秒/次 · 1 米）！点击刻录基准尺`
          : `对照右侧 Day 01 标定的 1 分钟水漏：当前摆 ${swingsPerMin} 下/分，调摆长逼近 60 下/分`;
      } else if (belLab.step === 2) {
        tag.textContent = 'STATION 02 // 3D 双动活塞风箱剖面';
        hint.textContent = '按 1 米基准尺切好木板：安装密封活塞 + 4 组双向活门';
      } else {
        tag.textContent = 'STATION 03 // 3D 耐火高温窑鼓风台';
        hint.textContent = belLab.ended
          ? '✓ 窑温突破 1320℃ 蓝白炽焰！已具备烧玻璃与炼铁的高温门槛'
          : '连续点击下方「推拉风箱鼓风」，把窑温从 680℃ 轰破 1300℃！';
      }
    }

    // Step 1 事件
    document.getElementById('bel-len-slider').addEventListener('input', e => {
      belLab.pendLen = Number(e.target.value);
      hideBelFeedback();
      belLab.failedType = null;
      updateBelUI();
    });

    document.getElementById('btn-bel-lock-ruler').addEventListener('click', e => {
      const hp = calcHalfPeriod(belLab.pendLen);
      if (belLab.pendLen < 94 || belLab.pendLen > 105) {
        belLab.failedType = 'ruler';
        emitParticles(e.currentTarget, 'smoke', 14);
        kickGears(-10);
        setBelFeedback(
          'fail',
          `⚠ 基准尺误差过大（当前半周期 ${hp.toFixed(2)} 秒）`,
          belLab.pendLen < 94
            ? '摆绳太短、摆得太快了！把摆长往 99 cm 左右调长，让单程刚好 1.00 秒。'
            : '摆绳太长、摆得太慢了！把摆长往 99 cm 左右调短，让单程刚好 1.00 秒。'
        );
        return;
      }
      hideBelFeedback();
      belLab.failedType = null;
      belLab.step = 2;
      app.unlocked.add('P1');
      saveGame();
      updateStepper();
      emitParticles(e.currentTarget, 'steam', 16);
      kickGears(14);
      updateBelUI();
    });

    document.getElementById('btn-bel-eyeball').addEventListener('click', e => {
      belLab.failedType = 'eyeball';
      emitParticles(e.currentTarget, 'smoke', 18);
      kickGears(-12);
      setBelFeedback(
        'fail',
        '💥 翻车：公差爆炸，风箱漏成筛子！',
        '用手掌比划切出来的活塞比风箱内壁小了 2 厘米，一推全是漏风！现代工程第一步就是统一度量衡——用秒摆定出 1 米基准尺再下料。',
        `<button type="button" class="ghost-btn" onclick="openPrinciple('bellows')">📖 查看秒摆定尺原理</button>`
      );
    });

    // Step 2 事件
    document.getElementById('btn-bel-build-single').addEventListener('click', e => {
      belLab.failedType = 'single';
      emitParticles(e.currentTarget, 'smoke', 18);
      kickGears(-12);
      setBelFeedback(
        'fail',
        '💥 翻车：单向皮囊间歇断风，窑温卡死 780℃！',
        '单向皮囊每次拉回吸气时炉膛就断氧降温，烧断手臂也冲不破 1000℃。换上带双向活门的双动活塞风箱，推拉双向都在连续送风！',
        `<button type="button" class="ghost-btn" onclick="openPrinciple('bellows')">📖 查看双动活门原理</button>`
      );
    });

    document.getElementById('btn-bel-build-double').addEventListener('click', e => {
      hideBelFeedback();
      belLab.failedType = null;
      belLab.bellowsBuilt = true;
      belLab.step = 3;
      belLab.temp = 680;
      belLab.ended = false;
      emitParticles(e.currentTarget, 'steam', 18);
      kickGears(16);
      updateBelUI();
    });

    // Step 3 连续鼓风冲温
    document.getElementById('btn-bel-pump').addEventListener('click', e => {
      if (belLab.step !== 3 || belLab.ended) return;
      hideBelFeedback();
      belLab.pistonDir *= -1;
      belLab.pistonVel = 3.6 * belLab.pistonDir;
      belLab.temp = Math.min(1380, belLab.temp + 92);
      kickGears(14);

      // 喷出一串天蓝 3D 氧气流方块沿风管直冲窑膛
      for (let i = 0; i < 6; i++) {
        belLab.airCubes.push({
          x: 2.2 - i * 0.55,
          y: 1.45 + (Math.random() - 0.5) * 0.3,
          z: (Math.random() - 0.5) * 0.4,
          vx: 11.5
        });
      }
      // 窑顶火星飞溅
      for (let i = 0; i < 5; i++) {
        belLab.sparks.push({
          x: 11 + (Math.random() - 0.5) * 1.8,
          y: 7.1,
          z: (Math.random() - 0.5) * 1.8,
          vx: (Math.random() - 0.5) * 2.2,
          vy: 2.6 + Math.random() * 2.2,
          life: 1
        });
      }

      if (belLab.temp >= 1320) {
        belLab.ended = true;
        app.stage6Passed = true;
        app.unlocked.add('P1');
        app.unlocked.add('P2');
        if (app.maxStageReached < 7) app.maxStageReached = 7;
        saveGame();
        updateStepper();
        emitParticles(e.currentTarget, 'steam', 26);
        kickGears(24);
        setBelFeedback(
          'pass',
          '✓ 轰破 1320℃ 蓝白炽焰！（物理节点 P1 / P2 已点亮）',
          '秒摆基准尺 + 双动活塞风箱让你真正跨过了古代柴火的温度天花板！物理、化学、药学三轨开局全部打通，接下来终于有资格真正烧制透明玻璃与蒸馏器（C3）！',
          `
            <button type="button" class="ghost-btn" onclick="openPrinciple('bellows')">📖 查看高温鼓风原理</button>
            <button type="button" class="cta-btn" style="padding:10px 22px; font-size:13.5px;" onclick="goToStage(7)">查看全部通关徽章与三轨科技树 →</button>
          `
        );
      }
      updateBelUI();
    });

    function belLoop(ts) {
      if (app.stage !== 6) {
        belLab.rafId = null;
        return;
      }
      const dt = Math.min(0.05, (ts - belLab.lastTs) / 1000);
      belLab.lastTs = ts;

      const goalX = belLab.overviewMode ? 0 : (belLab.step === 1 ? -11 : (belLab.step === 2 ? 0 : 11));
      const heroGoalX = belLab.step === 1 ? -11 : (belLab.step === 2 ? 0 : 11);
      const goalZoom = belLab.overviewMode ? 0.68 : 1.16;
      const lerp = 1 - Math.exp(-6.0 * dt);
      belLab.camX += (goalX - belLab.camX) * lerp;
      belLab.heroX += (heroGoalX - belLab.heroX) * (1 - Math.exp(-5.0 * dt));
      belLab.camZoom += (goalZoom - belLab.camZoom) * lerp;
      belLab.camYaw += (belLab.targetYaw - belLab.camYaw) * lerp;
      belLab.camPitch += (belLab.targetPitch - belLab.camPitch) * lerp;

      // 单摆真实物理周期摆动
      const omega = Math.sqrt(9.81 / (belLab.pendLen / 100));
      belLab.pendAngle = Math.sin((ts / 1000) * omega) * 0.42;

      // 活塞惯性滑动与窑温缓慢自然散热
      belLab.pistonPos = Math.max(-1.15, Math.min(1.15, belLab.pistonPos + belLab.pistonVel * dt));
      belLab.pistonVel *= Math.exp(-4.5 * dt);
      if (belLab.step === 3 && !belLab.ended && belLab.temp > 680) {
        belLab.temp = Math.max(680, belLab.temp - 36 * dt);
        updateBelUI();
      }

      // 氧气流方块推进
      belLab.airCubes.forEach(a => { a.x += a.vx * dt; });
      belLab.airCubes = belLab.airCubes.filter(a => a.x < 9.2);

      // 窑内 3D 火焰随温度从暗橙 -> 金黄 -> 蓝白炽焰
      if (Math.random() < (belLab.temp > 1050 ? 0.85 : 0.45)) {
        belLab.flames.push({
          x: 11 + (Math.random() - 0.5) * 2.2,
          y: 1.0,
          z: (Math.random() - 0.5) * 2.0,
          vy: 2.2 + ((belLab.temp - 650) / 700) * 3.4,
          s: 0.48 + Math.random() * 0.35,
          life: 1
        });
      }
      belLab.flames.forEach(f => { f.y += f.vy * dt; f.life -= 1.6 * dt; });
      belLab.flames = belLab.flames.filter(f => f.life > 0.05 && f.y < 6.4);

      belLab.sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy -= 4.2 * dt; s.life -= 1.1 * dt; });
      belLab.sparks = belLab.sparks.filter(s => s.life > 0.04);

      drawBelVoxelScene(ts);
      belLab.rafId = requestAnimationFrame(belLoop);
    }

    function drawBelVoxelScene(ts) {
      const w = belLab.w;
      const h = belLab.h;
      belCtx.clearRect(0, 0, w, h);

      const bgGrad = belCtx.createRadialGradient(w * 0.5, h * 0.32, 18, w * 0.5, h * 0.55, Math.max(w, h) * 0.72);
      bgGrad.addColorStop(0, '#182436');
      bgGrad.addColorStop(1, '#080e18');
      belCtx.fillStyle = bgGrad;
      belCtx.fillRect(0, 0, w, h);

      belCtx.strokeStyle = 'rgba(108, 168, 222, 0.075)';
      belCtx.lineWidth = 1;
      for (let gx = 20; gx < w; gx += 28) {
        belCtx.beginPath(); belCtx.moveTo(gx + 0.5, 0); belCtx.lineTo(gx + 0.5, h); belCtx.stroke();
      }
      for (let gy = 20; gy < h; gy += 28) {
        belCtx.beginPath(); belCtx.moveTo(0, gy + 0.5); belCtx.lineTo(w, gy + 0.5); belCtx.stroke();
      }

      const cosY = Math.cos(belLab.camYaw);
      const sinY = Math.sin(belLab.camYaw);
      const cosP = Math.cos(belLab.camPitch);
      const sinP = Math.sin(belLab.camPitch);
      const scale = Math.min(w, h) * 0.060 * belLab.camZoom;
      const ox = w * 0.5;
      const oy = h * 0.60;

      const proj = (wx, wy, wz) => {
        const dx = wx - belLab.camX;
        const dy = wy - belLab.camY;
        const dz = wz;
        const rx = dx * cosY - dz * sinY;
        const rz1 = dx * sinY + dz * cosY;
        const ry = dy * cosP - rz1 * sinP;
        const rz = dy * sinP + rz1 * cosP;
        return { sx: ox + rx * scale, sy: oy - ry * scale, depth: rz };
      };

      const layers = [[], [], []];
      const addBox = (x, y, z, bw, bh, bd, topC, frontC, sideC, alpha = 1, edge = null, layer = 1) => {
        const c = proj(x + bw * 0.5, y + bh * 0.5, z + bd * 0.5);
        layers[layer].push({ x, y, z, bw, bh, bd, topC, frontC, sideC, backC: sideC, alpha, edge, depth: c.depth });
      };

      // LAYER 0: 锻造工坊石砖草地岛屿
      addBox(-17.5, -1.15, -5.2, 35, 0.95, 10.4, '#3a5d48', '#2b4737', '#1f3629', 1, 'rgba(8,16,24,0.38)', 0);
      addBox(-17.5, -2.35, -5.2, 35, 1.2, 10.4, '#2a3645', '#202a36', '#171f29', 1, 'rgba(8,14,22,0.35)', 0);
      addBox(-14.2, -0.2, -3.5, 6.4, 0.35, 7.0, '#4f6073', '#394757', '#2b3642', 1, 'rgba(10,18,28,0.42)', 0);
      addBox(-3.4, -0.2, -3.5, 6.8, 0.35, 7.0, '#4f6073', '#394757', '#2b3642', 1, 'rgba(10,18,28,0.42)', 0);
      addBox(7.6, -0.2, -3.5, 6.8, 0.35, 7.0, '#4f6073', '#394757', '#2b3642', 1, 'rgba(10,18,28,0.42)', 0);

      // ================= STATION 1 (x = -11): 3D 秒摆基准台 =================
      const s1x = -11;
      // 木质门框支架
      addBox(s1x - 2.3, 0.15, -0.35, 0.5, 7.2, 0.7, '#8c6540', '#6e4e30', '#523922', 1, 'rgba(10,16,24,0.38)', 1);
      addBox(s1x + 1.8, 0.15, -0.35, 0.5, 7.2, 0.7, '#8c6540', '#6e4e30', '#523922', 1, 'rgba(10,16,24,0.38)', 1);
      addBox(s1x - 2.45, 7.2, -0.45, 4.9, 0.55, 0.9, '#a67b50', '#85603c', '#63462a', 1, 'rgba(10,16,24,0.38)', 1);
      // 摆绳与黄铜摆锤（按实时摆长与周期动态摆动）
      const visLen = 1.8 + ((belLab.pendLen - 45) / 100) * 3.6;
      const bobX = s1x + Math.sin(belLab.pendAngle) * visLen;
      const bobY = 7.2 - Math.cos(belLab.pendAngle) * visLen;
      for (let i = 1; i <= 5; i++) {
        const t = i / 6;
        addBox(s1x + (bobX - s1x) * t - 0.08, 7.2 + (bobY - 7.2) * t - 0.08, -0.08, 0.16, 0.24, 0.16, '#d9e3ed', '#b4c4d4', '#8fa3b8', 1, null, 1);
      }
      const goodLen = belLab.pendLen >= 94 && belLab.pendLen <= 105;
      addBox(bobX - 0.45, bobY - 0.45, -0.45, 0.9, 0.9, 0.9, goodLen ? '#82ebc4' : '#f2d38d', goodLen ? '#58c49e' : '#cfa655', goodLen ? '#3d9978' : '#a37e3a', 1, 'rgba(12,18,24,0.4)', 1);
      // Day 01 标定好的「1 分钟恒压水漏」放在秒摆旁做 60 秒对表基准
      const cwx = s1x + 2.55, cwz = -1.7;
      addBox(cwx - 0.65, 0.15, cwz - 0.65, 1.3, 1.0, 1.3, '#5a6b7a', '#44525e', '#323d47', 1, null, 1);
      addBox(cwx - 0.55, 2.2, cwz - 0.55, 1.1, 1.1, 1.1, '#c9885b', '#a86b42', '#825130', 1, 'rgba(10,16,24,0.35)', 1);
      const cDropY = 2.15 - ((ts * 0.0024) % 1.0) * 0.9;
      addBox(cwx - 0.1, cDropY, cwz - 0.1, 0.2, 0.26, 0.2, '#8be4fa', '#5ec0de', '#409bb8', 0.95, null, 2);
      addBox(cwx - 0.58, 1.15, cwz - 0.58, 1.16, 0.85, 1.16, 'rgba(130,210,245,0.52)', 'rgba(95,175,215,0.5)', 'rgba(68,135,175,0.55)', 0.88, 'rgba(214,171,98,0.75)', 2);

      // ================= STATION 2 (x = 0): 3D 双动活塞风箱剖面 =================
      const s2x = 0;
      // 风箱底部木座 + 输风管道连通到 3 号窑炉
      addBox(s2x - 2.6, 0.15, -1.7, 5.2, 0.75, 3.4, '#8a6440', '#6b4c2f', '#4f3721', 1, 'rgba(10,16,24,0.4)', 1);
      addBox(2.5, 1.15, -0.55, 6.2, 0.8, 1.1, '#758799', '#5a6a7a', '#424f5c', 1, 'rgba(10,16,24,0.4)', 1);
      // 内部滑动活塞与推杆
      const px = s2x + belLab.pistonPos;
      addBox(px - 0.35, 1.0, -1.3, 0.7, 2.6, 2.6, belLab.bellowsBuilt ? '#ebd097' : '#6c7c8c', belLab.bellowsBuilt ? '#c9a055' : '#52606e', '#3d4854', 1, 'rgba(10,16,24,0.4)', 1);
      addBox(px - 2.9, 2.1, -0.22, 2.6, 0.42, 0.44, '#c79f5a', '#a37e40', '#7d5e2d', 1, null, 1);
      // 4 组单向活门指示块（推拉时动态亮起天蓝气流色）
      const activeRight = belLab.pistonVel > 0.2;
      const activeLeft = belLab.pistonVel < -0.2;
      addBox(s2x - 2.1, 3.65, -0.6, 0.9, 0.32, 1.2, activeRight ? '#7ce2ff' : '#58697a', '#41505e', '#2f3b47', 1, null, 1);
      addBox(s2x + 1.2, 3.65, -0.6, 0.9, 0.32, 1.2, activeLeft ? '#7ce2ff' : '#58697a', '#41505e', '#2f3b47', 1, null, 1);
      // 透明剖面木风箱外壳
      addBox(s2x - 2.55, 0.9, -1.65, 5.1, 2.8, 3.3, 'rgba(190,224,248,0.14)', 'rgba(155,195,225,0.14)', 'rgba(115,155,190,0.16)', 0.9, 'rgba(214,171,98,0.75)', 2);
      // 流动的 3D 氧气方块
      belLab.airCubes.forEach(a => {
        addBox(a.x, a.y, a.z, 0.42, 0.42, 0.42, '#9ceeff', '#68d0f2', '#42a8cc', 0.92, null, 2);
      });

      // ================= STATION 3 (x = +11): 3D 耐火高温窑 =================
      const s3x = 11;
      // 耐火砖窑壁（正面留观测剖面口，可直视内部炽焰颜色变化！）
      addBox(s3x - 2.8, 0.15, -2.8, 5.6, 6.2, 1.2, '#755b4e', '#5c463c', '#45332b', 1, 'rgba(10,14,20,0.45)', 1);
      addBox(s3x - 2.8, 0.15, -1.6, 1.2, 6.2, 4.4, '#6e5549', '#544036', '#3d2e26', 1, 'rgba(10,14,20,0.45)', 1);
      addBox(s3x + 1.6, 0.15, -1.6, 1.2, 6.2, 4.4, '#6e5549', '#544036', '#3d2e26', 1, 'rgba(10,14,20,0.45)', 1);
      addBox(s3x - 1.6, 5.2, 1.6, 3.2, 1.15, 1.2, '#755b4e', '#5c463c', '#45332b', 1, 'rgba(10,14,20,0.45)', 1);
      // 窑顶烟囱收口
      addBox(s3x - 2.1, 6.35, -2.1, 4.2, 0.95, 4.2, '#5c473e', '#47362f', '#332621', 1, 'rgba(10,14,20,0.45)', 1);
      // 窑底木炭床（随温度发光）
      const hot = belLab.temp >= 1300;
      const warm = belLab.temp >= 1000;
      addBox(s3x - 1.5, 0.25, -1.4, 3.0, 0.75, 2.8, hot ? '#c7f2ff' : (warm ? '#ffcf6b' : '#d95826'), '#a33c18', '#6b250e', 1, null, 1);
      // 窑内 3D 立体炽焰（680℃ 橙红 -> 1050℃ 金黄 -> 1320℃ 蓝白炽焰！）
      belLab.flames.forEach(f => {
        const fc = hot ? ['#f0fbff', '#9be6ff', '#5ec2eb']
                 : (warm ? ['#fff2a6', '#f7be45', '#db7f23'] : ['#ffbe6b', '#eb742a', '#ba4218']);
        addBox(f.x, f.y, f.z, f.s, f.s * 1.3, f.s, fc[0], fc[1], fc[2], Math.min(1, f.life), null, 1);
      });
      // 窑口飞溅火星
      belLab.sparks.forEach(s => {
        addBox(s.x, s.y, s.z, 0.28, 0.28, 0.28, hot ? '#d4f6ff' : '#ffe385', '#f5a638', '#c95c1e', Math.min(1, s.life), null, 2);
      });

      // 3D 像素方块主角（操作单摆 / 推拉风箱 / 欢呼跳跃）
      const bHeroTarget = belLab.step === 1 ? -11 : (belLab.step === 2 ? 0 : 11);
      const bHeroWalking = Math.abs(belLab.heroX - bHeroTarget) > 0.25;
      const bHeroAct = belLab.ended
        ? 'happy'
        : (belLab.failedType
          ? 'panic'
          : (Math.abs(belLab.pistonVel) > 0.2 ? 'work' : 'idle'));
      addVoxelProtagonist(addBox, belLab.heroX - 3.1, -0.18, 3.6, ts, { walking: bHeroWalking, action: bHeroAct });

      // 6 面屏幕空间背面剔除 + 分层渲染
      const drawFaceIfVisible = (pts, fill, stroke) => {
        const ax = pts[1].sx - pts[0].sx;
        const ay = pts[1].sy - pts[0].sy;
        const bx = pts[2].sx - pts[0].sx;
        const by = pts[2].sy - pts[0].sy;
        if (ax * by - ay * bx >= 0) return;
        belCtx.beginPath();
        belCtx.moveTo(pts[0].sx, pts[0].sy);
        for (let i = 1; i < pts.length; i++) belCtx.lineTo(pts[i].sx, pts[i].sy);
        belCtx.closePath();
        belCtx.fillStyle = fill;
        belCtx.fill();
        belCtx.strokeStyle = stroke || fill;
        belCtx.lineWidth = stroke ? 1.05 : 0.65;
        belCtx.lineJoin = 'round';
        belCtx.stroke();
      };

      layers.forEach(group => {
        group.sort((a, b) => a.depth - b.depth);
        group.forEach(b => {
          const { x, y, z, bw, bh, bd } = b;
          const p000 = proj(x, y, z);
          const p100 = proj(x + bw, y, z);
          const p101 = proj(x + bw, y, z + bd);
          const p001 = proj(x, y, z + bd);
          const p010 = proj(x, y + bh, z);
          const p110 = proj(x + bw, y + bh, z);
          const p111 = proj(x + bw, y + bh, z + bd);
          const p011 = proj(x, y + bh, z + bd);

          belCtx.save();
          belCtx.globalAlpha = b.alpha;
          drawFaceIfVisible([p001, p101, p111, p011], b.frontC, b.edge);
          drawFaceIfVisible([p100, p000, p010, p110], b.backC,  b.edge);
          drawFaceIfVisible([p101, p100, p110, p111], b.sideC,  b.edge);
          drawFaceIfVisible([p000, p001, p011, p010], b.frontC, b.edge);
          drawFaceIfVisible([p011, p111, p110, p010], b.topC,   b.edge);
          drawFaceIfVisible([p000, p100, p101, p001], b.sideC,  b.edge);
          belCtx.restore();
        });
      });

      // 3D 锚点实时数据标签
      const hpNow = calcHalfPeriod(belLab.pendLen).toFixed(2);
      const spmNow = Math.round(60 / calcHalfPeriod(belLab.pendLen));
      const anchor = belLab.step === 1
        ? { x: -11, y: 8.2, z: 0, label: `秒摆 + 1分水漏 · ${spmNow}下/分 (${hpNow}s)`, dot: goodLen ? '#60b393' : '#6ca8de' }
        : (belLab.step === 2
          ? { x: 0, y: 4.8, z: 0, label: `双动活塞风箱 · ${belLab.bellowsBuilt ? '双向活门就绪' : '待装配'}`, dot: belLab.bellowsBuilt ? '#60b393' : '#df9f4c' }
          : { x: 11, y: 7.9, z: 0, label: `耐火高温窑 · ${Math.round(belLab.temp)}℃${belLab.temp >= 1300 ? ' · 蓝白炽焰' : ''}`, dot: belLab.temp >= 1300 ? '#78d8ff' : '#df9f4c' });

      const ap = proj(anchor.x, anchor.y, anchor.z);
      const pillX = Math.max(106, Math.min(w - 106, Math.round(ap.sx)));
      const pillY = Math.max(46, Math.min(h - 56, Math.round(ap.sy - 14)));
      belCtx.save();
      belCtx.strokeStyle = 'rgba(235, 208, 151, 0.6)';
      belCtx.lineWidth = 1.25;
      belCtx.beginPath();
      belCtx.moveTo(ap.sx, ap.sy + 4);
      belCtx.lineTo(pillX, pillY + 11);
      belCtx.stroke();

      belCtx.font = '600 11.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      const tw = belCtx.measureText(anchor.label).width;
      const pw = Math.round(tw + 30);
      const ph = 24;
      belCtx.fillStyle = 'rgba(9, 17, 27, 0.9)';
      belCtx.strokeStyle = 'rgba(108, 168, 222, 0.65)';
      belCtx.lineWidth = 1;
      belCtx.beginPath();
      if (belCtx.roundRect) belCtx.roundRect(pillX - pw / 2, pillY - ph / 2, pw, ph, 12);
      else belCtx.rect(pillX - pw / 2, pillY - ph / 2, pw, ph);
      belCtx.fill();
      belCtx.stroke();

      belCtx.fillStyle = anchor.dot;
      belCtx.beginPath();
      belCtx.arc(pillX - pw / 2 + 12, pillY, 3.6, 0, Math.PI * 2);
      belCtx.fill();

      belCtx.fillStyle = '#eef3f8';
      belCtx.textAlign = 'left';
      belCtx.textBaseline = 'middle';
      belCtx.fillText(anchor.label, pillX - pw / 2 + 20, pillY + 0.5);
      belCtx.restore();
    }

