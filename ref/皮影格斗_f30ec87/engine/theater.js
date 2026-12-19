// =============================================================
// 戏台和镜头。
// -------------------------------------------------------------
// 平时打斗时，镜头推到最近：整个画面就是那块幕布。
// 一场打完，镜头拉远，看见整个戏台，再把大幕拉上，表示这场戏演完了；
// 开打前反过来：大幕拉开，镜头推近。
// 戏台和大幕长什么样写在 content/theme.js 里（theater、paintTheater、drawCurtain），
// 这里只管镜头怎么推拉、几层东西谁盖着谁。
// =============================================================
const Theater = {
  // zoom：0 = 镜头推到最近，1 = 拉到最远。
  // curtain：0 = 大幕全拉开，1 = 全拉上。
  // scene(ctx)：画幕布上的那场戏（按平时的 1280×720 画）；大幕全拉上时可以不给。
  draw(ctx, zoom, curtain, scene) {
    const TH = THEME.theater, S = TH.screen, O = TH.opening;
    const W = CONFIG.width, H = CONFIG.height;
    const f = S.w / W;                                          // 拉到最远时，那场戏缩成原来的几分之几
    const m = Math.pow(1 / f, 1 - U.clamp(zoom, 0, 1));         // 整个远景现在放大几倍（拉到最远 = 1）
    // 镜头对着这一点推拉：这样推到最近时，那场戏正好占满画面
    const qx = (f * W / 2 - (S.x + S.w / 2)) / (f - 1), qy = (f * H / 2 - (S.y + S.h / 2)) / (f - 1);
    ctx.save();
    ctx.translate(qx, qy); ctx.scale(m, m); ctx.translate(-qx, -qy);
    // 1. 台口里面先垫一层黑
    ctx.fillStyle = '#0c0705'; ctx.fillRect(O.x, O.y, O.w, O.h);
    // 2. 幕布上的那场戏
    if (scene && curtain < 1) {
      ctx.save();
      ctx.translate(S.x, S.y); ctx.scale(f, f);
      ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
      Game.viewScale = f * m;
      try { scene(ctx); } finally { Game.viewScale = 1; }
      ctx.restore();
    }
    // 3. 大幕
    THEME.drawCurtain(ctx, curtain);
    // 4. 戏台（屋檐、柱子、台基、灯笼、台下的人），中间留着台口。灯笼的光按全局的帧号晃，换画面时不会跳一下
    THEME.drawTheater(ctx, Input.tick);
    ctx.restore();
  },
};
