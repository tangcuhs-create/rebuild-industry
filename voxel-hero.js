    /* -------------------------------------------------------------------------
       10.4 通用 3D 像素方块主角渲染器（黑短发 + 黑框眼镜 + 深蓝连帽卫衣 + 牛仔裤）
            供 Day 02 与 Day 03 3D 实验室共享，支持走动、挥手实验、欢呼跳跃、慌张抖动
    ------------------------------------------------------------------------- */
    function addVoxelProtagonist(addBox, hx, hy, hz, ts, opts = {}) {
      const { walking = false, action = 'idle', holding = null } = opts;
      const walkSwing = walking ? Math.sin(ts * 0.015) * 0.38 : 0;
      const jumpY = action === 'happy' ? Math.abs(Math.sin(ts * 0.012)) * 0.95 : (walking ? Math.abs(Math.sin(ts * 0.015)) * 0.16 : 0);
      const shakeX = action === 'panic' ? Math.sin(ts * 0.055) * 0.14 : 0;
      const workWave = action === 'work' ? Math.sin(ts * 0.016) * 0.45 : 0;

      const bx = hx + shakeX;
      const by = hy + jumpY;
      const bz = hz;

      // 运动鞋 (左/右)
      addBox(bx - 0.62, by, bz - 0.35 + walkSwing, 0.56, 0.32, 0.72, '#eef3f8', '#d0dce8', '#9eb0c2', 1, 'rgba(10,16,24,0.35)', 1);
      addBox(bx + 0.06, by, bz - 0.35 - walkSwing, 0.56, 0.32, 0.72, '#eef3f8', '#d0dce8', '#9eb0c2', 1, 'rgba(10,16,24,0.35)', 1);
      // 牛仔裤双腿
      addBox(bx - 0.60, by + 0.32, bz - 0.32 + walkSwing * 0.7, 0.54, 1.38, 0.64, '#345882', '#284569', '#1d3450', 1, 'rgba(10,16,24,0.3)', 1);
      addBox(bx + 0.06, by + 0.32, bz - 0.32 - walkSwing * 0.7, 0.54, 1.38, 0.64, '#345882', '#284569', '#1d3450', 1, 'rgba(10,16,24,0.3)', 1);
      // 深蓝连帽卫衣躯干 + 口袋 & 抽绳细节
      addBox(bx - 0.66, by + 1.70, bz - 0.38, 1.32, 1.65, 0.76, '#305075', '#243d5c', '#1a2d45', 1, 'rgba(10,16,24,0.35)', 1);
      addBox(bx - 0.44, by + 1.85, bz + 0.36, 0.88, 0.52, 0.08, '#264161', '#1d334d', '#15263a', 1, null, 1);
      // 卫衣领口白黄抽绳
      addBox(bx - 0.22, by + 2.58, bz + 0.37, 0.10, 0.65, 0.06, '#e8eef5', '#d6ab62', '#b38b47', 1, null, 1);
      addBox(bx + 0.12, by + 2.58, bz + 0.37, 0.10, 0.65, 0.06, '#e8eef5', '#d6ab62', '#b38b47', 1, null, 1);

      // 左右手臂（跳跃高举 / 实验操作抬手 / 走路摆臂）
      const armLiftL = action === 'happy' ? 1.15 : (action === 'work' ? 0.45 + workWave : 0);
      const armLiftR = action === 'happy' ? 1.15 : (action === 'work' ? 0.65 - workWave : 0);
      addBox(bx - 1.14, by + 1.82 + armLiftL, bz - 0.30 - walkSwing * 0.6, 0.46, 1.48, 0.60, '#2e4c70', '#213854', '#182a40', 1, 'rgba(10,16,24,0.3)', 1);
      addBox(bx + 0.68, by + 1.82 + armLiftR, bz - 0.30 + walkSwing * 0.6, 0.46, 1.48, 0.60, '#2e4c70', '#213854', '#182a40', 1, 'rgba(10,16,24,0.3)', 1);
      // 手掌
      addBox(bx - 1.12, by + 1.62 + armLiftL, bz - 0.26 - walkSwing * 0.6, 0.42, 0.26, 0.52, '#f2c5a1', '#dea981', '#c28e67', 1, null, 1);
      addBox(bx + 0.70, by + 1.62 + armLiftR, bz - 0.26 + walkSwing * 0.6, 0.42, 0.26, 0.52, '#f2c5a1', '#dea981', '#c28e67', 1, null, 1);

      // 手持道具（如 ORS 补液杯）
      if (holding === 'ors') {
        addBox(bx + 0.72, by + 1.75 + armLiftR, bz + 0.26, 0.44, 0.54, 0.44, '#84e8c6', '#5fc2a0', '#459c7e', 0.92, 'rgba(235,208,151,0.8)', 2);
      }

      // 头部（皮肤方块）
      addBox(bx - 0.68, by + 3.38, bz - 0.64, 1.36, 1.32, 1.28, '#f5cca9', '#f0c29c', '#d6a47e', 1, 'rgba(12,18,26,0.32)', 1);
      // 黑色短发帽盖 + 刘海 + 后脑勺发层
      addBox(bx - 0.72, by + 4.38, bz - 0.68, 1.44, 0.40, 1.36, '#1f2936', '#151c26', '#0f141c', 1, null, 1);
      addBox(bx - 0.72, by + 3.72, bz - 0.69, 1.44, 0.72, 0.36, '#1b2430', '#131922', '#0d1218', 1, null, 1);
      // 标志性黑框眼镜（正面 +Z）
      addBox(bx - 0.56, by + 3.84, bz + 0.62, 0.48, 0.36, 0.10, '#141b24', '#141b24', '#0b1017', 1, null, 1);
      addBox(bx + 0.08, by + 3.84, bz + 0.62, 0.48, 0.36, 0.10, '#141b24', '#141b24', '#0b1017', 1, null, 1);
      addBox(bx - 0.08, by + 3.98, bz + 0.62, 0.16, 0.08, 0.08, '#141b24', '#141b24', '#0b1017', 1, null, 1);
      // 镜片反光
      addBox(bx - 0.48, by + 3.90, bz + 0.68, 0.32, 0.22, 0.05, '#dff2ff', '#c9e6fc', '#a8d1f0', 1, null, 1);
      addBox(bx + 0.16, by + 3.90, bz + 0.68, 0.32, 0.22, 0.05, '#dff2ff', '#c9e6fc', '#a8d1f0', 1, null, 1);
    }

