    /* -------------------------------------------------------------------------
       11. 🗺 完整三轨科技树弹窗
    ------------------------------------------------------------------------- */
    function getUpstream(id, set = new Set()) {
      const n = nodeMap.get(id);
      if (!n) return set;
      n.prereqs.forEach(p => { if (!set.has(p)) { set.add(p); getUpstream(p, set); } });
      return set;
    }

    function openTreeModal() {
      document.getElementById('tree-modal').classList.remove('hidden');
      document.getElementById('tree-feedback').classList.add('hidden');
      renderTreeModal();
    }

    function drawTreeEdges(flashSet = new Set()) {
      const board = document.getElementById('tree-board');
      const svg = document.getElementById('tree-svg');
      if (!board || !svg) return;
      const br = board.getBoundingClientRect();
      if (br.width < 10) return;

      const up = getUpstream(app.selectedNode);
      let paths = '';

      TECH_NODES.forEach(n => {
        const dstEl = board.querySelector(`[data-nid="${n.id}"]`);
        if (!dstEl) return;
        const dr = dstEl.getBoundingClientRect();
        const x2 = dr.left - br.left;
        const y2 = dr.top - br.top + dr.height / 2;

        n.prereqs.forEach(pid => {
          const srcEl = board.querySelector(`[data-nid="${pid}"]`);
          if (!srcEl) return;
          const sr = srcEl.getBoundingClientRect();
          const x1 = sr.right - br.left;
          const y1 = sr.top - br.top + sr.height / 2;
          const dx = Math.max(24, (x2 - x1) * 0.45);
          const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dx).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;

          const key = `${pid}->${n.id}`;
          let cls = 'dep-edge';
          if (flashSet.has(key)) cls += ' is-err';
          else if ((n.id === app.selectedNode || up.has(n.id)) && up.has(pid)) cls += ' is-up';
          else if (app.unlocked.has(pid) && app.unlocked.has(n.id)) cls += ' is-ok';

          paths += `<path class="${cls}" d="${d}" />`;
        });
      });

      svg.innerHTML = paths;
    }

    function renderTreeModal() {
      const s0Box = document.getElementById('tree-s0');
      const trBox = document.getElementById('tree-tracks');
      const up = getUpstream(app.selectedNode);

      const mkBtn = n => {
        const sel = n.id === app.selectedNode;
        const isUp = up.has(n.id);
        const done = app.unlocked.has(n.id);
        return `
          <button type="button" class="t-node ${sel ? 'is-sel' : ''} ${isUp ? 'is-up' : ''} ${done ? 'is-done' : ''}" data-nid="${n.id}">
            <span class="t-node-id">
              <span style="color:${n.track === 'p' ? 'var(--sky)' : (n.track === 'c' ? 'var(--amber)' : (n.track === 'b' ? 'var(--emerald)' : 'var(--brass)'))}">${n.id}</span>
              <span style="color:${done ? 'var(--emerald)' : 'var(--text-dim)'}">${done ? '✓' : '·'}</span>
            </span>
            <span class="t-node-name">${n.name}</span>
          </button>
        `;
      };

      s0Box.innerHTML = `<div class="mono" style="font-size:10px; color:var(--brass);">STAGE 0 起点</div>` + mkBtn(nodeMap.get('S0'));

      const tracks = [
        { k: 'p', label: '物理' },
        { k: 'c', label: '化学' },
        { k: 'b', label: '药学' }
      ];
      trBox.innerHTML = tracks.map(t => `
        <div class="track-row">
          <div class="track-tag ${t.k}">${t.label}</div>
          ${TECH_NODES.filter(n => n.track === t.k).map(mkBtn).join('')}
        </div>
      `).join('');

      document.querySelectorAll('#tree-board .t-node').forEach(b => {
        b.addEventListener('click', () => {
          app.selectedNode = b.dataset.nid;
          document.getElementById('tree-feedback').classList.add('hidden');
          renderTreeModal();
        });
      });

      const cur = nodeMap.get(app.selectedNode);
      const isDone = app.unlocked.has(cur.id);
      const insp = document.getElementById('tree-inspector');
      insp.innerHTML = `
        <div style="flex:1; min-width:220px;">
          <div style="font-weight:700; font-size:15px; margin-bottom:4px;">
            <span class="mono" style="color:var(--brass); margin-right:6px;">${cur.id}</span>${cur.name}
          </div>
          <div style="font-size:12.5px; color:var(--text-sub);">${cur.desc}</div>
        </div>
        <div>
          ${isDone
            ? `<button type="button" class="ghost-btn" disabled style="color:var(--emerald); border-color:var(--emerald-line);">✓ 已解锁</button>`
            : `<button type="button" class="cta-btn" style="padding:9px 20px; font-size:13px;" id="btn-try-node">▶ 尝试研发</button>`
          }
        </div>
      `;

      const tryBtn = document.getElementById('btn-try-node');
      if (tryBtn) {
        tryBtn.addEventListener('click', e => {
          const miss = cur.prereqs.filter(p => !app.unlocked.has(p));
          const fb = document.getElementById('tree-feedback');
          fb.classList.remove('hidden', 'is-fail', 'is-pass');

          if (miss.length > 0) {
            emitParticles(e.currentTarget, 'smoke', 20);
            kickGears(-14);
            fb.classList.add('is-fail');
            fb.innerHTML = `<div class="result-head">✕ 跨级研发失败 · 缺少前置：${miss.join('、')}</div><div class="result-text">${cur.fail}</div>`;
            const flash = new Set(miss.map(p => `${p}->${cur.id}`));
            drawTreeEdges(flash);
            setTimeout(() => drawTreeEdges(), 1100);
          } else {
            app.unlocked.add(cur.id);
            saveGame();
            updateStepper();
            emitParticles(e.currentTarget, 'steam', 16);
            kickGears(14);
            renderTreeModal();
            const fb2 = document.getElementById('tree-feedback');
            fb2.classList.remove('hidden', 'is-fail');
            fb2.classList.add('is-pass');
            fb2.innerHTML = `<div class="result-head">✓ 研发成功：${cur.id} ${cur.name} 已点亮！</div><div class="result-text">前置工业链全部就绪，进度已自动存档。</div>`;
          }
        });
      }

      requestAnimationFrame(() => drawTreeEdges());
    }

    document.getElementById('btn-open-tree').addEventListener('click', openTreeModal);

    function performFullReset() {
      try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
      app.maxStageReached = 1;
      app.wrongTried.clear();
      app.stage1Passed = false;
      app.stage2Passed = false;
      app.stage3Passed = false;
      app.stage4Passed = false;
      app.stage5Passed = false;
      app.mapStars = { tutorial: 0, salt: 0, ors: 0, glass: 0 };
      app.unlocked.clear();
      initSaltLab(true);
      hideSaltFeedback();
      app.stage6Passed = false;
      initOrsLab(true);
      hideOrsFeedback();
      initBellowsLab(true);
      hideBelFeedback();
      app.stageGlassPassed = false;
      app.glassMistakes = 0;
      if (typeof initGlass1Lab === 'function') initGlass1Lab(true);
      if (typeof initGlass2Lab === 'function') initGlass2Lab();
      if (typeof initGlass3Lab === 'function') initGlass3Lab();
      document.getElementById('tree-modal').classList.add('hidden');
      document.getElementById('compass-reward-modal').classList.add('hidden');
      document.getElementById('landing-fail-modal').classList.add('hidden');
      document.getElementById('principle-modal').classList.add('hidden');
      initShadowRound();
      initStarRound();
      goToStage(1);
    }

    function bindTwoStepReset(btn, defaultHtml, armedHtml, isTopBtn = false) {
      let armed = false;
      let timer = null;
      btn.addEventListener('click', () => {
        if (!armed) {
          armed = true;
          btn.innerHTML = armedHtml;
          if (isTopBtn) {
            btn.classList.add('is-armed');
          } else {
            btn.style.color = '#f08a7e';
            btn.style.borderColor = 'var(--rust-line)';
          }
          timer = setTimeout(() => {
            armed = false;
            btn.innerHTML = defaultHtml;
            if (isTopBtn) {
              btn.classList.remove('is-armed');
            } else {
              btn.style.color = '';
              btn.style.borderColor = '';
            }
          }, 3200);
          return;
        }
        clearTimeout(timer);
        armed = false;
        btn.innerHTML = defaultHtml;
        if (isTopBtn) {
          btn.classList.remove('is-armed');
        } else {
          btn.style.color = '';
          btn.style.borderColor = '';
        }
        performFullReset();
      });
    }

    bindTwoStepReset(
      document.getElementById('btn-reset-save'),
      '↺ 重置进度',
      '⚠ 再次点击确认清空',
      false
    );
    bindTwoStepReset(
      document.getElementById('btn-top-reset'),
      '<span>↺</span><span id="top-reset-label">重置</span>',
      '<span>⚠</span><span id="top-reset-label">确认重置?</span>',
      true
    );

    /* -------------------------------------------------------------------------
       12. 开场序章幻灯片模块（优先加载 ./images/*.webp，缺图自动回退内置像素矢量插画）
    ------------------------------------------------------------------------- */
    const PROLOGUE_AUTO_MS = 4200;
    const STAGE2_TRANSITION_IMAGE = './images/p5.webp';

    function handleImgFallback(imgEl, placeholderKey) {
      const exts = ['.webp', '.jpg', '.jpeg', '.png', '.jpg.webp'];
      const step = Number(imgEl.dataset.fbStep || 0);
      const base = imgEl.dataset.basePath || (imgEl.getAttribute('src') || '').replace(/\.(webp|jpg|png)$/i, '');
      imgEl.dataset.basePath = base;
      if (base && step + 1 < exts.length) {
        imgEl.dataset.fbStep = String(step + 1);
        imgEl.src = base + exts[step + 1];
        return;
      }
      imgEl.onerror = null;
      imgEl.src = buildPlaceholderIllustration(placeholderKey);
    }

    function voxelHero(pose = 'stand', x = 320, y = 215, scale = 1) {
      if (pose === 'sit') {
        return `<g transform="translate(${x},${y}) scale(${scale})">
          <ellipse cx="0" cy="48" rx="44" ry="10" fill="#07101a" opacity="0.55"/>
          <rect x="-34" y="24" width="28" height="16" rx="2" fill="#274363" stroke="#0d1825" stroke-width="2"/>
          <rect x="6" y="24" width="28" height="16" rx="2" fill="#274363" stroke="#0d1825" stroke-width="2"/>
          <rect x="-22" y="-12" width="44" height="40" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2"/>
          <rect x="-12" y="-6" width="24" height="34" fill="#324e70"/>
          <rect x="-40" y="-4" width="18" height="12" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2" transform="rotate(-18 -22 2)"/>
          <rect x="22" y="-4" width="18" height="12" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2" transform="rotate(18 22 2)"/>
          <rect x="-44" y="-8" width="9" height="9" rx="1" fill="#f0c4a0" stroke="#0d1825" stroke-width="1.5"/>
          <rect x="35" y="-8" width="9" height="9" rx="1" fill="#f0c4a0" stroke="#0d1825" stroke-width="1.5"/>
          <rect x="-22" y="-54" width="44" height="42" rx="2" fill="#f0c4a0" stroke="#0d1825" stroke-width="2"/>
          <path d="M-22 -54 H22 V-40 H12 V-44 H-6 V-38 H-22 Z" fill="#18202c"/>
          <rect x="-15" y="-36" width="12" height="9" fill="#d9eefc" stroke="#111824" stroke-width="2.2"/>
          <rect x="3" y="-36" width="12" height="9" fill="#d9eefc" stroke="#111824" stroke-width="2.2"/>
          <line x1="-3" y1="-32" x2="3" y2="-32" stroke="#111824" stroke-width="2.2"/>
          <rect x="-10" y="-33" width="3" height="3" fill="#111824"/>
          <rect x="8" y="-33" width="3" height="3" fill="#111824"/>
          <rect x="-4" y="-21" width="8" height="4" rx="1" fill="#7c473b"/>
        </g>`;
      }
      if (pose === 'back') {
        return `<g transform="translate(${x},${y}) scale(${scale})">
          <ellipse cx="0" cy="68" rx="34" ry="8" fill="#07101a" opacity="0.5"/>
          <rect x="-16" y="24" width="14" height="40" rx="2" fill="#274363" stroke="#0d1825" stroke-width="2"/>
          <rect x="2" y="24" width="14" height="40" rx="2" fill="#203752" stroke="#0d1825" stroke-width="2"/>
          <rect x="-20" y="-18" width="40" height="44" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2"/>
          <rect x="-14" y="-18" width="28" height="12" rx="2" fill="#1b2d44" stroke="#0d1825" stroke-width="1.5"/>
          <rect x="-32" y="-14" width="12" height="34" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2"/>
          <rect x="20" y="-14" width="12" height="30" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2"/>
          <rect x="22" y="14" width="10" height="9" fill="#f0c4a0" stroke="#0d1825" stroke-width="1.5"/>
          <rect x="29" y="-56" width="8" height="126" rx="1" fill="#c79552" stroke="#0d1825" stroke-width="2"/>
          <rect x="-20" y="-58" width="40" height="40" rx="2" fill="#18202c" stroke="#0d1825" stroke-width="2"/>
          <rect x="14" y="-42" width="6" height="14" fill="#f0c4a0"/>
        </g>`;
      }
      const isHappy = pose === 'happy';
      const isCold = pose === 'cold';
      const isStick = pose === 'stick';
      return `<g transform="translate(${x},${y}) scale(${scale})">
        <ellipse cx="0" cy="68" rx="34" ry="8" fill="#07101a" opacity="0.5"/>
        <rect x="-16" y="24" width="14" height="40" rx="2" fill="#274363" stroke="#0d1825" stroke-width="2"/>
        <rect x="2" y="24" width="14" height="40" rx="2" fill="#274363" stroke="#0d1825" stroke-width="2"/>
        <rect x="-20" y="-18" width="40" height="44" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2"/>
        <rect x="-10" y="-12" width="20" height="38" fill="#314c6e"/>
        ${isCold
          ? `<rect x="-24" y="-6" width="26" height="12" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2"/>
             <rect x="-2" y="2" width="26" height="12" rx="2" fill="#2a4362" stroke="#0d1825" stroke-width="2"/>`
          : isHappy
            ? `<rect x="-34" y="-26" width="14" height="34" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2" transform="rotate(-32 -20 -12)"/>
               <rect x="20" y="-14" width="14" height="34" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2" transform="rotate(20 20 -12)"/>`
            : isStick
              ? `<rect x="-32" y="-14" width="12" height="36" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2"/>
                 <rect x="20" y="-10" width="22" height="12" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2"/>
                 <rect x="38" y="-10" width="9" height="10" fill="#f0c4a0" stroke="#0d1825" stroke-width="1.5"/>
                 <rect x="44" y="-44" width="8" height="114" rx="1" fill="#c79552" stroke="#0d1825" stroke-width="2"/>`
              : `<rect x="-32" y="-14" width="12" height="36" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2"/>
                 <rect x="20" y="-14" width="12" height="36" rx="2" fill="#243a56" stroke="#0d1825" stroke-width="2"/>
                 <rect x="-31" y="20" width="10" height="8" fill="#f0c4a0" stroke="#0d1825" stroke-width="1.5"/>
                 <rect x="21" y="20" width="10" height="8" fill="#f0c4a0" stroke="#0d1825" stroke-width="1.5"/>`
        }
        <rect x="-20" y="-58" width="40" height="40" rx="2" fill="#f0c4a0" stroke="#0d1825" stroke-width="2"/>
        <path d="M-20 -58 H20 V-45 H10 V-49 H-6 V-43 H-20 Z" fill="#18202c"/>
        <rect x="-14" y="-40" width="11" height="9" fill="#d9eefc" stroke="#111824" stroke-width="2.2"/>
        <rect x="3" y="-40" width="11" height="9" fill="#d9eefc" stroke="#111824" stroke-width="2.2"/>
        <line x1="-3" y1="-36" x2="3" y2="-36" stroke="#111824" stroke-width="2.2"/>
        <rect x="-9" y="-37" width="3" height="3" fill="#111824"/>
        <rect x="8" y="-37" width="3" height="3" fill="#111824"/>
        ${isHappy
          ? `<path d="M-7 -25 Q0 -19 7 -25" fill="none" stroke="#7c473b" stroke-width="2.4" stroke-linecap="round"/>`
          : `<line x1="-5" y1="-24" x2="5" y2="-24" stroke="#7c473b" stroke-width="2.2" stroke-linecap="round"/>`
        }
      </g>`;
    }

    function buildPlaceholderIllustration(key) {
      const svgs = {
        p1: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
          <defs>
            <linearGradient id="v1s" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0b1523"/><stop offset="60%" stop-color="#1e354d"/><stop offset="100%" stop-color="#5c6260"/>
            </linearGradient>
            <radialGradient id="v1g" cx="76%" cy="56%" r="36%">
              <stop offset="0%" stop-color="#ebd097" stop-opacity="0.5"/><stop offset="100%" stop-color="#0b1523" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="640" height="360" fill="url(#v1s)"/>
          <rect width="640" height="360" fill="url(#v1g)"/>
          <rect x="468" y="178" width="44" height="44" fill="#f3d492" opacity="0.88"/>
          <g fill="#122132">
            <rect x="0" y="218" width="640" height="142"/>
            <rect x="0" y="218" width="640" height="18" fill="#2c5347"/>
          </g>
          <g fill="#1b3a34" stroke="#0d1825" stroke-width="2">
            <rect x="52" y="148" width="22" height="72" fill="#4f3728"/>
            <rect x="24" y="88" width="78" height="66"/>
            <rect x="536" y="156" width="20" height="64" fill="#4f3728"/>
            <rect x="510" y="102" width="72" height="58"/>
          </g>
          <rect x="0" y="236" width="640" height="124" fill="#234239" opacity="0.5"/>
          <rect x="0" y="196" width="640" height="36" fill="#9bc0d8" opacity="0.14"/>
          ${voxelHero('sit', 320, 242, 1.05)}
        </svg>`,
        p2_top: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
          <defs>
            <linearGradient id="v2ts" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#3a2312"/><stop offset="55%" stop-color="#76471c"/><stop offset="100%" stop-color="#d4933b"/>
            </linearGradient>
            <radialGradient id="v2tf" cx="28%" cy="62%" r="46%">
              <stop offset="0%" stop-color="#ffefad" stop-opacity="0.9"/><stop offset="100%" stop-color="#3a2312" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect width="640" height="360" fill="url(#v2ts)"/>
          <rect width="640" height="360" fill="url(#v2tf)"/>
          <rect x="0" y="248" width="640" height="112" fill="#4d3726"/>
          <rect x="0" y="248" width="640" height="14" fill="#5b7a46"/>
          <g stroke="#1b120c" stroke-width="2.2">
            <rect x="78" y="120" width="136" height="136" fill="#7c5643"/>
            <rect x="112" y="66" width="68" height="56" fill="#6d4a3a"/>
            <rect x="110" y="176" width="72" height="80" fill="#ffbe47"/>
            <rect x="124" y="196" width="44" height="60" fill="#fff3b5"/>
          </g>
          <g stroke="#1b120c" stroke-width="2">
            <rect x="424" y="206" width="160" height="18" fill="#8b5e36"/>
            <rect x="438" y="224" width="16" height="44" fill="#6b4526"/>
            <rect x="554" y="224" width="16" height="44" fill="#6b4526"/>
            <rect x="454" y="160" width="32" height="46" fill="#a8e6ff" opacity="0.82"/>
            <rect x="462" y="146" width="16" height="14" fill="#c7f0ff"/>
            <rect x="458" y="182" width="24" height="20" fill="#5bd1a9"/>
            <rect x="514" y="164" width="42" height="42" rx="4" fill="#e5b865"/>
            <rect x="528" y="178" width="14" height="14" fill="#4d3726"/>
          </g>
          ${voxelHero('happy', 318, 214, 1.04)}
        </svg>`,
        p2_bottom: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
          <defs>
            <linearGradient id="v2bs" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0b131e"/><stop offset="62%" stop-color="#1b2c3f"/><stop offset="100%" stop-color="#2b3f52"/>
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#v2bs)"/>
          <g fill="#384e63" opacity="0.65">
            <rect x="64" y="42" width="132" height="24"/><rect x="410" y="56" width="164" height="26"/>
          </g>
          <rect x="0" y="232" width="640" height="128" fill="#232c35"/>
          <rect x="0" y="232" width="640" height="14" fill="#3a454d"/>
          <g fill="#465460" stroke="#141d26" stroke-width="2">
            <rect x="92" y="268" width="44" height="28"/><rect x="136" y="278" width="28" height="18"/>
            <rect x="484" y="262" width="52" height="32"/><rect x="452" y="276" width="32" height="18"/>
          </g>
          <g stroke="#92b0c9" stroke-width="2" opacity="0.34">
            <line x1="56" y1="126" x2="180" y2="126"/><line x1="452" y1="158" x2="588" y2="158"/>
          </g>
          ${voxelHero('stand', 320, 214, 1.04)}
        </svg>`,
        p3: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
          <defs>
            <linearGradient id="v3s" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#060c14"/><stop offset="65%" stop-color="#112030"/><stop offset="100%" stop-color="#1b2d3b"/>
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#v3s)"/>
          <g fill="#0c1824">
            <rect x="34" y="52" width="32" height="190"/><rect x="14" y="72" width="72" height="84"/>
            <rect x="128" y="88" width="26" height="154"/><rect x="108" y="96" width="66" height="68"/>
            <rect x="484" y="76" width="28" height="166"/><rect x="462" y="88" width="72" height="74"/>
            <rect x="564" y="48" width="34" height="194"/><rect x="542" y="68" width="78" height="88"/>
          </g>
          <rect x="0" y="232" width="640" height="128" fill="#13212c"/>
          <rect x="166" y="274" width="308" height="34" rx="4" fill="#1c3c45" stroke="#4f7c78" stroke-width="2"/>
          <rect x="210" y="284" width="96" height="8" fill="#5da693" opacity="0.45"/>
          <rect x="358" y="292" width="68" height="7" fill="#d26255" opacity="0.42"/>
          <rect x="0" y="198" width="640" height="44" fill="#7fa3bc" opacity="0.12"/>
          ${voxelHero('cold', 320, 210, 1.04)}
        </svg>`,
        p4: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
          <defs>
            <linearGradient id="v4s" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0b1523"/><stop offset="48%" stop-color="#293d54"/><stop offset="78%" stop-color="#9e743c"/><stop offset="100%" stop-color="#e5be75"/>
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#v4s)"/>
          <rect x="282" y="128" width="76" height="76" fill="#ffefc2" opacity="0.92"/>
          <path d="M0 230 L120 184 L230 226 L360 198 L490 232 L640 186 L640 360 L0 360 Z" fill="#1b2a38"/>
          <rect x="0" y="246" width="640" height="114" fill="#182b27"/>
          <rect x="0" y="246" width="640" height="14" fill="#3a634b"/>
          ${voxelHero('back', 312, 214, 1.05)}
        </svg>`,
        p5: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
          <defs>
            <linearGradient id="v5s" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#2b649c"/><stop offset="70%" stop-color="#6da9d8"/><stop offset="100%" stop-color="#a7d2ec"/>
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#v5s)"/>
          <rect x="96" y="42" width="54" height="54" fill="#fff0a6" stroke="#e5b865" stroke-width="3"/>
          <g fill="#f0f7fc" opacity="0.9">
            <rect x="256" y="54" width="110" height="24"/><rect x="462" y="78" width="96" height="22"/>
          </g>
          <rect x="0" y="222" width="640" height="138" fill="#4f8a4b"/>
          <rect x="0" y="222" width="640" height="16" fill="#68aa5c"/>
          <polygon points="348,284 510,276 516,288 352,296" fill="#17301b" opacity="0.65"/>
          <circle cx="512" cy="282" r="6" fill="#ebd097" stroke="#0d1825" stroke-width="2"/>
          <g fill="#3c733d" stroke="#18331c" stroke-width="2">
            <rect x="52" y="210" width="48" height="30"/><rect x="546" y="206" width="52" height="34"/>
          </g>
          ${voxelHero('stick', 298, 212, 1.04)}
        </svg>`,
        world_map: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 640">
          <defs>
            <linearGradient id="wmSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#17304d"/><stop offset="42%" stop-color="#2c4a63"/><stop offset="72%" stop-color="#264f4b"/><stop offset="100%" stop-color="#295239"/>
            </linearGradient>
          </defs>
          <rect width="360" height="640" fill="url(#wmSky)"/>
          <path d="M0 160 L90 92 L180 128 L272 78 L360 142 L360 220 L0 220 Z" fill="#9eb0be" opacity="0.55"/>
          <rect x="0" y="210" width="360" height="145" fill="#9c5b3e" opacity="0.72"/>
          <path d="M0 365 Q180 340 360 390 L360 470 Q180 425 0 465 Z" fill="#2d638e" opacity="0.88"/>
          <rect x="0" y="455" width="360" height="185" fill="#467a44" opacity="0.82"/>
          <text x="180" y="326" text-anchor="middle" fill="#ebd097" font-family="monospace" font-size="14">WORLD MAP PLACEHOLDER (9:16)</text>
        </svg>`
      };
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgs[key] || svgs.p1);
    }

    const PROLOGUE_SLIDES = [
      {
        tag: 'PROLOGUE 01 // 穿越苏醒',
        layout: 'single',
        image: './images/p1.webp',
        placeholderKey: 'p1',
        alt: '方块人主角穿越苏醒在古代荒野',
        title: '醒来时，世界换了模样',
        lines: [
          '白光散去，你在冰冷的荒草丛中睁开双眼。',
          '手机、背包、系统面板——统统不存在。',
          '你仅存的全部筹码，只剩脑海里那点<strong>尚未忘光的科学与常识</strong>。'
        ]
      },
      {
        tag: 'PROLOGUE 02 // 幻想与现实',
        layout: 'split',
        topBadge: '✨ 爽文幻想',
        topImage: './images/p2_top.webp',
        topPlaceholderKey: 'p2_top',
        topAlt: '爽文穿越幻想：落地烧玻璃炼金属',
        bottomBadge: '❄️ 冰冷现实',
        bottomImage: './images/p2_bottom.webp',
        bottomPlaceholderKey: 'p2_bottom',
        bottomAlt: '现实穿越：荒野寒风两手空空',
        title: '小说落地开工业，现实连水都找不到',
        lines: [
          '穿越短剧总说：背出配方就能烧玻璃、造火枪、土法提青霉素，三天开启工业帝国。',
          '但真实文明从不是孤立的“单点黑科技”，而是一整条<strong>环环相扣的产业链</strong>。',
          '在谈工业革命之前，你得先活过最初 72 小时。'
        ]
      },
      {
        tag: 'PROLOGUE 03 // 看不见的敌人',
        layout: 'single',
        image: './images/p3.webp',
        placeholderKey: 'p3',
        alt: '昏暗古代荒野与潜在生存危机',
        title: '最先要你命的，往往不是猛兽',
        lines: [
          '失温、脱水、感染、急性腹泻。',
          '在这个没有抗生素与自来水的时代，<strong>一口生水就足以夺走生命</strong>。',
          '知识不能直接当饭吃——落地第一步不是造机器，是活下来。'
        ]
      },
      {
        tag: 'PROLOGUE 04 // 手记开启',
        layout: 'single',
        image: './images/p4.webp',
        placeholderKey: 'p4',
        alt: '地平线日出，手握木棍踏上旅程',
        title: '放下幻想，从一根木棍开始',
        lines: [
          '微光跃出地平线，你握紧手边捡来的直木棍，望向陌生的荒野。',
          '欢迎翻开<strong>《穿越者工程手记》</strong>。',
          '现在，亲手迎接你的第一场硬核生存考验。'
        ]
      }
    ];

    const prologue = {
      idx: 0,
      auto: true,
      timer: null,
      fading: false,
      active: true
    };

    function clearPrologueTimer() {
      if (prologue.timer) {
        clearTimeout(prologue.timer);
        prologue.timer = null;
      }
    }

    function pausePrologueAuto() {
      if (!prologue.auto) return;
      prologue.auto = false;
      clearPrologueTimer();
      document.getElementById('prologue-auto-track').classList.add('is-paused');
      document.getElementById('prologue-mode-pill').classList.add('is-manual');
      updatePrologueModeText();
    }

    function updatePrologueModeText() {
      const cur = String(prologue.idx + 1).padStart(2, '0');
      const total = String(PROLOGUE_SLIDES.length).padStart(2, '0');
      document.getElementById('prologue-mode-text').textContent = `${cur}/${total} · ${prologue.auto ? '自动播放' : '手动阅读'}`;
    }

    function schedulePrologueAuto() {
      clearPrologueTimer();
      const fill = document.getElementById('prologue-auto-fill');
      if (!prologue.auto || !prologue.active) return;

      fill.style.transition = 'none';
      fill.style.width = '0%';
      void fill.offsetWidth;
      fill.style.transition = `width ${PROLOGUE_AUTO_MS}ms linear`;
      fill.style.width = '100%';

      prologue.timer = setTimeout(() => {
        if (!prologue.active || !prologue.auto) return;
        if (prologue.idx < PROLOGUE_SLIDES.length - 1) {
          renderPrologueSlide(prologue.idx + 1, true);
        } else {
          finishPrologue();
        }
      }, PROLOGUE_AUTO_MS);
    }

    function renderPrologueSlide(targetIdx, animate = true) {
      if (prologue.fading) return;
      prologue.idx = targetIdx;
      const slide = PROLOGUE_SLIDES[targetIdx];
      const shell = document.getElementById('prologue-shell');
      const mediaEl = document.getElementById('prologue-media');
      const cardEl = document.getElementById('prologue-text-card');
      const dotsEl = document.getElementById('prologue-dots');
      const nextLabel = document.getElementById('prologue-next-label');

      const applyContent = () => {
        if (slide.layout === 'split') {
          const topSrc = slide.topImage || buildPlaceholderIllustration(slide.topPlaceholderKey);
          const botSrc = slide.bottomImage || buildPlaceholderIllustration(slide.bottomPlaceholderKey);
          mediaEl.className = 'prologue-media is-split';
          mediaEl.innerHTML = `
            <div class="prologue-img-frame">
              <span class="prologue-compare-badge is-fantasy">${slide.topBadge}</span>
              <img class="prologue-img" src="${topSrc}" alt="${slide.topAlt}" onerror="handleImgFallback(this, '${slide.topPlaceholderKey}')" />
            </div>
            <div class="prologue-img-frame">
              <span class="prologue-compare-badge is-reality">${slide.bottomBadge}</span>
              <img class="prologue-img" src="${botSrc}" alt="${slide.bottomAlt}" onerror="handleImgFallback(this, '${slide.bottomPlaceholderKey}')" />
              <span class="prologue-vs-divider">FANTASY vs REALITY</span>
            </div>
          `;
        } else {
          const imgSrc = slide.image || buildPlaceholderIllustration(slide.placeholderKey);
          mediaEl.className = 'prologue-media';
          mediaEl.innerHTML = `
            <div class="prologue-img-frame">
              <img class="prologue-img" src="${imgSrc}" alt="${slide.alt}" onerror="handleImgFallback(this, '${slide.placeholderKey}')" />
            </div>
          `;
        }

        cardEl.innerHTML = `
          <div class="prologue-card-tag">${slide.tag}</div>
          <h2 class="prologue-card-title">${slide.title}</h2>
          <div class="prologue-card-body">
            ${slide.lines.map(l => `<p>${l}</p>`).join('')}
          </div>
        `;

        dotsEl.innerHTML = PROLOGUE_SLIDES.map((_, i) => `
          <button type="button" class="prologue-dot ${i === targetIdx ? 'is-active' : ''}" data-pidx="${i}" aria-label="第 ${i + 1} 页"></button>
        `).join('');

        dotsEl.querySelectorAll('.prologue-dot').forEach(btn => {
          btn.addEventListener('click', e => {
            e.stopPropagation();
            pausePrologueAuto();
            renderPrologueSlide(Number(btn.dataset.pidx), true);
          });
        });

        nextLabel.textContent = targetIdx === PROLOGUE_SLIDES.length - 1 ? '进入抉择' : '下一页';
        updatePrologueModeText();
        if (prologue.auto) schedulePrologueAuto();
      };

      if (!animate) {
        applyContent();
        return;
      }

      prologue.fading = true;
      shell.classList.add('is-fading');
      setTimeout(() => {
        applyContent();
        shell.classList.remove('is-fading');
        prologue.fading = false;
      }, 240);
    }

    function advancePrologueManual() {
      pausePrologueAuto();
      if (prologue.idx < PROLOGUE_SLIDES.length - 1) {
        renderPrologueSlide(prologue.idx + 1, true);
      } else {
        finishPrologue();
      }
    }

    function finishPrologue() {
      if (!prologue.active) return;
      prologue.active = false;
      clearPrologueTimer();
      document.getElementById('stage-prologue').classList.add('hidden');
      document.body.classList.remove('is-prologue-active');
      goToStage(1);
    }

    document.getElementById('btn-skip-prologue').addEventListener('click', e => {
      e.stopPropagation();
      finishPrologue();
    });

    document.getElementById('btn-prologue-next').addEventListener('click', e => {
      e.stopPropagation();
      advancePrologueManual();
    });

    document.getElementById('stage-prologue').addEventListener('click', () => {
      advancePrologueManual();
    });

    /* -------------------------------------------------------------------------
       13. 全局启动与窗口缩放适配
    ------------------------------------------------------------------------- */
    window.addEventListener('resize', () => {
      if (app.stage === 2) resizeShadowCanvas();
      if (app.stage === 3) resizeStarCanvas();
      if (!document.getElementById('tree-modal').classList.contains('hidden')) drawTreeEdges();
    });

    loadGame();
    initCornerGears();
    initCoverCompassTicks();
    initShadowRound();
    initStarRound();
    renderLandingStage();
    updateStepper();
    /* -------------------------------------------------------------------------
       14. 隐藏作者调试直达模式（连点左上角 5 次 / Alt+D / Alt+1~5 / ?stage=4）
    ------------------------------------------------------------------------- */
    const devToastEl = document.createElement('div');
    devToastEl.className = 'dev-toast';
    document.body.appendChild(devToastEl);
    let devToastTimer = null;

    function showDevToast(msg) {
      devToastEl.textContent = msg;
      devToastEl.classList.add('is-show');
      clearTimeout(devToastTimer);
      devToastTimer = setTimeout(() => devToastEl.classList.remove('is-show'), 2600);
    }

    function setDevMode(on, silent = false) {
      app.devMode = Boolean(on);
      document.body.classList.toggle('is-dev-mode', app.devMode);
      const brandLabel = document.querySelector('#btn-go-cover span:last-child');
      if (brandLabel) brandLabel.textContent = app.devMode ? '穿越者手记 · DEV' : '穿越者手记';
      updateStepper();
      if (typeof renderWorldMap === 'function' && app.stage === 'map') renderWorldMap();
      if (!silent) {
        showDevToast(app.devMode
          ? '🔧 作者调试模式已开启：Alt+0 进大地图（可拾取坐标），Alt+1~7 直跳关卡'
          : '已退出作者调试模式，恢复普通玩家视图');
      }
    }

    function jumpToDevStage(stageNum) {
      if (prologue.active) {
        prologue.active = false;
        clearPrologueTimer();
        document.getElementById('stage-prologue').classList.add('hidden');
        document.body.classList.remove('is-prologue-active');
      }
      if (!app.devMode) setDevMode(true, true);
      goToStage(stageNum);
    }

    // Day 02 顶部三步骤条在调试模式下支持一键秒切任意一步
    document.querySelectorAll('#salt-steps .lab-step').forEach(el => {
      el.addEventListener('click', () => {
        if (!app.devMode) return;
        const targetStep = Number(el.dataset.sstep);
        hideSaltFeedback();
        saltLab.step = targetStep;
        saltLab.filtering = false;
        saltLab.ended = false;
        saltLab.failedType = null;
        if (targetStep === 1) {
          saltLab.mud = 100;
          saltLab.filterProg = 0;
          saltLab.ashCount = 0;
          saltLab.mgLevel = 95;
          saltLab.flocs = [];
        } else if (targetStep === 2) {
          saltLab.mud = 0;
          saltLab.filterProg = 1;
          saltLab.ashCount = 0;
          saltLab.mgLevel = 95;
          saltLab.flocs = [];
        } else if (targetStep === 3) {
          saltLab.mud = 0;
          saltLab.filterProg = 1;
          saltLab.ashCount = 4;
          saltLab.mgLevel = 10;
          saltLab.fire = 0;
          saltLab.evap = 0;
          saltLab.crystals = [];
          document.getElementById('salt-fire-slider').value = '0';
        }
        updateSaltUI();
        showDevToast(`🔧 已直达 Day 02 步骤 ${targetStep}`);
      });
    });

    document.querySelectorAll('#ors-steps .lab-step').forEach(el => {
      el.addEventListener('click', () => {
        if (!app.devMode) return;
        const targetStep = Number(el.dataset.ostep);
        hideOrsFeedback();
        orsLab.step = targetStep;
        orsLab.boiling = false;
        orsLab.feeding = false;
        orsLab.ended = false;
        orsLab.failedType = null;
        if (targetStep === 1) {
          orsLab.germ = 100;
          orsLab.boilProg = 0;
        } else if (targetStep === 2) {
          orsLab.germ = 0;
          orsLab.boilProg = 1;
        } else if (targetStep === 3) {
          orsLab.germ = 0;
          orsLab.saltG = 3.5;
          orsLab.sugarG = 20;
          orsLab.patientHp = 32;
        }
        updateOrsUI();
        showDevToast(`🔧 已直达 Day 03 步骤 ${targetStep}`);
      });
    });

    document.querySelectorAll('#bellows-steps .lab-step').forEach(el => {
      el.addEventListener('click', () => {
        if (!app.devMode) return;
        const targetStep = Number(el.dataset.bstep);
        hideBelFeedback();
        belLab.step = targetStep;
        belLab.ended = false;
        belLab.failedType = null;
        if (targetStep === 1) {
          belLab.pendLen = 60;
          belLab.bellowsBuilt = false;
          document.getElementById('bel-len-slider').value = '60';
        } else if (targetStep === 2) {
          belLab.pendLen = 99;
          belLab.bellowsBuilt = false;
        } else if (targetStep === 3) {
          belLab.pendLen = 99;
          belLab.bellowsBuilt = true;
          belLab.temp = 680;
        }
        updateBelUI();
        showDevToast(`🔧 已直达 Day 04 步骤 ${targetStep}`);
      });
    });

    // 键盘快捷键：Alt+D 开关调试模式，Alt+1~5 秒跳对应关卡
    window.addEventListener('keydown', e => {
      if (!e.altKey) return;
      const k = (e.key || '').toLowerCase();
      if (k === 'd') {
        e.preventDefault();
        if (prologue.active) finishPrologue();
        setDevMode(!app.devMode);
      } else if (k === '0') {
        e.preventDefault();
        jumpToDevStage('map');
        showDevToast('🔧 已直达大地图（点击底图任意处可拾取坐标）');
      } else if (k >= '1' && k <= '7') {
        e.preventDefault();
        jumpToDevStage(Number(k));
        showDevToast(`🔧 已直达第 ${k} 关`);
      }
    });

    // URL 参数直达：?stage=map 或 ?stage=1~7 或 ?dev=1
    const urlParams = new URLSearchParams(window.location.search);
    const rawParamStage = (urlParams.get('stage') || '').trim().toLowerCase();
    const paramStage = Number(rawParamStage);
    const paramDev = urlParams.get('dev') === '1';
    if (rawParamStage === 'map') {
      jumpToDevStage('map');
      showDevToast('🔧 URL 参数直达大地图（点击底图可拾取坐标）');
    } else if (paramStage >= 1 && paramStage <= 7) {
      jumpToDevStage(paramStage);
      showDevToast(`🔧 URL 参数直达第 ${paramStage} 关`);
    } else {
      if (paramDev) setDevMode(true, true);
      renderPrologueSlide(0, false);
    }

    requestAnimationFrame(mainAnimLoop);
