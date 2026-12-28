    /* -------------------------------------------------------------------------
       7. 落地抉择页交互（3D方块小人三态 + 轻量远景视差 + 四角悬浮选项 + 局部弹窗）
    ------------------------------------------------------------------------- */
    let currentFailPrinciple = null;

    function setPixelHeroState(state, statusText) {
      const scene = document.getElementById('stage-landing');
      const card = document.getElementById('pixel-stage-card');
      const badge = document.getElementById('pixel-status-badge');
      [scene, card].forEach(el => {
        if (!el) return;
        el.classList.remove('state-idle', 'state-cry', 'state-happy');
        el.classList.add(`state-${state}`);
      });
      if (badge) badge.textContent = statusText;
    }

    function openLandingFailModal(item) {
      currentFailPrinciple = item.principle;
      document.getElementById('lfm-tag').textContent = `SHORT-DRAMA PITFALL // 已收集翻车 ${app.wrongTried.size}/3`;
      document.getElementById('lfm-title').textContent = item.failHead;
      document.getElementById('lfm-body').textContent = item.failText;
      document.getElementById('landing-fail-modal').classList.remove('hidden');
    }

    function closeLandingFailModal() {
      document.getElementById('landing-fail-modal').classList.add('hidden');
      if (!app.stage1Passed || document.getElementById('landing-pass-card').classList.contains('hidden')) {
        setPixelHeroState('idle', '状态：擦干眼泪 · 换个靠谱的方案吧');
      }
    }

    document.getElementById('btn-close-landing-fail').addEventListener('click', closeLandingFailModal);
    document.getElementById('btn-lfm-retry').addEventListener('click', closeLandingFailModal);
    document.getElementById('landing-fail-modal').addEventListener('click', e => {
      if (e.target.id === 'landing-fail-modal') closeLandingFailModal();
    });
    document.getElementById('btn-lfm-principle').addEventListener('click', () => {
      if (currentFailPrinciple) openPrinciple(currentFailPrinciple);
    });

    (function initLandingParallax() {
      const landingEl = document.getElementById('stage-landing');
      if (!landingEl) return;
      let rafPending = false;
      let targetNx = 0;
      let targetNy = 0;

      landingEl.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch' || app.stage !== 1) return;
        const rect = landingEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        targetNx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        targetNy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(() => {
            rafPending = false;
            const tiltY = (-16 + targetNx * 7).toFixed(2);
            const tiltX = (-7 - targetNy * 3.5).toFixed(2);
            const pxBg = (-targetNx * 16).toFixed(1);
            const pyBg = (-targetNy * 8).toFixed(1);
            landingEl.style.setProperty('--tilt-y', `${tiltY}deg`);
            landingEl.style.setProperty('--tilt-x', `${tiltX}deg`);
            landingEl.style.setProperty('--px-bg', `${pxBg}px`);
            landingEl.style.setProperty('--py-bg', `${pyBg}px`);
          });
        }
      });

      landingEl.addEventListener('pointerleave', () => {
        landingEl.style.setProperty('--tilt-y', '-16deg');
        landingEl.style.setProperty('--tilt-x', '-7deg');
        landingEl.style.setProperty('--px-bg', '0px');
        landingEl.style.setProperty('--py-bg', '0px');
      });
    })();

    function renderLandingStage() {
      clearLandingTransitionTimer();
      const grid = document.getElementById('choice-grid');
      const passCard = document.getElementById('landing-pass-card');

      grid.classList.remove('hidden');
      passCard.classList.add('hidden');
      setPixelHeroState('idle', '状态：荒野苏醒 · 茫然待机中…');

      grid.innerHTML = STAGE1_CHOICES.map(c => {
        const triedWrong = app.wrongTried.has(c.id);
        const passedRight = c.isCorrect && app.stage1Passed;
        const badge = passedRight
          ? '✓ 已通关'
          : (triedWrong ? '✕ 已踩坑' : '点击选择');
        const extraCls = triedWrong ? 'is-wrong' : '';

        return `
          <button type="button" class="choice-card ${c.pos || ''} ${extraCls} ${passedRight ? 'is-right' : ''}" data-cid="${c.id}">
            <div class="choice-head">
              <div class="choice-head-left">
                <span class="choice-icon">${c.icon}</span>
                <span class="choice-title">${c.shortTitle || c.title}</span>
              </div>
              <span class="choice-badge">${badge}</span>
            </div>
            <div class="choice-sub">${c.sub}</div>
          </button>
        `;
      }).join('');

      grid.querySelectorAll('.choice-card').forEach(btn => {
        btn.addEventListener('click', e => {
          const item = STAGE1_CHOICES.find(x => x.id === btn.dataset.cid);
          if (!item) return;

          if (item.isCorrect) {
            app.stage1Passed = true;
            if (app.maxStageReached < 2) app.maxStageReached = 2;
            saveGame();
            updateStepper();

            setPixelHeroState('happy', '状态：决策正确！正在展开工业重启大地图！');
            emitParticles(document.getElementById('mc-hero'), 'steam', 22);
            kickGears(18);

            const p5Src = STAGE2_TRANSITION_IMAGE || buildPlaceholderIllustration('p5');
            const TRANSITION_MS = 2800;

            grid.classList.add('hidden');
            passCard.classList.remove('hidden');
            passCard.innerHTML = `
              <div class="result-head" style="color:#7cd4b2;">${item.passHead}</div>
              <div class="result-text">${item.passText} 即将进入<strong>工业重启大地图</strong>，你可以先在新手营地立竿测影拿罗盘，或直接挑战精盐提纯！</div>
              <div class="transition-scene-frame">
                <img class="prologue-img" src="${p5Src}" alt="准备进入工业重启大地图" onerror="handleImgFallback(this, 'p5')" />
                <span class="prologue-vs-divider">NEXT // WORLD MAP · 进入工业重启大地图</span>
              </div>
              <div class="transition-progress-track">
                <div class="transition-progress-fill" id="landing-pass-bar"></div>
              </div>
              <div class="result-actions">
                <button type="button" class="ghost-btn" onclick="openPrinciple('${item.principle}')">📖 查看原理</button>
                <button type="button" class="cta-btn" style="padding:9px 20px; font-size:13px;" onclick="goToStage('map')">🗺 进入工业重启大地图 →</button>
              </div>
            `;

            const bar = document.getElementById('landing-pass-bar');
            if (bar) {
              void bar.offsetWidth;
              bar.style.transition = `width ${TRANSITION_MS}ms linear`;
              bar.style.width = '100%';
            }

            clearLandingTransitionTimer();
            app.landingAutoTimer = setTimeout(() => {
              if (app.stage === 1) goToStage('map');
            }, TRANSITION_MS);
          } else {
            app.wrongTried.add(item.id);
            saveGame();

            setPixelHeroState('cry', '状态：呜哇！短剧套路翻车了…');
            emitParticles(e.currentTarget, 'smoke', 20);
            kickGears(-14);

            btn.classList.add('is-wrong', 'is-shaking');
            const badgeEl = btn.querySelector('.choice-badge');
            if (badgeEl) badgeEl.textContent = '✕ 已踩坑';
            setTimeout(() => btn.classList.remove('is-shaking'), 420);

            setTimeout(() => openLandingFailModal(item), 240);
          }
        });
      });
    }

    /* -------------------------------------------------------------------------
       8. 第 2 关：日间立竿测影
    ------------------------------------------------------------------------- */
    const sh = {
      trueNorth: 0,
      lat: 36,
      dec: 10,
      startH: 9.5,
      elapsed: 0,
      p1: null,
      p2: null,
      showCircle: false,
      userNorth: null,
      dragging: false,
      submitted: false
    };

    const sCanvas = document.getElementById('shadow-canvas');
    const sCtx = sCanvas.getContext('2d');

    function resizeShadowCanvas() {
      const box = sCanvas.parentElement;
      if (!box) return;
      const r = box.getBoundingClientRect();
      if (r.width < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      sCanvas.width = Math.round(r.width * dpr);
      sCanvas.height = Math.round(r.height * dpr);
      sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawShadow();
    }

    function computeShadow(elapsed) {
      const t = sh.startH + elapsed / 60;
      const H = ((t - 12) * 15) * Math.PI / 180;
      const phi = sh.lat * Math.PI / 180;
      const dec = sh.dec * Math.PI / 180;

      const E_sun = -Math.cos(dec) * Math.sin(H);
      const N_sun = Math.sin(dec) * Math.cos(phi) - Math.cos(dec) * Math.sin(phi) * Math.cos(H);
      const U_sun = Math.sin(dec) * Math.sin(phi) + Math.cos(dec) * Math.cos(phi) * Math.cos(H);

      const safeU = Math.max(0.22, U_sun);
      const stickH = 0.28;
      let E_sh = -stickH * (E_sun / safeU);
      let N_sh = -stickH * (N_sun / safeU);
      const dist = Math.hypot(E_sh, N_sh);
      if (dist > 0.76) { E_sh = (E_sh / dist) * 0.76; N_sh = (N_sh / dist) * 0.76; }

      const th = sh.trueNorth * Math.PI / 180;
      const sx = E_sh * Math.cos(th) + N_sh * Math.sin(th);
      const sy = E_sh * Math.sin(th) - N_sh * Math.cos(th);
      const sn = Math.hypot(E_sun, N_sun) || 1;
      const sunX = (E_sun / sn) * Math.cos(th) + (N_sun / sn) * Math.sin(th);
      const sunY = (E_sun / sn) * Math.sin(th) - (N_sun / sn) * Math.cos(th);
      return { x: sx, y: sy, r: Math.hypot(sx, sy), sunX, sunY };
    }

    function initShadowRound() {
      sh.trueNorth = Math.floor(Math.random() * 360);
      sh.lat = 24 + Math.floor(Math.random() * 25);
      sh.dec = -20 + Math.floor(Math.random() * 41);
      sh.startH = 8.8 + Math.random() * 3.0;
      sh.elapsed = 0;
      sh.p1 = null;
      sh.p2 = null;
      sh.showCircle = false;
      sh.userNorth = null;
      sh.submitted = false;

      document.getElementById('shadow-time-slider').value = 0;
      document.getElementById('shadow-time-row').classList.add('hidden');
      document.getElementById('shadow-angle-row').classList.add('hidden');
      document.getElementById('btn-sh-circle').classList.add('hidden');
      document.getElementById('btn-sh-circle').classList.remove('is-active');
      document.getElementById('stage2-feedback').classList.add('hidden');

      updateShadowUI();
      drawShadow();
    }

    function updateShadowUI() {
      const pill = document.getElementById('shadow-step-pill');
      const primary = document.getElementById('btn-sh-primary');
      document.getElementById('shadow-time-label').textContent = `+${sh.elapsed} 分钟`;
      if (sh.userNorth !== null) document.getElementById('shadow-angle-label').textContent = `${Math.round(sh.userNorth)}°`;

      if (!sh.p1) {
        pill.innerHTML = '<strong>第 1 步：</strong>点击影子最末端（或点下方按钮），插下木桩 P1';
        primary.textContent = '📍 插下木桩 P1';
        primary.disabled = false;
        primary.classList.remove('hidden');
      } else if (!sh.p2) {
        pill.innerHTML = '<strong>第 2 步：</strong>拖动太阳滑块推进时间，观察影子移动后插下 P2';
        primary.textContent = '📍 插下木桩 P2';
        primary.disabled = false;
        primary.classList.remove('hidden');
        document.getElementById('shadow-time-row').classList.remove('hidden');
        document.getElementById('btn-sh-circle').classList.remove('hidden');
      } else if (!sh.submitted) {
        pill.innerHTML = '<strong>第 3 步：</strong>影子从西往东移（P1→P2），拖动圆盘指针锁定<strong>正北</strong>';
        primary.textContent = '✓ 锁定正北并审核';
        primary.disabled = false;
        primary.classList.remove('hidden');
        document.getElementById('shadow-time-row').classList.add('hidden');
        document.getElementById('shadow-angle-row').classList.remove('hidden');
      } else {
        pill.innerHTML = '<strong>审核揭晓：</strong>绿色为真实正北，金色为你判定的方向';
        primary.classList.add('hidden');
        document.getElementById('shadow-angle-row').classList.add('hidden');
      }
    }

    // Day 01 立竿测影 3D 投影辅助（与 3D 草地高坡严格一一对应，点击影尖与拖指针零偏差）
    function getShadow3DProj(w, h) {
      const pitch = 0.72; // 舒适斜俯视 3D 视角
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const R3 = 7.4; // 归一化半径 1.0 对应的 3D 世界半径
      const safe = typeof getFull3DSafeBox === 'function'
        ? getFull3DSafeBox(w, h)
        : { safeH: h, safeCy: h * 0.54 };
      const scale = Math.min(Math.min(w, safe.safeH) * 0.048, 34);
      const ox = w * 0.5;
      const oy = safe.safeCy + safe.safeH * 0.04;
      const proj = (wx, wy, wz) => {
        const ry = wy * cosP - wz * sinP;
        const rz = wy * sinP + wz * cosP;
        return { sx: ox + wx * scale, sy: oy - ry * scale, depth: rz };
      };
      return { proj, R3, ox, oy, scale, sinP, cosP };
    }

    function drawShadow() {
      const w = sCanvas.clientWidth, h = sCanvas.clientHeight;
      if (!w || !h) return;
      const { proj, R3, ox, oy, scale, sinP } = getShadow3DProj(w, h);
      const cur = computeShadow(sh.elapsed);
      const ts = performance.now();

      sCtx.clearRect(0, 0, w, h);
      // 天空复古蓝图渐变（随太阳推进微调日照暖光）
      const bg = sCtx.createRadialGradient(w * 0.5, h * 0.22, 16, w * 0.5, h * 0.55, Math.max(w, h) * 0.75);
      bg.addColorStop(0, '#193148');
      bg.addColorStop(1, '#08111c');
      sCtx.fillStyle = bg;
      sCtx.fillRect(0, 0, w, h);

      // 天空像素云与太阳方块
      const sunWx = cur.sunX * R3 * 1.15;
      const sunWz = cur.sunY * R3 * 1.15;
      const sunP = proj(sunWx, 6.2, sunWz);
      const sg = sCtx.createRadialGradient(sunP.sx, sunP.sy, 2, sunP.sx, sunP.sy, 46);
      sg.addColorStop(0, 'rgba(255,226,148,0.82)');
      sg.addColorStop(1, 'rgba(255,226,148,0)');
      sCtx.fillStyle = sg;
      sCtx.beginPath();
      sCtx.arc(sunP.sx, sunP.sy, 46, 0, Math.PI * 2);
      sCtx.fill();

      const layers = [[], [], []];
      const addBox = (x, y, z, bw, bh, bd, topC, frontC, sideC, alpha = 1, edge = null, layer = 1) => {
        const c = proj(x + bw * 0.5, y + bh * 0.5, z + bd * 0.5);
        layers[layer].push({ x, y, z, bw, bh, bd, topC, frontC, sideC, backC: sideC, alpha, edge, depth: c.depth });
      };

      // LAYER 0: MC 像素草地测影高坡岛屿
      addBox(-9.5, -0.9, -9.2, 19.0, 0.9, 18.4, '#3a6949', '#2b4f37', '#1f3b28', 1, 'rgba(8,16,24,0.38)', 0);
      addBox(-9.5, -2.0, -9.2, 19.0, 1.1, 18.4, '#5c4330', '#473324', '#332419', 1, 'rgba(8,14,22,0.35)', 0);
      // 周围几块装饰草方块
      addBox(-8.8, 0.0, -8.5, 1.4, 0.35, 1.4, '#477d56', '#335e40', '#254730', 1, null, 0);
      addBox(-8.4, 0.0, 6.8, 1.6, 0.35, 1.4, '#477d56', '#335e40', '#254730', 1, null, 0);

      // 天空 3D 像素太阳方块
      addBox(sunWx - 0.65, 5.55, sunWz - 0.65, 1.3, 1.3, 1.3, '#fff0b3', '#f5cb6c', '#d6a442', 1, null, 2);

      // LAYER 1: 中心直木棍（圭表）与底座石块
      addBox(-0.55, 0.0, -0.55, 1.1, 0.28, 1.1, '#5d6e7e', '#455361', '#323d47', 1, 'rgba(10,16,24,0.4)', 1);
      addBox(-0.20, 0.28, -0.20, 0.40, 3.6, 0.40, '#cfa468', '#a87d45', '#825e30', 1, 'rgba(12,18,24,0.38)', 1);

      // 3D 方块主角站在木棍左后侧观测日影
      const heroAct = sh.submitted && app.stage2Passed ? 'happy' : 'idle';
      addVoxelProtagonist(addBox, -3.4, 0.0, -2.2, ts, { walking: false, action: heroAct });

      // 右后角：3D 恒压溢流陶罐水漏（正午太阳日 86,400s -> 1分钟 60s 反推装置！）
      const wx0 = 6.4, wz0 = -5.8;
      addBox(wx0 - 1.3, 0.0, wz0 - 1.2, 2.6, 1.3, 2.4, '#5a6b7a', '#44525e', '#323d47', 1, 'rgba(10,16,24,0.38)', 1);
      addBox(wx0 - 0.9, 2.5, wz0 - 0.9, 1.8, 1.5, 1.8, '#c9885b', '#a86b42', '#825130', 1, 'rgba(10,16,24,0.38)', 1);
      addBox(wx0 - 0.72, 3.7, wz0 - 0.72, 1.44, 0.32, 1.44, '#76d0eb', '#56b0cc', '#3f8ea8', 0.9, null, 1);
      // 溢流滴水方块与下方接水刻度罐
      const dropY = 2.4 - ((ts * 0.0022) % 1.0) * 1.1;
      addBox(wx0 - 0.14, dropY, wz0 - 0.14, 0.28, 0.34, 0.28, '#8be4fa', '#5ec0de', '#409bb8', 0.95, null, 2);
      addBox(wx0 - 0.85, 1.3, wz0 - 0.85, 1.7, 0.9, 1.7, 'rgba(140,210,240,0.45)', 'rgba(100,175,215,0.45)', 'rgba(72,135,175,0.5)', 0.85, 'rgba(214,171,98,0.75)', 2);

      // 已插下的 3D 木桩 P1 / P2
      if (sh.p1) {
        addBox(sh.p1.x * R3 - 0.22, 0.0, sh.p1.y * R3 - 0.22, 0.44, 1.25, 0.44, '#f0d396', '#d6ab62', '#a87f3d', 1, 'rgba(12,18,24,0.4)', 1);
      }
      if (sh.p2) {
        addBox(sh.p2.x * R3 - 0.22, 0.0, sh.p2.y * R3 - 0.22, 0.44, 1.25, 0.44, '#f0d396', '#d6ab62', '#a87f3d', 1, 'rgba(12,18,24,0.4)', 1);
      }

      const drawFaceIfVisible = (pts, fill, stroke) => {
        const ax = pts[1].sx - pts[0].sx;
        const ay = pts[1].sy - pts[0].sy;
        const bx = pts[2].sx - pts[0].sx;
        const by = pts[2].sy - pts[0].sy;
        if (ax * by - ay * bx >= 0) return;
        sCtx.beginPath();
        sCtx.moveTo(pts[0].sx, pts[0].sy);
        for (let i = 1; i < pts.length; i++) sCtx.lineTo(pts[i].sx, pts[i].sy);
        sCtx.closePath();
        sCtx.fillStyle = fill;
        sCtx.fill();
        sCtx.strokeStyle = stroke || fill;
        sCtx.lineWidth = stroke ? 1.0 : 0.65;
        sCtx.lineJoin = 'round';
        sCtx.stroke();
      };

      // 先画 LAYER 0 地基草坪
      layers[0].sort((a, b) => a.depth - b.depth);
      const renderGroup = (group) => {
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
          sCtx.save();
          sCtx.globalAlpha = b.alpha;
          drawFaceIfVisible([p001, p101, p111, p011], b.frontC, b.edge);
          drawFaceIfVisible([p100, p000, p010, p110], b.backC,  b.edge);
          drawFaceIfVisible([p101, p100, p110, p111], b.sideC,  b.edge);
          drawFaceIfVisible([p000, p001, p011, p010], b.frontC, b.edge);
          drawFaceIfVisible([p011, p111, p110, p010], b.topC,   b.edge);
          drawFaceIfVisible([p000, p100, p101, p001], b.sideC,  b.edge);
          sCtx.restore();
        });
      };
      renderGroup(layers[0]);

      // 在草地顶面 (y=0.04) 绘制测影罗盘环、等影圆、实时日影、P1-P2 连线与方向指针
      const drawGroundCircle = (rad3, stroke, dash = [], lw = 1.3) => {
        sCtx.save();
        sCtx.beginPath();
        for (let i = 0; i <= 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          const pt = proj(Math.cos(a) * rad3, 0.04, Math.sin(a) * rad3);
          if (i === 0) sCtx.moveTo(pt.sx, pt.sy);
          else sCtx.lineTo(pt.sx, pt.sy);
        }
        sCtx.strokeStyle = stroke;
        sCtx.setLineDash(dash);
        sCtx.lineWidth = lw;
        sCtx.stroke();
        sCtx.restore();
      };
      drawGroundCircle(R3, 'rgba(214,171,98,0.45)', [], 1.5);
      drawGroundCircle(R3 * 0.65, 'rgba(238,243,248,0.14)', [4, 4], 1);
      if (sh.showCircle && sh.p1) {
        drawGroundCircle(sh.p1.r * R3, 'rgba(108,188,235,0.88)', [6, 4], 2);
      }

      // 实时 3D 地面日影条
      const pCen = proj(0, 0.06, 0);
      const pTip = proj(cur.x * R3, 0.06, cur.y * R3);
      sCtx.save();
      sCtx.beginPath();
      sCtx.moveTo(pCen.sx, pCen.sy);
      sCtx.lineTo(pTip.sx, pTip.sy);
      sCtx.strokeStyle = 'rgba(6, 12, 18, 0.86)';
      sCtx.lineWidth = 8;
      sCtx.lineCap = 'round';
      sCtx.stroke();
      sCtx.beginPath();
      sCtx.arc(pTip.sx, pTip.sy, 5.5, 0, Math.PI * 2);
      sCtx.fillStyle = '#fff5d6';
      sCtx.fill();
      sCtx.strokeStyle = '#0a121c';
      sCtx.lineWidth = 1.5;
      sCtx.stroke();
      sCtx.restore();

      // P1 - P2 东西连线
      if (sh.p1 && sh.p2) {
        const pp1 = proj(sh.p1.x * R3, 0.08, sh.p1.y * R3);
        const pp2 = proj(sh.p2.x * R3, 0.08, sh.p2.y * R3);
        sCtx.save();
        sCtx.beginPath();
        sCtx.moveTo(pp1.sx, pp1.sy);
        sCtx.lineTo(pp2.sx, pp2.sy);
        sCtx.strokeStyle = '#ebd097';
        sCtx.setLineDash([5, 4]);
        sCtx.lineWidth = 2;
        sCtx.stroke();
        sCtx.restore();
      }

      // 揭晓真实正北 & 方位字标
      if (sh.submitted) {
        const nRad = (sh.trueNorth - 90) * Math.PI / 180;
        const pN = proj(Math.cos(nRad) * R3 * 0.96, 0.09, Math.sin(nRad) * R3 * 0.96);
        sCtx.save();
        sCtx.beginPath();
        sCtx.moveTo(pCen.sx, pCen.sy);
        sCtx.lineTo(pN.sx, pN.sy);
        sCtx.strokeStyle = '#60b393';
        sCtx.lineWidth = 3.2;
        sCtx.stroke();
        [
          { t: 'N', o: 0, c: '#60b393' },
          { t: 'E', o: 90, c: '#c8d6e5' },
          { t: 'S', o: 180, c: '#c8d6e5' },
          { t: 'W', o: 270, c: '#c8d6e5' }
        ].forEach(lb => {
          const a = (sh.trueNorth + lb.o - 90) * Math.PI / 180;
          const lp = proj(Math.cos(a) * (R3 + 1.15), 0.12, Math.sin(a) * (R3 + 1.15));
          sCtx.fillStyle = lb.c;
          sCtx.font = 'bold 12px ui-monospace, monospace';
          sCtx.textAlign = 'center';
          sCtx.textBaseline = 'middle';
          sCtx.fillText(lb.t, lp.sx, lp.sy);
        });
        sCtx.restore();
      }

      // 玩家判定的金色正北指针
      if (sh.userNorth !== null) {
        const uRad = (sh.userNorth - 90) * Math.PI / 180;
        const pU = proj(Math.cos(uRad) * (R3 + 0.25), 0.1, Math.sin(uRad) * (R3 + 0.25));
        sCtx.save();
        sCtx.beginPath();
        sCtx.moveTo(pCen.sx, pCen.sy);
        sCtx.lineTo(pU.sx, pU.sy);
        sCtx.strokeStyle = '#ebd097';
        sCtx.lineWidth = 2.8;
        sCtx.stroke();
        sCtx.beginPath();
        sCtx.arc(pU.sx, pU.sy, 7.5, 0, Math.PI * 2);
        sCtx.fillStyle = '#f2d89b';
        sCtx.fill();
        sCtx.strokeStyle = '#0a121c';
        sCtx.lineWidth = 1.6;
        sCtx.stroke();
        sCtx.restore();
      }

      // 绘制 LAYER 1（直木棍、3D主角、木桩、水漏）与 LAYER 2（太阳、滴水、接水罐）
      layers[1].sort((a, b) => a.depth - b.depth);
      renderGroup(layers[1]);
      layers[2].sort((a, b) => a.depth - b.depth);
      renderGroup(layers[2]);

      // P1 / P2 标签与恒压水漏 3D 锚点提示
      sCtx.save();
      sCtx.font = 'bold 11px ui-monospace, monospace';
      if (sh.p1) {
        const lp1 = proj(sh.p1.x * R3, 1.55, sh.p1.y * R3);
        sCtx.fillStyle = '#f5dc9f';
        sCtx.fillText('P1', lp1.sx - 6, lp1.sy);
      }
      if (sh.p2) {
        const lp2 = proj(sh.p2.x * R3, 1.55, sh.p2.y * R3);
        sCtx.fillStyle = '#f5dc9f';
        sCtx.fillText('P2', lp2.sx - 6, lp2.sy);
      }
      // 恒压水漏小标注（伏笔：正午太阳日 86400s -> 1分钟水量）
      const wp = proj(wx0, 4.4, wz0);
      const wLabel = '正午水漏 · 1日→60秒';
      sCtx.font = '600 10.5px sans-serif';
      const wtw = sCtx.measureText(wLabel).width;
      const wpx = Math.min(w - wtw / 2 - 14, wp.sx);
      const wpy = Math.max(22, wp.sy - 8);
      sCtx.fillStyle = 'rgba(9,17,27,0.84)';
      sCtx.strokeStyle = 'rgba(108,168,222,0.58)';
      sCtx.lineWidth = 1;
      sCtx.beginPath();
      if (sCtx.roundRect) sCtx.roundRect(wpx - wtw / 2 - 10, wpy - 10, wtw + 20, 20, 10);
      else sCtx.rect(wpx - wtw / 2 - 10, wpy - 10, wtw + 20, 20);
      sCtx.fill();
      sCtx.stroke();
      sCtx.fillStyle = '#a8dbf5';
      sCtx.textAlign = 'center';
      sCtx.textBaseline = 'middle';
      sCtx.fillText(wLabel, wpx, wpy + 0.5);
      sCtx.restore();
    }

    function advanceShadowPrimary(triggerEl) {
      if (!sh.p1) {
        const cur = computeShadow(sh.elapsed);
        sh.p1 = { x: cur.x, y: cur.y, r: cur.r, min: sh.elapsed };
        kickGears(6);
        updateShadowUI();
        drawShadow();
      } else if (!sh.p2) {
        if (sh.elapsed < sh.p1.min + 20) {
          sh.elapsed = Math.min(240, sh.p1.min + 75);
          document.getElementById('shadow-time-slider').value = sh.elapsed;
        }
        const cur = computeShadow(sh.elapsed);
        sh.p2 = { x: cur.x, y: cur.y, r: cur.r, min: sh.elapsed };
        sh.userNorth = 0;
        document.getElementById('shadow-angle-slider').value = 0;
        kickGears(6);
        updateShadowUI();
        drawShadow();
      } else if (!sh.submitted) {
        submitShadowAudit(triggerEl);
      }
    }

    function submitShadowAudit(triggerEl) {
      sh.submitted = true;
      const diff = ((sh.userNorth - sh.trueNorth + 540) % 360) - 180;
      const err = Math.abs(diff);
      const dt = sh.p2.min - sh.p1.min;
      const fb = document.getElementById('stage2-feedback');
      fb.classList.remove('hidden', 'is-pass', 'is-warn', 'is-fail');

      let cls = 'is-pass', head = '', text = '', passed = false;
      if (err <= 12) {
        passed = true;
        head = `✓ 精准定北！误差仅 ${err.toFixed(1)}°`;
        text = '你完美抓住了影子自西向东移动的规律，已解锁奖励【手工便携罗盘】！';
      } else if (err <= 24) {
        passed = true;
        cls = 'is-warn';
        head = `✓ 合格通过（误差 ${err.toFixed(1)}°）`;
        text = '大方向没问题！非二分日的影尖轨迹微微弯曲，下次打开「等影圆辅助」能测得更准。已解锁【手工便携罗盘】！';
      } else if (err >= 145) {
        cls = 'is-fail';
        head = `✕ 方向指反了！把正南当成了正北`;
        text = '太阳从东向西走，影子必然从西向东移（P1 是西，P2 是东）。左脚踩 P1、右脚踩 P2，面朝方向才是正北。';
      } else if (err >= 65 && err <= 115) {
        cls = 'is-fail';
        head = `✕ 轴线搞混啦（误差 ${err.toFixed(1)}°）`;
        text = 'P1 到 P2 的连线本身是东西方向，你得往它顺/逆时针转 90° 的垂线方向才能找到正北！';
      } else {
        cls = 'is-fail';
        head = `✕ 偏差有点大（误差 ${err.toFixed(1)}°）`;
        text = '看看图上揭晓的绿色真实罗盘，对照 P1 → P2 东西连线的垂线再试一局吧。';
      }

      if (dt < 30) text += `（小提示：两次打桩只隔了 ${dt} 分钟，时间太短容易放大画线误差。）`;

      updateShadowUI();
      drawShadow();

      if (passed) {
        app.stage2Passed = true;
        if (app.maxStageReached < 3) app.maxStageReached = 3;
        saveGame();
        updateStepper();
        emitParticles(triggerEl, 'steam', 18);
        kickGears(16);

        fb.classList.add(cls);
        fb.innerHTML = `
          <div class="result-head">${head}</div>
          <div class="result-text">${text}</div>
          <div class="result-actions">
            <button type="button" class="ghost-btn" onclick="openPrinciple('shadow')">📖 查看天文原理</button>
            <button type="button" class="cta-btn" style="padding:10px 22px; font-size:13.5px;" onclick="openCompassRewardModal({ fromStage2: true, errDeg: ${err.toFixed(1)} })">🧭 领取便携罗盘奖励</button>
          </div>
        `;

        setTimeout(() => {
          if (app.stage === 2) {
            openCompassRewardModal({ fromStage2: true, errDeg: err });
          }
        }, 420);
      } else {
        emitParticles(triggerEl, 'smoke', 20);
        kickGears(-12);

        fb.classList.add(cls);
        fb.innerHTML = `
          <div class="result-head">${head}</div>
          <div class="result-text">${text}</div>
          <div class="result-actions">
            <button type="button" class="ghost-btn" onclick="openPrinciple('shadow')">📖 查看天文原理</button>
            <button type="button" class="cta-btn" style="padding:10px 22px; font-size:13.5px;" onclick="initShadowRound()">🎲 再测一局</button>
          </div>
        `;
      }
    }

    function handleShadowPointer(e, isMove) {
      if (sh.submitted) return;
      const r = sCanvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const { proj, R3, ox, oy, sinP } = getShadow3DProj(r.width, r.height);

      if (!sh.p1 && !isMove) {
        const cur = computeShadow(sh.elapsed);
        const pt = proj(cur.x * R3, 0.06, cur.y * R3);
        if (Math.hypot(x - pt.sx, y - pt.sy) < 38) advanceShadowPrimary(sCanvas);
        return;
      }
      if (sh.p1 && !sh.p2 && !isMove) {
        const cur = computeShadow(sh.elapsed);
        const pt = proj(cur.x * R3, 0.06, cur.y * R3);
        if (sh.elapsed > sh.p1.min && Math.hypot(x - pt.sx, y - pt.sy) < 38) advanceShadowPrimary(sCanvas);
        return;
      }
      if (sh.p2) {
        // 将屏幕坐标反投影到 3D 地面 (y=0) 精确计算方位角
        const gx = x - ox;
        const gz = (y - oy) / sinP;
        sh.userNorth = Math.round((Math.atan2(gz, gx) * 180 / Math.PI + 90 + 360) % 360);
        document.getElementById('shadow-angle-slider').value = sh.userNorth;
        updateShadowUI();
        drawShadow();
      }
    }

    sCanvas.addEventListener('pointerdown', e => {
      if (sh.p2 && !sh.submitted) sh.dragging = true;
      handleShadowPointer(e, false);
    });
    sCanvas.addEventListener('pointermove', e => { if (sh.dragging) handleShadowPointer(e, true); });
    window.addEventListener('pointerup', () => { sh.dragging = false; });

    document.getElementById('btn-sh-primary').addEventListener('click', e => advanceShadowPrimary(e.currentTarget));
    document.getElementById('shadow-time-slider').addEventListener('input', e => {
      sh.elapsed = Number(e.target.value);
      updateShadowUI();
      drawShadow();
    });
    document.getElementById('shadow-angle-slider').addEventListener('input', e => {
      sh.userNorth = Number(e.target.value);
      updateShadowUI();
      drawShadow();
    });
    document.getElementById('btn-sh-circle').addEventListener('click', e => {
      sh.showCircle = !sh.showCircle;
      e.currentTarget.classList.toggle('is-active', sh.showCircle);
      drawShadow();
    });
    document.getElementById('btn-sh-principle').addEventListener('click', () => openPrinciple('shadow'));
    document.getElementById('btn-sh-reroll').addEventListener('click', () => { kickGears(8); initShadowRound(); });

    /* -------------------------------------------------------------------------
       9. 第 3 关：夜间北斗寻星 & 铅垂象限仪测纬
    ------------------------------------------------------------------------- */
    const st = {
      rot: 0,
      trueLat: 36,
      stars: [],
      picked: null,
      submitted: false
    };

    const stCanvas = document.getElementById('star-canvas');
    const stCtx = stCanvas.getContext('2d');

    function resizeStarCanvas() {
      const box = stCanvas.parentElement;
      if (!box) return;
      const r = box.getBoundingClientRect();
      if (r.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      stCanvas.width = Math.round(r.width * dpr);
      stCanvas.height = Math.round(r.height * dpr);
      stCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStars();
    }

    function drawQuadrant(latDeg) {
      const svg = document.getElementById('quadrant-svg');
      let ticks = '';
      for (let d = 0; d <= 90; d += 10) {
        const rad = (90 - d) * Math.PI / 180;
        const r1 = d % 30 === 0 ? 58 : 62, r2 = 68;
        ticks += `<line x1="${(r1 * Math.cos(rad)).toFixed(1)}" y1="${(r1 * Math.sin(rad)).toFixed(1)}" x2="${(r2 * Math.cos(rad)).toFixed(1)}" y2="${(r2 * Math.sin(rad)).toFixed(1)}" stroke="${d % 30 === 0 ? '#d6ab62' : 'rgba(148,168,188,0.55)'}" stroke-width="${d % 30 === 0 ? 1.4 : 0.9}" />`;
        if (d % 30 === 0) {
          ticks += `<text x="${(49 * Math.cos(rad)).toFixed(1)}" y="${(49 * Math.sin(rad) + 3).toFixed(1)}" text-anchor="middle" fill="#94a8bc" font-family="ui-monospace, monospace" font-size="8">${d}°</text>`;
        }
      }
      svg.innerHTML = `
        <g transform="translate(26, 22)">
          <g transform="rotate(${-latDeg})">
            <rect x="-4" y="-3.5" width="84" height="7" rx="3" fill="#1b2e42" stroke="#d6ab62" stroke-width="1.3" />
            <path d="M 0 0 L 68 0 A 68 68 0 0 1 0 68 Z" fill="rgba(108,168,222,0.08)" stroke="rgba(148,168,188,0.4)" stroke-width="1.1" />
            ${ticks}
          </g>
          <line x1="0" y1="0" x2="0" y2="76" stroke="#ebd097" stroke-width="1.7" stroke-dasharray="3 2" />
          <polygon points="0,82 -4,74 4,74" fill="#d6ab62" />
          <circle cx="0" cy="0" r="3.5" fill="#d6ab62" />
          <text x="12" y="82" fill="#60b393" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700">指针读数 ≈ ${latDeg}°</text>
        </g>
      `;
    }

    function initStarRound() {
      st.rot = Math.floor(Math.random() * 360);
      st.trueLat = 22 + Math.floor(Math.random() * 31);
      st.picked = null;
      st.submitted = false;

      const rad = st.rot * Math.PI / 180;
      const rot = (x, y) => ({ x: x * Math.cos(rad) - y * Math.sin(rad), y: x * Math.sin(rad) + y * Math.cos(rad) });

      const dip = [
        { x: 0.00, y: 0.34 }, { x: 0.00, y: 0.43 },
        { x: 0.12, y: 0.47 }, { x: 0.14, y: 0.37 },
        { x: 0.25, y: 0.34 }, { x: 0.35, y: 0.30 }, { x: 0.46, y: 0.33 }
      ];
      const cass = [
        { x: -0.26, y: -0.32 }, { x: -0.15, y: -0.40 }, { x: -0.04, y: -0.34 },
        { x: 0.07, y: -0.42 }, { x: 0.18, y: -0.33 }
      ];
      const ox = (Math.random() - 0.5) * 0.22, oy = (Math.random() - 0.5) * 0.22;

      st.stars = [{ x: ox, y: oy, r: 4.3, type: 'polaris' }];
      dip.forEach((s, i) => { const p = rot(s.x, s.y); st.stars.push({ x: ox + p.x, y: oy + p.y, r: i < 2 ? 4.1 : 3.3, type: 'dipper' }); });
      cass.forEach(s => { const p = rot(s.x, s.y); st.stars.push({ x: ox + p.x, y: oy + p.y, r: 3.1, type: 'cass' }); });
      for (let i = 0; i < 42; i++) {
        const a = Math.random() * Math.PI * 2, d = 0.14 + Math.random() * 0.8;
        st.stars.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: 1.2 + Math.random() * 1.5, type: 'bg' });
      }

      drawQuadrant(st.trueLat);
      document.getElementById('star-step-pill').innerHTML = '<strong>第 1 步：</strong>顺着北斗勺口两星向外延长 5 倍，点出<strong>北极星</strong>';
      document.getElementById('quadrant-panel').classList.add('hidden');
      document.getElementById('btn-star-submit').disabled = true;
      document.getElementById('stage3-feedback').classList.add('hidden');
      drawStars();
    }

    function drawStars() {
      const w = stCanvas.clientWidth, h = stCanvas.clientHeight;
      if (!w || !h) return;
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.46;

      stCtx.clearRect(0, 0, w, h);
      stCtx.fillStyle = '#070e17';
      stCtx.fillRect(0, 0, w, h);

      stCtx.strokeStyle = 'rgba(148,168,188,0.08)';
      [0.35, 0.7].forEach(f => {
        stCtx.beginPath();
        stCtx.arc(cx, cy, R * f, 0, Math.PI * 2);
        stCtx.stroke();
      });

      const dip = st.stars.filter(s => s.type === 'dipper');
      stCtx.beginPath();
      dip.forEach((s, i) => {
        const px = cx + s.x * R, py = cy + s.y * R;
        if (i === 0) stCtx.moveTo(px, py); else stCtx.lineTo(px, py);
      });
      stCtx.lineTo(cx + dip[3].x * R, cy + dip[3].y * R);
      stCtx.strokeStyle = 'rgba(108,168,222,0.36)';
      stCtx.lineWidth = 1.3;
      stCtx.stroke();

      const cass = st.stars.filter(s => s.type === 'cass');
      stCtx.beginPath();
      cass.forEach((s, i) => {
        const px = cx + s.x * R, py = cy + s.y * R;
        if (i === 0) stCtx.moveTo(px, py); else stCtx.lineTo(px, py);
      });
      stCtx.strokeStyle = 'rgba(148,168,188,0.22)';
      stCtx.stroke();

      if (st.submitted) {
        const pol = st.stars[0];
        stCtx.beginPath();
        stCtx.moveTo(cx + dip[1].x * R, cy + dip[1].y * R);
        stCtx.lineTo(cx + pol.x * R, cy + pol.y * R);
        stCtx.strokeStyle = '#d6ab62';
        stCtx.setLineDash([5, 4]);
        stCtx.lineWidth = 2;
        stCtx.stroke();
        stCtx.setLineDash([]);

        stCtx.beginPath();
        stCtx.arc(cx + pol.x * R, cy + pol.y * R, 12, 0, Math.PI * 2);
        stCtx.strokeStyle = '#60b393';
        stCtx.lineWidth = 2.4;
        stCtx.stroke();
      }

      st.stars.forEach(s => {
        stCtx.beginPath();
        stCtx.arc(cx + s.x * R, cy + s.y * R, s.r, 0, Math.PI * 2);
        stCtx.fillStyle = s.type === 'bg' ? 'rgba(202,220,238,0.58)' : '#f2f7fc';
        stCtx.fill();
      });

      if (st.picked) {
        stCtx.beginPath();
        stCtx.arc(cx + st.picked.x * R, cy + st.picked.y * R, 11, 0, Math.PI * 2);
        stCtx.strokeStyle = '#d6ab62';
        stCtx.lineWidth = 2.2;
        stCtx.stroke();
      }
    }

    stCanvas.addEventListener('pointerdown', e => {
      if (st.submitted) return;
      const r = stCanvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const cx = r.width / 2, cy = r.height / 2, R = Math.min(r.width, r.height) * 0.46;
      let best = null, minD = 28;
      st.stars.forEach(s => {
        const d = Math.hypot(x - (cx + s.x * R), y - (cy + s.y * R));
        if (d < minD) { minD = d; best = s; }
      });
      if (best) {
        st.picked = best;
        document.getElementById('star-step-pill').innerHTML = '<strong>第 2 步：</strong>已锁定星点！拖动下方滑块读出象限仪纬度，然后提交';
        document.getElementById('quadrant-panel').classList.remove('hidden');
        document.getElementById('btn-star-submit').disabled = false;
        kickGears(5);
        drawStars();
      }
    });

    document.getElementById('star-lat-slider').addEventListener('input', e => {
      document.getElementById('star-lat-label').textContent = `${e.target.value}° N`;
    });
    document.getElementById('btn-star-principle').addEventListener('click', () => openPrinciple('star'));
    document.getElementById('btn-star-reroll').addEventListener('click', () => { kickGears(8); initStarRound(); });

    document.getElementById('btn-star-submit').addEventListener('click', e => {
      if (!st.picked) return;
      st.submitted = true;
      e.currentTarget.disabled = true;

      const uLat = Number(document.getElementById('star-lat-slider').value);
      const latErr = Math.abs(uLat - st.trueLat);
      const isPol = st.picked.type === 'polaris';
      const fb = document.getElementById('stage3-feedback');
      fb.classList.remove('hidden', 'is-pass', 'is-fail');

      if (isPol && latErr <= 3) {
        app.stage3Passed = true;
        app.unlocked.add('S0');
        app.maxStageReached = 4;
        saveGame();
        updateStepper();
        emitParticles(e.currentTarget, 'steam', 18);
        kickGears(16);

        fb.classList.add('is-pass');
        fb.innerHTML = `
          <div class="result-head">✓ 新手营地双项定标通过！（真实纬度 ${st.trueLat}°N）</div>
          <div class="result-text">新手营地已完成，便携罗盘已收录，S0 落地定标已点亮！返回大地图即可自由挑战精盐提纯与后续工业关卡。</div>
          <div class="result-actions">
            <button type="button" class="ghost-btn" onclick="openPrinciple('star')">📖 查看观星原理</button>
            <button type="button" class="cta-btn" style="padding:10px 22px; font-size:13.5px;" onclick="goToStage('map')">🗺 返回大地图 →</button>
          </div>
        `;
      } else {
        emitParticles(e.currentTarget, 'smoke', 20);
        kickGears(-12);
        let msg = '';
        if (!isPol) {
          msg += st.picked.type === 'dipper'
            ? '你点到了北斗七星本身，要顺着勺口两星再往外延长 5 倍哦。'
            : (st.picked.type === 'cass' ? '你点成了 W 形的仙后座，北极星在它和北斗之间。' : '点中背景杂星了，看看图上黄铜虚线指的位置！');
        }
        if (latErr > 3) {
          const comp = Math.abs(uLat - (90 - st.trueLat));
          msg += comp <= 4
            ? ` 纬度读反啦，你把余角 ${90 - st.trueLat}° 当成了仰角 ${st.trueLat}°！`
            : ` 纬度偏差 ${latErr}°，象限仪仰角 ${st.trueLat}° 直接对应约 ${st.trueLat}°N。`;
        }
        fb.classList.add('is-fail');
        fb.innerHTML = `
          <div class="result-head">✕ 夜间定标差了一点点</div>
          <div class="result-text">${msg}</div>
          <div class="result-actions">
            <button type="button" class="ghost-btn" onclick="openPrinciple('star')">📖 查看观星原理</button>
            <button type="button" class="cta-btn" style="padding:10px 22px; font-size:13.5px;" onclick="initStarRound()">🎲 再来一次</button>
          </div>
        `;
      }

      drawStars();
    });

    /* -------------------------------------------------------------------------
       10. 第 4 屏：通关总览与预告
    ------------------------------------------------------------------------- */
    function renderStage4() {
      const box = document.getElementById('summary-badges');
      const badges = [
        { icon: '🧠', name: '避坑清醒', earned: app.stage1Passed, sub: `踩坑图鉴 ${app.wrongTried.size}/3` },
        { icon: '🧭', name: '便携罗盘', earned: app.stage2Passed, sub: app.stage2Passed ? '已解锁' : '待体验' },
        { icon: '✨', name: '北斗测纬', earned: app.stage3Passed, sub: app.stage3Passed ? '已通过' : '待体验' },
        { icon: '🧂', name: '雪白精盐', earned: app.stage4Passed, sub: app.stage4Passed ? '已提纯' : '待体验' },
        { icon: '💧', name: '急诊救命', earned: app.stage5Passed, sub: app.stage5Passed ? 'ORS通关' : '待体验' },
        { icon: '🔥', name: '透明玻璃', earned: app.stageGlassPassed, sub: app.stageGlassPassed ? '退火出窑' : '待体验' }
      ];
      box.innerHTML = badges.map(b => `
        <div class="badge-card ${b.earned ? 'is-earned' : ''}">
          <span class="badge-icon">${b.icon}</span>
          <span class="badge-name">${b.name}</span>
          <span class="badge-state">${b.sub}</span>
        </div>
      `).join('');
    }

    document.querySelectorAll('[data-preview-principle]').forEach(btn => {
      btn.addEventListener('click', () => openPrinciple(btn.dataset.previewPrinciple));
    });
    document.getElementById('btn-summary-tree').addEventListener('click', () => openTreeModal());
    document.getElementById('btn-summary-compass').addEventListener('click', () => openCompassRewardModal({ fromStage2: false }));
    document.getElementById('btn-replay-all').addEventListener('click', () => goToStage(1));
    const btnEnterDay2 = document.getElementById('btn-enter-day2');
    if (btnEnterDay2) btnEnterDay2.addEventListener('click', () => goToStage(4));
    const btnEnterDay3 = document.getElementById('btn-enter-day3');
    if (btnEnterDay3) btnEnterDay3.addEventListener('click', () => goToStage(5));
    const btnEnterDay4 = document.getElementById('btn-enter-day4');
    if (btnEnterDay4) btnEnterDay4.addEventListener('click', () => goToStage('glass'));

