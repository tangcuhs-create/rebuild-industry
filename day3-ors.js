    /* -------------------------------------------------------------------------
       10.6 DAY 03 · 3D 像素方块 ORS 急诊配液台 + 小肠 SGLT1 协同转运可视化 (#stage-ors)
    ------------------------------------------------------------------------- */
    const orsCanvas = document.getElementById('ors-canvas');
    const orsCtx = orsCanvas.getContext('2d');
    const orsLab = {
      step: 1,              // 1: 沸水灭菌, 2: 盐糖渗透压配比, 3: 急诊灌服与 SGLT1 吸收
      germ: 100,            // 100 -> 0
      boiling: false,
      boilProg: 0,
      saltG: 0,             // 最佳 2.5 ~ 4.5 g
      sugarG: 0,            // 最佳 15 ~ 25 g
      patientHp: 32,        // 32% -> 96%
      feeding: false,
      ended: false,
      failedType: null,
      overviewMode: true,
      heroX: -11,
      camYaw: -0.48,
      camPitch: 0.42,
      targetYaw: -0.48,
      targetPitch: 0.42,
      camX: 0,
      camY: 3.6,
      camZoom: 0.56,
      dragging: false,
      dragLastX: 0,
      dragLastY: 0,
      steams: [],
      flames: [],
      pours: [],
      sgltParticles: [],    // 3D Na+ / 葡萄糖 / H2O 协同吸收方块
      rafId: null,
      lastTs: 0,
      w: 560,
      h: 340
    };

    function calcOrsOsm() {
      // 真实渗透压估算（NaCl 离解 2 离子 + 葡萄糖/蔗糖）
      return Math.round((orsLab.saltG / 58.44) * 2000 + (orsLab.sugarG / 180.16) * 1000);
    }

    function initOrsLab(resetAll = true) {
      if (resetAll) {
        orsLab.step = 1;
        orsLab.germ = 100;
        orsLab.boiling = false;
        orsLab.boilProg = 0;
        orsLab.saltG = 0;
        orsLab.sugarG = 0;
        orsLab.patientHp = 32;
        orsLab.feeding = false;
        orsLab.ended = false;
        orsLab.failedType = null;
        orsLab.overviewMode = true;
        orsLab.camX = 0;
        orsLab.camY = 3.6;
        orsLab.camZoom = 0.56;
        orsLab.heroX = -11;
        orsLab.steams = [];
        orsLab.flames = [];
        orsLab.pours = [];
        orsLab.sgltParticles = [];
      }
      updateOrsCamBtn();
      updateOrsUI();
    }

    function updateOrsCamBtn() {
      const btn = document.getElementById('btn-ors-cam-mode');
      if (btn) btn.textContent = orsLab.overviewMode ? '🔍 局部特写' : '🌐 全景总览';
    }

    document.getElementById('btn-ors-cam-mode').addEventListener('click', () => {
      orsLab.overviewMode = !orsLab.overviewMode;
      updateOrsCamBtn();
    });

    (function bindOrsOrbit() {
      const wrap = orsCanvas.parentElement;
      const startDrag = (x, y) => {
        orsLab.dragging = true;
        orsLab.dragLastX = x;
        orsLab.dragLastY = y;
        wrap.style.cursor = 'grabbing';
      };
      const moveDrag = (x, y) => {
        if (!orsLab.dragging) return;
        const dx = x - orsLab.dragLastX;
        const dy = y - orsLab.dragLastY;
        orsLab.dragLastX = x;
        orsLab.dragLastY = y;
        orsLab.targetYaw += dx * 0.009;
        orsLab.targetPitch = Math.max(0.22, Math.min(0.76, orsLab.targetPitch + dy * 0.006));
      };
      const endDrag = () => {
        orsLab.dragging = false;
        wrap.style.cursor = 'grab';
      };
      orsCanvas.addEventListener('mousedown', e => startDrag(e.clientX, e.clientY));
      window.addEventListener('mousemove', e => moveDrag(e.clientX, e.clientY));
      window.addEventListener('mouseup', endDrag);
      orsCanvas.addEventListener('touchstart', e => {
        if (e.touches.length === 1) {
          e.preventDefault();
          startDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false });
      orsCanvas.addEventListener('touchmove', e => {
        if (e.touches.length === 1 && orsLab.dragging) {
          e.preventDefault();
          moveDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false });
      orsCanvas.addEventListener('touchend', endDrag);
    })();

    function enterOrsLab() {
      if (orsLab.ended) {
        hideOrsFeedback();
        initOrsLab(true);
      }
      resizeOrsCanvas();
      updateOrsUI();
      if (!orsLab.rafId) {
        orsLab.lastTs = performance.now();
        orsLab.rafId = requestAnimationFrame(orsLoop);
      }
    }

    function resizeOrsCanvas() {
      if (!orsCanvas) return;
      const wrap = orsCanvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      orsLab.w = rect.width;
      orsLab.h = rect.height;
      orsCanvas.style.width = '100%';
      orsCanvas.style.height = '100%';
      orsCanvas.width = Math.round(rect.width * dpr);
      orsCanvas.height = Math.round(rect.height * dpr);
      orsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', () => {
      if (app.stage === 5) resizeOrsCanvas();
    });

    function setOrsFeedback(type, head, text, actionsHtml = '') {
      const fb = document.getElementById('ors-feedback');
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

    function hideOrsFeedback() {
      const fb = document.getElementById('ors-feedback');
      if (fb) fb.classList.add('hidden');
    }

    function updateOrsUI() {
      document.querySelectorAll('#ors-steps .lab-step').forEach(el => {
        const st = Number(el.dataset.ostep);
        el.classList.toggle('is-now', st === orsLab.step);
        el.classList.toggle('is-done', st < orsLab.step || (orsLab.ended && !orsLab.failedType));
      });

      document.getElementById('ors-ctrl-1').classList.toggle('hidden', orsLab.step !== 1);
      document.getElementById('ors-ctrl-2').classList.toggle('hidden', orsLab.step !== 2);
      document.getElementById('ors-ctrl-3').classList.toggle('hidden', orsLab.step !== 3);

      const gPct = Math.round(orsLab.germ);
      document.getElementById('ors-val-germ').textContent = gPct <= 5 ? '无菌' : (gPct < 60 ? '灭菌中' : '高危');
      const gBar = document.getElementById('ors-bar-germ');
      gBar.style.width = `${Math.max(6, gPct)}%`;
      gBar.style.background = gPct <= 5 ? '#60b393' : '#d26255';

      const osm = calcOrsOsm();
      document.getElementById('ors-val-osm').textContent = `${osm}`;
      const oBar = document.getElementById('ors-bar-osm');
      oBar.style.width = `${Math.min(100, Math.max(6, Math.round((osm / 360) * 100)))}%`;
      oBar.style.background = osm > 290 ? '#d26255' : (osm >= 190 && osm <= 285 ? '#60b393' : '#6ca8de');

      const hp = Math.round(orsLab.patientHp);
      document.getElementById('ors-val-hp').textContent = `${hp}%`;
      const hpBar = document.getElementById('ors-bar-hp');
      hpBar.style.width = `${hp}%`;
      hpBar.style.background = hp >= 80 ? '#60b393' : (hp >= 55 ? '#df9f4c' : '#d26255');

      document.getElementById('ors-salt-readout').textContent = `${orsLab.saltG.toFixed(1)} g`;
      document.getElementById('ors-sugar-readout').textContent = `${orsLab.sugarG} g`;

      const tag = document.getElementById('ors-canvas-tag');
      const hint = document.getElementById('ors-canvas-hint');
      if (orsLab.step === 1) {
        tag.textContent = 'STATION 01 // 3D 沸水灭菌灶';
        hint.textContent = orsLab.boiling
          ? '方块主角正在大火煮沸 1L 饮用水，彻底杀灭致病菌…'
          : '可 360° 拖动旋转 · 指挥主角先烧开水，还是偷懒用生水？';
      } else if (orsLab.step === 2) {
        tag.textContent = 'STATION 02 // 3D ORS 渗透压配液台';
        if (osm === 0) hint.textContent = '1L 温开水已就绪，调配精盐与糖，将渗透压稳在 200~280 mOsm/L';
        else if (osm > 290) hint.textContent = '⚠ 渗透压过高！太浓会反向抽干肠道水分、加重腹泻';
        else if (orsLab.saltG >= 2.5 && orsLab.saltG <= 4.5 && orsLab.sugarG >= 15 && orsLab.sugarG <= 25) {
          hint.textContent = '✓ 低渗黄金比例达成（接近 WHO 245 mOsm/L）！可端去急诊床';
        } else {
          hint.textContent = '继续微调精盐与糖的配比（Na⁺ 与葡萄糖需按比例共同存在）';
        }
      } else {
        tag.textContent = 'STATION 03 // 急诊床与 SGLT1 3D 吸收剖面';
        hint.textContent = orsLab.ended
          ? '✓ 病人血容量恢复安全！SGLT1 协同转运成功锁住水分'
          : (orsLab.feeding
            ? '看右上方 3D 小肠剖面：Na⁺ 与葡萄糖正携手拽着水分子进入血管！'
            : '点击下方分次喂服 ORS，观察 3D 小肠细胞如何把水拉回体内');
      }
    }

    // Step 1 事件
    document.getElementById('btn-ors-boil').addEventListener('click', () => {
      if (orsLab.step !== 1 || orsLab.boiling) return;
      hideOrsFeedback();
      orsLab.failedType = null;
      orsLab.boiling = true;
      orsLab.boilProg = 0;
      kickGears(12);
      updateOrsUI();
    });

    document.getElementById('btn-ors-raw').addEventListener('click', e => {
      orsLab.failedType = 'raw';
      emitParticles(e.currentTarget, 'smoke', 18);
      kickGears(-12);
      setOrsFeedback(
        'fail',
        '💥 翻车：生水引发二次肠道感染！',
        '没煮沸的生水自带大量致病菌和寄生虫卵，给脱水病人喝等于雪上加霜。老老实实先大火煮沸灭菌并晾温！',
        `<button type="button" class="ghost-btn" onclick="openPrinciple('ors')">📖 查看 ORS 原理</button>`
      );
    });

    document.getElementById('btn-ors-glass-trap').addEventListener('click', e => {
      orsLab.failedType = 'glass';
      emitParticles(e.currentTarget, 'smoke', 20);
      kickGears(-14);
      setOrsFeedback(
        'fail',
        '💥 短剧翻车：陶锅炸了，病人快骂人了！',
        '普通土灶只有 700~900℃，连石英砂 1500℃ 的熔点边都摸不到，强行烧玻璃只会炸出一坨黑渣。而且营地同伴正脱水休克，先把人救活再谈玻璃！',
        `<button type="button" class="ghost-btn" onclick="openPrinciple('glass')">📖 为什么现在烧不出玻璃？</button>`
      );
    });

    // Step 2 盐糖加减
    const spawnOrsPour = (color) => {
      for (let i = 0; i < 6; i++) {
        orsLab.pours.push({
          x: (Math.random() - 0.5) * 0.9,
          y: 6.4 + i * 0.35,
          z: (Math.random() - 0.5) * 0.9,
          vy: 4.8 + Math.random() * 1.4,
          c: color
        });
      }
      kickGears(6);
      hideOrsFeedback();
      orsLab.failedType = null;
      updateOrsUI();
    };

    document.getElementById('btn-ors-salt-plus').addEventListener('click', () => {
      orsLab.saltG = Math.min(10, Math.round((orsLab.saltG + 0.5) * 10) / 10);
      spawnOrsPour('#ffffff');
    });
    document.getElementById('btn-ors-salt-minus').addEventListener('click', () => {
      orsLab.saltG = Math.max(0, Math.round((orsLab.saltG - 0.5) * 10) / 10);
      updateOrsUI();
    });
    document.getElementById('btn-ors-sugar-plus').addEventListener('click', () => {
      orsLab.sugarG = Math.min(50, orsLab.sugarG + 5);
      spawnOrsPour('#f5dca0');
    });
    document.getElementById('btn-ors-sugar-minus').addEventListener('click', () => {
      orsLab.sugarG = Math.max(0, orsLab.sugarG - 5);
      updateOrsUI();
    });
    document.getElementById('btn-ors-reset-mix').addEventListener('click', () => {
      orsLab.saltG = 0;
      orsLab.sugarG = 0;
      orsLab.failedType = null;
      hideOrsFeedback();
      updateOrsUI();
    });

    document.getElementById('btn-ors-check-mix').addEventListener('click', e => {
      const osm = calcOrsOsm();
      if (osm > 290 || orsLab.saltG > 4.5) {
        orsLab.failedType = 'hyper';
        emitParticles(e.currentTarget, 'smoke', 18);
        kickGears(-12);
        setOrsFeedback(
          'fail',
          `💥 翻车：高渗性腹泻加重！（当前 ${osm} mOsm/L）`,
          '盐或糖放得太浓，肠腔渗透压高于血浆，反而会把细胞里的水分倒抽进肠道，让病人拉得更凶！把 1L 水中的精盐控制在 2.5~4.5g、糖控制在 15~25g。',
          `<button type="button" class="ghost-btn" onclick="openPrinciple('ors')">📖 查看渗透压原理</button>`
        );
        return;
      }
      if (orsLab.saltG < 2.5 || orsLab.sugarG < 15) {
        orsLab.failedType = 'hypo';
        emitParticles(e.currentTarget, 'smoke', 14);
        kickGears(-8);
        setOrsFeedback(
          'fail',
          '⚠ 配方过稀或缺少协同成分！',
          '小肠的 SGLT1 协同转运体必须同时抓到 Na⁺（精盐）和葡萄糖（糖）才能高效把水拉回血管。试试约 3.5g 精盐 + 20g 糖（1L 温开水）！',
          `<button type="button" class="ghost-btn" onclick="openPrinciple('ors')">📖 查看 ORS 配方</button>`
        );
        return;
      }
      hideOrsFeedback();
      orsLab.failedType = null;
      orsLab.step = 3;
      emitParticles(e.currentTarget, 'steam', 16);
      kickGears(14);
      updateOrsUI();
    });

    // Step 3 喂服启动 SGLT1 3D 吸收动画
    document.getElementById('btn-ors-feed').addEventListener('click', e => {
      if (orsLab.step !== 3 || orsLab.feeding || orsLab.ended) return;
      hideOrsFeedback();
      orsLab.feeding = true;
      kickGears(16);
      emitParticles(e.currentTarget, 'steam', 14);
      updateOrsUI();
    });

    function orsLoop(ts) {
      if (app.stage !== 5) {
        orsLab.rafId = null;
        return;
      }
      const dt = Math.min(0.05, (ts - orsLab.lastTs) / 1000);
      orsLab.lastTs = ts;

      const goalX = orsLab.overviewMode ? 0 : (orsLab.step === 1 ? -11 : (orsLab.step === 2 ? 0 : 11));
      const heroGoalX = orsLab.step === 1 ? -11 : (orsLab.step === 2 ? 0 : 11);
      const goalZoom = orsLab.overviewMode ? 0.56 : 1.16;
      const goalCamY = orsLab.overviewMode ? 3.6 : 3.8;
      const lerp = 1 - Math.exp(-6.0 * dt);
      orsLab.camX += (goalX - orsLab.camX) * lerp;
      orsLab.heroX += (heroGoalX - orsLab.heroX) * (1 - Math.exp(-5.0 * dt));
      orsLab.camY += (goalCamY - orsLab.camY) * lerp;
      orsLab.camZoom += (goalZoom - orsLab.camZoom) * lerp;
      orsLab.camYaw += (orsLab.targetYaw - orsLab.camYaw) * lerp;
      orsLab.camPitch += (orsLab.targetPitch - orsLab.camPitch) * lerp;

      // Step 1 煮沸动画
      if (orsLab.step === 1 && orsLab.boiling) {
        orsLab.boilProg = Math.min(1, orsLab.boilProg + dt * 0.45);
        orsLab.germ = Math.max(0, 100 * (1 - orsLab.boilProg));
        if (Math.random() < 0.7) {
          orsLab.flames.push({ x: -11 + (Math.random() - 0.5) * 2.2, y: 0.7, z: (Math.random() - 0.5) * 1.8, vy: 2.6, s: 0.44, life: 1 });
        }
        if (Math.random() < 0.55) {
          orsLab.steams.push({ x: -11 + (Math.random() - 0.5) * 2.2, y: 5.8, z: (Math.random() - 0.5) * 2.2, vy: 1.8, s: 0.55, life: 1 });
        }
        updateOrsUI();
        if (orsLab.boilProg >= 1) {
          orsLab.boiling = false;
          orsLab.step = 2;
          emitParticles(orsCanvas, 'steam', 14);
          kickGears(12);
          updateOrsUI();
        }
      }

      // Step 2 盐糖下落粒子
      orsLab.pours.forEach(p => { p.y -= p.vy * dt; });
      orsLab.pours = orsLab.pours.filter(p => p.y > 2.2);

      // Step 3 喂服与 3D 小肠 SGLT1 协同吸收动画
      if (orsLab.step === 3 && orsLab.feeding && !orsLab.ended) {
        orsLab.patientHp = Math.min(96, orsLab.patientHp + 20 * dt);
        if (Math.random() < 0.55) {
          // 成对生成 Na+(金)、葡萄糖(翠绿) 与被拉入的 H2O(天蓝) 穿过 3D SGLT1 通道
          const lane = (Math.random() - 0.5) * 2.4;
          orsLab.sgltParticles.push({ x: 11 + lane, y: 8.6, z: -1.6, vy: 2.4, kind: 'na' });
          orsLab.sgltParticles.push({ x: 11 + lane + 0.42, y: 8.6, z: -1.6, vy: 2.4, kind: 'glu' });
          orsLab.sgltParticles.push({ x: 11 + lane + 0.2, y: 9.1, z: -1.6, vy: 2.5, kind: 'h2o' });
        }
        updateOrsUI();
        if (orsLab.patientHp >= 96) {
          orsLab.feeding = false;
          orsLab.ended = true;
          app.stage5Passed = true;
          app.unlocked.add('B1');
          if (app.maxStageReached < 6) app.maxStageReached = 6;
          saveGame();
          updateStepper();
          emitParticles(orsCanvas, 'steam', 26);
          kickGears(22);
          updateOrsUI();
          setOrsFeedback(
            'pass',
            '✓ 抢救成功！病人脱离脱水休克（药学节点 B1 已点亮）',
            '你用最朴素的开水 + 3.5g 精盐 + 20g 糖，靠小肠 SGLT1 协同转运体硬生生把水分拉回了血管。这才是古代穿越真正性价比最高、救命无数的现代医学王牌！',
            `
              <button type="button" class="ghost-btn" onclick="openPrinciple('ors')">📖 查看 SGLT1 药理机制</button>
              <button type="button" class="cta-btn" style="padding:10px 22px; font-size:13.5px;" onclick="goToStage('map')">🗺 返回大地图 →</button>
            `
          );
        }
      }

      orsLab.flames.forEach(f => { f.y += f.vy * dt; f.life -= 2.0 * dt; });
      orsLab.flames = orsLab.flames.filter(f => f.life > 0.05 && f.y < 3.0);
      orsLab.steams.forEach(s => { s.y += s.vy * dt; s.s += 0.35 * dt; s.life -= 0.55 * dt; });
      orsLab.steams = orsLab.steams.filter(s => s.life > 0.04);
      orsLab.sgltParticles.forEach(p => { p.y -= p.vy * dt; });
      orsLab.sgltParticles = orsLab.sgltParticles.filter(p => p.y > 4.9);

      drawOrsVoxelScene(ts);
      orsLab.rafId = requestAnimationFrame(orsLoop);
    }

    function drawOrsVoxelScene(ts) {
      const w = orsLab.w;
      const h = orsLab.h;
      orsCtx.clearRect(0, 0, w, h);

      const bgGrad = orsCtx.createRadialGradient(w * 0.5, h * 0.3, 18, w * 0.5, h * 0.55, Math.max(w, h) * 0.72);
      bgGrad.addColorStop(0, '#122938');
      bgGrad.addColorStop(1, '#070f19');
      orsCtx.fillStyle = bgGrad;
      orsCtx.fillRect(0, 0, w, h);

      orsCtx.strokeStyle = 'rgba(96, 179, 147, 0.07)';
      orsCtx.lineWidth = 1;
      for (let gx = 20; gx < w; gx += 28) {
        orsCtx.beginPath(); orsCtx.moveTo(gx + 0.5, 0); orsCtx.lineTo(gx + 0.5, h); orsCtx.stroke();
      }
      for (let gy = 20; gy < h; gy += 28) {
        orsCtx.beginPath(); orsCtx.moveTo(0, gy + 0.5); orsCtx.lineTo(w, gy + 0.5); orsCtx.stroke();
      }

      const cosY = Math.cos(orsLab.camYaw);
      const sinY = Math.sin(orsLab.camYaw);
      const cosP = Math.cos(orsLab.camPitch);
      const sinP = Math.sin(orsLab.camPitch);
      const safe = typeof getFull3DSafeBox === 'function'
        ? getFull3DSafeBox(w, h)
        : { safeH: h, safeCy: h * 0.55 };
      const mobileOverviewBoost = (w < 480 && orsLab.overviewMode) ? 1.12 : 1.0;
      const scale = Math.min(Math.min(w * 0.056, safe.safeH * 0.074) * orsLab.camZoom * mobileOverviewBoost, 38);
      const ox = w * 0.5;
      const oy = safe.safeCy + safe.safeH * (orsLab.overviewMode ? 0.05 : 0.08);

      const proj = (wx, wy, wz) => {
        const dx = wx - orsLab.camX;
        const dy = wy - orsLab.camY;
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

      // LAYER 0: 营地医疗区草地石基座
      addBox(-17.5, -1.15, -5.2, 35, 0.95, 10.4, '#36614a', '#284938', '#1e382b', 1, 'rgba(8,16,24,0.38)', 0);
      addBox(-17.5, -2.35, -5.2, 35, 1.2, 10.4, '#293747', '#202b38', '#17202b', 1, 'rgba(8,14,22,0.35)', 0);
      addBox(-14.2, -0.2, -3.5, 6.4, 0.35, 7.0, '#4a5f74', '#364658', '#293645', 1, 'rgba(10,18,28,0.42)', 0);
      addBox(-3.4, -0.2, -3.5, 6.8, 0.35, 7.0, '#4a5f74', '#364658', '#293645', 1, 'rgba(10,18,28,0.42)', 0);
      addBox(7.6, -0.2, -3.5, 6.8, 0.35, 7.0, '#4a5f74', '#364658', '#293645', 1, 'rgba(10,18,28,0.42)', 0);

      // ================= STATION 1 (x = -11): 3D 沸水灭菌灶 =================
      const s1x = -11;
      addBox(s1x - 2.4, 0.15, -2.4, 4.8, 2.4, 1.1, '#617282', '#4a5866', '#36424e', 1, 'rgba(8,14,22,0.4)', 1);
      addBox(s1x - 2.4, 0.15, 1.3, 1.3, 2.4, 1.1, '#617282', '#4a5866', '#36424e', 1, 'rgba(8,14,22,0.4)', 1);
      addBox(s1x + 1.1, 0.15, 1.3, 1.3, 2.4, 1.1, '#617282', '#4a5866', '#36424e', 1, 'rgba(8,14,22,0.4)', 1);
      addBox(s1x - 1.1, 1.85, 1.3, 2.2, 0.7, 1.1, '#617282', '#4a5866', '#36424e', 1, 'rgba(8,14,22,0.4)', 1);
      addBox(s1x - 2.4, 0.15, -1.3, 1.1, 2.4, 2.6, '#5a6a7a', '#455260', '#333e4a', 1, 'rgba(8,14,22,0.4)', 1);
      addBox(s1x + 1.3, 0.15, -1.3, 1.1, 2.4, 2.6, '#5a6a7a', '#455260', '#333e4a', 1, 'rgba(8,14,22,0.4)', 1);
      addBox(s1x - 1.1, 0.22, -0.8, 2.2, 0.4, 1.6, orsLab.boiling ? '#eb6b2f' : '#4f3827', '#3b281c', '#291b12', 1, null, 1);
      orsLab.flames.forEach(f => {
        addBox(f.x, f.y, f.z, f.s, f.s * 1.2, f.s, '#ffe694', '#f78d39', '#c44b19', Math.min(1, f.life), null, 1);
      });
      // 透明陶壶与内部水体（未灭菌偏浑青 -> 灭菌清亮翠蓝）
      const wTop = orsLab.germ <= 5 ? '#7fe6c8' : '#7ea892';
      const wSide = orsLab.germ <= 5 ? '#4ca890' : '#587867';
      addBox(s1x - 1.75, 2.75, -1.75, 3.5, 2.3, 3.5, wTop, '#5ec4a8', wSide, 0.65, null, 2);
      addBox(s1x - 2.05, 2.55, -2.05, 4.1, 3.0, 4.1, 'rgba(195,232,255,0.16)', 'rgba(155,200,235,0.16)', 'rgba(110,160,198,0.18)', 0.9, 'rgba(224,185,114,0.75)', 2);
      orsLab.steams.forEach(s => {
        addBox(s.x, s.y, s.z, s.s, s.s, s.s, '#f5faff', '#d9e8f5', '#bdd2e6', Math.max(0.08, s.life * 0.56), null, 2);
      });

      // ================= STATION 2 (x = 0): 3D ORS 精密配液台 =================
      const s2x = 0;
      // 木质实验桌
      addBox(s2x - 2.9, 1.85, -2.2, 5.8, 0.42, 4.4, '#8f6944', '#705032', '#543b24', 1, 'rgba(10,16,24,0.4)', 1);
      addBox(s2x - 2.6, 0.15, -1.9, 0.45, 1.7, 0.45, '#6e4f32', '#543b24', '#3d2a19', 1, null, 1);
      addBox(s2x + 2.15, 0.15, -1.9, 0.45, 1.7, 0.45, '#6e4f32', '#543b24', '#3d2a19', 1, null, 1);
      addBox(s2x - 2.6, 0.15, 1.45, 0.45, 1.7, 0.45, '#6e4f32', '#543b24', '#3d2a19', 1, null, 1);
      addBox(s2x + 2.15, 0.15, 1.45, 0.45, 1.7, 0.45, '#6e4f32', '#543b24', '#3d2a19', 1, null, 1);
      // 桌上精盐罐（左）与蔗糖罐（右）
      addBox(s2x - 2.55, 2.27, -1.35, 1.15, 1.45, 1.15, '#f5fbff', '#dce8f2', '#b8cbe0', 1, 'rgba(214,171,98,0.65)', 1);
      addBox(s2x + 1.40, 2.27, -1.35, 1.15, 1.45, 1.15, '#fae0a2', '#deb96a', '#b59045', 1, 'rgba(214,171,98,0.65)', 1);
      // 中央 1L 透明玻璃配液量杯 + 液体（颜色随渗透压变化）
      const osm = calcOrsOsm();
      const bTop = osm > 290 ? '#e88b6d' : (osm >= 190 && osm <= 285 ? '#7ce6c2' : '#74c8e8');
      const bSide = osm > 290 ? '#b85b42' : (osm >= 190 && osm <= 285 ? '#48a888' : '#448ca8');
      addBox(s2x - 1.05, 2.38, -1.05, 2.1, 2.6, 2.1, bTop, '#5cb4d4', bSide, 0.62, null, 2);
      addBox(s2x - 1.25, 2.27, -1.25, 2.5, 3.2, 2.5, 'rgba(195,232,255,0.16)', 'rgba(155,200,235,0.15)', 'rgba(110,160,198,0.17)', 0.9, 'rgba(235,208,151,0.78)', 2);
      orsLab.pours.forEach(p => {
        addBox(s2x + p.x, p.y, p.z, 0.28, 0.28, 0.28, p.c, p.c, '#b8c8d8', 1, null, 1);
      });

      // ================= STATION 3 (x = +11): 营地急诊床 + 3D 小肠 SGLT1 微观剖面 =================
      const s3x = 11;
      // 木床与草席
      addBox(s3x - 2.6, 0.85, -1.2, 5.2, 0.55, 2.8, '#8a6642', '#6b4d30', '#4f3822', 1, 'rgba(10,16,24,0.38)', 1);
      addBox(s3x - 2.4, 0.15, -1.0, 0.45, 0.7, 0.45, '#5e4328', '#47321d', '#332314', 1, null, 1);
      addBox(s3x + 1.95, 0.15, -1.0, 0.45, 0.7, 0.45, '#5e4328', '#47321d', '#332314', 1, null, 1);
      addBox(s3x - 2.4, 0.15, 0.95, 0.45, 0.7, 0.45, '#5e4328', '#47321d', '#332314', 1, null, 1);
      addBox(s3x + 1.95, 0.15, 0.95, 0.45, 0.7, 0.45, '#5e4328', '#47321d', '#332314', 1, null, 1);
      // 躺卧的 3D 方块村民病人（面色随血容量由苍白灰青 -> 健康红润！）
      const healthy = orsLab.patientHp >= 75;
      const pFace = healthy ? '#f5c7a3' : '#b8c4c2';
      addBox(s3x - 2.2, 1.42, -0.55, 1.25, 1.15, 1.25, pFace, '#d9ab89', '#ba8c6d', 1, 'rgba(10,16,24,0.3)', 1); // 病人头部
      addBox(s3x - 0.92, 1.42, -0.70, 2.75, 0.92, 1.55, '#4b6c61', '#385249', '#283c35', 1, 'rgba(10,16,24,0.3)', 1); // 病人盖被
      addBox(s3x + 1.85, 1.42, -0.55, 0.65, 0.68, 1.25, '#5c4a3c', '#45372c', '#332820', 1, null, 1); // 病人脚部

      // 悬浮在急诊床上方的「3D 小肠上皮细胞 SGLT1 协同转运全息剖面」
      if (orsLab.step === 3 || orsLab.overviewMode) {
        // 顶部肠腔液层（半透明淡蓝）
        addBox(s3x - 2.5, 7.6, -2.5, 5.0, 1.3, 1.8, 'rgba(120,210,240,0.22)', 'rgba(95,180,215,0.22)', 'rgba(72,145,180,0.24)', 0.85, 'rgba(120,210,240,0.55)', 2);
        // 中层小肠上皮细胞膜 + 两个醒目的天蓝 SGLT1 协同转运通道方块
        addBox(s3x - 2.5, 6.2, -2.5, 1.5, 1.4, 1.8, '#d99878', '#bd7a5b', '#965d43', 0.92, 'rgba(20,16,14,0.35)', 1);
        addBox(s3x - 1.0, 6.2, -2.5, 0.9, 1.4, 1.8, '#5eb8f0', '#3f98d4', '#2a77ad', 0.95, 'rgba(220,245,255,0.75)', 1); // SGLT1 通道 1
        addBox(s3x - 0.1, 6.2, -2.5, 1.1, 1.4, 1.8, '#d99878', '#bd7a5b', '#965d43', 0.92, 'rgba(20,16,14,0.35)', 1);
        addBox(s3x + 1.0, 6.2, -2.5, 0.9, 1.4, 1.8, '#5eb8f0', '#3f98d4', '#2a77ad', 0.95, 'rgba(220,245,255,0.75)', 1); // SGLT1 通道 2
        addBox(s3x + 1.9, 6.2, -2.5, 0.6, 1.4, 1.8, '#d99878', '#bd7a5b', '#965d43', 0.92, 'rgba(20,16,14,0.35)', 1);
        // 底层毛细血管红流层
        addBox(s3x - 2.5, 4.9, -2.5, 5.0, 1.3, 1.8, 'rgba(218,86,86,0.45)', 'rgba(186,62,62,0.55)', 'rgba(145,45,45,0.6)', 0.9, 'rgba(240,120,120,0.65)', 2);
        // 正在穿越 SGLT1 的 Na+(金)、葡萄糖(翠绿)、H2O(天蓝) 3D 粒子方块
        orsLab.sgltParticles.forEach(p => {
          const c = p.kind === 'na' ? ['#ffe07d', '#e0b748', '#b58d2b']
                  : (p.kind === 'glu' ? ['#7ef0be', '#4ec995', '#349c70'] : ['#8ae8ff', '#56c5e6', '#389dbf']);
          addBox(p.x, p.y, p.z, 0.34, 0.34, 0.34, c[0], c[1], c[2], 1, null, 1);
        });
      }

      // ================= 3D 像素方块主角（跟随步骤移动、操作实验、端 ORS 喂药！） =================
      const oHeroTarget = orsLab.step === 1 ? -11 : (orsLab.step === 2 ? 0 : 11);
      const oHeroWalking = Math.abs(orsLab.heroX - oHeroTarget) > 0.25;
      const oHeroAct = orsLab.ended
        ? 'happy'
        : (orsLab.failedType
          ? 'panic'
          : ((orsLab.boiling || orsLab.feeding || orsLab.pours.length > 0) ? 'work' : 'idle'));
      addVoxelProtagonist(addBox, orsLab.heroX - 3.0, -0.18, 3.55, ts, {
        walking: oHeroWalking,
        action: oHeroAct,
        holding: orsLab.step === 3 ? 'ors' : null
      });

      // 6 面屏幕空间背面剔除 + 分层绘制
      const drawFaceIfVisible = (pts, fill, stroke) => {
        const ax = pts[1].sx - pts[0].sx;
        const ay = pts[1].sy - pts[0].sy;
        const bx = pts[2].sx - pts[0].sx;
        const by = pts[2].sy - pts[0].sy;
        if (ax * by - ay * bx >= 0) return;
        orsCtx.beginPath();
        orsCtx.moveTo(pts[0].sx, pts[0].sy);
        for (let i = 1; i < pts.length; i++) orsCtx.lineTo(pts[i].sx, pts[i].sy);
        orsCtx.closePath();
        orsCtx.fillStyle = fill;
        orsCtx.fill();
        orsCtx.strokeStyle = stroke || fill;
        orsCtx.lineWidth = stroke ? 1.05 : 0.65;
        orsCtx.lineJoin = 'round';
        orsCtx.stroke();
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

          orsCtx.save();
          orsCtx.globalAlpha = b.alpha;
          drawFaceIfVisible([p001, p101, p111, p011], b.frontC, b.edge);
          drawFaceIfVisible([p100, p000, p010, p110], b.backC,  b.edge);
          drawFaceIfVisible([p101, p100, p110, p111], b.sideC,  b.edge);
          drawFaceIfVisible([p000, p001, p011, p010], b.frontC, b.edge);
          drawFaceIfVisible([p011, p111, p110, p010], b.topC,   b.edge);
          drawFaceIfVisible([p000, p100, p101, p001], b.sideC,  b.edge);
          orsCtx.restore();
        });
      });

      // 3D 锚点实时数据标签
      const anchor = orsLab.step === 1
        ? { x: -11, y: 6.4, z: 0, label: `沸水灭菌灶 · 病原 ${orsLab.germ <= 5 ? '已清零' : Math.round(orsLab.germ) + '%'}`, dot: orsLab.germ <= 5 ? '#60b393' : '#d26255' }
        : (orsLab.step === 2
          ? { x: 0, y: 6.2, z: 0, label: `ORS 配液台 · ${osm} mOsm/L`, dot: osm > 290 ? '#d26255' : (osm >= 190 && osm <= 285 ? '#60b393' : '#6ca8de') }
          : { x: 11, y: 9.6, z: -1.6, label: `SGLT1 协同转运 · 血容量 ${Math.round(orsLab.patientHp)}%`, dot: orsLab.patientHp >= 80 ? '#60b393' : '#df9f4c' });

      const ap = proj(anchor.x, anchor.y, anchor.z);
      const pillX = Math.max(106, Math.min(w - 106, Math.round(ap.sx)));
      const pillY = Math.max(46, Math.min(h - 56, Math.round(ap.sy - 14)));
      orsCtx.save();
      orsCtx.strokeStyle = 'rgba(235, 208, 151, 0.6)';
      orsCtx.lineWidth = 1.25;
      orsCtx.beginPath();
      orsCtx.moveTo(ap.sx, ap.sy + 4);
      orsCtx.lineTo(pillX, pillY + 11);
      orsCtx.stroke();

      orsCtx.font = '600 11.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      const tw = orsCtx.measureText(anchor.label).width;
      const pw = Math.round(tw + 30);
      const ph = 24;
      orsCtx.fillStyle = 'rgba(9, 17, 27, 0.9)';
      orsCtx.strokeStyle = 'rgba(96, 179, 147, 0.65)';
      orsCtx.lineWidth = 1;
      orsCtx.beginPath();
      if (orsCtx.roundRect) orsCtx.roundRect(pillX - pw / 2, pillY - ph / 2, pw, ph, 12);
      else orsCtx.rect(pillX - pw / 2, pillY - ph / 2, pw, ph);
      orsCtx.fill();
      orsCtx.stroke();

      orsCtx.fillStyle = anchor.dot;
      orsCtx.beginPath();
      orsCtx.arc(pillX - pw / 2 + 12, pillY, 3.6, 0, Math.PI * 2);
      orsCtx.fill();

      orsCtx.fillStyle = '#eef3f8';
      orsCtx.textAlign = 'left';
      orsCtx.textBaseline = 'middle';
      orsCtx.fillText(anchor.label, pillX - pw / 2 + 20, pillY + 0.5);
      orsCtx.restore();
    }

