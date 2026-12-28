    /* =====================================================================
       第 1 关精盐提纯三子关调度壳（原 day2-salt.js 精简迁移）
       - 维护共享状态 saltLab，负责 1-1 / 1-2 / 1-3 切换、顶部三仪表更新与结果提示卡
       ===================================================================== */
    const saltLab = {
      step: 1,              // 1: 砂炭初滤, 2: 草木灰除苦卤, 3: 控火分段捞盐
      mud: 100,             // 100 -> 0
      filterProg: 0,
      filtering: false,
      ashCount: 0,
      mgLevel: 95,          // 95 -> 10
      fire: 0,
      evap: 0,
      ended: false,
      failedType: null
    };

    function initSaltLab(resetAll = true) {
      if (resetAll) {
        saltLab.step = 1;
        saltLab.mud = 100;
        saltLab.filterProg = 0;
        saltLab.filtering = false;
        saltLab.ashCount = 0;
        saltLab.mgLevel = 95;
        saltLab.fire = 0;
        saltLab.evap = 0;
        saltLab.ended = false;
        saltLab.failedType = null;
        if (typeof app !== 'undefined') app.saltMistakes = 0;
        if (typeof initSalt1Lab === 'function') initSalt1Lab();
        if (typeof initSalt2Lab === 'function') initSalt2Lab();
        if (typeof initSalt3Lab === 'function') initSalt3Lab();
      }
      updateSaltUI();
    }

    function enterSaltLab() {
      if (saltLab.ended) {
        hideSaltFeedback();
        initSaltLab(true);
      }
      updateSaltUI();
      if (saltLab.step === 1 && typeof enterSalt1Lab === 'function') enterSalt1Lab();
      else if (saltLab.step === 2 && typeof enterSalt2Lab === 'function') enterSalt2Lab();
      else if (saltLab.step === 3 && typeof enterSalt3Lab === 'function') enterSalt3Lab();
    }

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
      if (window.innerWidth <= 768 && typeof fb.scrollIntoView === 'function') {
        requestAnimationFrame(() => fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
      }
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
      if (s1Wrap) s1Wrap.classList.toggle('hidden', saltLab.step !== 1);
      if (s2Wrap) s2Wrap.classList.toggle('hidden', saltLab.step !== 2);
      if (s3Wrap) s3Wrap.classList.toggle('hidden', saltLab.step !== 3);

      if (typeof app !== 'undefined' && app.stage === 4) {
        if (saltLab.step === 1 && typeof enterSalt1Lab === 'function') requestAnimationFrame(() => enterSalt1Lab());
        else if (saltLab.step === 2 && typeof enterSalt2Lab === 'function') requestAnimationFrame(() => enterSalt2Lab());
        else if (saltLab.step === 3 && typeof enterSalt3Lab === 'function') requestAnimationFrame(() => enterSalt3Lab());
      }

      const mudPct = Math.round(saltLab.mud);
      const mudValEl = document.getElementById('salt-val-mud');
      const mudBar = document.getElementById('salt-bar-mud');
      if (mudValEl) mudValEl.textContent = `${mudPct}%`;
      if (mudBar) {
        mudBar.style.width = `${mudPct}%`;
        mudBar.style.background = mudPct > 35 ? '#a8794f' : '#60b393';
      }

      const mgValEl = document.getElementById('salt-val-mg');
      const mgBar = document.getElementById('salt-bar-mg');
      const mgPct = Math.round(saltLab.mgLevel);
      if (mgValEl) mgValEl.textContent = mgPct > 60 ? '高' : (mgPct > 25 ? '中' : '低 (达标)');
      if (mgBar) {
        mgBar.style.width = `${mgPct}%`;
        mgBar.style.background = mgPct > 60 ? '#d26255' : (mgPct > 25 ? '#e0a93b' : '#60b393');
      }

      const evapPct = Math.round(saltLab.evap);
      const evapValEl = document.getElementById('salt-val-evap');
      const evapBar = document.getElementById('salt-bar-evap');
      if (evapValEl) evapValEl.textContent = `${evapPct}%`;
      if (evapBar) {
        evapBar.style.width = `${evapPct}%`;
        evapBar.style.background = evapPct > 90 ? '#d26255' : (evapPct >= 68 ? '#60b393' : '#6fa8dc');
      }
    }

    /* =========================================================================
       第 1 关子关卡 1-1：砂炭初滤（独立模块 · MC 程序化像素纹理 + 4 层装填 + 物理通水判定）
    ========================================================================= */
    const SALT1_MATERIALS = [
      {
        id: 'gravel',
        name: '粗砾石',
        role: '拦大颗粒泥块',
        colors: { top: '#8c877d', left: '#757067', right: '#5c5851' },
        iconSvg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="#6b6760"/><rect x="1" y="1" width="5" height="4" fill="#9a948a"/><rect x="8" y="2" width="6" height="5" fill="#827c73"/><rect x="2" y="7" width="6" height="5" fill="#55514b"/><rect x="9" y="8" width="5" height="6" fill="#a59d91"/><rect x="4" y="12" width="4" height="3" fill="#7c766d"/><rect x="1" y="13" width="3" height="2" fill="#4a4742"/><rect x="6" y="4" width="2" height="2" fill="#4f4b45"/></svg>`
      },
      {
        id: 'sand',
        name: '细河沙',
        role: '滤细小泥浆',
        colors: { top: '#e5cb8d', left: '#d4b674', right: '#b89858' },
        iconSvg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="#d9bc7a"/><rect x="1" y="2" width="2" height="2" fill="#f2dfa8"/><rect x="6" y="1" width="2" height="2" fill="#c2a15e"/><rect x="11" y="3" width="2" height="2" fill="#f0d99e"/><rect x="3" y="6" width="2" height="2" fill="#be9d5b"/><rect x="8" y="7" width="2" height="2" fill="#f3e1b0"/><rect x="13" y="8" width="2" height="2" fill="#c4a462"/><rect x="2" y="11" width="2" height="2" fill="#eed79a"/><rect x="7" y="12" width="2" height="2" fill="#b89552"/><rect x="11" y="13" width="2" height="2" fill="#f2dfa8"/><rect x="5" y="9" width="2" height="1" fill="#e8cf90"/></svg>`
      },
      {
        id: 'charcoal',
        name: '木炭粒',
        role: '吸附异味与色素',
        colors: { top: '#313740', left: '#232830', right: '#181c22' },
        iconSvg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="#1e2229"/><rect x="1" y="2" width="5" height="4" fill="#363d47"/><rect x="8" y="1" width="6" height="5" fill="#2a3038"/><rect x="3" y="7" width="6" height="4" fill="#13161b"/><rect x="10" y="7" width="4" height="5" fill="#3f4752"/><rect x="1" y="11" width="5" height="4" fill="#2d333c"/><rect x="7" y="12" width="7" height="3" fill="#171b21"/><rect x="11" y="8" width="2" height="1" fill="#5b6573"/></svg>`
      },
      {
        id: 'cloth',
        name: '粗麻布',
        role: '垫底防沙粒漏出',
        colors: { top: '#dfd0ad', left: '#cbb890', right: '#b09b72' },
        iconSvg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="#d8c69f"/><rect x="0" y="2" width="16" height="1" fill="#b6a17a"/><rect x="0" y="6" width="16" height="1" fill="#b6a17a"/><rect x="0" y="10" width="16" height="1" fill="#b6a17a"/><rect x="0" y="14" width="16" height="1" fill="#b6a17a"/><rect x="2" y="0" width="1" height="16" fill="#e8dab9"/><rect x="6" y="0" width="1" height="16" fill="#b6a17a"/><rect x="10" y="0" width="1" height="16" fill="#e8dab9"/><rect x="14" y="0" width="1" height="16" fill="#b6a17a"/></svg>`
      }
    ];

    // 正确顺序（从底层槽位4 → 顶层槽位1）：粗麻布 -> 木炭粒 -> 细河沙 -> 粗砾石
    const SALT1_CORRECT_BOTTOM_UP = ['cloth', 'charcoal', 'sand', 'gravel'];

    const salt1Lab = {
      layers: [],           // 长度 0~4，索引 0 = 底层(槽位4)，索引 3 = 顶层(槽位1)
      dropOffsets: [0, 0, 0, 0],
      pouring: false,
      pourProg: 0,          // 0 -> 1
      outcome: null,        // null | 'pass' | 'leak' | 'clog' | 'murky' | 'skip'
      passed: false,
      drops: [],            // 下落液滴 / 漏沙 / 溢流粒子
      camYaw: -0.46,
      camPitch: 0.38,
      targetYaw: -0.46,
      targetPitch: 0.38,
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

    function salt1MatById(id) {
      return SALT1_MATERIALS.find(m => m.id === id) || null;
    }

    function recordSaltMistake() {
      if (typeof app !== 'undefined') {
        app.saltMistakes = Number(app.saltMistakes || 0) + 1;
      }
    }

    function initSalt1Lab() {
      salt1Lab.layers = [];
      salt1Lab.dropOffsets = [0, 0, 0, 0];
      salt1Lab.pouring = false;
      salt1Lab.pourProg = 0;
      salt1Lab.outcome = null;
      salt1Lab.passed = false;
      salt1Lab.drops = [];
      salt1Lab.heroAction = 'idle';
      salt1Lab.heroActUntil = 0;
      renderSalt1Controls();
    }

    function resizeSalt1Canvas() {
      const canvas = document.getElementById('salt1-canvas');
      if (!canvas) return;
      const wrap = canvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      salt1Lab.w = rect.width;
      salt1Lab.h = rect.height;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function bindSalt1Events() {
      if (salt1Lab.bound) return;
      const canvas = document.getElementById('salt1-canvas');
      if (!canvas) return;
      salt1Lab.bound = true;

      const wrap = canvas.parentElement;
      const startDrag = (x, y) => {
        salt1Lab.dragging = true;
        salt1Lab.dragLastX = x;
        salt1Lab.dragLastY = y;
        if (wrap) wrap.style.cursor = 'grabbing';
      };
      const moveDrag = (x, y) => {
        if (!salt1Lab.dragging) return;
        const dx = x - salt1Lab.dragLastX;
        const dy = y - salt1Lab.dragLastY;
        salt1Lab.dragLastX = x;
        salt1Lab.dragLastY = y;
        salt1Lab.targetYaw += dx * 0.009;
        salt1Lab.targetPitch = Math.max(0.18, Math.min(0.76, salt1Lab.targetPitch + dy * 0.006));
      };
      const endDrag = () => {
        salt1Lab.dragging = false;
        if (wrap) wrap.style.cursor = 'grab';
      };

      canvas.addEventListener('mousedown', e => startDrag(e.clientX, e.clientY));
      window.addEventListener('mousemove', e => moveDrag(e.clientX, e.clientY));
      window.addEventListener('mouseup', endDrag);

      // 移动端单指拖拽 3D 旋转，阻止页面误滚动
      canvas.addEventListener('touchstart', e => {
        if (e.touches.length === 1) {
          e.preventDefault();
          startDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false });
      canvas.addEventListener('touchmove', e => {
        if (e.touches.length === 1 && salt1Lab.dragging) {
          e.preventDefault();
          moveDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: false });
      canvas.addEventListener('touchend', endDrag);

      window.addEventListener('resize', () => {
        if (app.stage === 4 && typeof saltLab !== 'undefined' && saltLab.step === 1) {
          resizeSalt1Canvas();
        }
      });

      const btnPour = document.getElementById('btn-salt1-pour');
      if (btnPour) btnPour.addEventListener('click', startSalt1Pour);

      const btnUndo = document.getElementById('btn-salt1-undo');
      if (btnUndo) {
        btnUndo.addEventListener('click', () => {
          if (salt1Lab.pouring || salt1Lab.layers.length === 0) return;
          if (typeof hideSaltFeedback === 'function') hideSaltFeedback();
          salt1Lab.outcome = null;
          salt1Lab.passed = false;
          salt1Lab.pourProg = 0;
          salt1Lab.drops = [];
          salt1Lab.layers.pop();
          salt1Lab.heroAction = 'work';
          salt1Lab.heroActUntil = performance.now() + 450;
          renderSalt1Controls();
        });
      }

      const btnClear = document.getElementById('btn-salt1-clear');
      if (btnClear) {
        btnClear.addEventListener('click', () => {
          if (salt1Lab.pouring) return;
          if (typeof hideSaltFeedback === 'function') hideSaltFeedback();
          initSalt1Lab();
          if (typeof saltLab !== 'undefined') {
            saltLab.mud = 100;
            if (typeof updateSaltUI === 'function') updateSaltUI();
          }
        });
      }

      const btnSkip = document.getElementById('btn-salt1-skip');
      if (btnSkip) {
        btnSkip.addEventListener('click', e => {
          if (salt1Lab.pouring) return;
          recordSaltMistake();
          salt1Lab.outcome = 'skip';
          salt1Lab.heroAction = 'panic';
          salt1Lab.heroActUntil = performance.now() + 2200;
          if (typeof emitParticles === 'function') emitParticles(e.currentTarget, 'smoke', 20);
          if (typeof kickGears === 'function') kickGears(-14);
          if (typeof setSaltFeedback === 'function') {
            setSaltFeedback(
              'fail',
              '💥 翻车：熬出一锅牙碜的泥巴盐！',
              '不经过砂炭分级过滤就直接上灶熬干，泥沙、腐殖质和悬浮藻类全混进盐晶里，咬一口全是沙子还带腥臭！请先按正确顺序装好 4 层滤料。',
              `
                <button type="button" class="ghost-btn" onclick="openPrinciple('salt')">📖 查看过滤原理</button>
                <button type="button" class="cta-btn" style="padding:9px 18px; font-size:13px;" onclick="hideSaltFeedback()">↺ 回到过滤塔装料</button>
              `
            );
          }
        });
      }
    }

    function evaluateSalt1Order() {
      const L = salt1Lab.layers; // [底层槽位4, 槽位3, 槽位2, 顶层槽位1]
      if (L.length < 4) return 'murky';
      const isExact = L.every((id, i) => id === SALT1_CORRECT_BOTTOM_UP[i]);
      if (isExact) return 'pass';
      if (L[0] !== 'cloth') return 'leak';
      if (L[3] === 'sand' || L[3] === 'cloth') return 'clog';
      return 'murky';
    }

    function startSalt1Pour() {
      if (salt1Lab.pouring || salt1Lab.layers.length < 4) return;
      if (typeof hideSaltFeedback === 'function') hideSaltFeedback();
      salt1Lab.pouring = true;
      salt1Lab.pourProg = 0;
      salt1Lab.outcome = evaluateSalt1Order();
      salt1Lab.passed = false;
      salt1Lab.drops = [];
      salt1Lab.heroAction = 'work';
      salt1Lab.heroActUntil = performance.now() + 3400;
      if (typeof kickGears === 'function') kickGears(12);
      renderSalt1Controls();
    }

    function finishSalt1Pour() {
      salt1Lab.pouring = false;
      const canvas = document.getElementById('salt1-canvas');

      if (salt1Lab.outcome === 'pass') {
        salt1Lab.passed = true;
        salt1Lab.heroAction = 'happy';
        salt1Lab.heroActUntil = performance.now() + 4500;
        if (typeof saltLab !== 'undefined') {
          saltLab.mud = 0;
          saltLab.filterProg = 1;
        }
        if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'steam', 22);
        if (typeof kickGears === 'function') kickGears(18);
        if (typeof updateSaltUI === 'function') updateSaltUI();
        renderSalt1Controls();

        if (typeof setSaltFeedback === 'function') {
          setSaltFeedback(
            'pass',
            '✓ 1-1 通关 · 收获：澄澈粗卤',
            '自上而下按「粗砾石拦大渣 → 细河沙滤细泥 → 木炭吸附异味色素 → 粗麻布托底防漏沙」逐级递进，才实现了不堵不漏的清澈过滤！接下来去清除肉眼看不见的致泻苦卤（Mg²⁺）。',
            `
              <button type="button" class="ghost-btn" onclick="openPrinciple('salt')">📖 查看原理</button>
              <button type="button" class="cta-btn" style="padding:10px 22px; font-size:13.5px;" onclick="completeSalt1AndGoStep2()">进入 1-2：草木灰除苦卤 →</button>
            `
          );
        }
        return;
      }

      // 失败分支：计入失误 + 主角慌张 + 对应物理原因
      recordSaltMistake();
      salt1Lab.heroAction = 'panic';
      salt1Lab.heroActUntil = performance.now() + 3000;
      if (typeof emitParticles === 'function' && canvas) emitParticles(canvas, 'smoke', 22);
      if (typeof kickGears === 'function') kickGears(-14);
      renderSalt1Controls();

      let head = '';
      let body = '';
      if (salt1Lab.outcome === 'leak') {
        head = '💥 翻车：滤料全漏进接水桶了！';
        body = '底层没垫粗麻布托底，细沙和木炭粒直接跟着水流冲进了下方木桶，接出一桶泥沙混水！先铺粗麻布垫底再逐层往上铺吧。';
      } else if (salt1Lab.outcome === 'clog') {
        head = '💥 翻车：顶层瞬间堵死，泥水溢出来了！';
        body = '最上面应该先放粗砾石拦住大渣，细河沙或粗麻布放顶层瞬间就被大颗粒泥块堵死，浑浊卤水全从顶部溢出来了！';
      } else {
        head = '⚠ 过滤不彻底：接出来的卤水依然偏黄发浑';
        body = '滤层孔径应该从粗到细递进：自上而下为「粗砾石 → 细河沙 → 木炭粒 → 粗麻布」（也就是从底往上依次铺：粗麻布 → 木炭粒 → 细河沙 → 粗砾石），再调整一下顺序吧！';
      }

      if (typeof setSaltFeedback === 'function') {
        setSaltFeedback(
          'fail',
          head,
          body,
          `
            <button type="button" class="ghost-btn" onclick="openPrinciple('salt')">📖 查看分级过滤原理</button>
            <button type="button" class="cta-btn" style="padding:9px 20px; font-size:13px;" onclick="resetSalt1FromFail()">🗑 清空重装</button>
          `
        );
      }
    }

    function resetSalt1FromFail() {
      if (typeof hideSaltFeedback === 'function') hideSaltFeedback();
      initSalt1Lab();
      if (typeof saltLab !== 'undefined') {
        saltLab.mud = 100;
        if (typeof updateSaltUI === 'function') updateSaltUI();
      }
    }

    function completeSalt1AndGoStep2() {
      if (typeof hideSaltFeedback === 'function') hideSaltFeedback();
      if (typeof saltLab !== 'undefined') {
        saltLab.mud = 0;
        saltLab.filterProg = 1;
        saltLab.filtering = false;
        saltLab.ashCount = 0;
        saltLab.mgLevel = 95;
        saltLab.step = 2;
        if (typeof initSalt2Lab === 'function') initSalt2Lab();
        if (typeof updateSaltUI === 'function') updateSaltUI();
        requestAnimationFrame(() => {
          if (typeof enterSalt2Lab === 'function') enterSalt2Lab();
          else if (typeof enterSaltLab === 'function') enterSaltLab();
        });
      }
    }

    function renderSalt1Controls() {
      const grid = document.getElementById('salt1-material-grid');
      const countEl = document.getElementById('salt1-layer-count');
      const hintEl = document.getElementById('salt1-canvas-hint');
      const slotsEl = document.getElementById('salt1-slot-guide');
      const btnPour = document.getElementById('btn-salt1-pour');
      const btnUndo = document.getElementById('btn-salt1-undo');
      const btnClear = document.getElementById('btn-salt1-clear');

      const filled = salt1Lab.layers.length;
      if (countEl) countEl.textContent = `已铺设 ${filled}/4 层`;

      if (slotsEl) {
        // 自上而下显示槽位 1(顶) -> 槽位 4(底)
        const slotMeta = [
          { idx: 3, label: '顶层 1' },
          { idx: 2, label: '中上 2' },
          { idx: 1, label: '中下 3' },
          { idx: 0, label: '底层 4' }
        ];
        slotsEl.innerHTML =
          `<div class="salt1-guide-dir">↑ 最后铺顶层</div>` +
          slotMeta.map(s => {
            const matId = salt1Lab.layers[s.idx];
            const mat = matId ? salt1MatById(matId) : null;
            const isNext = s.idx === filled && !salt1Lab.pouring;
            return `<div class="salt1-slot-pill ${mat ? 'is-filled' : ''} ${isNext ? 'is-next' : ''}">
              <span class="salt1-slot-num">${s.label}</span>
              <span class="salt1-slot-name">${mat ? mat.name : (isNext ? '← 待铺设' : '空槽位')}</span>
            </div>`;
          }).join('') +
          `<div class="salt1-guide-dir is-start">★ 先铺底层</div>`;
      }

      if (grid) {
        grid.innerHTML = SALT1_MATERIALS.map(m => {
          const placedIdx = salt1Lab.layers.indexOf(m.id);
          const isPlaced = placedIdx !== -1;
          const slotLabel = isPlaced ? `已放第 ${4 - placedIdx} 槽` : '点击铺入';
          return `
            <button
              type="button"
              class="salt1-mat-card ${isPlaced ? 'is-placed' : ''}"
              data-mat-id="${m.id}"
              ${isPlaced || salt1Lab.pouring ? 'disabled' : ''}
            >
              <span class="salt1-mat-icon">${m.iconSvg}</span>
              <span class="salt1-mat-info">
                <span class="salt1-mat-name">${m.name}</span>
                <span class="salt1-mat-role">${m.role}</span>
              </span>
              <span class="salt1-mat-badge">${slotLabel}</span>
            </button>
          `;
        }).join('');

        grid.querySelectorAll('.salt1-mat-card').forEach(btn => {
          btn.addEventListener('click', () => {
            if (salt1Lab.pouring || salt1Lab.layers.length >= 4) return;
            const id = btn.dataset.matId;
            if (salt1Lab.layers.includes(id)) return;
            if (typeof hideSaltFeedback === 'function') hideSaltFeedback();
            salt1Lab.outcome = null;
            salt1Lab.passed = false;
            salt1Lab.pourProg = 0;
            const slotIdx = salt1Lab.layers.length;
            salt1Lab.layers.push(id);
            salt1Lab.dropOffsets[slotIdx] = 2.6;
            salt1Lab.heroAction = 'work';
            salt1Lab.heroActUntil = performance.now() + 650;
            if (typeof kickGears === 'function') kickGears(5);
            renderSalt1Controls();
          });
        });
      }

      if (btnPour) {
        btnPour.disabled = salt1Lab.pouring || filled < 4;
        btnPour.textContent = salt1Lab.pouring
          ? '💧 粗卤渗透过滤中…'
          : (filled < 4 ? `🪣 倒入浑浊粗卤（还差 ${4 - filled} 层）` : '🪣 倒入浑浊粗卤 · 开始过滤');
      }
      if (btnUndo) btnUndo.disabled = salt1Lab.pouring || filled === 0;
      if (btnClear) btnClear.disabled = salt1Lab.pouring || filled === 0;

      if (hintEl) {
        if (salt1Lab.pouring) {
          hintEl.textContent = salt1Lab.outcome === 'clog'
            ? '⚠ 顶层孔隙被泥块糊死，褐色泥水正在溢出塔顶…'
            : (salt1Lab.outcome === 'leak'
                ? '⚠ 底层缺少托底麻布，沙粒正顺着水流漏进木桶…'
                : '💧 浑浊粗卤正自上而下穿过 4 层滤料，观察水色变化…');
        } else if (salt1Lab.passed) {
          hintEl.textContent = '✓ 过滤成功！木桶已接满澄澈粗卤，点击下方进入 1-2 除苦卤';
        } else if (filled === 0) {
          hintEl.textContent = '可拖动 360° 旋转视角 · 先点击下方滤料，从最底层（槽位 4）往上铺';
        } else if (filled < 4) {
          hintEl.textContent = `已铺好 ${filled} 层，请继续向上铺设第 ${4 - filled} 槽（剩余 ${4 - filled} 层）`;
        } else {
          hintEl.textContent = '4 层滤料已装填完毕！点击「倒入浑浊粗卤 · 开始过滤」检验效果';
        }
      }
    }

    /* -------------------------------------------------------------------------
       MC 风格程序化像素纹理渲染（固定坐标哈希，360°旋转稳定无闪烁）
    ------------------------------------------------------------------------- */
    function salt1Hash(seed, u, v) {
      let n = Math.imul(seed ^ Math.imul(u + 17, 374761393) ^ Math.imul(v + 31, 668265263), 1274126177);
      n = (n ^ (n >>> 16)) >>> 0;
      return (n % 1000) / 1000;
    }

    function salt1Bilerp(pts, u, v) {
      const x0 = pts[0].x + (pts[1].x - pts[0].x) * u;
      const y0 = pts[0].y + (pts[1].y - pts[0].y) * u;
      const x1 = pts[3].x + (pts[2].x - pts[3].x) * u;
      const y1 = pts[3].y + (pts[2].y - pts[3].y) * u;
      return { x: x0 + (x1 - x0) * v, y: y0 + (y1 - y0) * v };
    }

    function drawProceduralFaceTex(ctx, pts, texType, seed, shade) {
      if (!texType) return;
      const cols = texType === 'cloth' ? 5 : 4;
      const rows = texType === 'wood' ? 2 : (texType === 'cloth' ? 5 : 4);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const h = salt1Hash(seed, c, r);
          let fill = null;

          if (texType === 'gravel') {
            if (h < 0.28) fill = shade === 'top' ? 'rgba(54,50,45,0.42)' : 'rgba(38,35,31,0.46)';
            else if (h > 0.72) fill = shade === 'top' ? 'rgba(182,174,160,0.40)' : 'rgba(155,148,136,0.32)';
          } else if (texType === 'sand') {
            if (h < 0.30) fill = 'rgba(150,115,58,0.28)';
            else if (h > 0.68) fill = 'rgba(255,243,205,0.36)';
          } else if (texType === 'charcoal') {
            if (h < 0.34) fill = 'rgba(10,12,16,0.52)';
            else if (h > 0.72) fill = 'rgba(92,102,118,0.34)';
          } else if (texType === 'cloth') {
            const weave = (c + r) % 2 === 0;
            fill = weave ? 'rgba(148,124,84,0.32)' : 'rgba(250,240,214,0.28)';
          } else if (texType === 'wood') {
            fill = c % 2 === 0 ? 'rgba(48,30,14,0.20)' : 'rgba(220,175,118,0.12)';
          } else if (texType === 'grass') {
            if (h < 0.25) fill = 'rgba(34,76,42,0.28)';
            else if (h > 0.76) fill = 'rgba(132,196,112,0.24)';
          }

          if (!fill) continue;
          const u0 = c / cols, u1 = (c + 1) / cols;
          const v0 = r / rows, v1 = (r + 1) / rows;
          const a = salt1Bilerp(pts, u0, v0);
          const b = salt1Bilerp(pts, u1, v0);
          const d = salt1Bilerp(pts, u1, v1);
          const e = salt1Bilerp(pts, u0, v1);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineTo(d.x, d.y);
          ctx.lineTo(e.x, e.y);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
        }
      }
    }

    function drawSalt1Scene(ts) {
      const canvas = document.getElementById('salt1-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = salt1Lab.w, h = salt1Lab.h;

      // 深蓝蓝图渐变天空
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0a1626');
      bg.addColorStop(0.56, '#13273d');
      bg.addColorStop(1, '#0b1420');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 细微蓝图格网
      ctx.strokeStyle = 'rgba(108,168,222,0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 28) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 28) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      const cosY = Math.cos(salt1Lab.camYaw), sinY = Math.sin(salt1Lab.camYaw);
      const cosP = Math.cos(salt1Lab.camPitch), sinP = Math.sin(salt1Lab.camPitch);
      const safe = typeof getFull3DSafeBox === 'function'
        ? getFull3DSafeBox(w, h)
        : { safeH: h, safeCy: h * 0.53 };
      const scale = Math.min(Math.min(w / 16.8, safe.safeH / 12.6), 44);
      const cx = w * 0.53;
      const cy = safe.safeCy + safe.safeH * 0.03;
      const camX = 1.1, camY = 4.4, camZ = 0;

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
        const seed = Math.round(x * 13 + y * 29 + z * 43 + bw * 7);
        const boxCenterD = useBoxDepth ? proj(x + bw * 0.5, y + bh * 0.5, z + bd * 0.5).d : null;

        const pushFace = (pts, color, shade) => {
          const cross = (pts[1].x - pts[0].x) * (pts[2].y - pts[0].y) - (pts[1].y - pts[0].y) * (pts[2].x - pts[0].x);
          if (cross <= 0) return;
          const depth = useBoxDepth ? boxCenterD : (pts[0].d + pts[1].d + pts[2].d + pts[3].d) * 0.25;
          faces.push({ pts, color, alpha, stroke, depth, layer, texType, seed, shade });
        };

        pushFace([p010, p110, p111, p011], cTop, 'top');
        pushFace([p001, p101, p100, p000], cRight, 'side');
        pushFace([p001, p011, p111, p101], cLeft, 'side');
        pushFace([p100, p110, p010, p000], cRight, 'side');
        pushFace([p101, p111, p110, p100], cRight, 'side');
        pushFace([p000, p010, p011, p001], cLeft, 'side');
      }

      // 1. 草地石台底座（layer 0）
      addBox(-6.6, -0.75, -4.6, 14.4, 0.55, 9.2, '#4f3a2a', '#3d2c20', '#2e2118', 1, null, 0);
      addBox(-6.6, -0.20, -4.6, 14.4, 0.20, 9.2, '#477a47', '#386339', '#2b4d2c', 1, 'rgba(18,32,20,0.22)', 0, 'grass');
      // 过滤塔下的石砖台垫
      addBox(-3.9, 0.0, -2.7, 5.4, 0.16, 5.4, '#6d7882', '#555f68', '#444c54', 1, 'rgba(16,24,34,0.26)', 0, 'gravel');

      // 2. 放大特写 3D 竹木过滤塔（中心 tx = -1.2, tz = 0）
      const tx = -1.2, tz = 0;
      // 4 根粗木支架腿（y: 0.16 -> 9.6）
      const legCoords = [
        [tx - 2.15, tz - 2.15],
        [tx + 1.75, tz - 2.15],
        [tx - 2.15, tz + 1.75],
        [tx + 1.75, tz + 1.75]
      ];
      legCoords.forEach(([lx, lz]) => {
        addBox(lx, 0.16, lz, 0.40, 9.55, 0.40, '#9c7146', '#7e5834', '#634325', 1, 'rgba(18,12,8,0.34)', 1, 'wood');
      });

      // 中部托底横梁（y = 3.05）+ 顶部框架梁（y = 9.45）
      addBox(tx - 2.25, 2.95, tz - 2.25, 4.5, 0.30, 0.32, '#8a603a', '#6d4a2b', '#563920', 1, null, 1, 'wood');
      addBox(tx - 2.25, 2.95, tz + 1.93, 4.5, 0.30, 0.32, '#8a603a', '#6d4a2b', '#563920', 1, null, 1, 'wood');
      addBox(tx - 2.25, 2.95, tz - 1.93, 0.32, 0.30, 3.86, '#8a603a', '#6d4a2b', '#563920', 1, null, 1, 'wood');
      addBox(tx + 1.93, 2.95, tz - 1.93, 0.32, 0.30, 3.86, '#8a603a', '#6d4a2b', '#563920', 1, null, 1, 'wood');

      // 漏斗底板 + 出水竹嘴
      addBox(tx - 1.85, 3.05, tz - 1.85, 3.7, 0.22, 3.7, '#6b4c30', '#543b24', '#402c1a', 1, null, 1, 'wood');
      addBox(tx - 0.34, 2.48, tz - 0.34, 0.68, 0.62, 0.68, '#8a6a42', '#705432', '#574025', 1, 'rgba(18,12,8,0.35)', 1, 'wood');

      // 4 层已铺设的滤料方块（程序化像素纹理 + 落下弹跳动画）
      const slotH = 1.48;
      const baseY = 3.30;
      for (let i = 0; i < 4; i++) {
        const y0 = baseY + i * slotH;
        const matId = salt1Lab.layers[i];
        if (matId) {
          const mat = salt1MatById(matId);
          const offY = salt1Lab.dropOffsets[i] || 0;
          addBox(
            tx - 1.72, y0 + offY, tz - 1.72,
            3.44, slotH - 0.08, 3.44,
            mat.colors.top, mat.colors.left, mat.colors.right,
            1, 'rgba(14,20,28,0.28)', 1, matId
          );
        } else {
          // 空槽位细微黄铜标线
          addBox(tx - 1.70, y0, tz - 1.70, 3.40, 0.05, 3.40, 'rgba(214,171,98,0.16)', 'rgba(214,171,98,0.12)', 'rgba(214,171,98,0.10)', 0.45, null, 2);
        }
      }

      // 顶部进水斗框（y: 9.45 -> 10.35）
      addBox(tx - 2.20, 9.45, tz - 2.20, 4.4, 0.28, 0.30, '#a67b4d', '#866039', '#6a4a2a', 1, null, 1, 'wood');
      addBox(tx - 2.20, 9.45, tz + 1.90, 4.4, 0.28, 0.30, '#a67b4d', '#866039', '#6a4a2a', 1, null, 1, 'wood');
      addBox(tx - 2.20, 9.45, tz - 1.90, 0.30, 0.28, 3.80, '#a67b4d', '#866039', '#6a4a2a', 1, null, 1, 'wood');
      addBox(tx + 1.90, 9.45, tz - 1.90, 0.30, 0.28, 3.80, '#a67b4d', '#866039', '#6a4a2a', 1, null, 1, 'wood');

      // 渗透水体效果（通水期间）
      if (salt1Lab.pouring || salt1Lab.pourProg > 0) {
        const p = salt1Lab.pourProg;
        if (salt1Lab.outcome === 'clog') {
          // 顶层积水溢出：褐色泥水越积越高
          const topWaterH = Math.min(1.15, 0.25 + p * 0.95);
          addBox(tx - 1.72, 9.25, tz - 1.72, 3.44, topWaterH, 3.44, '#946134', '#7b4e27', '#613c1d', 0.90, null, 2);
        } else {
          // 顶部进水层逐渐排空
          const topRem = Math.max(0, (1 - p * 1.15) * 0.85);
          if (topRem > 0.04) {
            addBox(tx - 1.70, 9.24, tz - 1.70, 3.40, topRem, 3.40, '#966439', '#7d522c', '#633f20', 0.86, null, 2);
          }
          // 逐层渗透水膜（随层数变清澈）
          const bandColors = salt1Lab.outcome === 'pass'
            ? ['#a37444', '#b49460', '#7caeb8', '#68cde8']
            : ['#9a683a', '#a17442', '#9c7848', '#8d6c3d'];
          for (let k = 0; k < 4; k++) {
            // k=0 顶层(slot 3) -> k=3 底层(slot 0)
            const layerStart = k * 0.18;
            if (p > layerStart && p < layerStart + 0.55) {
              const slotIndex = 3 - k;
              const wy = baseY + slotIndex * slotH;
              const col = bandColors[k];
              addBox(tx - 1.76, wy, tz - 1.76, 3.52, slotH - 0.1, 3.52, col, col, col, 0.30, null, 2);
            }
          }
        }
      }

      // 过滤塔透明玻璃外壳（layer 2，半透明）
      addBox(tx - 1.88, 3.26, tz - 1.88, 3.76, 6.20, 3.76, 'rgba(180,222,245,0.16)', 'rgba(150,206,238,0.14)', 'rgba(116,178,216,0.12)', 0.34, 'rgba(202,232,250,0.42)', 2);

      // 3. 下方接水木桶 + 暗灰铁箍（tx = -1.2, y: 0.16 -> 2.15）
      addBox(tx - 1.35, 0.16, tz - 1.35, 2.70, 0.18, 2.70, '#785432', '#614225', '#4c331c', 1, null, 1, 'wood');
      // 桶壁四面
      addBox(tx - 1.35, 0.34, tz - 1.35, 2.70, 1.80, 0.22, '#916740', '#765230', '#5e4024', 1, 'rgba(18,12,8,0.28)', 1, 'wood');
      addBox(tx - 1.35, 0.34, tz + 1.13, 2.70, 1.80, 0.22, '#916740', '#765230', '#5e4024', 1, 'rgba(18,12,8,0.28)', 1, 'wood');
      addBox(tx - 1.35, 0.34, tz - 1.13, 0.22, 1.80, 2.26, '#916740', '#765230', '#5e4024', 1, 'rgba(18,12,8,0.28)', 1, 'wood');
      addBox(tx + 1.13, 0.34, tz - 1.13, 0.22, 1.80, 2.26, '#916740', '#765230', '#5e4024', 1, 'rgba(18,12,8,0.28)', 1, 'wood');
      // 两道暗灰铁箍
      [0.68, 1.62].forEach(hy => {
        addBox(tx - 1.40, hy, tz - 1.40, 2.80, 0.16, 2.80, '#5a6470', '#464f5a', '#353c45', 0.96, 'rgba(10,16,24,0.4)', 1);
      });

      // 木桶内接水液面
      const fillAmt = salt1Lab.outcome === 'clog'
        ? Math.min(0.18, salt1Lab.pourProg * 0.2)
        : Math.max(0, (salt1Lab.pourProg - 0.18) / 0.82);
      if (fillAmt > 0.03) {
        const wh = Math.min(1.52, fillAmt * 1.52);
        let wcTop = '#6ed2ef', wcL = '#52b8d8', wcR = '#3f9ab8';
        if (salt1Lab.outcome === 'leak') {
          wcTop = '#8d6238'; wcL = '#744e2b'; wcR = '#5c3c20';
        } else if (salt1Lab.outcome === 'murky') {
          wcTop = '#c4a25a'; wcL = '#a88746'; wcR = '#8c6f37';
        }
        addBox(tx - 1.12, 0.36, tz - 1.12, 2.24, wh, 2.24, wcTop, wcL, wcR, 0.90, null, 2);
      }

      // 下落液滴 / 漏沙 / 溢流粒子（layer 2）
      salt1Lab.drops.forEach(dr => {
        addBox(dr.x - dr.s * 0.5, dr.y, dr.z - dr.s * 0.5, dr.s, dr.s, dr.s, dr.c, dr.c, dr.c, 0.92, null, 2);
      });

      // 4. 3D 方块主角（站在过滤塔右侧，做出 idle / work / happy / panic 动作）
      if (typeof addVoxelProtagonist === 'function') {
        const curAct = ts < salt1Lab.heroActUntil ? salt1Lab.heroAction : (salt1Lab.passed ? 'happy' : 'idle');
        const addHeroBox = (x, y, z, bw, bh, bd, cTop, cLeft, cRight, alpha = 1, stroke = null, layer = 1) =>
          addBox(x, y, z, bw, bh, bd, cTop, cLeft, cRight, alpha, stroke, layer, null, true);
        addVoxelProtagonist(addHeroBox, 4.3, 0.0, 0.8, ts, { walking: false, action: curAct });
      }

      // 3 层画家算法绘制
      faces.sort((a, b) => (a.layer - b.layer) || (a.depth - b.depth));
      for (let i = 0; i < faces.length; i++) {
        const f = faces[i];
        ctx.save();
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.moveTo(f.pts[0].x, f.pts[0].y);
        ctx.lineTo(f.pts[1].x, f.pts[1].y);
        ctx.lineTo(f.pts[2].x, f.pts[2].y);
        ctx.lineTo(f.pts[3].x, f.pts[3].y);
        ctx.closePath();
        ctx.fillStyle = f.color;
        ctx.fill();
        if (f.texType) {
          drawProceduralFaceTex(ctx, f.pts, f.texType, f.seed, f.shade);
        }
        if (f.stroke) {
          ctx.strokeStyle = f.stroke;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function salt1Loop(ts) {
      if (app.stage !== 4 || (typeof saltLab !== 'undefined' && saltLab.step !== 1)) {
        salt1Lab.rafId = null;
        return;
      }
      const dt = Math.min(0.05, (ts - salt1Lab.lastTs) / 1000);
      salt1Lab.lastTs = ts;

      const lerp = 1 - Math.exp(-7.5 * dt);
      salt1Lab.camYaw += (salt1Lab.targetYaw - salt1Lab.camYaw) * lerp;
      salt1Lab.camPitch += (salt1Lab.targetPitch - salt1Lab.camPitch) * lerp;

      for (let i = 0; i < 4; i++) {
        if (salt1Lab.dropOffsets[i] > 0.01) {
          salt1Lab.dropOffsets[i] *= Math.exp(-10 * dt);
        } else {
          salt1Lab.dropOffsets[i] = 0;
        }
      }

      if (salt1Lab.pouring) {
        salt1Lab.pourProg = Math.min(1, salt1Lab.pourProg + dt * 0.36);

        if (salt1Lab.outcome === 'pass' && typeof saltLab !== 'undefined') {
          saltLab.mud = Math.max(0, 100 * (1 - salt1Lab.pourProg));
          const mudPct = Math.round(saltLab.mud);
          const mudValEl = document.getElementById('salt-val-mud');
          const mudBarEl = document.getElementById('salt-bar-mud');
          if (mudValEl) mudValEl.textContent = `${mudPct}%`;
          if (mudBarEl) {
            mudBarEl.style.width = `${mudPct}%`;
            mudBarEl.style.background = mudPct > 30 ? '#a8794f' : '#60b393';
          }
        }

        // 生成对应物理粒子
        if (salt1Lab.outcome === 'clog') {
          if (salt1Lab.pourProg > 0.25 && Math.random() < 0.65) {
            const side = Math.random() < 0.5 ? -1 : 1;
            salt1Lab.drops.push({
              x: -1.2 + side * (1.85 + Math.random() * 0.3),
              y: 9.8,
              z: (Math.random() - 0.5) * 3.0,
              vy: 4.5 + Math.random() * 2.5,
              s: 0.28,
              c: '#8d5b30'
            });
          }
        } else if (salt1Lab.outcome === 'leak') {
          if (salt1Lab.pourProg > 0.14 && Math.random() < 0.75) {
            const isSand = Math.random() < 0.55;
            salt1Lab.drops.push({
              x: -1.2 + (Math.random() - 0.5) * 0.65,
              y: 2.5,
              z: (Math.random() - 0.5) * 0.65,
              vy: 4.2 + Math.random() * 2.0,
              s: isSand ? 0.26 : 0.22,
              c: isSand ? '#d9b974' : '#855830'
            });
          }
        } else if (salt1Lab.pourProg > 0.18 && Math.random() < 0.65) {
          salt1Lab.drops.push({
            x: -1.2 + (Math.random() - 0.5) * 0.36,
            y: 2.5,
            z: (Math.random() - 0.5) * 0.36,
            vy: 4.0 + Math.random() * 1.8,
            s: 0.22,
            c: salt1Lab.outcome === 'pass' ? '#72d8f5' : '#c4a156'
          });
        }

        if (salt1Lab.pourProg >= 1) {
          finishSalt1Pour();
        }
      }

      salt1Lab.drops.forEach(dr => { dr.y -= dr.vy * dt; });
      salt1Lab.drops = salt1Lab.drops.filter(dr => dr.y > 0.45);

      drawSalt1Scene(ts);
      salt1Lab.rafId = requestAnimationFrame(salt1Loop);
    }

    function enterSalt1Lab() {
      bindSalt1Events();
      resizeSalt1Canvas();
      renderSalt1Controls();
      if (!salt1Lab.rafId) {
        salt1Lab.lastTs = performance.now();
        salt1Lab.rafId = requestAnimationFrame(salt1Loop);
      }
    }
