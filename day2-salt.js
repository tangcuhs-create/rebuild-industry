    /* -------------------------------------------------------------------------
       10.5 DAY 02 · 3D 像素方块剖面化工厂（#stage-salt · 纯 Canvas 轻量体素引擎）
    ------------------------------------------------------------------------- */
    const saltCanvas = document.getElementById('salt-canvas');
    const saltCtx = saltCanvas.getContext('2d');
    const saltLab = {
      step: 1,              // 1: 砂炭过滤塔, 2: 草木灰沉淀缸, 3: 柴火土灶蒸发炉
      mud: 100,             // 100 -> 0
      filtering: false,
      filterProg: 0,        // 0 -> 1
      ashCount: 0,          // 最佳区间 3 ~ 5 勺
      mgLevel: 95,          // 95 -> ~10
      flocs: [],            // 3D 白色沉淀方块粒子
      drops: [],            // 3D 下落液滴方块
      flowDrops: [],        // 竹管流动水方块
      bubbles: [],          // 锅内气泡方块
      steams: [],           // 锅上 3D 白汽/黑烟方块
      flames: [],           // 灶膛 3D 火焰方块
      crystals: [],         // 锅底 3D 雪白 NaCl 结晶方块
      fire: 0,              // 0 ~ 100
      evap: 0,              // 0 ~ 100
      ended: false,
      failedType: null,
      overviewMode: false,  // false: 聚焦当前工位, true: 全景鸟瞰三座装置
      // 3D 相机参数（支持平滑插值 + 拖拽旋转）
      camYaw: -0.52,
      camPitch: 0.44,
      targetYaw: -0.52,
      targetPitch: 0.44,
      heroX: -11,
      heroAction: 'idle',
      heroActUntil: 0,
      camX: -11,
      camY: 4.2,
      camZoom: 1.18,
      dragging: false,
      dragLastX: 0,
      dragLastY: 0,
      rafId: null,
      lastTs: 0,
      w: 560,
      h: 340
    };

    function initSaltLab(resetAll = true) {
      if (resetAll) {
        saltLab.step = 1;
        saltLab.mud = 100;
        saltLab.filtering = false;
        saltLab.filterProg = 0;
        saltLab.ashCount = 0;
        saltLab.mgLevel = 95;
        saltLab.fire = 0;
        saltLab.evap = 0;
        saltLab.ended = false;
        saltLab.failedType = null;
        saltLab.overviewMode = false;
        saltLab.flocs = [];
        saltLab.drops = [];
        saltLab.flowDrops = [];
        saltLab.bubbles = [];
        saltLab.steams = [];
        saltLab.flames = [];
        saltLab.crystals = [];
        if (typeof app !== 'undefined') app.saltMistakes = 0;
        if (typeof initSalt1Lab === 'function') initSalt1Lab();
        if (typeof initSalt2Lab === 'function') initSalt2Lab();
        if (typeof initSalt3Lab === 'function') initSalt3Lab();
      }
      const slider = document.getElementById('salt-fire-slider');
      if (slider) slider.value = String(saltLab.fire);
      updateSaltCamBtn();
      updateSaltUI();
    }

    function updateSaltCamBtn() {
      const btn = document.getElementById('btn-salt-cam-mode');
      if (btn) btn.textContent = saltLab.overviewMode ? '🔍 聚焦当前工位' : '🌐 全景总览';
    }

    document.getElementById('btn-salt-cam-mode').addEventListener('click', () => {
      saltLab.overviewMode = !saltLab.overviewMode;
      updateSaltCamBtn();
    });

    // 支持鼠标与触屏拖拽 3D 旋转视角
    (function bindSaltOrbit() {
      const wrap = saltCanvas.parentElement;
      const startDrag = (x, y) => {
        saltLab.dragging = true;
        saltLab.dragLastX = x;
        saltLab.dragLastY = y;
        wrap.style.cursor = 'grabbing';
      };
      const moveDrag = (x, y) => {
        if (!saltLab.dragging) return;
        const dx = x - saltLab.dragLastX;
        const dy = y - saltLab.dragLastY;
        saltLab.dragLastX = x;
        saltLab.dragLastY = y;
        saltLab.targetYaw += dx * 0.009;
        saltLab.targetPitch = Math.max(0.22, Math.min(0.76, saltLab.targetPitch + dy * 0.006));
      };
      const endDrag = () => {
        saltLab.dragging = false;
        wrap.style.cursor = 'grab';
      };
      saltCanvas.addEventListener('mousedown', e => startDrag(e.clientX, e.clientY));
      window.addEventListener('mousemove', e => moveDrag(e.clientX, e.clientY));
      window.addEventListener('mouseup', endDrag);
      saltCanvas.addEventListener('touchstart', e => {
        if (e.touches.length === 1) startDrag(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      saltCanvas.addEventListener('touchmove', e => {
        if (e.touches.length === 1 && saltLab.dragging) moveDrag(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      saltCanvas.addEventListener('touchend', endDrag);
    })();

    function enterSaltLab() {
      if (saltLab.ended) {
        if (typeof hideSaltFeedback === 'function') hideSaltFeedback();
        initSaltLab(true);
      }
      if (saltLab.step === 1 && typeof enterSalt1Lab === 'function') {
        updateSaltUI();
        enterSalt1Lab();
        return;
      }
      if (saltLab.step === 2 && typeof enterSalt2Lab === 'function') {
        updateSaltUI();
        enterSalt2Lab();
        return;
      }
      if (saltLab.step === 3 && typeof enterSalt3Lab === 'function') {
        updateSaltUI();
        enterSalt3Lab();
        return;
      }
      resizeSaltCanvas();
      updateSaltUI();
      if (!saltLab.rafId) {
        saltLab.lastTs = performance.now();
        saltLab.rafId = requestAnimationFrame(saltLoop);
      }
    }

    function resizeSaltCanvas() {
      if (!saltCanvas) return;
      const wrap = saltCanvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      saltLab.w = rect.width;
      saltLab.h = rect.height;
      saltCanvas.width = Math.round(rect.width * dpr);
      saltCanvas.height = Math.round(rect.height * dpr);
      saltCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', () => {
      if (app.stage === 4) resizeSaltCanvas();
    });

    function setSaltFeedback(type, head, text, actionsHtml = '') {
      const fb = document.getElementById('salt-feedback');
      if (!fb) return;
      fb.classList.remove('hidden', 'is-pass', 'is-fail');
      fb.classList.add(type === 'pass' ? 'is-pass' : 'is-fail');
      fb.innerHTML = `
        <div class="result-head">${head}</div>
        <div class="result-text">${text}</div>
        ${actionsHtml ? `<div class="result-actions">${actionsHtml}</div>` : ''}
      `;
    }

    function hideSaltFeedback() {
      const fb = document.getElementById('salt-feedback');
      if (fb) fb.classList.add('hidden');
    }

    function updateSaltUI() {
      document.querySelectorAll('#salt-steps .lab-step').forEach(el => {
        const st = Number(el.dataset.sstep);
        el.classList.toggle('is-now', st === saltLab.step);
        el.classList.toggle('is-done', st < saltLab.step || (saltLab.ended && !saltLab.failedType));
      });

      const s1Wrap = document.getElementById('salt1-stage-wrap');
      const s2Wrap = document.getElementById('salt2-stage-wrap');
      const s3Wrap = document.getElementById('salt3-stage-wrap');
      const legacyWrap = document.getElementById('salt-legacy-wrap');
      const useSalt1 = Boolean(s1Wrap && typeof enterSalt1Lab === 'function');
      const useSalt2 = Boolean(s2Wrap && typeof enterSalt2Lab === 'function');
      const useSalt3 = Boolean(s3Wrap && typeof enterSalt3Lab === 'function');
      const showLegacy = !((useSalt1 && saltLab.step === 1) || (useSalt2 && saltLab.step === 2) || (useSalt3 && saltLab.step === 3));
      if (s1Wrap) s1Wrap.classList.toggle('hidden', !(useSalt1 && saltLab.step === 1));
      if (s2Wrap) s2Wrap.classList.toggle('hidden', !(useSalt2 && saltLab.step === 2));
      if (s3Wrap) s3Wrap.classList.toggle('hidden', !(useSalt3 && saltLab.step === 3));
      if (legacyWrap) legacyWrap.classList.toggle('hidden', !showLegacy);
      if (useSalt1 && saltLab.step === 1 && app.stage === 4) {
        requestAnimationFrame(() => enterSalt1Lab());
      } else if (useSalt2 && saltLab.step === 2 && app.stage === 4) {
        requestAnimationFrame(() => enterSalt2Lab());
      } else if (useSalt3 && saltLab.step === 3 && app.stage === 4) {
        requestAnimationFrame(() => enterSalt3Lab());
      } else if (showLegacy && app.stage === 4 && !saltLab.rafId) {
        requestAnimationFrame(() => enterSaltLab());
      }

      document.getElementById('salt-ctrl-1').classList.toggle('hidden', useSalt1 || saltLab.step !== 1);
      document.getElementById('salt-ctrl-2').classList.toggle('hidden', useSalt2 || saltLab.step !== 2);
      document.getElementById('salt-ctrl-3').classList.toggle('hidden', useSalt3 || saltLab.step !== 3);

      const mudPct = Math.round(saltLab.mud);
      document.getElementById('salt-val-mud').textContent = `${mudPct}%`;
      const mudBar = document.getElementById('salt-bar-mud');
      mudBar.style.width = `${mudPct}%`;
      mudBar.style.background = mudPct > 30 ? '#a8794f' : '#60b393';

      const mgPct = Math.round(saltLab.mgLevel);
      const mgLabel = saltLab.ashCount >= 6
        ? '碱过量'
        : (mgPct <= 22 ? '低(达标)' : (mgPct <= 55 ? '中' : '高'));
      document.getElementById('salt-val-mg').textContent = mgLabel;
      const mgBar = document.getElementById('salt-bar-mg');
      mgBar.style.width = `${Math.max(8, mgPct)}%`;
      mgBar.style.background = saltLab.ashCount >= 6
        ? '#df9f4c'
        : (mgPct <= 22 ? '#60b393' : '#d26255');

      const evapPct = Math.round(saltLab.evap);
      document.getElementById('salt-val-evap').textContent = `${evapPct}%`;
      const evapBar = document.getElementById('salt-bar-evap');
      evapBar.style.width = `${evapPct}%`;
      evapBar.style.background = evapPct > 90
        ? '#d26255'
        : (evapPct >= 68 ? '#60b393' : '#6ca8de');

      document.getElementById('salt-ash-count').textContent = String(saltLab.ashCount);

      const fireLbl = document.getElementById('salt-fire-label');
      if (saltLab.fire === 0) fireLbl.textContent = '熄火';
      else if (saltLab.fire < 35) fireLbl.textContent = '文火';
      else if (saltLab.fire < 75) fireLbl.textContent = '中火';
      else fireLbl.textContent = '猛火';

      const tag = document.getElementById('salt-canvas-tag');
      const hint = document.getElementById('salt-canvas-hint');
      if (saltLab.step === 1) {
        tag.textContent = 'STATION 01 // 3D 砂炭过滤塔';
        hint.textContent = saltLab.filtering
          ? '泥水正穿过砾石/河沙/木炭剖面层，清卤经竹管流入反应缸…'
          : '可拖动 3D 旋转视角 · 点击下方按钮倒入浑浊粗卤';
      } else if (saltLab.step === 2) {
        tag.textContent = 'STATION 02 // 3D 草木灰沉淀缸';
        if (saltLab.ashCount === 0) {
          hint.textContent = '透明反应缸中仍溶着致泻 Mg²⁺，逐勺滴加草木灰碱液沉淀它';
        } else if (saltLab.ashCount < 3) {
          hint.textContent = '缸内开始析出白色絮状方块沉淀！苦卤未除尽，继续滴加';
        } else if (saltLab.ashCount <= 5) {
          hint.textContent = '✓ 沉淀已在缸底沉实、上液清亮！点击撇去沉淀上灶熬煮';
        } else {
          hint.textContent = '⚠ 草木灰加过头了！卤水呈强碱琥珀色，直接熬会烧嘴';
        }
      } else {
        tag.textContent = 'STATION 03 // 3D 柴火蒸发结晶炉';
        if (saltLab.ended && !saltLab.failedType) {
          hint.textContent = '✓ 雪白 NaCl 方块结晶提纯成功！可切「全景总览」欣赏全套装置';
        } else if (saltLab.evap > 90) {
          hint.textContent = '💥 烧干过头！锅底已结出灰黄苦卤硬块并冒出黑烟';
        } else if (saltLab.evap >= 68) {
          hint.textContent = '✨ 锅底雪白盐晶大量析出！趁黄金窗口点击「立即捞出精盐」';
        } else if (saltLab.fire === 0) {
          hint.textContent = '拖动下方火候滑块点燃 3D 像素灶火，观察液面下降与结晶';
        } else {
          hint.textContent = '灶火加热浓缩中，盯紧右侧标尺与锅底雪白盐晶（别烧干！）';
        }
      }
    }

    document.getElementById('btn-salt-filter').addEventListener('click', () => {
      if (saltLab.step !== 1 || saltLab.filtering) return;
      hideSaltFeedback();
      saltLab.filtering = true;
      saltLab.filterProg = 0;
      kickGears(12);
      updateSaltUI();
    });

    document.getElementById('btn-salt-skip-filter').addEventListener('click', e => {
      emitParticles(e.currentTarget, 'smoke', 18);
      kickGears(-12);
      setSaltFeedback(
        'fail',
        '💥 翻车：熬出一锅「牙碜泥巴盐」',
        '没过砂炭过滤塔就直接开火熬干，泥沙、腐殖质和寄生虫卵全被锁进了盐块里，咬一口全是沙子。先老老实实过一遍砂炭过滤！',
        `<button type="button" class="ghost-btn" onclick="openPrinciple('salt')">📖 查看制盐原理</button>`
      );
    });

    document.getElementById('btn-salt-ash').addEventListener('click', () => {
      if (saltLab.step !== 2) return;
      hideSaltFeedback();
      saltLab.ashCount += 1;
      saltLab.mgLevel = Math.max(10, 95 - saltLab.ashCount * 22);
      kickGears(8);

      // 3D 碱液滴落方块
      for (let i = 0; i < 4; i++) {
        saltLab.drops.push({
          x: (Math.random() - 0.5) * 0.9,
          y: 7.4 + i * 0.55,
          z: (Math.random() - 0.5) * 0.9,
          vy: 5.5 + Math.random() * 1.6
        });
      }
      // 3D 白色絮状沉淀方块
      if (saltLab.ashCount <= 5) {
        for (let i = 0; i < 14; i++) {
          saltLab.flocs.push({
            x: (Math.random() - 0.5) * 3.8,
            y: 3.4 + Math.random() * 1.9,
            z: (Math.random() - 0.5) * 3.8,
            vy: 0.7 + Math.random() * 0.7,
            s: 0.34 + Math.random() * 0.22,
            settled: false
          });
        }
      }
      updateSaltUI();
    });

    document.getElementById('btn-salt-reset-step2').addEventListener('click', () => {
      hideSaltFeedback();
      saltLab.ashCount = 0;
      saltLab.mgLevel = 95;
      saltLab.flocs = [];
      saltLab.drops = [];
      updateSaltUI();
    });

    document.getElementById('btn-salt-decant').addEventListener('click', e => {
      if (saltLab.step !== 2) return;
      if (saltLab.ashCount < 3) {
        emitParticles(e.currentTarget, 'smoke', 16);
        kickGears(-10);
        setSaltFeedback(
          'fail',
          '💥 苦卤还没除干净！',
          `你只加了 ${saltLab.ashCount} 勺草木灰碱液，卤水里还残留大量 Mg²⁺。继续滴加到 3~5 勺，让白色氢氧化镁/碳酸钙絮状沉淀充分沉底再上灶。`,
          `<button type="button" class="ghost-btn" onclick="openPrinciple('salt')">📖 查看除苦卤原理</button>`
        );
        return;
      }
      if (saltLab.ashCount >= 6) {
        emitParticles(e.currentTarget, 'smoke', 18);
        kickGears(-12);
        setSaltFeedback(
          'fail',
          '💥 翻车：熬出「烧嘴强碱盐」',
          `草木灰碱液加到了 ${saltLab.ashCount} 勺，过量的碳酸钾让卤水变成强碱性涩水，吃下去会刺激胃黏膜。点「重配卤水」把用量控制在 3~5 勺！`,
          `<button type="button" class="ghost-btn" onclick="openPrinciple('salt')">📖 查看原理</button>`
        );
        return;
      }
      hideSaltFeedback();
      saltLab.step = 3;
      saltLab.fire = 0;
      saltLab.evap = 0;
      saltLab.ended = false;
      saltLab.failedType = null;
      saltLab.crystals = [];
      document.getElementById('salt-fire-slider').value = '0';
      emitParticles(e.currentTarget, 'steam', 14);
      kickGears(14);
      updateSaltUI();
    });

    document.getElementById('salt-fire-slider').addEventListener('input', e => {
      if (saltLab.ended) return;
      saltLab.fire = Number(e.target.value);
      updateSaltUI();
    });

    document.getElementById('btn-salt-restart').addEventListener('click', () => {
      hideSaltFeedback();
      saltLab.fire = 0;
      saltLab.evap = 0;
      saltLab.ended = false;
      saltLab.failedType = null;
      saltLab.crystals = [];
      saltLab.bubbles = [];
      saltLab.steams = [];
      saltLab.flames = [];
      document.getElementById('salt-fire-slider').value = '0';
      updateSaltUI();
    });

    document.getElementById('btn-salt-scoop').addEventListener('click', e => {
      if (saltLab.step !== 3 || saltLab.ended) return;
      if (saltLab.evap < 68) {
        emitParticles(e.currentTarget, 'smoke', 12);
        setSaltFeedback(
          'fail',
          '🥄 捞了一勺清汤寡水',
          `当前蒸发浓缩度只有 ${Math.round(saltLab.evap)}%，氯化钠还没达到饱和析出点（36g/100mL）。调大灶膛火候继续熬，等锅底浮现雪白盐晶再捞！`
        );
        return;
      }
      if (saltLab.evap <= 90) {
        saltLab.ended = true;
        saltLab.failedType = null;
        saltLab.fire = 0;
        document.getElementById('salt-fire-slider').value = '0';
        app.stage4Passed = true;
        app.unlocked.add('C1');
        app.unlocked.add('C2');
        if (app.maxStageReached < 5) app.maxStageReached = 5;
        saveGame();
        updateStepper();
        emitParticles(e.currentTarget, 'steam', 24);
        kickGears(20);
        updateSaltUI();

        setSaltFeedback(
          'pass',
          '✓ 提纯成功！收获第一批雪白精盐（C1 / C2 已点亮）',
          '你精准卡在 NaCl 率先析出的黄金窗口捞盐并舍弃了底部苦卤母液！这批精盐不仅能保命补钠，也是下一章 Day 03 配制口服补液盐 (ORS) 的核心原料。',
          `
            <button type="button" class="ghost-btn" onclick="openPrinciple('salt')">📖 查看分段结晶原理</button>
            <button type="button" class="ghost-btn" onclick="goToStage(5)">💧 直达 ORS 急诊台</button>
            <button type="button" class="cta-btn" style="padding:10px 22px; font-size:13.5px;" onclick="goToStage('map')">🗺 返回大地图（已解锁 ORS 急诊台）→</button>
          `
        );
      }
    });

    function triggerSaltOverboil() {
      saltLab.ended = true;
      saltLab.failedType = 'overboil';
      saltLab.fire = 0;
      document.getElementById('salt-fire-slider').value = '0';
      emitParticles(saltCanvas, 'smoke', 24);
      kickGears(-16);
      updateSaltUI();
      setSaltFeedback(
        'fail',
        '💥 翻车：烧干过头，苦卤全析出了！',
        '贪心把整锅水彻底烧干，易溶于水的氯化镁（MgCl₂）最后全跟着结晶出来。古代吃这种发黄发苦的粗盐会引发渗透性剧烈腹泻——正好给你提前体验了一把 Day 03 急诊台！点「重来一锅」，在 70%~88% 析出雪白盐晶时果断捞出并倒掉母液。',
        `
          <button type="button" class="ghost-btn" onclick="openPrinciple('salt')">📖 查看苦卤原理</button>
          <button type="button" class="cta-btn" style="padding:9px 18px; font-size:13px;" onclick="document.getElementById('btn-salt-restart').click()">↺ 重来一锅</button>
        `
      );
    }

    function saltLoop(ts) {
      if (app.stage !== 4 || (saltLab.step === 1 && typeof enterSalt1Lab === 'function') || (saltLab.step === 2 && typeof enterSalt2Lab === 'function') || (saltLab.step === 3 && typeof enterSalt3Lab === 'function')) {
        saltLab.rafId = null;
        return;
      }
      const dt = Math.min(0.05, (ts - saltLab.lastTs) / 1000);
      saltLab.lastTs = ts;

      // 平滑相机跟踪（聚焦当前工位 vs 全景鸟瞰）
      const goalX = saltLab.overviewMode ? 0 : (saltLab.step === 1 ? -11 : (saltLab.step === 2 ? 0 : 11));
      const goalY = saltLab.overviewMode ? 3.2 : 4.2;
      const goalZoom = saltLab.overviewMode ? 0.68 : 1.18;
      const lerp = 1 - Math.exp(-6.5 * dt);
      const heroGoalX = saltLab.step === 1 ? -11 : (saltLab.step === 2 ? 0 : 11);
      saltLab.heroX += (heroGoalX - saltLab.heroX) * (1 - Math.exp(-5.0 * dt));
      saltLab.camX += (goalX - saltLab.camX) * lerp;
      saltLab.camY += (goalY - saltLab.camY) * lerp;
      saltLab.camZoom += (goalZoom - saltLab.camZoom) * lerp;
      saltLab.camYaw += (saltLab.targetYaw - saltLab.camYaw) * lerp;
      saltLab.camPitch += (saltLab.targetPitch - saltLab.camPitch) * lerp;

      // Step 1 过滤动画
      if (saltLab.step === 1 && saltLab.filtering) {
        saltLab.filterProg = Math.min(1, saltLab.filterProg + dt * 0.42);
        saltLab.mud = Math.max(0, 100 * (1 - saltLab.filterProg));
        if (Math.random() < 0.55) {
          saltLab.flowDrops.push({ x: -11 + (Math.random() - 0.5) * 0.5, y: 2.9, z: (Math.random() - 0.5) * 0.5, mode: 'drip' });
        }
        if (saltLab.filterProg > 0.25 && Math.random() < 0.35) {
          saltLab.flowDrops.push({ x: -8.3, y: 2.3, z: 0, mode: 'pipe1' });
        }
        updateSaltUI();
        if (saltLab.filterProg >= 1) {
          saltLab.filtering = false;
          saltLab.step = 2;
          emitParticles(saltCanvas, 'steam', 12);
          kickGears(12);
          updateSaltUI();
        }
      }

      // 更新竹管与滴水方块
      saltLab.flowDrops.forEach(d => {
        if (d.mode === 'drip') d.y -= 4.8 * dt;
        else if (d.mode === 'pipe1') d.x += 6.2 * dt;
        else if (d.mode === 'pipe2') d.x += 6.2 * dt;
      });
      saltLab.flowDrops = saltLab.flowDrops.filter(d =>
        (d.mode === 'drip' && d.y > 1.0) ||
        (d.mode === 'pipe1' && d.x < -2.6) ||
        (d.mode === 'pipe2' && d.x < 8.4)
      );

      // Step 2 碱液滴落与沉淀方块下落
      saltLab.drops.forEach(d => { d.y -= d.vy * dt; });
      saltLab.drops = saltLab.drops.filter(d => d.y > 4.2);
      saltLab.flocs.forEach(f => {
        if (!f.settled) {
          f.y -= f.vy * dt;
          if (f.y <= 1.25 + Math.random() * 0.35) {
            f.y = 1.25 + Math.random() * 0.25;
            f.settled = true;
          }
        }
      });

      // Step 3 灶火、蒸发、白汽与雪白立方体盐晶
      if (saltLab.step === 3 && !saltLab.ended && saltLab.fire > 0) {
        const fl = saltLab.fire / 100;
        saltLab.evap = Math.min(100, saltLab.evap + fl * 13.5 * dt);
        if (Math.random() < 0.3 + fl * 0.6) {
          saltLab.flames.push({
            x: 11 + (Math.random() - 0.5) * 2.6,
            y: 0.7,
            z: (Math.random() - 0.5) * 2.2,
            vy: 1.8 + fl * 2.4,
            s: 0.42 + Math.random() * 0.38,
            life: 1
          });
        }
        if (Math.random() < fl * 0.55) {
          saltLab.steams.push({
            x: 11 + (Math.random() - 0.5) * 2.8,
            y: 5.9,
            z: (Math.random() - 0.5) * 2.8,
            vy: 1.5 + Math.random() * 1.2,
            s: 0.55 + Math.random() * 0.55,
            life: 1,
            dark: false
          });
        }
        if (saltLab.evap >= 65 && saltLab.crystals.length < 36 && Math.random() < 0.48) {
          saltLab.crystals.push({
            x: 11 + (Math.random() - 0.5) * 3.4,
            y: 3.6 + Math.random() * 0.45,
            z: (Math.random() - 0.5) * 3.4,
            s: 0.42 + Math.random() * 0.32
          });
        }
        updateSaltUI();
        if (saltLab.evap >= 93) {
          triggerSaltOverboil();
        }
      } else if (saltLab.failedType === 'overboil' && Math.random() < 0.28) {
        saltLab.steams.push({
          x: 11 + (Math.random() - 0.5) * 2.6,
          y: 5.8,
          z: (Math.random() - 0.5) * 2.6,
          vy: 1.3 + Math.random() * 0.8,
          s: 0.65 + Math.random() * 0.5,
          life: 1,
          dark: true
        });
      }

      saltLab.flames.forEach(f => { f.y += f.vy * dt; f.life -= 1.8 * dt; });
      saltLab.flames = saltLab.flames.filter(f => f.life > 0.05 && f.y < 3.1);
      saltLab.steams.forEach(s => { s.y += s.vy * dt; s.s += 0.35 * dt; s.life -= 0.52 * dt; });
      saltLab.steams = saltLab.steams.filter(s => s.life > 0.04);

      drawSaltVoxelScene(ts);
      saltLab.rafId = requestAnimationFrame(saltLoop);
    }

    // 高清 3D 体素方块渲染器（分层渲染 + 6面屏幕空间背面剔除 + 零缺口抗锯齿描边）
    function drawSaltVoxelScene(ts) {
      const w = saltLab.w;
      const h = saltLab.h;
      saltCtx.clearRect(0, 0, w, h);

      // 清晰背景渐变与复古蓝图微网格
      const bgGrad = saltCtx.createRadialGradient(w * 0.5, h * 0.32, 18, w * 0.5, h * 0.55, Math.max(w, h) * 0.72);
      bgGrad.addColorStop(0, '#14263a');
      bgGrad.addColorStop(1, '#070f19');
      saltCtx.fillStyle = bgGrad;
      saltCtx.fillRect(0, 0, w, h);

      saltCtx.strokeStyle = 'rgba(108, 168, 222, 0.075)';
      saltCtx.lineWidth = 1;
      for (let gx = 20; gx < w; gx += 28) {
        saltCtx.beginPath(); saltCtx.moveTo(gx + 0.5, 0); saltCtx.lineTo(gx + 0.5, h); saltCtx.stroke();
      }
      for (let gy = 20; gy < h; gy += 28) {
        saltCtx.beginPath(); saltCtx.moveTo(0, gy + 0.5); saltCtx.lineTo(w, gy + 0.5); saltCtx.stroke();
      }

      const cosY = Math.cos(saltLab.camYaw);
      const sinY = Math.sin(saltLab.camYaw);
      const cosP = Math.cos(saltLab.camPitch);
      const sinP = Math.sin(saltLab.camPitch);
      const scale = Math.min(w, h) * 0.062 * saltLab.camZoom;
      const ox = w * 0.5;
      const oy = h * 0.59;

      const proj = (wx, wy, wz) => {
        const dx = wx - saltLab.camX;
        const dy = wy - saltLab.camY;
        const dz = wz;
        const rx = dx * cosY - dz * sinY;
        const rz1 = dx * sinY + dz * cosY;
        const ry = dy * cosP - rz1 * sinP;
        const rz = dy * sinP + rz1 * cosP;
        return { sx: ox + rx * scale, sy: oy - ry * scale, depth: rz };
      };

      // 分层队列：0=地基岛屿，1=实体装置与内部物料，2=半透明玻璃外壳与白汽
      const layers = [[], [], []];
      const addBox = (x, y, z, bw, bh, bd, topC, frontC, sideC, alpha = 1, edge = null, layer = 1) => {
        const c = proj(x + bw * 0.5, y + bh * 0.5, z + bd * 0.5);
        layers[layer].push({
          x, y, z, bw, bh, bd,
          topC, frontC, sideC,
          backC: sideC,
          alpha, edge,
          depth: c.depth
        });
      };

      // ================= LAYER 0: MC 像素草地与石基座岛屿（独立底层，旋转永不穿模） =================
      addBox(-17.5, -1.15, -5.2, 35, 0.95, 10.4, '#3a664b', '#2b4c39', '#213b2d', 1, 'rgba(8,16,24,0.38)', 0);
      addBox(-17.5, -2.35, -5.2, 35, 1.2, 10.4, '#2b3949', '#222e3c', '#18222d', 1, 'rgba(8,14,22,0.35)', 0);
      // 三座工位独立石板底座
      addBox(-14.2, -0.2, -3.5, 6.4, 0.35, 7.0, '#4c6075', '#374759', '#2a3746', 1, 'rgba(10,18,28,0.45)', 0);
      addBox(-3.4, -0.2, -3.5, 6.8, 0.35, 7.0, '#4c6075', '#374759', '#2a3746', 1, 'rgba(10,18,28,0.45)', 0);
      addBox(7.6, -0.2, -3.5, 6.8, 0.35, 7.0, '#4c6075', '#374759', '#2a3746', 1, 'rgba(10,18,28,0.45)', 0);

      // 工位间竹木输卤水槽（连通 1 -> 2 -> 3）
      addBox(-8.2, 2.0, -0.55, 5.2, 0.55, 1.1, '#a6804d', '#86653a', '#694e2b', 1, 'rgba(12,20,28,0.35)', 1);
      addBox(2.9, 2.3, -0.55, 5.2, 0.55, 1.1, '#a6804d', '#86653a', '#694e2b', 1, 'rgba(12,20,28,0.35)', 1);
      if (saltLab.step >= 2) {
        addBox(-8.1, 2.52, -0.35, 5.0, 0.22, 0.7, '#80d4eb', '#5eb3cc', '#4694ad', 0.88, null, 1);
      }
      if (saltLab.step >= 3) {
        addBox(3.0, 2.82, -0.35, 5.0, 0.22, 0.7, '#84e0be', '#61bf9d', '#479c7e', 0.88, null, 1);
      }

      // ================= STATION 1 (x = -11): 3D 砂炭过滤塔 =================
      const s1x = -11;
      addBox(s1x - 2.3, 0.15, -2.3, 0.55, 3.0, 0.55, '#825c3c', '#63442a', '#4a321f', 1, 'rgba(10,16,24,0.35)', 1);
      addBox(s1x + 1.75, 0.15, -2.3, 0.55, 3.0, 0.55, '#825c3c', '#63442a', '#4a321f', 1, 'rgba(10,16,24,0.35)', 1);
      addBox(s1x - 2.3, 0.15, 1.75, 0.55, 3.0, 0.55, '#825c3c', '#63442a', '#4a321f', 1, 'rgba(10,16,24,0.35)', 1);
      addBox(s1x + 1.75, 0.15, 1.75, 0.55, 3.0, 0.55, '#825c3c', '#63442a', '#4a321f', 1, 'rgba(10,16,24,0.35)', 1);

      const s1Fill = 0.28 + (saltLab.step > 1 ? 1 : saltLab.filterProg) * 1.1;
      addBox(s1x - 1.75, 0.25, -1.75, 3.5, s1Fill, 3.5, '#7cd2eb', '#5cb2cc', '#4491ab', 0.84, null, 1);
      addBox(s1x - 2.0, 0.15, -2.0, 4.0, 1.6, 4.0, 'rgba(165,205,235,0.16)', 'rgba(120,162,196,0.18)', 'rgba(86,122,155,0.2)', 0.92, 'rgba(214,171,98,0.62)', 2);

      // 三层清晰滤料剖面：木炭 -> 河沙 -> 粗砾石 -> 浑浊泥水
      addBox(s1x - 1.58, 3.12, -1.58, 3.16, 1.24, 3.16, '#2d3540', '#20262e', '#151a20', 1, 'rgba(0,0,0,0.35)', 1);
      addBox(s1x - 1.58, 4.36, -1.58, 3.16, 1.3, 3.16, '#dac089', '#bd9f68', '#9c804e', 1, 'rgba(20,16,8,0.22)', 1);
      addBox(s1x - 1.58, 5.66, -1.58, 3.16, 1.1, 3.16, '#7b8896', '#626e7c', '#4c5763', 1, 'rgba(10,14,20,0.28)', 1);
      const mudH = Math.max(0.14, 1.44 * (saltLab.step > 1 ? 0.08 : (1 - saltLab.filterProg * 0.9)));
      addBox(s1x - 1.58, 6.76, -1.58, 3.16, mudH, 3.16, '#9c744d', '#7d5a38', '#614429', 0.96, null, 1);
      // 透明玻璃外壳 + 顶部黄铜箍
      addBox(s1x - 1.9, 3.0, -1.9, 3.8, 5.4, 3.8, 'rgba(190,228,255,0.14)', 'rgba(145,195,230,0.14)', 'rgba(105,155,195,0.16)', 0.9, 'rgba(230,194,126,0.72)', 2);
      addBox(s1x - 2.05, 8.22, -2.05, 4.1, 0.32, 4.1, '#f0d396', '#cfa45a', '#a37e3f', 1, 'rgba(12,18,24,0.38)', 2);

      // ================= STATION 2 (x = 0): 3D 草木灰沉淀反应缸 =================
      const s2x = 0;
      addBox(s2x - 2.7, 0.15, -2.7, 5.4, 0.32, 5.4, '#e0b870', '#ba914b', '#916d33', 1, 'rgba(12,18,24,0.4)', 1);
      if (saltLab.ashCount > 0) {
        const sedH = Math.min(0.88, saltLab.ashCount * 0.19);
        addBox(s2x - 2.15, 0.47, -2.15, 4.3, sedH, 4.3, '#f7fbff', '#dde8f2', '#bccddb', 0.96, null, 1);
      }
      saltLab.flocs.forEach(f => {
        addBox(s2x + f.x, f.y, f.z, f.s, f.s, f.s, '#ffffff', '#e3eef7', '#c7d8e8', 0.95, null, 1);
      });
      const s2HasWater = saltLab.step >= 2 || saltLab.filterProg > 0.35;
      if (s2HasWater) {
        let lt = '#74c9e3', ll = '#56abc7', lr = '#418ba6';
        if (saltLab.ashCount >= 6) { lt = '#eba952'; ll = '#cc8a35'; lr = '#a36a22'; }
        else if (saltLab.ashCount >= 3) { lt = '#7ee0bc'; ll = '#5ec09e'; lr = '#479c7f'; }
        const h2 = saltLab.step >= 2 ? 3.8 : 1.5 + saltLab.filterProg * 2.2;
        addBox(s2x - 2.25, 0.55, -2.25, 4.5, h2, 4.5, lt, ll, lr, 0.54, null, 2);
      }
      addBox(s2x - 2.55, 0.45, -2.55, 5.1, 4.8, 5.1, 'rgba(190,228,255,0.14)', 'rgba(145,195,230,0.13)', 'rgba(105,155,195,0.15)', 0.9, 'rgba(230,194,126,0.75)', 2);
      addBox(s2x - 2.7, 5.15, -2.7, 5.4, 0.3, 5.4, '#f0d396', '#cfa45a', '#a37e3f', 1, 'rgba(12,18,24,0.38)', 2);
      // 顶部草木灰滴液漏斗
      addBox(s2x - 0.8, 7.6, -0.8, 1.6, 1.3, 1.6, '#e3c68c', '#c2a265', '#9c7f48', 1, 'rgba(14,18,24,0.35)', 1);
      addBox(s2x - 0.35, 6.8, -0.35, 0.7, 0.85, 0.7, '#cca96a', '#a8874d', '#826535', 1, 'rgba(14,18,24,0.35)', 1);
      saltLab.drops.forEach(d => {
        addBox(s2x + d.x, d.y, d.z, 0.36, 0.48, 0.36, '#fae4ab', '#e5c170', '#bd9749', 1, null, 1);
      });

      // ================= STATION 3 (x = +11): 3D 柴火土灶与陶锅结晶炉 =================
      const s3x = 11;
      // 封闭稳固的石砌灶台（四面完整，正面留火膛口，旋转任何角度无缺口）
      addBox(s3x - 2.9, 0.15, -2.9, 5.8, 3.0, 1.25, '#647586', '#4d5b6a', '#394552', 1, 'rgba(8,14,22,0.42)', 1);
      addBox(s3x - 2.9, 0.15, 1.65, 1.55, 3.0, 1.25, '#647586', '#4d5b6a', '#394552', 1, 'rgba(8,14,22,0.42)', 1);
      addBox(s3x + 1.35, 0.15, 1.65, 1.55, 3.0, 1.25, '#647586', '#4d5b6a', '#394552', 1, 'rgba(8,14,22,0.42)', 1);
      addBox(s3x - 1.35, 2.35, 1.65, 2.7, 0.8, 1.25, '#647586', '#4d5b6a', '#394552', 1, 'rgba(8,14,22,0.42)', 1);
      addBox(s3x - 2.9, 0.15, -1.65, 1.25, 3.0, 3.3, '#5d6d7d', '#475563', '#35404d', 1, 'rgba(8,14,22,0.42)', 1);
      addBox(s3x + 1.65, 0.15, -1.65, 1.25, 3.0, 3.3, '#5d6d7d', '#475563', '#35404d', 1, 'rgba(8,14,22,0.42)', 1);
      // 灶底木柴炭火块与 3D 跳动像素火焰
      addBox(s3x - 1.3, 0.22, -0.9, 2.6, 0.45, 1.8, saltLab.fire > 0 ? '#eb6b2f' : '#523b29', '#3d2a1d', '#2b1d13', 1, null, 1);
      saltLab.flames.forEach(f => {
        const isCore = f.life > 0.55;
        addBox(f.x, f.y, f.z, f.s, f.s * 1.25, f.s, isCore ? '#ffe794' : '#f78d39', isCore ? '#f7bd48' : '#de6126', '#ba4518', Math.min(1, f.life), null, 1);
      });
      // 锅底 3D 雪白 NaCl 结晶方块（实体层）
      saltLab.crystals.forEach(c => {
        const isBad = saltLab.evap > 90;
        addBox(c.x, c.y, c.z, c.s, c.s, c.s, isBad ? '#edd072' : '#ffffff', isBad ? '#cca94b' : '#e0eef9', isBad ? '#a38332' : '#bfd4e8', 1, 'rgba(18,30,44,0.22)', 1);
      });
      // 陶锅内部卤水（半透明层）
      const liqH3 = Math.max(0.24, 2.2 * (1 - saltLab.evap / 106));
      const l3t = saltLab.evap > 90 ? '#d9b759' : (saltLab.evap >= 68 ? '#94e8cd' : '#78cde8');
      const l3l = saltLab.evap > 90 ? '#ba963e' : (saltLab.evap >= 68 ? '#6cc7aa' : '#59acc9');
      const l3r = saltLab.evap > 90 ? '#94752c' : (saltLab.evap >= 68 ? '#52a389' : '#438ca6');
      if (saltLab.step === 3 || app.stage4Passed) {
        addBox(s3x - 2.2, 3.35, -2.2, 4.4, liqH3, 4.4, l3t, l3l, l3r, 0.62, null, 2);
      }
      // 陶锅透明剖面外壳与锅沿
      const potEdge = (saltLab.evap >= 68 && saltLab.evap <= 90) ? 'rgba(96,220,172,0.95)' : 'rgba(224,158,104,0.82)';
      addBox(s3x - 2.55, 3.15, -2.55, 5.1, 2.75, 5.1, 'rgba(215,152,104,0.16)', 'rgba(185,124,78,0.2)', 'rgba(145,94,58,0.22)', 0.9, potEdge, 2);
      addBox(s3x - 2.7, 5.82, -2.7, 5.4, 0.28, 5.4, '#e3a474', '#be8154', '#94603a', 1, 'rgba(12,18,24,0.38)', 2);
      // 3D 上升白汽 / 黑烟方块
      saltLab.steams.forEach(s => {
        const a = Math.max(0.08, s.life * 0.56);
        if (s.dark) addBox(s.x, s.y, s.z, s.s, s.s, s.s, '#626c78', '#4a535c', '#363d45', a, null, 2);
        else addBox(s.x, s.y, s.z, s.s, s.s, s.s, '#f5faff', '#d9e8f5', '#bdd2e6', a, null, 2);
      });

      // 流动水滴方块
      saltLab.flowDrops.forEach(d => {
        addBox(d.x, d.y, d.z, 0.34, 0.34, 0.34, '#92e4fa', '#6bc6e3', '#4fa7c4', 1, null, 1);
      });

      // 3D 像素方块主角（站在前景操作位，随步骤平滑走动并做出实验/欢呼/慌张动作）
      const sHeroTarget = saltLab.step === 1 ? -11 : (saltLab.step === 2 ? 0 : 11);
      const sHeroWalking = Math.abs(saltLab.heroX - sHeroTarget) > 0.25;
      const sHeroAct = (saltLab.ended && !saltLab.failedType)
        ? 'happy'
        : (saltLab.failedType === 'overboil'
          ? 'panic'
          : ((saltLab.filtering || saltLab.fire > 0 || saltLab.drops.length > 0) ? 'work' : 'idle'));
      addVoxelProtagonist(addBox, saltLab.heroX - 3.0, -0.18, 3.6, ts, { walking: sHeroWalking, action: sHeroAct });

      // 2D 屏幕空间有向面积（叉积）：严格判断每个面是否朝向相机，360°旋转零缺口！
      const drawFaceIfVisible = (pts, fill, stroke, forceBothSides = false) => {
        const ax = pts[1].sx - pts[0].sx;
        const ay = pts[1].sy - pts[0].sy;
        const bx = pts[2].sx - pts[0].sx;
        const by = pts[2].sy - pts[0].sy;
        const cross = ax * by - ay * bx;
        if (!forceBothSides && cross >= 0) return; // 背面剔除（屏幕 Y 向下，逆时针为朝向相机）
        saltCtx.beginPath();
        saltCtx.moveTo(pts[0].sx, pts[0].sy);
        for (let i = 1; i < pts.length; i++) saltCtx.lineTo(pts[i].sx, pts[i].sy);
        saltCtx.closePath();
        saltCtx.fillStyle = fill;
        saltCtx.fill();
        saltCtx.strokeStyle = stroke || fill;
        saltCtx.lineWidth = stroke ? 1.05 : 0.65;
        saltCtx.lineJoin = 'round';
        saltCtx.stroke();
      };

      // 按 Layer 0 -> 1 -> 2 逐层由远及近绘制，每个方块动态渲染全部朝向相机的面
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

          saltCtx.save();
          saltCtx.globalAlpha = b.alpha;
          // 6 个标准外法线面（严格逆时针绕序，任意旋转角度自动无缝切换可见面）
          drawFaceIfVisible([p001, p101, p111, p011], b.frontC, b.edge); // +Z 前面
          drawFaceIfVisible([p100, p000, p010, p110], b.backC,  b.edge); // -Z 背面
          drawFaceIfVisible([p101, p100, p110, p111], b.sideC,  b.edge); // +X 右面
          drawFaceIfVisible([p000, p001, p011, p010], b.frontC, b.edge); // -X 左面
          drawFaceIfVisible([p011, p111, p110, p010], b.topC,   b.edge); // +Y 顶面
          drawFaceIfVisible([p000, p100, p101, p001], b.sideC,  b.edge); // -Y 底面
          saltCtx.restore();
        });
      });

      // 3D 锚点悬浮数据标签（高清抗锯齿）
      const anchor = saltLab.step === 1
        ? { x: -11, y: 9.2, z: 0, label: `砂炭过滤塔 · 泥沙 ${Math.round(saltLab.mud)}%`, dot: saltLab.mud > 20 ? '#df9f4c' : '#60b393' }
        : (saltLab.step === 2
          ? { x: 0, y: 9.6, z: 0, label: `沉淀反应缸 · 碱液 ${saltLab.ashCount} 勺 · ${saltLab.ashCount >= 6 ? '过量' : (saltLab.ashCount >= 3 ? '达标' : '待除苦')}`, dot: saltLab.ashCount >= 6 ? '#d26255' : (saltLab.ashCount >= 3 ? '#60b393' : '#df9f4c') }
          : { x: 11, y: 7.4, z: 0, label: `蒸发结晶炉 · 浓缩 ${Math.round(saltLab.evap)}%${saltLab.evap >= 68 && saltLab.evap <= 90 ? ' · 黄金捞盐' : ''}`, dot: saltLab.evap > 90 ? '#d26255' : (saltLab.evap >= 68 ? '#60b393' : '#df9f4c') });

      const ap = proj(anchor.x, anchor.y, anchor.z);
      const pillX = Math.max(100, Math.min(w - 100, Math.round(ap.sx)));
      const pillY = Math.max(46, Math.min(h - 56, Math.round(ap.sy - 14)));
      saltCtx.save();
      saltCtx.strokeStyle = 'rgba(235, 208, 151, 0.6)';
      saltCtx.lineWidth = 1.25;
      saltCtx.beginPath();
      saltCtx.moveTo(ap.sx, ap.sy + 4);
      saltCtx.lineTo(pillX, pillY + 11);
      saltCtx.stroke();

      saltCtx.font = '600 11.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      const tw = saltCtx.measureText(anchor.label).width;
      const pw = Math.round(tw + 30);
      const ph = 24;
      saltCtx.fillStyle = 'rgba(9, 17, 27, 0.9)';
      saltCtx.strokeStyle = 'rgba(214, 171, 98, 0.62)';
      saltCtx.lineWidth = 1;
      saltCtx.beginPath();
      if (saltCtx.roundRect) saltCtx.roundRect(pillX - pw / 2, pillY - ph / 2, pw, ph, 12);
      else saltCtx.rect(pillX - pw / 2, pillY - ph / 2, pw, ph);
      saltCtx.fill();
      saltCtx.stroke();

      saltCtx.fillStyle = anchor.dot;
      saltCtx.beginPath();
      saltCtx.arc(pillX - pw / 2 + 12, pillY, 3.6, 0, Math.PI * 2);
      saltCtx.fill();

      saltCtx.fillStyle = '#eef3f8';
      saltCtx.textAlign = 'left';
      saltCtx.textBaseline = 'middle';
      saltCtx.fillText(anchor.label, pillX - pw / 2 + 20, pillY + 0.5);
      saltCtx.restore();

      // Step 3 右侧浓缩黄金窗口标尺
      if (saltLab.step === 3) {
        const bx = w - 26;
        const by = 52;
        const bh = h - 108;
        saltCtx.fillStyle = 'rgba(10, 18, 28, 0.85)';
        saltCtx.fillRect(bx, by, 10, bh);
        saltCtx.fillStyle = 'rgba(210, 98, 85, 0.78)';
        saltCtx.fillRect(bx, by, 10, bh * 0.10);
        saltCtx.fillStyle = 'rgba(96, 179, 147, 0.72)';
        saltCtx.fillRect(bx, by + bh * 0.10, 10, bh * 0.22);
        const curY = by + bh * (1 - saltLab.evap / 100);
        saltCtx.fillStyle = '#f0d396';
        saltCtx.fillRect(bx - 3, curY - 2, 16, 4);
      }
    }

