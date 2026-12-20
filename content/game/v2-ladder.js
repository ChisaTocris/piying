// =============================================================
// V1 / V2（甲 12-19 22:57、23:21）
// · 首页“设置”里多一行“版本”：V1 / V2，点了记住、重新载入。地址里加 ?ver=V1 或 ?ver=V2 也能临时指定。没选过就是 V2。
// · V1 = 22:57 那一刻的样子；V2 = 下面这些。两个版本身上中间那根签子都不画（engine/puppet.js 的 drawRods 里写死了）。
// · V2：① 人物（影人，连骑马的人和马）都是原来的 0.9 倍，城墙、城楼、道具、景不变；
//       ② 两个敌兵一前一后扛着梯子，跟着骑兵一起来；到城墙下把梯子立起来搭上墙，
//         一个扶着梯脚，一个慢慢往上爬。两个人手里都不拿兵器。被打退时扛起梯子走。攻城用梯子是演绎（史料写的是“运板木草束以攻居庸关”）。
// =============================================================
const GAME_VERSION = (() => {
  let v = null;
  try { v = new URLSearchParams(location.search).get('ver'); } catch (e) {}
  if (v !== 'V1' && v !== 'V2') { try { v = localStorage.getItem('juyong.version'); } catch (e) {} }
  return v === 'V1' ? 'V1' : 'V2';
})();
window.GAME_VERSION = GAME_VERSION;

// ---------- 设置页：音量下面加一行“版本  V1  V2” ----------
(() => {
  const BACK = { id: 'back', x: 840, y: 790, w: 240, h: 84 };
  const VER = [{ id: 'verV1', v: 'V1', x: 676, y: 664, w: 260, h: 84 }, { id: 'verV2', v: 'V2', x: 984, y: 664, w: 260, h: 84 }];
  const zones = Flow.titleZones;
  Flow.titleZones = function () {
    const z = zones.call(this);
    if (this.titlePage !== 'settings' || this.unroll) return z;
    return z.filter(q => q.id !== 'back').concat(VER, [BACK]);
  };
  const choose = v => {
    if (v === GAME_VERSION) return;
    try { localStorage.setItem('juyong.version', v); } catch (e) {}
    let url = location.href.replace(/([?&])ver=V[12](&|$)/, '$1').replace(/[?&]$/, '');
    location.href = url;          // 重新载入，换成选的那个版本
  };
  const update = Flow.updateTitle;
  Flow.updateTitle = function (dt, clicks) {
    if (this.titlePage === 'settings' && !this.unroll && clicks && clicks.length) {
      const rest = [];
      for (const c of clicks) { const z = UI.hit(VER, c.x, c.y); if (z) choose(z.v); else rest.push(c); }
      clicks = rest;
    }
    return update.call(this, dt, clicks);
  };
  const draw = Flow.drawTitle;
  Flow.drawTitle = function (ctx) {
    draw.call(this, ctx);
    if (this.titlePage !== 'settings' || this.unroll) return;
    ctx.save();
    ctx.globalAlpha = U.clamp(this.titleT / 0.8, 0, 1);
    U.text(ctx, '版本', 632, 706, 40, 'rgba(236,220,186,0.95)', { align: 'right', bold: true });
    for (const b of VER) {
      const on = b.v === GAME_VERSION;
      UI.button(ctx, b, on ? b.v + ' ✓' : b.v, on || UI.hover([b]) === b, { size: 38 });
    }
    ctx.restore();
  };
})();

(() => {
  if (GAME_VERSION !== 'V2') return;

  // ① 人物都是 0.9 倍（每个影人自己的 size.scale 乘 0.9；几个人共用一份的只乘一次）。道具（prop）不动
  const seen = new Set();
  for (const d of Object.values(Puppets.defs || {})) {
    if (!d || d.prop || !d.size || !d.parts || seen.has(d.size)) continue;
    seen.add(d.size); d.size.scale = (d.size.scale || 1) * 0.9;
  }
  if (typeof SolCast !== 'undefined') for (const d of Object.values(SolCast)) {
    if (!d || d.prop || !d.size || !d.parts || seen.has(d.size)) continue;
    seen.add(d.size); d.size.scale = (d.size.scale || 1) * 0.9;
  }

  // ② 梯子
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
