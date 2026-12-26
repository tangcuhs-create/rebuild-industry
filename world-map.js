    /* =========================================================================
       世界大地图模块（#stage-map · 宽屏/竖屏自适应 MC 像素风大地图 + 精致铭牌节点 + 调试坐标拾取器）
    ========================================================================= */
    const WORLD_MAP_NODES = [
      {
        id: 'tutorial',
        code: 'CAMP 00 // 可选教程',
        title: '新手营地 · 活过 72 小时',
        shortTitle: '新手营地',
        icon: '🏕',
        left: 48,
        top: 88,
        wideLeft: 47.5,
        wideTop: 86.5,
        tag: '可选教程',
        theme: 'emerald',
        playable: true,
        targetStage: 2,
        biome: '荒野草地 · 营火庇护所',
        desc: '两手空空的第一昼夜：立竿测影定真北、用恒压水漏反推 1 分钟，再夜观北斗读出当地纬度。通关即可收下手工便携罗盘，并点亮科技树起点 S0。',
        starConditions: [
          '完成日间立竿测影，解锁手工便携罗盘',
          '完成夜间北斗观星定纬，点亮 S0',
          '双项定标全部通过，营地正式落成'
        ],
        ctaLabel: '🏕 进入新手营地（立竿测影）→'
      },
      {
        id: 'salt',
        code: 'STAGE 01 // 核心主线',
        title: '第 1 关 · 精盐提纯',
        shortTitle: '精盐提纯',
        icon: '🧂',
        left: 52,
        top: 74,
        wideLeft: 32.5,
        wideTop: 75.5,
        tag: '核心主线',
        theme: 'brass',
        playable: true,
        targetStage: 4,
        biome: '滨海卤水滩 · 四格晒盐池',
        desc: '从浑浊苦卤到雪白精盐：依次完成砂炭过滤、草木灰碱液除镁钙，并在 68%–90% 黄金结晶窗控火捞盐，避开短剧里“直接熬干吃苦卤腹泻”的致命坑。',
        starConditions: [
          '完成砂炭过滤，彻底去除泥沙悬浮物',
          '投加适量草木灰碱液，沉淀镁钙苦卤杂质',
          '卡准结晶窗口捞出雪白精盐，解锁 C1 / C2'
        ],
        ctaLabel: '🧂 开始第 1 关：精盐提纯 →'
      },
      {
        id: 'ors',
        code: 'SIDE 01 // 支线副本',
        title: '支线副本 · ORS 急诊台',
        shortTitle: 'ORS 急诊台',
        icon: '💧',
        left: 85,
        top: 69,
        wideLeft: 61.5,
        wideTop: 59.5,
        tag: '支线副本',
        theme: 'sky',
        playable: true,
        requiresStage4: true,
        targetStage: 5,
        biome: '河畔医疗帐篷 · 急救营地',
        desc: '急性脱水在古代致命率极高，但真正性价比最高的现代医学王牌不是土法青霉素，而是精准渗透压的口服补液盐（ORS），靠小肠 SGLT1 协同转运把水拉回血管。',
        lockReason: '需先在第 1 关提纯出雪白精盐后解锁',
        starConditions: [
          '彻底煮沸灭菌，拒绝生水直接配液',
          '精准配比 1L 盐糖溶液，卡准 WHO 渗透压区间',
          '成功抢救脱水病人，点亮药学节点 B1'
        ],
        ctaLabel: '💧 进入支线：ORS 急诊台 →'
      },
      {
        id: 'voyage',
        code: 'BRANCH // 远洋扩展',
        title: '远洋探索 · 出海航线',
        shortTitle: '出海航线',
        icon: '⛵',
        left: 20,
        top: 68,
        wideLeft: 16.5,
        wideTop: 69.5,
        tag: '待解锁',
        theme: 'locked',
        playable: false,
        biome: '入海口木栈道 · 帆船泊位',
        desc: '未来扩展：修造帆船与远洋探索分支。当你掌握天文导航、防腐干粮与基础冶金后，将从这座木码头扬帆出海，寻找跨海矿脉与稀缺工业原料。',
        lockReason: '未来扩展：修造帆船与远洋探索分支',
        starConditions: [
          '修造耐浪木帆船与定位航具（筹备中）',
          '配齐远航淡水、精盐与防腐补给（筹备中）'
        ],
        ctaLabel: '🔒 远洋分支筹备中'
      },
      {
        id: 'glass',
        code: 'STAGE 02 // 核心主线',
        title: '第 2 关 · 烧制玻璃',
        shortTitle: '烧制玻璃',
        icon: '🔥',
        left: 45,
        top: 43,
        wideLeft: 32.0,
        wideTop: 46.5,
        tag: '核心主线 · 已开放',
        theme: 'amber',
        playable: true,
        targetStage: 'glass',
        biome: '红土高地 · 三联砖窑区',
        desc: '承接开局“河沙土窑烧玻璃翻车”打假！按顺序完成低铁石英砂配料（硅砂 + 纯碱 + 石灰石）、双动风箱高温鼓风破 1300℃ 与阶梯退火工艺，烧出第一批耐热透明化学器皿。',
        starConditions: [
          '2-1 原料甄选与 3:1:1 黄金配比，避开含铁河沙',
          '2-2 装配双动活塞风箱，冲破 1300℃+ 熔融排泡',
          '2-3 控风口阶梯退火缓冷，解锁 P2 / P3 / C3'
        ],
        ctaLabel: '🔥 开始第 2 关：烧制玻璃 →'
      },
      {
        id: 'industry',
        code: 'FINALE // 文明跃迁',
        title: '终章 · 钢铁与蒸汽',
        shortTitle: '钢铁与蒸汽',
        icon: '⚙️',
        left: 70,
        top: 14,
        wideLeft: 48.5,
        wideTop: 31.5,
        tag: '待解锁',
        theme: 'locked',
        playable: false,
        openTree: true,
        biome: '雪山高炉 · 重工业遗址',
        desc: '当物理（度量衡 / 高温窑 / 车床母机）、化工（精盐 / 玻璃器皿 / 三酸两碱）与药学（灭菌 / 显微镜 / 青霉素）三条科技轨在此交汇，人类将正式跨越手工业时代。',
        lockReason: '完成前置工业产业链后开启终章',
        starConditions: [
          '打通物理、化工、药学三轨核心前置节点',
          '建成耐火高炉与蒸汽动力母机'
        ],
        ctaLabel: '🗺 查看完整三轨科技树'
      }
    ];

    const worldMapState = {
      selectedId: null,
      mobileSheetOpen: false,
      pickerBound: false,
      isWideLoaded: false,
      lastMode: null,
      loadToken: 0
    };

    function isDesktopMapMode() {
      return window.innerWidth > 900;
    }

    function getNodeMapPos(node) {
      if (worldMapState.isWideLoaded && typeof node.wideLeft === 'number' && typeof node.wideTop === 'number') {
        return { left: node.wideLeft, top: node.wideTop };
      }
      return { left: node.left, top: node.top };
    }

    function isWorldMapNodeUnlocked(node) {
      if (!node) return false;
      if (node.id === 'ors') {
        return Boolean(app.stage4Passed || app.devMode);
      }
      if (node.playable) return true;
      return false;
    }

    function getWorldMapNodeStars(nodeId) {
      if (typeof syncMapStarsFromProgress === 'function') syncMapStarsFromProgress();
      const s = (app.mapStars && typeof app.mapStars[nodeId] === 'number') ? app.mapStars[nodeId] : 0;
      return Math.max(0, Math.min(3, s));
    }

    function getDefaultSelectedMapNodeId() {
      if (!app.stage4Passed) return 'salt';
      if (!app.stage5Passed) return 'ors';
      if (!(app.stage2Passed && app.stage3Passed)) return 'tutorial';
      return 'glass';
    }

    function ensureWorldMapImage(forceReload = false) {
      const img = document.getElementById('world-map-img');
      if (!img) return;
      const mode = isDesktopMapMode() ? 'wide' : 'portrait';
      if (!forceReload && worldMapState.lastMode === mode && img.dataset.loadedInit === '1') return;

      worldMapState.lastMode = mode;
      img.dataset.loadedInit = '1';
      const token = ++worldMapState.loadToken;

      const candidates = mode === 'wide'
        ? [
            './images/world_map_wide.webp',
            './images/world_map_wide.jpg',
            './images/world_map_wide.jpeg',
            './images/world_map_wide.png',
            './images/world_map.webp',
            './images/world_map.jpg',
            './images/world_map.jpeg',
            './images/world_map.png'
          ]
        : [
            './images/world_map.webp',
            './images/world_map.jpg',
            './images/world_map.jpeg',
            './images/world_map.png',
            './images/world_map_wide.webp',
            './images/world_map_wide.jpg',
            './images/world_map_wide.jpeg',
            './images/world_map_wide.png'
          ];

      let idx = 0;

      img.onload = function () {
        if (token !== worldMapState.loadToken) return;
        const srcStr = img.currentSrc || img.src || '';
        const wideByName = srcStr.includes('world_map_wide');
        const wideByRatio = img.naturalWidth > 0 && img.naturalHeight > 0 && img.naturalWidth > img.naturalHeight;
        const nextIsWide = Boolean(wideByName || wideByRatio);
        if (worldMapState.isWideLoaded !== nextIsWide) {
          worldMapState.isWideLoaded = nextIsWide;
          renderWorldMapNodesAndLinks();
        }
      };

      img.onerror = function () {
        if (token !== worldMapState.loadToken) return;
        idx += 1;
        if (idx < candidates.length) {
          img.src = candidates[idx];
        } else {
          img.onerror = null;
          worldMapState.isWideLoaded = false;
          if (typeof buildPlaceholderIllustration === 'function') {
            img.src = buildPlaceholderIllustration('world_map');
          }
          renderWorldMapNodesAndLinks();
        }
      };

      img.src = candidates[0];
    }

    function renderWorldMapLinks() {
      const svg = document.getElementById('world-map-links');
      if (!svg) return;
      const salt = WORLD_MAP_NODES.find(n => n.id === 'salt');
      const ors = WORLD_MAP_NODES.find(n => n.id === 'ors');
      if (!salt || !ors) return;

      const pSalt = getNodeMapPos(salt);
      const pOrs = getNodeMapPos(ors);
      const orsOpen = isWorldMapNodeUnlocked(ors);
      const midX = ((pSalt.left + pOrs.left) / 2).toFixed(1);
      const midY = (Math.min(pSalt.top, pOrs.top) - 4.2).toFixed(1);

      svg.innerHTML = `
        <path
          d="M ${pSalt.left} ${pSalt.top} Q ${midX} ${midY} ${pOrs.left} ${pOrs.top}"
          fill="none"
          stroke="${orsOpen ? 'rgba(96, 179, 147, 0.92)' : 'rgba(214, 171, 98, 0.56)'}"
          stroke-width="0.72"
          stroke-linecap="round"
          stroke-dasharray="1.4 1.2"
        />
      `;
    }

    function renderWorldMapDetail(nodeId) {
      const panel = document.getElementById('map-detail-panel');
      if (!panel) return;
      const node = WORLD_MAP_NODES.find(n => n.id === nodeId) || WORLD_MAP_NODES[0];
      if (!node) return;

      const unlocked = isWorldMapNodeUnlocked(node);
      const stars = getWorldMapNodeStars(node.id);
      const showStars = node.playable || node.id === 'glass';

      let statusBadgeHtml = '';
      if (node.playable && unlocked) {
        statusBadgeHtml = stars > 0
          ? `<span class="map-status-chip is-done">✓ 已通关 · ${stars}/3★</span>`
          : `<span class="map-status-chip is-open">● 已开放挑战</span>`;
      } else if (node.requiresStage4 && !unlocked) {
        statusBadgeHtml = `<span class="map-status-chip is-locked">🔒 待前置解锁</span>`;
      } else if (node.previewPrinciple) {
        statusBadgeHtml = `<span class="map-status-chip is-prep">🔨 关卡筹备中</span>`;
      } else {
        statusBadgeHtml = `<span class="map-status-chip is-locked">🔒 未来扩展</span>`;
      }

      const starsBarHtml = showStars
        ? `<div class="map-detail-stars" aria-label="星级评价 ${stars} / 3">
            ${[1, 2, 3].map(i => `<span class="map-star ${i <= stars ? 'is-lit' : ''}">★</span>`).join('')}
            <span class="map-detail-stars-label">${stars > 0 ? `已获得 ${stars} 颗星` : '尚未点亮星级'}</span>
          </div>`
        : '';

      const lockNoticeHtml = (!unlocked && node.lockReason)
        ? `<div class="map-lock-notice">
            <span>🔒</span>
            <span>${node.lockReason}${app.devMode && node.requiresStage4 ? '（调试模式已放行）' : ''}</span>
          </div>`
        : '';

      const conditionsHtml = (node.starConditions && node.starConditions.length)
        ? `<div class="map-conditions">
            <div class="map-conditions-title">三星与工程目标</div>
            <ul>
              ${node.starConditions.map(c => `<li>${c}</li>`).join('')}
            </ul>
          </div>`
        : '';

      let ctaHtml = '';
      if (node.playable && unlocked) {
        ctaHtml = `<button type="button" class="cta-btn map-cta-btn" id="btn-map-launch">${node.ctaLabel}</button>`;
      } else if (node.requiresStage4 && !unlocked) {
        ctaHtml = `<button type="button" class="ghost-btn map-cta-btn" id="btn-map-go-prereq">🧂 先去第 1 关提纯精盐 →</button>`;
      } else if (node.previewPrinciple) {
        ctaHtml = `<button type="button" class="cta-btn map-cta-btn" id="btn-map-principle">${node.ctaLabel}</button>`;
      } else if (node.openTree) {
        ctaHtml = `<button type="button" class="cta-btn map-cta-btn" id="btn-map-tree">${node.ctaLabel}</button>`;
      } else {
        ctaHtml = `<button type="button" class="ghost-btn map-cta-btn" disabled style="opacity:0.65; cursor:not-allowed;">${node.ctaLabel}</button>`;
      }

      panel.innerHTML = `
        <div class="map-panel-head">
          <div class="map-panel-kicker mono">${node.code}</div>
          <button type="button" class="map-sheet-close" id="btn-close-map-sheet" aria-label="关闭详情">✕</button>
        </div>
        <div class="map-panel-title-row">
          <span class="map-panel-icon">${node.icon}</span>
          <div>
            <h3 class="map-panel-title">${node.title}</h3>
            <div class="map-panel-biome">${node.biome}</div>
          </div>
        </div>
        <div class="map-panel-badges">
          <span class="map-tag-chip">${node.tag}</span>
          ${statusBadgeHtml}
        </div>
        ${starsBarHtml}
        ${lockNoticeHtml}
        <p class="map-panel-desc">${node.desc}</p>
        ${conditionsHtml}
        <div class="map-panel-actions">
          ${ctaHtml}
        </div>
      `;

      const closeBtn = document.getElementById('btn-close-map-sheet');
      if (closeBtn) {
        closeBtn.addEventListener('click', () => {
          worldMapState.mobileSheetOpen = false;
          panel.classList.remove('is-mobile-open');
          const backdrop = document.getElementById('map-mobile-backdrop');
          if (backdrop) backdrop.classList.add('hidden');
        });
      }

      const launchBtn = document.getElementById('btn-map-launch');
      if (launchBtn) {
        launchBtn.addEventListener('click', () => {
          worldMapState.mobileSheetOpen = false;
          panel.classList.remove('is-mobile-open');
          const backdrop = document.getElementById('map-mobile-backdrop');
          if (backdrop) backdrop.classList.add('hidden');
          kickGears(12);
          goToStage(node.targetStage);
        });
      }

      const prereqBtn = document.getElementById('btn-map-go-prereq');
      if (prereqBtn) {
        prereqBtn.addEventListener('click', () => {
          worldMapState.mobileSheetOpen = false;
          panel.classList.remove('is-mobile-open');
          const backdrop = document.getElementById('map-mobile-backdrop');
          if (backdrop) backdrop.classList.add('hidden');
          selectWorldMapNode('salt', false);
          goToStage(4);
        });
      }

      const principleBtn = document.getElementById('btn-map-principle');
      if (principleBtn) {
        principleBtn.addEventListener('click', () => openPrinciple(node.previewPrinciple));
      }

      const treeBtn = document.getElementById('btn-map-tree');
      if (treeBtn) {
        treeBtn.addEventListener('click', () => openTreeModal());
      }
    }

    function selectWorldMapNode(nodeId, openMobileSheet = true) {
      worldMapState.selectedId = nodeId;
      document.querySelectorAll('#world-map-nodes .map-node').forEach(btn => {
        btn.classList.toggle('is-selected', btn.dataset.nodeId === nodeId);
      });
      renderWorldMapDetail(nodeId);

      const isMobile = !isDesktopMapMode();
      const panel = document.getElementById('map-detail-panel');
      const backdrop = document.getElementById('map-mobile-backdrop');
      if (isMobile && openMobileSheet && panel) {
        worldMapState.mobileSheetOpen = true;
        panel.classList.add('is-mobile-open');
        if (backdrop) backdrop.classList.remove('hidden');
      }
    }

    function bindWorldMapPicker() {
      if (worldMapState.pickerBound) return;
      const frame = document.getElementById('world-map-frame');
      const backdrop = document.getElementById('map-mobile-backdrop');
      if (backdrop) {
        backdrop.addEventListener('click', () => {
          worldMapState.mobileSheetOpen = false;
          const panel = document.getElementById('map-detail-panel');
          if (panel) panel.classList.remove('is-mobile-open');
          backdrop.classList.add('hidden');
        });
      }

      window.addEventListener('resize', () => {
        if (app.stage === 'map') {
          ensureWorldMapImage(false);
          if (isDesktopMapMode()) {
            const panel = document.getElementById('map-detail-panel');
            if (panel) panel.classList.remove('is-mobile-open');
            if (backdrop) backdrop.classList.add('hidden');
          }
        }
      });

      if (!frame) return;
      worldMapState.pickerBound = true;

      frame.addEventListener('click', e => {
        if (!app.devMode || app.stage !== 'map') return;
        if (e.target.closest('.map-node')) return;
        const rect = frame.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const leftPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)).toFixed(1);
        const topPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)).toFixed(1);
        const modeTag = worldMapState.isWideLoaded ? '宽屏' : '竖屏';
        const msg = `📍 坐标(${modeTag})：left: ${leftPct}%; top: ${topPct}%`;
        if (typeof showDevToast === 'function') showDevToast(msg);
        console.log(`[WorldMap Picker][${modeTag}] left: ${leftPct}%, top: ${topPct}%`);

        const ping = document.createElement('span');
        ping.className = 'map-dev-ping';
        ping.style.left = `${leftPct}%`;
        ping.style.top = `${topPct}%`;
        frame.appendChild(ping);
        setTimeout(() => ping.remove(), 1100);
      });
    }

    function renderWorldMapNodesAndLinks() {
      const container = document.getElementById('world-map-nodes');
      if (!container) return;

      renderWorldMapLinks();

      container.innerHTML = WORLD_MAP_NODES.map(node => {
        const unlocked = isWorldMapNodeUnlocked(node);
        const stars = getWorldMapNodeStars(node.id);
        const isSelected = worldMapState.selectedId === node.id;
        const isLockedStyle = !unlocked && !node.previewPrinciple;
        const pos = getNodeMapPos(node);

        let subHtml = '';
        if (node.playable && unlocked) {
          subHtml = `<span class="map-node-stars" aria-hidden="true">
            ${[1, 2, 3].map(i => `<span class="map-star ${i <= stars ? 'is-lit' : ''}">★</span>`).join('')}
          </span>`;
        } else if (node.previewPrinciple) {
          subHtml = `<span class="map-node-sub is-prep">筹备中</span>`;
        } else {
          subHtml = `<span class="map-node-sub">待解锁</span>`;
        }

        const titleHtml = isLockedStyle
          ? `<span class="map-node-lock">🔒</span>${node.shortTitle}`
          : node.shortTitle;

        return `
          <button
            type="button"
            class="map-node theme-${node.theme} ${isSelected ? 'is-selected' : ''} ${isLockedStyle ? 'is-locked' : 'is-playable'} ${stars > 0 ? 'is-cleared' : ''}"
            data-node-id="${node.id}"
            style="left:${pos.left}%; top:${pos.top}%;"
            aria-label="${node.title}"
          >
            <span class="map-node-plate">
              <span class="map-node-name">${titleHtml}</span>
              ${subHtml}
            </span>
            <span class="map-node-ring" aria-hidden="true">
              <span class="map-node-ring-pulse"></span>
              <span class="map-node-ring-core"></span>
            </span>
          </button>
        `;
      }).join('');

      container.querySelectorAll('.map-node').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          selectWorldMapNode(btn.dataset.nodeId, true);
        });
      });
    }

    function renderWorldMap() {
      bindWorldMapPicker();
      if (typeof syncMapStarsFromProgress === 'function') syncMapStarsFromProgress();

      if (!worldMapState.selectedId) {
        worldMapState.selectedId = getDefaultSelectedMapNodeId();
      }

      ensureWorldMapImage(false);
      renderWorldMapNodesAndLinks();

      const panel = document.getElementById('map-detail-panel');
      const backdrop = document.getElementById('map-mobile-backdrop');
      if (isDesktopMapMode() && panel) {
        panel.classList.remove('is-mobile-open');
        if (backdrop) backdrop.classList.add('hidden');
      }
      renderWorldMapDetail(worldMapState.selectedId);
    }
