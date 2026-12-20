// =============================================================
// V2（甲 12-19 22:57）：两个敌兵一前一后扛着梯子，跟着骑兵一起来；到城墙下把梯子立起来搭上墙，
// 一个扶着梯脚，一个慢慢往上爬。两个人手里都不拿兵器。被打退时扛起梯子走。
// 这一个文件整个去掉（连 index.html 里那一行），就回到 V1 的爬梯子。
// 攻城用梯子是演绎（史料写的是“运板木草束以攻居庸关”）。
// =============================================================
(() => {
  const night = Scenes.get('night');
  if (!night) return;
  NIGHT.climbSec = 46;                          // 爬得很慢（V1 是 32 秒爬满一面墙）
  const GAP = 210;                              // 两个人隔多远（扛梯子时）
  const LEN = 560;                              // 扛着时梯子多长

  // 上台：照旧穿戴（sol 的敌兵衣服），再添一个扛梯尾的；草束木板不要，手里不拿矛
  const dress = night.dress;
  night.dress = function (e, opt) {
    dress.call(this, e, opt);
    if (e.p) { this.drop(e.p); e.p = null; }
    const tmp = {};
    dress.call(this, tmp, Object.assign({}, opt, { x: (opt.x || 0) - GAP * (opt.scale || 1), z: (opt.z || 30) - 0.4 }));
    if (tmp.p) this.drop(tmp.p);
    e.m = tmp.a;
    for (const a of [e.a, e.m]) { a._spear = false; a.carry = null; a.act = 'walk'; }
    (this.v2pairs ||= []).push(e);
  };
  const undress = night.undress;
  night.undress = function (e) {
    if (e.m) { this.drop(e.m); e.m = null; }
    this.v2pairs = (this.v2pairs || []).filter(p => p !== e);
    undress.call(this, e);
  };

  function foot(scene, e) { const s = scene.segs[e.seg]; return (s.x0 + s.x1) / 2 - 130; }   // 梯脚（和 sol 画梯子的位置一样）

  // 每帧：扛梯尾的跟着走；到了墙下扶着梯脚；两个人都不拿兵器
  const step = night.enemyStep;
  night.enemyStep = function (dt) {
    step.call(this, dt);
    for (const e of (this.v2pairs || []).slice()) {
      const a = e.a, m = e.m;
      if (!a || !m) continue;
      for (const b of [a, m]) {
        b._spear = false;
        if (b.act === 'spearWalk') b.act = 'walk';
      }
      m.alpha = a.alpha; m.layer = a.layer;
      if (a.layer !== 'mid') {                                   // 远处：小人贴着走
        m.x = a.x - GAP * 0.42 * a.scale; m.y = a.y; m.scale = a.scale; m.facing = a.facing;
        m.step = a.step + 30; m.drive = a.facing; m.driveSpeed = 0.001; m.act = 'walk';
        continue;
      }
      m.drive = 0; m.y = Stage.GROUND; m.scale = a.scale;
      const atWall = e === this.enemy && (e.state === 'wall' || e.state === 'fall' || e.state === 'reel' || e.state === 'return');
      const tx = atWall ? foot(this, e) - 70 : a.x - GAP;
      if (Math.abs(m.x - tx) > 3) { if (!m.walk || Math.abs(m.walk.x - tx) > 3) m.walkTo(tx, Math.max(NIGHT.walk * 1.6, 200)); }
      else { m.walk = null; m.act = 'stand'; m.face(atWall ? 1 : a.facing); }
      if (e === this.enemy && e.state === 'back') e.solLadder = 0;   // 打退了：梯子从墙上取下来，扛着走
    }
  };

  // 扛在两个人肩上的梯子（横着，前高后低一点）
  function carried(ctx, e) {
    const a = e.a, m = e.m, H = Stage.H;
    const ya = a.y - 0.63 * H * a.scale, ym = m.y - 0.63 * H * m.scale;   // 搭在肩上（头在梯子上面）
    const cx = (a.x + m.x) / 2, cy = (ya + ym) / 2, ang = Math.atan2(ya - ym, a.x - m.x);
    const k = a.scale, L = LEN * k, w = 21 * k;
    ctx.save();
    ctx.globalAlpha = a.alpha === undefined ? 1 : a.alpha;
    ctx.translate(cx, cy); ctx.rotate(ang);
    ctx.lineCap = 'round'; ctx.globalCompositeOperation = 'multiply';
    ctx.strokeStyle = '#8d6844'; ctx.lineWidth = 6 * k; ctx.beginPath();
    for (let x = -L / 2 + 20 * k; x < L / 2 - 10 * k; x += 40 * k) { ctx.moveTo(x, -w); ctx.lineTo(x, w); }
    ctx.stroke();
    ctx.strokeStyle = '#584334'; ctx.lineWidth = 9 * k; ctx.beginPath();
    ctx.moveTo(-L / 2, -w); ctx.lineTo(L / 2, -w); ctx.moveTo(-L / 2, w); ctx.lineTo(L / 2, w);
    ctx.stroke();
    ctx.restore();
  }

  const start = night.start;
  night.start = function () {
    this.v2pairs = [];
    start.call(this);
    this.layers.push(Stage.add('mid', { z: 30.2, draw: ctx => {
      for (const e of this.v2pairs || []) {
        if (!e.a || !e.m || e.a.layer !== 'mid') continue;
        const leaning = e === this.enemy && (e.solLadder || 0) > 0;   // 搭在墙上的那一副由 sol 画
        if (!leaning) carried(ctx, e);
      }
    } }));
    this.layers.push(Stage.add('bg', { z: 5.2, draw: ctx => {
      for (const e of this.v2pairs || []) if (e.a && e.m && e.a.layer === 'bg') carried(ctx, e);
    } }));
  };
})();
