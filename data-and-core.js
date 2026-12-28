    const PRINCIPLES = {
      penicillin: {
        tag: 'PHARMACOLOGY // 药学打假',
        title: '为什么在古代绝对不能“土法提青霉素”？',
        paragraphs: [
          '短剧里常把发霉的橘子或面包泡水过滤给伤员喝，这在药学上是极其致命的操作。自然界绝大多数霉菌根本不产青霉素，反而富含黄曲霉毒素、赭曲霉毒素以及大量致病杂菌。',
          '即便侥幸遇到产黄青霉，野生菌株产率极低，且青霉素核心结构（β-内酰胺环）对温度、酸碱和水解极其敏感。缺乏无菌通气发酵罐、pH 精控与有机溶剂低温萃取，你熬出来的只是一碗毒汤，极易诱发致命过敏性休克或败血症。'
        ],
        callout: '真实替代策略：早期完全不碰抗生素，靠「煮沸灭菌 + 草木灰肥皂外科洗手 + 口服补液盐（ORS）」三件套，就能以近乎零成本大幅降低古代感染与脱水死亡率。'
      },
      glass: {
        tag: 'MATERIALS // 材料工程',
        title: '河沙进土窑为什么烧不出透明玻璃？',
        paragraphs: [
          '纯石英砂（二氧化硅）的熔点高达 1700℃ 左右，普通烧砖土窑最高很难稳住 1100℃，沙子放进去只会烧成一团松散的渣块。',
          '就算把炉温推上去，普通河沙含有大量氧化铁杂质，烧出来也是浑浊发绿、布满气泡的废品；成型后如果不放进退火窑缓慢降温，内部热应力会让玻璃直接炸裂。'
        ],
        callout: '真实前置链：先造高铝耐火砖与水力双动风箱把窑温拉到 1300℃+，再选低铁白石英砂配入纯碱（降熔点）和石灰石（防溶于水），最后严格阶梯退火。'
      },
      gun: {
        tag: 'MECHANICAL // 冶金与机加工',
        title: '背出黑火药配方，为什么造枪等于造“自爆筒”？',
        paragraphs: [
          '“一硝二磺三木炭”的配比并不神秘，但枪械真正的门槛从来不是火药，而是冶金纯度与精密机加工。',
          '没有高炉脱硫控碳，古代熟铁和铸铁里夹杂着大量气孔与脆性夹渣；没有金属切削车床和深孔镗床，根本加工不出壁厚均匀、同心度合格的枪管。膛压一上来，子弹还没出膛，枪管先在手里炸开。'
        ],
        callout: '真实替代策略：早期黑火药最安全高收益的用途是开山采矿与修路爆破；枪械必须老实等高炉冶金和金属车床母机到位后再碰。'
      },
      survive: {
        tag: 'STAGE 00 // 前 72 小时生存底线',
        title: '为什么落地第一步必须先保命、再定方向？',
        paragraphs: [
          '在没有抗生素和暖气的野外，失温与急性腹泻脱水比缺铁早十倍要命。落地前 6 小时只需要做三件事：找流动活水并彻底煮沸、避开干涸河道搭出防风隔湿庇护所、生火稳住体温。',
          '活过第一晚后，分清东西南北与所处纬度，本质上是重启工业前的“地质与气候勘探”——这直接决定你该往哪找耐火黏土、煤脉、水力落差，以及冬天还有多久到来。'
        ],
        callout: '记住一条工程铁律：现代文明是一张互相咬合的网，先定好脚下的坐标，后面整棵科技树才不会悬空。'
      },
      shadow: {
        tag: 'ASTRONOMY // 日间立竿测影原理',
        title: '一根直木棍怎么精准测出天文真北？',
        paragraphs: [
          '地球自西向东自转，因此太阳每天自东向西划过天空，垂直木棍投在平地上的影尖必然严格地「自西向东」移动。',
          '上午标记影尖 P1（偏西），隔一段时间标记 P2（偏东），连线 P1 → P2 就是近似东西线。北半球左脚踩 P1、右脚踩 P2，面朝的 90° 垂线方向就是正北。',
          '为什么有时会有几度偏差？因为非春分/秋分日时，影尖在地面划出的是一条微弯的双曲线。开启「等影圆（印度圆法）」——以木棍为圆心画圆，取上午和下午影尖与圆周的两个交点，即可彻底抵消对称偏差。'
        ],
        callout: '顺带一提：手机磁力计测的是「磁北」（易受铁器和地区磁偏角干扰），而立竿测影测出来的是雷打不动的「天文真北」。'
      },
      star: {
        tag: 'ASTRONOMY // 夜间北斗指极与测纬',
        title: '为什么北极星的仰角就等于你所在的北纬？',
        paragraphs: [
          '北极星几乎正对着地球自转轴的北端延长线。在北半球任何地点，只要抬头测出北极星距离地平线的仰角，这个角度就近似等于你脚下所处的地理纬度（比如仰角 35° ≈ 北纬 35°）。',
          '找星口诀：先找到勺子形状的北斗七星，把勺口外侧两颗亮星（天璇 → 天枢）的连线向外延长约 5 倍距离，遇到那颗亮度中等且周围较空旷的星，就是北极星（对面 W 形的仙后座可作辅助校验）。'
        ],
        callout: '读数防坑提醒：用简易铅垂象限仪瞄准北极星时，注意区分地平仰角 φ 与天顶余角 (90° - φ)，别把 35° 读成 55°！'
      },
      salt: {
        tag: 'STAGE 01 // 化学工程原理',
        title: '精盐提纯：为什么海水直接晒干不能吃？',
        paragraphs: [
          '海盐或井卤直接蒸发，除了氯化钠还会混入大量氯化镁与硫酸镁（苦卤）。不除苦卤的粗盐不仅苦涩难咽、极易吸潮结块，长期食用还会引发腹泻与电解质紊乱。',
          '古法硬核方案是利用溶解度差异与化学沉淀：砂炭过滤泥沙后，滴加草木灰浸出的碳酸钾碱液将镁钙离子沉淀滤除，随后分段浓缩捞盐并沥干母液，才能得到洁白低苦度的精盐。'
        ],
        callout: '这不仅是调味品，更是后续配制 0.9% 生理盐水、口服补液盐与开启氯碱化工的基石。'
      },
      bellows: {
        tag: 'DAY 04 // 物理工程原理 · 度量衡与强鼓风高温',
        title: '为什么秒摆 + 双动风箱，是迈向玻璃与钢铁的钥匙？',
        paragraphs: [
          '<strong>1. 穿越回去怎么确定「1 秒」和「1 米」？</strong>靠 Day 01 立竿测影定出的正北子午线！记录连续两天正午日影压正北线的间隔（1 太阳日 = 86,400 秒，或恒星过中天 = 86,164 秒），用带溢流孔的<strong>恒压陶罐水漏</strong>接满一整天水量，按体积 24 等分得 1 小时、再 60 等分得<strong>「1 分钟（60 秒）基准水量」</strong>。调单摆长度让这桶水刚好流完时单程摆满 <strong>60 下</strong>，由 T = 2π√(L/g) 便同时锁定了精确的 1 秒与 0.994 米基准尺！',
          '<strong>2. 双动活塞风箱（中国古代智慧）：</strong>单向皮囊每吸气一次就断风，炉膛温度随之骤降；而带 4 个单向木活门的活塞式双动风箱，<strong>无论推还是拉都在持续送风</strong>，源源不断把氧气泵入炭层。',
          '<strong>3. 突破 1300℃ 高温门槛：</strong>自然通风柴火只有 700~800℃，加装双动风箱强鼓风并配合木炭与耐火窑膛后，炉温可轻松突破 1300~1450℃——这才真正解锁了后续烧制透明玻璃与冶炼优质铁器的前提！'
        ],
        callout: '工业链意义：P1（度量衡）+ P2（双动风箱）打通了物理高温门槛，下一站就能理直气壮地烧制透明玻璃与蒸馏器（C3）！'
      },
      ors: {
        tag: 'SIDE 01 // 药学与生理学原理',
        title: '口服补液盐 (ORS)：穿越者性价比最高的救命药',
        paragraphs: [
          '古代急性腹泻与霍乱致死率极高，死因往往不是细菌本身，而是剧烈脱水与电解质衰竭。',
          '利用小肠黏膜的「钠-葡萄糖协同转运机制」，只要在 1 升煮沸放凉的洁净开水中，精准溶入精盐（约 3.5g）与蔗糖/葡萄糖（约 20g），就能绕开受损通道高速吸收水分。'
        ],
        callout: '注意渗透压红线：盐糖比例配太浓反而会变成高渗液加重腹泻！在支线 1「ORS 急诊台」中，你可以亲手完成煮沸灭菌与渗透压配液校准。'
      }
    };

    const STAGE1_CHOICES = [
      {
        id: 'penicillin',
        pos: 'pos-tl',
        icon: '🍊',
        shortTitle: '青霉素',
        title: '找发霉橘子提青霉素',
        sub: '短剧标配神药，先攒一瓶救人赚大钱',
        isCorrect: false,
        principle: 'penicillin',
        failHead: '💥 翻车：喜提杂菌毒素与过敏休克',
        failText: '野生霉菌里几乎没有高产青霉，反而满是真菌毒素和致病杂菌。没有无菌发酵和有机溶剂萃取，喝下去只会把人送走。'
      },
      {
        id: 'glass',
        pos: 'pos-tr',
        icon: '🔥',
        shortTitle: '烧玻璃',
        title: '挖筐河沙土窑烧玻璃',
        sub: '烧出透明水晶玻璃，立刻变现第一桶金',
        isCorrect: false,
        principle: 'glass',
        failHead: '💥 翻车：烧出一坨浑浊发绿的脆渣',
        failText: '纯石英砂熔点高达 1700℃，普通土窑根本烧不化；河沙里的铁杂质还会让它发绿发黑，一凉就炸。'
      },
      {
        id: 'gun',
        pos: 'pos-bl',
        icon: '🔫',
        shortTitle: '造火枪',
        title: '手搓黑火药和铁管火枪',
        sub: '一硝二磺三木炭，靠热兵器称霸一方',
        isCorrect: false,
        principle: 'gun',
        failHead: '💥 翻车：膛压炸裂，原地变自爆筒',
        failText: '配火药不难，难的是冶金纯度和深孔镗床精度。壁厚不均的土铁管扣动扳机，大概率先在自己手里炸膛。'
      },
      {
        id: 'survive',
        pos: 'pos-br',
        icon: '🧭',
        shortTitle: '先活过72小时',
        title: '先找活水源，分清东西南北',
        sub: '煮沸饮水保命，再测出方位与纬度',
        isCorrect: true,
        principle: 'survive',
        passHead: '✓ 理智上线！你避开了所有短剧天坑',
        passText: '活过前 72 小时、摸清脚下的方位和纬度，你才真正拿到重启工业文明的入场券。'
      }
    ];

    const TECH_NODES = [
      { id: 'S0', track: 's0', name: '落地定标与勘探', prereqs: [], desc: '完成生存底线、立竿测影定北与夜间北斗测纬。', fail: '' },
      { id: 'P1', track: 'p', name: '度量衡与基准尺', prereqs: ['S0'], desc: '建立统一长度与重量标准，让工艺可以复制。', fail: '连方向和周边木材石料都没摸清，先完成 S0 落地定标！' },
      { id: 'P2', track: 'p', name: '水车与双动风箱', prereqs: ['P1'], desc: '靠水力持续鼓风，打破人力炉温天花板。', fail: '缺少 P1 度量基准，水车叶轮偏心、风箱漏风严重！' },
      { id: 'P3', track: 'p', name: '耐火高温窑与磨镜', prereqs: ['P2', 'C2'], desc: '高铝耐火砖砌 1300℃+ 高温炉，并研磨单透镜。', fail: '没有 P2 持续鼓风或 C2 耐火灰浆，窑炉烧到 900℃ 就塌了！' },
      { id: 'P4', track: 'p', name: '车床母机与蒸汽机', prereqs: ['P3', 'C3'], desc: '先造出切削金属的母机，再镗出气密气缸。', fail: '没有 P3 高温冶金和 C3 配套密封，手工气缸漏气还炸炉！' },
      { id: 'C1', track: 'c', name: '砂炭净水与草木灰碱', prereqs: ['S0'], desc: '过滤煮沸浊水，淋滤草木灰得到碳酸钾粗碱液。', fail: '还没完成 S0 落地定标找到活水源与柴火。' },
      { id: 'C2', track: 'c', name: '精盐提纯与石灰灰浆', prereqs: ['C1'], desc: '加碱除苦卤分段结晶；煅烧石灰岩配早期水泥。', fail: '缺少 C1 净水与碱液，煮出的盐苦到拉肚子！' },
      { id: 'C3', track: 'c', name: '透明玻璃与蒸馏器', prereqs: ['C2', 'P3'], desc: '烧出耐热透明烧瓶与冷凝管，解锁精密分馏。', fail: '缺少 P3 高温窑或 C2 助熔材料，沙子根本烧不化！' },
      { id: 'C4', track: 'c', name: '三酸两碱与有机溶剂', prereqs: ['C3'], desc: '制取强酸强碱与有机萃取溶剂，化工体系成型。', fail: '没有 C3 耐酸玻璃器皿，强酸直接腐蚀穿陶罐！' },
      { id: 'B1', track: 'b', name: '灭菌洗手与口服补液盐', prereqs: ['S0', 'C1'], desc: '草木灰肥皂、器械煮沸与 ORS 精准补液救脱水。', fail: '缺少 S0 生存定标或 C1 净水与草木灰碱液。' },
      { id: 'B2', track: 'b', name: '草药毒性边界与清创', prereqs: ['B1'], desc: '建立安全剂量意识与规范无菌外伤清创。', fail: '没建立 B1 灭菌洗手观念，清创反倒引发败血症！' },
      { id: 'B3', track: 'b', name: '75%酒精与单透镜显微镜', prereqs: ['B2', 'C3', 'P3'], desc: '蒸馏医用乙醇消毒，并用光学镜片首次看见细菌。', fail: '缺少 C3 蒸馏器或 P3 光学磨镜，既没纯酒精也看不见菌！' },
      { id: 'B4', track: 'b', name: '青霉素发酵与萃取', prereqs: ['B3', 'C4', 'P3'], desc: '跨三轨终极 Boss：显微镜筛菌 + 无菌温控发酵 + 有机溶剂萃取。', fail: '短剧经典翻车！缺少显微镜(B3)、有机溶剂(C4)或灭菌设备(P3)，熬出来的全是毒汤！' }
    ];
    const nodeMap = new Map(TECH_NODES.map(n => [n.id, n]));

    const SAVE_KEY = 'rebuild_industry_game_v2';
    const app = {
      stage: 1,
      maxStageReached: 1,
      wrongTried: new Set(),
      stage1Passed: false,
      stage2Passed: false,
      stage3Passed: false,
      stage4Passed: false,
      stage5Passed: false,
      stage6Passed: false,
      stageGlassPassed: false,
      unlocked: new Set(),
      selectedNode: 'B4',
      landingAutoTimer: null,
      rewardFromStage2: false,
      devMode: false,
      mapStars: { tutorial: 0, salt: 0, ors: 0, glass: 0 }
    };

    function syncMapStarsFromProgress() {
      if (!app.mapStars || typeof app.mapStars !== 'object') {
        app.mapStars = { tutorial: 0, salt: 0, ors: 0, glass: 0 };
      }
      if (app.stage2Passed && app.stage3Passed) {
        app.mapStars.tutorial = Math.max(Number(app.mapStars.tutorial || 0), 3);
      } else if (app.stage2Passed) {
        app.mapStars.tutorial = Math.max(Number(app.mapStars.tutorial || 0), 1);
      }
      if (app.stage4Passed) {
        app.mapStars.salt = Math.max(Number(app.mapStars.salt || 0), 1);
      }
      if (app.stage5Passed) {
        app.mapStars.ors = Math.max(Number(app.mapStars.ors || 0), 3);
      }
      if (app.stageGlassPassed) {
        app.mapStars.glass = Math.max(Number(app.mapStars.glass || 0), 1);
      }
    }

    function saveGame() {
      syncMapStarsFromProgress();
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({
          maxStageReached: app.maxStageReached,
          wrongTried: Array.from(app.wrongTried),
          stage1Passed: app.stage1Passed,
          stage2Passed: app.stage2Passed,
          stage3Passed: app.stage3Passed,
          stage4Passed: app.stage4Passed,
          stage5Passed: app.stage5Passed,
          stage6Passed: app.stage6Passed,
          stageGlassPassed: app.stageGlassPassed,
          unlocked: Array.from(app.unlocked),
          mapStars: app.mapStars
        }));
      } catch (_) {}
    }

    function loadGame() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const d = JSON.parse(raw);
        app.maxStageReached = Math.max(1, Number(d.maxStageReached || 1));
        if (Array.isArray(d.wrongTried)) d.wrongTried.forEach(k => app.wrongTried.add(k));
        app.stage1Passed = Boolean(d.stage1Passed);
        app.stage2Passed = Boolean(d.stage2Passed);
        app.stage3Passed = Boolean(d.stage3Passed);
        app.stage4Passed = Boolean(d.stage4Passed);
        app.stage5Passed = Boolean(d.stage5Passed);
        app.stage6Passed = Boolean(d.stage6Passed);
        app.stageGlassPassed = Boolean(d.stageGlassPassed);
        if (Array.isArray(d.unlocked)) d.unlocked.forEach(id => { if (nodeMap.has(id)) app.unlocked.add(id); });
        if (d.mapStars && typeof d.mapStars === 'object') {
          app.mapStars = {
            tutorial: Number(d.mapStars.tutorial || 0),
            salt: Number(d.mapStars.salt || 0),
            ors: Number(d.mapStars.ors || 0),
            glass: Number(d.mapStars.glass || 0)
          };
        }
        syncMapStarsFromProgress();
      } catch (_) {}
    }

    function emitParticles(originEl, type = 'steam', count = 14) {
      if (!originEl || !originEl.getBoundingClientRect) return;
      const r = originEl.getBoundingClientRect();
      const bx = r.left + r.width / 2;
      const by = r.top + r.height / 2;

      for (let i = 0; i < count; i++) {
        const p = document.createElement('span');
        p.className = 'fx-particle';
        const sz = type === 'smoke' ? 10 + Math.random() * 14 : 7 + Math.random() * 10;
        p.style.width = `${sz}px`;
        p.style.height = `${sz}px`;
        p.style.left = `${bx - sz / 2}px`;
        p.style.top = `${by - sz / 2}px`;
        p.style.background = type === 'smoke'
          ? (i % 4 === 0
              ? 'radial-gradient(circle, rgba(210,98,85,0.85), rgba(32,24,24,0.85))'
              : 'radial-gradient(circle, rgba(64,72,82,0.92), rgba(14,18,24,0.72))')
          : 'radial-gradient(circle, rgba(238,245,252,0.88), rgba(154,194,218,0.2))';
        document.body.appendChild(p);

        const ang = -Math.PI / 2 + (Math.random() - 0.5) * (type === 'smoke' ? 2.2 : 1.4);
        const dist = (type === 'smoke' ? 36 : 28) + Math.random() * 52;
        const dx = Math.cos(ang) * dist;
        const dy = Math.sin(ang) * dist - 22;
        const dur = (type === 'smoke' ? 640 : 520) + Math.random() * 340;

        if (p.animate) {
          const a = p.animate([
            { transform: 'translate(0,0) scale(0.5)', opacity: 0.92 },
            { transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${type === 'smoke' ? 2 : 1.65})`, opacity: 0 }
          ], { duration: dur, easing: 'cubic-bezier(0.16,1,0.3,1)', fill: 'forwards' });
          a.onfinish = () => p.remove();
        } else {
          setTimeout(() => p.remove(), dur);
        }
      }
    }

    const gearSys = { angle: 0, target: 0, vel: 0, rpm: 0 };

    function createGearPath(teeth, pitchR) {
      const m = (2 * pitchR) / teeth;
      const outerR = pitchR + 0.85 * m;
      const rootR = pitchR - 1.05 * m;
      const step = (Math.PI * 2) / teeth;
      let d = '';
      for (let i = 0; i < teeth; i++) {
        const a0 = i * step;
        const pts = [
          [Math.cos(a0) * rootR, Math.sin(a0) * rootR],
          [Math.cos(a0 + step * 0.18) * rootR, Math.sin(a0 + step * 0.18) * rootR],
          [Math.cos(a0 + step * 0.32) * outerR, Math.sin(a0 + step * 0.32) * outerR],
          [Math.cos(a0 + step * 0.62) * outerR, Math.sin(a0 + step * 0.62) * outerR],
          [Math.cos(a0 + step * 0.76) * rootR, Math.sin(a0 + step * 0.76) * rootR]
        ];
        d += (i === 0 ? 'M ' : 'L ') + `${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)} `;
        for (let k = 1; k < pts.length; k++) d += `L ${pts[k][0].toFixed(2)} ${pts[k][1].toFixed(2)} `;
      }
      return d + 'Z';
    }

    function initCornerGears() {
      const svg = document.getElementById('gear-svg');
      const gears = [
        { id: 'g-24', t: 24, r: 30, cx: 42, cy: 38, col: '#d6ab62' },
        { id: 'g-12', t: 12, r: 15, cx: 42, cy: 38 + 45, col: '#94a8bc' },
        { id: 'g-18', t: 18, r: 22.5, cx: 42, cy: 38 + 45 + 37.5, col: '#6ca8de' }
      ];
      svg.innerHTML = gears.map(g => `
        <g transform="translate(${g.cx},${g.cy})">
          <g id="${g.id}">
            <path d="${createGearPath(g.t, g.r)}" fill="rgba(16,28,42,0.9)" stroke="${g.col}" stroke-width="1.5" />
            <circle r="${(g.r * 0.5).toFixed(1)}" fill="none" stroke="${g.col}" stroke-width="1" opacity="0.45" />
            <line x1="${-g.r * 0.48}" y1="0" x2="${g.r * 0.48}" y2="0" stroke="${g.col}" stroke-width="1.2" opacity="0.55" />
            <line x1="0" y1="${-g.r * 0.48}" x2="0" y2="${g.r * 0.48}" stroke="${g.col}" stroke-width="1.2" opacity="0.55" />
            <circle r="${(g.r * 0.22).toFixed(1)}" fill="#0a121c" stroke="${g.col}" stroke-width="1.5" />
          </g>
        </g>
      `).join('');
    }

    function kickGears(impulse) {
      gearSys.vel += impulse;
    }

    document.getElementById('corner-gears').addEventListener('click', e => {
      kickGears(18);
      emitParticles(e.currentTarget, 'steam', 10);
    });

    const compass = {
      cur: 0,
      target: 0,
      vel: 0,
      dragging: false,
      live: false,
      received: false,
      timer: null,
      handler: null,
      evName: null
    };

    function initCoverCompassTicks() {
      const g = document.getElementById('cover-compass-ticks');
      let html = '';
      for (let d = 0; d < 360; d += 10) {
        const rad = (d - 90) * Math.PI / 180;
        const r1 = d % 30 === 0 ? 79 : 84, r2 = 91;
        const col = d === 0 ? '#60b393' : (d % 90 === 0 ? '#d6ab62' : 'rgba(148,168,188,0.36)');
        html += `<line x1="${(120 + r1 * Math.cos(rad)).toFixed(1)}" y1="${(120 + r1 * Math.sin(rad)).toFixed(1)}" x2="${(120 + r2 * Math.cos(rad)).toFixed(1)}" y2="${(120 + r2 * Math.sin(rad)).toFixed(1)}" stroke="${col}" stroke-width="${d % 30 === 0 ? 1.6 : 0.9}" />`;
      }
      g.innerHTML = html;
    }

    function fmtHeading(deg) {
      const n = ((Math.round(deg) % 360) + 360) % 360;
      const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
      return `${String(n).padStart(3, '0')}° ${dirs[Math.round(n / 45) % 8]}`;
    }

    function stopRealCompass(note = null) {
      if (compass.timer) { clearTimeout(compass.timer); compass.timer = null; }
      if (compass.handler && compass.evName) window.removeEventListener(compass.evName, compass.handler);
      compass.live = false;
      compass.received = false;
      compass.handler = null;
      const btn = document.getElementById('btn-real-compass');
      btn.classList.remove('is-live');
      btn.textContent = '🧭 开启真实罗盘';
      const noteEl = document.getElementById('compass-note');
      noteEl.textContent = note || '可拖动罗盘试玩 · 手机 HTTPS 下支持指向现实真实磁北';
      noteEl.style.color = note ? 'var(--brass-bright)' : 'var(--text-dim)';
    }

    async function toggleRealCompass() {
      if (compass.live) { stopRealCompass(); return; }
      const fallback = '当前设备未检测到磁力计或非 HTTPS，已切回手动拖拽仿真（手机打开线上网址可实测真实磁北）';

      try {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
          const res = await DeviceOrientationEvent.requestPermission();
          if (res !== 'granted') {
            stopRealCompass('未授予传感器权限，已保持手动拖拽仿真模式');
            return;
          }
        }
      } catch (_) {
        stopRealCompass(fallback);
        return;
      }

      if (typeof DeviceOrientationEvent === 'undefined') {
        stopRealCompass(fallback);
        return;
      }

      compass.live = true;
      compass.received = false;
      const btn = document.getElementById('btn-real-compass');
      btn.classList.add('is-live');
      btn.textContent = '🧭 真实罗盘运行中';
      const noteEl = document.getElementById('compass-note');
      noteEl.textContent = '正在读取手机磁力计，请平持设备缓缓转动…';
      noteEl.style.color = 'var(--emerald)';

      const evName = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
      const handler = e => {
        let h = null;
        if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
          h = e.webkitCompassHeading;
        } else if (e.absolute === true && typeof e.alpha === 'number' && !Number.isNaN(e.alpha)) {
          h = (360 - e.alpha) % 360;
        }
        if (h === null) return;
        compass.received = true;
        if (compass.timer) { clearTimeout(compass.timer); compass.timer = null; }
        const scrAng = (screen.orientation && typeof screen.orientation.angle === 'number')
          ? screen.orientation.angle
          : (typeof window.orientation === 'number' ? window.orientation : 0);
        const realH = (h + scrAng + 360) % 360;
        compass.target = -realH;
        noteEl.textContent = '已锁定现实磁北（含横竖屏补偿与阻尼防抖）';
      };

      compass.evName = evName;
      compass.handler = handler;
      window.addEventListener(evName, handler);

      compass.timer = setTimeout(() => {
        if (!compass.received) stopRealCompass(fallback);
      }, 1500);
    }

    const coverSvg = document.getElementById('cover-compass-svg');
    function dragCoverCompass(e) {
      const r = coverSvg.getBoundingClientRect();
      const deg = (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI + 90 + 360) % 360;
      compass.target = deg;
    }
    coverSvg.addEventListener('pointerdown', e => {
      if (compass.live) stopRealCompass();
      compass.dragging = true;
      dragCoverCompass(e);
    });
    window.addEventListener('pointermove', e => { if (compass.dragging) dragCoverCompass(e); });
    window.addEventListener('pointerup', () => { compass.dragging = false; });
    document.getElementById('btn-real-compass').addEventListener('click', toggleRealCompass);

    function openCompassRewardModal({ fromStage2 = true, errDeg = null } = {}) {
      app.rewardFromStage2 = fromStage2;
      const modal = document.getElementById('compass-reward-modal');
      const kicker = document.getElementById('reward-accuracy-tag');
      const btnText = document.getElementById('btn-claim-compass-text');

      if (errDeg !== null) {
        kicker.textContent = `✓ 立竿定北通过（误差仅 ${errDeg.toFixed(1)}°）`;
      } else {
        kicker.textContent = '✓ 已解锁导航工具 · 手工便携罗盘';
      }

      btnText.textContent = fromStage2 ? '收下罗盘，继续夜间观星 →' : '收起便携罗盘';
      compass.cur = 0;
      compass.target = 0;
      compass.vel = 6;
      modal.classList.remove('hidden');
      emitParticles(document.getElementById('cover-compass-svg'), 'steam', 18);
    }

    function closeCompassRewardModal(goNextStage3 = false) {
      stopRealCompass();
      document.getElementById('compass-reward-modal').classList.add('hidden');
      if (goNextStage3) {
        goToStage(3);
      }
    }

    document.getElementById('btn-claim-compass').addEventListener('click', () => {
      closeCompassRewardModal(app.rewardFromStage2);
    });

    document.getElementById('btn-open-compass-tool').addEventListener('click', () => {
      openCompassRewardModal({ fromStage2: false });
    });

    function mainAnimLoop(ts) {
      if (app.stage === 2 && !prologue.active) drawShadow();
      gearSys.target += gearSys.vel;
      gearSys.vel *= 0.91;
      const prev = gearSys.angle;
      gearSys.angle += (gearSys.target - gearSys.angle) * 0.14;
      gearSys.rpm = Math.abs(gearSys.angle - prev) * 12;

      const g24 = document.getElementById('g-24');
      const g12 = document.getElementById('g-12');
      const g18 = document.getElementById('g-18');
      if (g24 && g12 && g18) {
        g24.setAttribute('transform', `rotate(${gearSys.angle.toFixed(2)})`);
        g12.setAttribute('transform', `rotate(${(-gearSys.angle * 2 + 15).toFixed(2)})`);
        g18.setAttribute('transform', `rotate(${(gearSys.angle * (4 / 3) + 10).toFixed(2)})`);
      }
      const rpmEl = document.getElementById('gear-rpm');
      if (rpmEl) rpmEl.textContent = `${Math.round(gearSys.rpm)} RPM`;

      const rewardModal = document.getElementById('compass-reward-modal');
      if (rewardModal && !rewardModal.classList.contains('hidden')) {
        if (!compass.live && !compass.dragging) {
          const sway = Math.sin(ts * 0.0014) * 2.4 + Math.sin(ts * 0.0032) * 0.9;
          const diff = (((compass.target + sway) - compass.cur + 540) % 360) - 180;
          compass.vel = (compass.vel + diff * 0.07) * 0.85;
          compass.cur = (compass.cur + compass.vel + 360) % 360;
        } else {
          const diff = ((compass.target - compass.cur + 540) % 360) - 180;
          compass.cur = (compass.cur + diff * 0.18 + 360) % 360;
          compass.vel *= 0.8;
        }
        const nRot = document.getElementById('cover-needle-rot');
        if (nRot) nRot.setAttribute('transform', `rotate(${compass.cur.toFixed(2)})`);
        const hd = document.getElementById('cover-heading');
        if (hd) {
          const val = compass.live ? ((-compass.cur) % 360 + 360) % 360 : compass.cur;
          hd.textContent = fmtHeading(val);
        }
      }

      requestAnimationFrame(mainAnimLoop);
    }

    function clearLandingTransitionTimer() {
      if (app.landingAutoTimer) {
        clearTimeout(app.landingAutoTimer);
        app.landingAutoTimer = null;
      }
    }

    function goToStage(idx) {
      clearLandingTransitionTimer();
      const targetStage = idx === 0 ? 1 : (idx === 6 ? 'glass' : idx);
      app.stage = targetStage;
      if (typeof targetStage === 'number' && targetStage > app.maxStageReached) {
        app.maxStageReached = targetStage;
        saveGame();
      }

      const stageIds = {
        0: 'stage-0',
        1: 'stage-landing',
        map: 'stage-map',
        2: 'stage-2',
        3: 'stage-3',
        4: 'stage-salt',
        5: 'stage-ors',
        glass: 'stage-glass',
        7: 'stage-4'
      };

      Object.entries(stageIds).forEach(([k, id]) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', String(k) !== String(targetStage));
      });

      document.body.classList.toggle('is-landing-active', targetStage === 1 && !prologue.active);
      document.body.classList.toggle('is-map-active', targetStage === 'map' && !prologue.active);
      const isFull3d = (targetStage === 2 || targetStage === 4 || targetStage === 5 || targetStage === 'glass') && !prologue.active;
      document.body.classList.toggle('is-full3d-active', isFull3d);

      updateStepper();
      kickGears(14);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (targetStage === 1) renderLandingStage();
      if (targetStage === 'map' && typeof renderWorldMap === 'function') renderWorldMap();
      if (targetStage === 2) {
        if (typeof sh !== 'undefined' && sh.submitted && typeof initShadowRound === 'function') initShadowRound();
        requestAnimationFrame(() => resizeShadowCanvas());
      }
      if (targetStage === 3) {
        if (typeof st !== 'undefined' && st.submitted && typeof initStarRound === 'function') initStarRound();
        requestAnimationFrame(() => resizeStarCanvas());
      }
      if (targetStage === 4) requestAnimationFrame(() => enterSaltLab());
      if (targetStage === 5) requestAnimationFrame(() => enterOrsLab());
      if (targetStage === 'glass') {
        app.glassMistakes = 0;
        requestAnimationFrame(() => {
          if (typeof showGlassSubstage === 'function') showGlassSubstage(1, true);
          else if (typeof enterGlass1Lab === 'function') enterGlass1Lab(true);
        });
      }
      if (targetStage === 7) renderStage4();
    }

    function updateStepper() {
      const backMapBtn = document.getElementById('btn-back-map');
      if (backMapBtn) {
        const hideBackMap = (app.stage === 1 || app.stage === 'map');
        backMapBtn.classList.toggle('hidden', hideBackMap);
      }

      document.getElementById('top-tree-count').textContent = `${app.unlocked.size}/${TECH_NODES.length}`;
      document.getElementById('btn-open-compass-tool').classList.toggle('hidden', !app.stage2Passed);
    }

    const backMapBtnEl = document.getElementById('btn-back-map');
    if (backMapBtnEl) {
      backMapBtnEl.addEventListener('click', () => goToStage('map'));
    }

    let devTapCount = 0;
    let devTapTimer = null;
    document.getElementById('btn-go-cover').addEventListener('click', () => {
      devTapCount += 1;
      clearTimeout(devTapTimer);
      devTapTimer = setTimeout(() => { devTapCount = 0; }, 1600);
      if (devTapCount >= 5) {
        devTapCount = 0;
        clearTimeout(devTapTimer);
        setDevMode(!app.devMode);
        return;
      }
      goToStage(1);
    });
    document.getElementById('btn-start-journey').addEventListener('click', () => goToStage(1));

    function openPrinciple(key) {
      const p = PRINCIPLES[key];
      if (!p) return;
      clearLandingTransitionTimer();
      document.getElementById('pm-tag').textContent = p.tag;
      document.getElementById('pm-title').textContent = p.title;
      document.getElementById('pm-body').innerHTML =
        p.paragraphs.map(t => `<p>${t}</p>`).join('') +
        `<div class="principle-callout">${p.callout}</div>`;
      document.getElementById('principle-modal').classList.remove('hidden');
    }

    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.closeModal).classList.add('hidden');
      });
    });
    ['principle-modal', 'tree-modal'].forEach(id => {
      document.getElementById(id).addEventListener('click', e => {
        if (e.target.id === id) e.currentTarget.classList.add('hidden');
      });
    });



    /* =====================================================================
       全屏 3D 安全视窗构图辅助 & 窗口/横竖屏同步缩放（?v=full3d1）
       ===================================================================== */
    function getFull3DSafeBox(w, h) {
      const isMob = w < 640;
      const topPad = isMob ? 142 : 138;
      const botPad = isMob ? 192 : 158;
      const safeH = Math.max(220, h - topPad - botPad);
      const safeCy = topPad + safeH * 0.50;
      return { isMob, topPad, botPad, safeH, safeCy };
    }

    function resizeActive3DStage() {
      if (typeof app === 'undefined') return;
      if (app.stage === 2 && typeof resizeShadowCanvas === 'function') {
        resizeShadowCanvas();
      } else if (app.stage === 4) {
        const s = typeof saltLab !== 'undefined' ? saltLab.step : 1;
        if (s === 1 && typeof resizeSalt1Canvas === 'function') resizeSalt1Canvas();
        else if (s === 2 && typeof resizeSalt2Canvas === 'function') resizeSalt2Canvas();
        else if (s === 3 && typeof resizeSalt3Canvas === 'function') resizeSalt3Canvas();
      } else if (app.stage === 5 && typeof resizeOrsCanvas === 'function') {
        resizeOrsCanvas();
      } else if (app.stage === 'glass') {
        const gs = typeof glass1Lab !== 'undefined' ? glass1Lab.step : 1;
        if (gs === 1 && typeof resizeGlass1Canvas === 'function') resizeGlass1Canvas();
        else if (gs === 2 && typeof resizeGlass2Canvas === 'function') resizeGlass2Canvas();
        else if (gs === 3 && typeof resizeGlass3Canvas === 'function') resizeGlass3Canvas();
      }
    }

    window.addEventListener('resize', () => {
      requestAnimationFrame(resizeActive3DStage);
    });
    window.addEventListener('orientationchange', () => {
      setTimeout(resizeActive3DStage, 120);
      setTimeout(resizeActive3DStage, 320);
    });
