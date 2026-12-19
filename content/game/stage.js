// =============================================================
// 舞台：背景、中景、前景三层，镜头，灯和色卡，一堂景（占位，代码画的），影人怎么上台（Actor），一段戏的登记处（Scenes）。
// 用法和所有的数都写在《接口.md》里；P2、P3 照那里接。这里只说怎么改：
//   · 尺：Stage.H（影人高）、GROUND（地面）、TOP（城头 = 地面往上 1.8H）、WORLD（中景多宽）。
//   · 色卡：PALETTE，白天、黄昏、夜里、天亮各一行。三层都从这里取色。
//   · 一堂景怎么画：下面 SET 那一段，按层分开（背景 bg、中景 mid、前景 fg）。
// 画得快：每帧都画的东西不用 ctx.filter 模糊、不用 shadowBlur；要虚的（前景）在开始时画一次存成小图。
// =============================================================

// 一段戏的登记处：P3 在 day1.js、night.js 顶层 Scenes.add('day1', {...})；Flow 按顺序跑
const Scenes = {
  list: {},
  add(name, def) { this.list[name] = def; },
  get(name) { return this.list[name] || null; },
};

const Stage = {
  W: 1920, HGT: 1080,
  H: 300,                          // 一把尺：影人站直的高
  GROUND: 940,                     // 地面（关外的路、关门前）
  TOP: 940 - 1.8 * 300,            // 城头走道 = 400：城墙从地面到城头是 1.8H（甲定的）
  WORLD: 2700,                     // 中景世界宽
  PAR: { bg: 0.3, mid: 1, fg: 1.6 },   // 视差：背景最慢，前景最快
  LAMP: { x: 820, y: 330 },        // 一盏灯（屏幕坐标）：三层都朝它亮，四边暗下去
  ORDER: ['bg', 'mid', 'fg'],

  time: 0,
  layers: { bg: [], mid: [], fg: [] },
  actors: [],
  cam: { x: 300, follow: null, look: null },
  rise: { bg: 1, mid: 1, fg: 1 },  // 开头“一层层立起来”：0 = 还没立起来，1 = 立好了（Flow 管）
  ice: [0, 0, 0],                  // 每段墙结了几成冰（0~1）：P3 改数，这里画
  campfire: 0,                     // 背景营火亮几成（0~1）：P3 改数
  torches: 0,                      // 城头点起了几支火把（结尾用；小数 = 最后一支正在亮起来）
  gateOpen: 0,                     // 关门开了几成（0~1）
  snow: 0.5,                       // 雪多大（0~1）

  P: {
    gate: { x: 1500, y: 940 },
    below: { x: 1180, y: 940 },
    hail: { x: 1330, y: 400 },
    laojun: { x: 1450, y: 400 },
    luotong: { x: 1700, y: 400 },
    front: { x: 960, y: 400 },
    well: { x: 2480, y: 400 },
    topL: 900, topR: 2600,
    segs: [{ id: 0, x0: 880, x1: 1260 }, { id: 1, x0: 1740, x1: 2080 }, { id: 2, x0: 2080, x1: 2420 }],
    hide: { x: 380, y: 940 },
    // 背景层坐标。路在左边的关沟里（城墙挡不住的地方）；营火和立马的骑兵在远处的山冈上，高过垛口，夜里一抬头就看得见
    road: [{ x: 430, y: 560, s: 0.16 }, { x: 300, y: 610, s: 0.19 }, { x: 470, y: 670, s: 0.23 },
      { x: 250, y: 740, s: 0.28 }, { x: 400, y: 805, s: 0.33 }, { x: 330, y: 846, s: 0.36 }],
    farHide: { x: 330, y: 846 },
    camp: [{ x: 600, y: 258 }, { x: 760, y: 246 }, { x: 980, y: 262 }],
    farRider: { x: 860, y: 252, s: 0.3 },
  },

  // ---------------- 色卡：一档一行。数是 [红, 绿, 蓝]，单个的数是 0~1 ----------------
  PALETTE: {
    day: {
      silk: [238, 224, 192], sky: [228, 210, 172], sky2: [242, 230, 202], far: [186, 170, 138], near: [160, 140, 106],
      wall: [214, 182, 132], wallDark: [178, 142, 96], wallLine: [112, 76, 44], ground: [204, 180, 136],
      ink: [44, 24, 12], glow: [255, 247, 224], fire: [236, 140, 54], fgInk: [52, 32, 18], fgAlpha: 0.34, puppet: 1, edge: 0.42,
    },
    dusk: {
      silk: [228, 184, 134], sky: [206, 132, 86], sky2: [238, 192, 140], far: [158, 112, 88], near: [128, 90, 66],
      wall: [196, 146, 100], wallDark: [156, 108, 72], wallLine: [98, 58, 32], ground: [182, 136, 96],
      ink: [40, 18, 10], glow: [255, 228, 184], fire: [248, 150, 56], fgInk: [50, 24, 14], fgAlpha: 0.38, puppet: 0.92, edge: 0.52,
    },
    night: {
      silk: [58, 68, 96], sky: [26, 32, 58], sky2: [58, 66, 98], far: [44, 50, 78], near: [36, 40, 64],
      wall: [104, 108, 130], wallDark: [74, 78, 100], wallLine: [34, 34, 52], ground: [78, 80, 102],
      ink: [16, 12, 16], glow: [232, 222, 194], fire: [255, 168, 64], fgInk: [8, 8, 18], fgAlpha: 0.42, puppet: 0.78, edge: 0.62,
    },
    dawn: {
      silk: [218, 208, 200], sky: [168, 168, 186], sky2: [238, 216, 196], far: [142, 138, 148], near: [120, 114, 122],
      wall: [192, 172, 152], wallDark: [154, 136, 120], wallLine: [92, 76, 62], ground: [180, 164, 148],
      ink: [38, 24, 20], glow: [255, 242, 222], fire: [240, 150, 70], fgInk: [46, 36, 32], fgAlpha: 0.32, puppet: 0.96, edge: 0.46,
    },
  },
  lightName: 'day',
  L: null,            // 这一刻的色卡（数）
  Lc: null,           // 这一刻的色卡（给 fillStyle 用的字符串）——draw(ctx, now, light) 里的 light 就是它
  _fade: null,

  // ---------------- 往层里放东西 ----------------
  add(layer, obj) {
    if (!this.layers[layer]) throw new Error('没有这一层：' + layer + '（只有 bg、mid、fg）');
    obj.layer = layer;
    if (obj.z === undefined) obj.z = 10;
    this.layers[layer].push(obj);
    return obj;
  },
  remove(obj) {
    if (!obj || !obj.layer) return;
    const list = this.layers[obj.layer], i = list.indexOf(obj);
    if (i >= 0) list.splice(i, 1);
    const j = this.actors.indexOf(obj);
    if (j >= 0) this.actors.splice(j, 1);
  },
  // 一段戏结束时：除了一堂景（set: true）和 keep: true 的（玩家），别的都拿下来
  clearScene() {
    for (const l of this.ORDER) this.layers[l] = this.layers[l].filter(o => o.set || o.keep);
    this.actors = this.actors.filter(a => a.keep);
    this.focusT = 0; this.focusOn = false; this.spotting = null;
  },
  resetProps() { this.ice = [0, 0, 0]; this.campfire = 0; this.torches = 0; this.gateOpen = 0; },

  screenX(layer, x) { return x - this.cam.x * this.PAR[layer]; },
  layerX(layer, sx) { return sx + this.cam.x * this.PAR[layer]; },
  along(path, t) {
    t = U.clamp(t, 0, 1);
    const n = path.length - 1, f = t * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, a = path[i], b = path[i + 1];
    return { x: U.lerp(a.x, b.x, k), y: U.lerp(a.y, b.y, k), s: U.lerp(a.s || 1, b.s || 1, k) };
  },

  // ---------------- 灯 ----------------
  light(name, sec) {
    if (!this.PALETTE[name]) return;
    this.lightName = name;
    const to = this.PALETTE[name];
    if (sec === 0 || !this.L) { this.L = this.copy(to); this._fade = null; this.makeColors(); return; }
    this._fade = { from: this.copy(this.L), to, t: 0, dur: sec === undefined ? 2 : sec };
  },
  copy(p) { const o = {}; for (const k in p) o[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; return o; },
  makeColors() {
    const c = {};
    for (const k in this.L) {
      const v = this.L[k];
      c[k] = Array.isArray(v) ? 'rgb(' + (v[0] | 0) + ',' + (v[1] | 0) + ',' + (v[2] | 0) + ')' : v;
    }
    this.Lc = c;
  },
  rgba(key, a) { const v = this.L[key]; return 'rgba(' + (v[0] | 0) + ',' + (v[1] | 0) + ',' + (v[2] | 0) + ',' + a + ')'; },
  mix(key, key2, k, a) {
    const v = this.L[key], w = this.L[key2];
    return 'rgba(' + (U.lerp(v[0], w[0], k) | 0) + ',' + (U.lerp(v[1], w[1], k) | 0) + ',' + (U.lerp(v[2], w[2], k) | 0) + ',' + (a === undefined ? 1 : a) + ')';
  },

  // ---------------- 特写、亮相 ----------------
  focusOn: false, focusT: 0,
  focus(on) { this.focusOn = !!on; },
  spotting: null,
  spot(actor, sec) {
    this.spotting = { actor, t: 0, dur: sec || 2.6 };
    if (actor) actor.hold = true;
  },

  // ---------------- 影人上台 ----------------
  actor(who, opt) {
    const a = new Actor(this.findDef(who), opt || {});
    this.add(a.layer, a);
    this.actors.push(a);
    return a;
  },
  findDef(who) {
    if (who && typeof who === 'object') return who;
    if (typeof PUPPETS !== 'undefined' && PUPPETS[who]) return PUPPETS[who];
    if (typeof PROPS !== 'undefined' && PROPS[who]) return PROPS[who];
    return Placeholder.def(who);
  },

  // ---------------- 每帧 ----------------
  init() {
    if (!this.L) this.light('day', 0);
    if (this._inited) return;
    this._inited = true;
    SET.build();
    Snow.build();
  },
  forget() { SET.forget(); },

  update(dt) {
    this.time += dt;
    if (this._fade) {
      const f = this._fade;
      f.t += dt;
      const k = U.ease(f.t / f.dur);
      for (const key in f.to) {
        const a = f.from[key], b = f.to[key];
        this.L[key] = Array.isArray(b) ? [U.lerp(a[0], b[0], k), U.lerp(a[1], b[1], k), U.lerp(a[2], b[2], k)] : U.lerp(a, b, k);
      }
      if (f.t >= f.dur) this._fade = null;
      this.makeColors();
    }
    // 镜头：跟着一个影人（或看着某个 x），慢慢靠过去
    const c = this.cam;
    let want = c.x;
    if (c.look !== null && c.look !== undefined) want = c.look - this.W / 2;
    else if (c.follow) want = c.follow.x - this.W / 2 + (c.follow.facing || 1) * 60;
    want = U.clamp(want, 0, this.WORLD - this.W);
    c.x += (want - c.x) * (1 - Math.exp(-dt * 2.6));
    for (const l of this.ORDER) for (const o of this.layers[l].slice()) if (o.update) o.update(dt);
    this.focusT = U.clamp(this.focusT + (this.focusOn ? dt : -dt) / 0.35, 0, 1);
    if (this.spotting) {
      const s = this.spotting;
      s.t += dt;
      if (s.t >= s.dur) { if (s.actor) s.actor.hold = false; this.spotting = null; }
    }
    Snow.update(dt);
  },

  draw(ctx) {
    const Lc = this.Lc, now = this.time;
    ctx.fillStyle = Lc.silk;
    ctx.fillRect(0, 0, this.W, this.HGT);
    for (const l of this.ORDER) {
      const r = U.easeOut(this.rise[l]);
      if (r <= 0.001) continue;
      ctx.save();
      ctx.globalAlpha = r;
      ctx.translate(-Math.round(this.cam.x * this.PAR[l]), (1 - r) * 160);
      const list = this.layers[l].slice().sort((a, b) => a.z - b.z);
      for (const o of list) {
        if (o.visible === false) continue;
        ctx.save();
        o.draw(ctx, now, Lc);
        ctx.restore();
      }
      ctx.restore();
      ctx.save(); ctx.globalAlpha = r; Snow.draw(ctx, l); ctx.restore();
      if (l === 'mid' && this.focusT > 0) {                  // 特写时：背景、中景虚下去
        ctx.fillStyle = this.rgba('silk', 0.62 * U.ease(this.focusT));
        ctx.fillRect(0, 0, this.W, this.HGT);
      }
    }
    // 一盏灯：四边暗下去
    ctx.save();
    ctx.globalAlpha = this.L.edge;
    ctx.drawImage(SET.vignette(), 0, 0, this.W, this.HGT);
    ctx.restore();
    // 亮相：别处压暗
    if (this.spotting && this.spotting.actor) {
      const s = this.spotting, a = s.actor;
      const k = Math.min(1, s.t / 0.45, (s.dur - s.t) / 0.5);
      const cx = this.screenX(a.layer, a.x), cy = a.y - this.H * 0.55 * (a.scale || 1);
      ctx.save();
      ctx.globalAlpha = 0.7 * U.ease(k);
      ctx.drawImage(SET.spotMask(), cx - this.W, cy - this.HGT, this.W * 2, this.HGT * 2);
      ctx.restore();
    }
    if (Game.params.has('ruler')) this.drawRuler(ctx);
  },

  // ?ruler=1：一把 H 尺，量城墙是不是 1.8H
  drawRuler(ctx) {
    const x = this.screenX('mid', 860);
    ctx.save();
    ctx.strokeStyle = '#a8201a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, this.GROUND); ctx.lineTo(x, this.TOP); ctx.stroke();
    for (const [k, label] of [[0, '地面'], [1, '1H'], [1.8, '1.8H 城头']]) {
      const y = this.GROUND - k * this.H;
      ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.lineTo(x + 18, y); ctx.stroke();
      U.text(ctx, label, x + 26, y, 26, '#a8201a', { align: 'left', bold: true });
    }
    const gy = this.GROUND - 1.3 * this.H, gx = this.screenX('mid', this.P.gate.x);
    ctx.beginPath(); ctx.moveTo(gx - 160, gy); ctx.lineTo(gx + 160, gy); ctx.stroke();
    U.text(ctx, '1.3H 券门', gx + 168, gy, 26, '#a8201a', { align: 'left', bold: true });
    ctx.restore();
  },
};

// =============================================================
// 影人（一个上了台的皮影人或景片）。用法见《接口.md》第 4 节
// =============================================================
class Actor {
  constructor(def, opt) {
    this.def = def;
    this.layer = opt.layer || 'mid';
    this.x = opt.x === undefined ? 0 : opt.x;
    this.y = opt.y === undefined ? Stage.GROUND : opt.y;
    this.facing = opt.facing || 1;
    this.scale = opt.scale || 1;
    this.z = opt.z === undefined ? 30 : opt.z;
    this.alpha = opt.alpha === undefined ? 1 : opt.alpha;
    this.visible = true;
    this.act = opt.act || 'stand';
    this.actT = 0; this._act = this.act;
    this.moving = false; this.drive = 0; this.driveSpeed = 0;
    this.hold = false;
    this.rodShow = opt.rodShow === undefined ? 1 : opt.rodShow;
    this.walk = null; this.bubble = null;
    this.step = 0;                                   // 走了多远（像素）：给走路的节奏用
    this.inst = (def && def.parts) ? Puppet.create(def) : null;      // 有部件就有关节（def 自己写了 draw 的，比如骑马的人，也照样有）
  }
  walkTo(x, speed, done) {
    this.walk = { x, speed: speed || 160, done };
    if (Math.abs(x - this.x) > 1) this.facing = x > this.x ? 1 : -1;
    if (this.act === 'stand') this.act = 'walk';
  }
  face(f) { this.facing = f < 0 ? -1 : 1; }
  say(text, sec) { this.bubble = { text, t: sec || 2.5 }; }
  remove() { Stage.remove(this); }

  update(dt) {
    this.moving = false;
    let dx = 0;
    if (this.walk) {
      const w = this.walk, d = w.x - this.x, step = w.speed * dt;
      if (Math.abs(d) <= step) {
        dx = d; this.x = w.x; this.walk = null;
        if (this.act === 'walk') this.act = 'stand';
        if (this.act === 'rideWalk') this.act = 'ride';
        if (w.done) w.done(this);
      } else { dx = Math.sign(d) * step; this.x += dx; this.moving = true; this.facing = Math.sign(d); }
    } else if (this.drive) {
      dx = this.drive * this.driveSpeed * dt; this.x += dx; this.moving = true; this.facing = this.drive;
    }
    this.step += Math.abs(dx);
    if (this.act !== this._act) { this._act = this.act; this.actT = 0; } else this.actT += dt;
    if (this.inst) {
      if (!this.hold) {
        if (typeof Motion !== 'undefined' && Motion.step) Motion.step(this, dt);
        else this.fallbackPose();
      }
      Puppet.update(this.inst);
    }
    if (this.bubble && (this.bubble.t -= dt) <= 0) this.bubble = null;
  }

  // 没有 P2 的 Motion 时：def.poses 里有同名姿势就摆它；走路在 walk1、walk2 之间换；都没有就站着
  fallbackPose() {
    const poses = this.def.poses || {}, inst = this.inst;
    if (this.moving && (this.act === 'walk' || this.act === 'stand' || !poses[this.act])) {
      const n = Math.floor(this.step / 58) % 2 ? 'walk1' : 'walk2';
      Puppet.to(inst, poses[n] ? n : 'idle', 0.2);
      return;
    }
    Puppet.to(inst, poses[this.act] ? this.act : 'idle', 0.14);
  }

  draw(ctx, now, light) {
    if (this.alpha <= 0.01) return;
    if (this.def && this.def.draw) this.def.draw(ctx, this, now, light);
    else if (this.inst) {
      const poses = this.def.poses || {};
      const bob = (this.moving && !poses.walk1 && typeof Motion === 'undefined') ? -Math.abs(Math.sin(this.step / 58 * Math.PI)) * 6 * this.scale : 0;
      Puppet.draw(ctx, this.inst, this.x, this.y + bob, this.facing, { scale: this.scale, alpha: this.alpha, rodShow: this.rodShow });
    }
    if (this.bubble) {
      const b = this.bubble, a = Math.min(1, b.t / 0.3);
      const y = this.y - Stage.H * this.scale - 40;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = U.font(34, true);
      const w = ctx.measureText(b.text).width + 40;
      paperPanel(ctx, this.x - w / 2, y - 30, w, 60, 0.9);
      U.text(ctx, b.text, this.x, y + 1, 34, '#3a2010', { bold: true });
      ctx.restore();
    }
  }
}

// =============================================================
// 占位影人：P2 的 content/game/puppets.js 还没有某个影人时，用这个顶上（代码画的，样子粗）。
// 格式和《皮影格斗》人物文件一样（size、parts、poses），所以走 Puppet.draw，签子照样画。
// =============================================================
const Placeholder = {
  cache: {},
  LOOKS: {
    shouzu:    { robe: [196, 62, 42, 0.86], trim: [120, 40, 24, 0.9], cap: 'net' },
    laojun:    { robe: [170, 70, 46, 0.86], trim: [96, 52, 30, 0.9], cap: 'net', beard: true },
    junshi:    { robe: [186, 74, 50, 0.86], trim: [110, 60, 30, 0.9], cap: 'net' },
    yizhe:     { robe: [96, 120, 132, 0.82], trim: [60, 70, 80, 0.9], cap: 'hood', long: true },
    xiansheng: { robe: [120, 140, 168, 0.82], trim: [70, 80, 100, 0.9], cap: 'scholar', long: true },
    luotong:   { robe: [150, 46, 40, 0.86], trim: [60, 40, 30, 0.95], cap: 'wusha', long: true, badge: true, beard: true },
    bubing:    { robe: [120, 100, 70, 0.86], trim: [70, 56, 36, 0.9], cap: 'helm', spear: true },
    default:   { robe: [150, 110, 80, 0.86], trim: [90, 60, 40, 0.9], cap: 'net' },
  },
  def(id) {
    if (this.cache[id]) return this.cache[id];
    if (id === 'qima') return (this.cache[id] = this.rider());
    if (['longqi', 'jiapai', 'tong', 'caoshu', 'huoba', 'bing'].includes(id)) return (this.cache[id] = this.prop(id));
    const L = this.LOOKS[id] || this.LOOKS.default;
    const skin = [236, 196, 150, 0.78], dark = [40, 30, 26, 0.92];
    const def = {
      name: 'placeholder-' + id, placeholder: true,
      size: { scale: 1, bodyLen: 104, neck: [4, 0], shoulder: [2, 94], upperArm: 44, lowerArm: 42, grip: 8, thigh: 62, shin: 58, footH: 9, hipGap: 3 },
      parts: {
        身: { draw(p) {
          const robe = L.long
            ? [[14, -104], [22, -84], [20, -50], [24, 10], [30, 96], [-30, 98], [-24, 10], [-20, -50], [-18, -88], [-6, -106]]
            : [[14, -104], [22, -84], [20, -50], [24, 0], [28, 50], [-28, 52], [-24, 0], [-20, -50], [-18, -88], [-6, -106]];
          p.shape(robe, L.robe, { line: 2 });
          p.inside(robe, () => { p.arcs(-18, -90, 20, -40, 9, 8, 3, 1.2, true); p.plum(-6, -10, 3); p.plum(8, 8, 3); });
          p.band([[-22, -6], [0, -2], [22, -6]], 5, L.trim, true);
          if (L.badge) { p.shape([[-14, -78], [14, -78], [14, -50], [-14, -50]], [210, 170, 90, 0.85], { sharp: true, line: 1.6 }); p.plum(0, -64, 5); }
        } },
        头: { scale: 1.08, draw(p) {
          const face = [[6, -6], [16, -14], [24, -30], [27, -44], [22, -60], [8, -70], [-10, -66], [-16, -50], [-14, -28], [-8, -10]];
          p.shape(face, skin, { line: 1.8 });
          p.dots([[15, -46]], 2.2);                                            // 眼（刻出来透光）
          p.line([[24, -36], [28, -33], [24, -30]], 1.6);                      // 鼻
          if (L.beard) p.shape([[20, -22], [24, -8], [14, 12], [6, 0], [10, -16]], [60, 50, 44, 0.85], { line: 1.2 });
          if (L.cap === 'net') {                                               // 网巾：头顶罩一张网
            const cap = [[-14, -50], [-12, -70], [2, -82], [20, -76], [26, -60], [8, -64], [-8, -58]];
            p.shape(cap, dark, { line: 1.4 });
            p.inside(cap, () => p.dots(p.lattice(-14, -82, 26, -52, 6, 6), 1.1));
          } else if (L.cap === 'wusha') {                                       // 乌纱帽（占位）
            p.shape([[-16, -56], [-16, -88], [0, -96], [22, -86], [24, -62], [6, -66]], dark, { line: 1.6 });
            p.shape([[-16, -80], [-48, -84], [-48, -76], [-16, -72]], dark, { line: 1.2, sharp: true });
          } else if (L.cap === 'helm') {
            p.shape([[-14, -52], [-14, -76], [4, -94], [24, -78], [26, -58]], [120, 110, 100, 0.9], { line: 1.6 });
            p.line([[4, -94], [4, -112]], 2.5);
          } else if (L.cap === 'scholar') {
            p.shape([[-14, -56], [-14, -84], [22, -84], [24, -60]], dark, { line: 1.4, sharp: true });
          } else {
            p.shape([[-16, -40], [-14, -76], [6, -86], [24, -70], [26, -52], [8, -60]], [90, 100, 110, 0.85], { line: 1.4 });
          }
        } },
        上臂: { draw(p) { p.shape(p.limb(44, 9, 7, 2), L.robe, { sharp: true, line: 1.6 }); } },
        下臂: { draw(p) { p.shape(p.limb(42, 7, 9, 1, true), L.robe, { sharp: true, line: 1.6 }); p.band([[-9, 40], [9, 40]], 3.2, L.trim); } },
        手: { draw(p) { p.shape([[-4, 0], [5, 2], [7, 10], [2, 14], [-5, 9]], skin, { line: 1.3 }); } },
        大腿: { draw(p) { p.shape(p.limb(62, 11, 8, 2), L.long ? L.robe : L.trim, { sharp: true, line: 1.6 }); } },
        小腿: { draw(p) { p.shape(p.limb(58, 8, 6, -1, true), L.trim, { sharp: true, line: 1.6 }); } },
        脚: { draw(p) { p.shape([[-8, -2], [6, -2], [22, 2], [24, 8], [-8, 9]], dark, { line: 1.3 }); } },
      },
      poses: {
        idle:   { body: 2, head: 0, armF1: 10, armF2: 22, armB1: -8, armB2: 16, legF1: 6, legF2: -4, legB1: -6, legB2: -4 },
        walk1:  { body: 4, armF1: -16, armF2: 18, armB1: 18, armB2: 18, legF1: 24, legF2: -6, legB1: -18, legB2: -18, footB: -10 },
        walk2:  { body: 4, armF1: 18, armF2: 18, armB1: -16, armB2: 18, legF1: -16, legF2: -20, legB1: 22, legB2: -6, footF: -10 },
        shout:  { body: 2, head: 6, armF1: 150, armF2: 24, armB1: 8, armB2: 30 },
        answer: { body: 0, head: -8, armF1: 62, armF2: 46, armB1: -6, armB2: 20 },
        carry:  { body: 4, armF1: 36, armF2: 66, armB1: 20, armB2: 60 },
        draw:   { body: 14, head: 6, armF1: 74, armF2: 46, armB1: 56, armB2: 58 },
        pour:   { body: 18, head: 10, armF1: 118, armF2: 10, armB1: 100, armB2: 20, legF1: 16, legF2: -10, legB1: -14 },
        slip:   { body: -18, head: -12, armF1: 64, armF2: 10, armB1: -72, armB2: 10, legF1: 30, legF2: -10, legB1: -12, legB2: -20 },
        pose:   { body: -4, head: -6, armF1: 104, armF2: 30, armB1: -34, armB2: 44, legF1: 16, legF2: -4, legB1: -16, legB2: -6 },
      },
    };
    if (L.spear) {
      def.parts.武器 = { draw(p) { p.line([[0, -150], [0, 170]], 3.2, { color: [110, 80, 50, 0.95] }); p.shape([[0, -150], [-6, -174], [0, -196], [6, -174]], [190, 190, 180, 0.9], { line: 1.2, sharp: true }); } };
      def.poses.idle = Object.assign({}, def.poses.idle, { armF1: 40, armF2: 60, weapon: -100 });
      def.poses.spearWalk = Object.assign({}, def.poses.walk1, { armF1: 40, armF2: 60, weapon: -100 });
    }
    return (this.cache[id] = def);
  },

  // 骑马的人（占位）：自己画，不走关节
  rider() {
    return {
      name: 'placeholder-qima', placeholder: true,
      draw(ctx, a, now, light) {
        const s = a.scale;
        ctx.save();
        ctx.translate(a.x, a.y); ctx.scale(a.facing * s, s);
        ctx.globalAlpha = a.alpha;
        ctx.globalCompositeOperation = 'multiply';
        ctx.lineJoin = 'round';
        for (const [x, ph] of [[-70, 0], [-46, 1.6], [60, 0.8], [84, 2.4]]) {           // 马腿
          const sw = Math.sin(a.step / 40 + ph) * (a.moving ? 14 : 0);
          ctx.beginPath(); ctx.moveTo(x, -150); ctx.lineTo(x + sw, -70); ctx.lineTo(x + sw * 0.6, 0);
          ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(110,80,50,0.9)'; ctx.stroke();
        }
        ctx.lineWidth = 3; ctx.strokeStyle = light.ink; ctx.fillStyle = 'rgba(150,110,70,0.85)';
        ctx.beginPath(); ctx.ellipse(0, -170, 110, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();   // 马身
        ctx.beginPath(); ctx.moveTo(80, -200); ctx.quadraticCurveTo(120, -260, 150, -280); ctx.lineTo(176, -250); ctx.quadraticCurveTo(140, -220, 104, -160); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-108, -184); ctx.quadraticCurveTo(-150, -150, -140, -100); ctx.lineWidth = 6; ctx.stroke();
        ctx.lineWidth = 3; ctx.fillStyle = 'rgba(176,70,48,0.86)';
        ctx.beginPath(); ctx.moveTo(-24, -200); ctx.lineTo(28, -200); ctx.lineTo(22, -300); ctx.lineTo(-18, -300); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(236,196,150,0.8)';
        ctx.beginPath(); ctx.ellipse(6, -330, 22, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(60,40,30,0.9)';
        ctx.beginPath(); ctx.ellipse(4, -356, 30, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        void now;
      },
    };
  },

  // 景片（占位）
  prop(id) {
    return {
      name: 'placeholder-' + id, placeholder: true,
      draw(ctx, a, now, light) {
        const s = a.scale;
        ctx.save();
        ctx.translate(a.x, a.y); ctx.scale((a.facing || 1) * s, s);
        ctx.globalAlpha = a.alpha;
        ctx.lineWidth = 3; ctx.strokeStyle = light.ink;
        if (id === 'longqi' || id === 'jiapai') {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -420); ctx.lineWidth = 5; ctx.stroke();
          ctx.lineWidth = 3;
          ctx.fillStyle = id === 'longqi' ? 'rgba(214,170,60,0.8)' : 'rgba(176,60,40,0.8)';
          if (id === 'longqi') { ctx.beginPath(); ctx.moveTo(0, -410); ctx.lineTo(150, -380); ctx.lineTo(120, -330); ctx.lineTo(150, -280); ctx.lineTo(0, -270); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          else { ctx.fillRect(-40, -420, 80, 110); ctx.strokeRect(-40, -420, 80, 110); }
        } else if (id === 'tong') {
          ctx.fillStyle = 'rgba(140,96,56,0.9)';
          ctx.beginPath(); ctx.moveTo(-22, -46); ctx.lineTo(22, -46); ctx.lineTo(18, 0); ctx.lineTo(-18, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, -46, 24, Math.PI, 0); ctx.stroke();
        } else if (id === 'caoshu') {
          ctx.fillStyle = 'rgba(200,170,90,0.85)';
          ctx.beginPath(); ctx.ellipse(0, -40, 70, 26, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(130,90,50,0.85)'; ctx.fillRect(-90, -16, 180, 14); ctx.strokeRect(-90, -16, 180, 14);
        } else if (id === 'huoba') {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -120); ctx.lineWidth = 5; ctx.stroke();
          ctx.fillStyle = light.fire; ctx.beginPath(); ctx.ellipse(0, -136, 12, 22 + Math.sin(now * 13) * 3, 0, 0, Math.PI * 2); ctx.fill();
        } else if (id === 'bing') {
          ctx.fillStyle = 'rgba(220,236,246,0.7)'; ctx.fillRect(-60, -40, 120, 40);
        }
        ctx.restore();
      },
    };
  },
};

// =============================================================
// 一堂景（占位，代码画的）：左边关外的路和山，右边城墙和关门，城墙顶上是城头。只换光不换景。
// =============================================================
const SET = {
  build() {
    const add = (layer, z, draw) => Stage.add(layer, { set: true, z, draw });
    // ---- 背景 ----
    add('bg', -100, (ctx, now, L) => this.sky(ctx, L));
    add('bg', -90, (ctx, now, L) => this.mountains(ctx, L, 'far'));
    add('bg', -80, (ctx, now, L) => this.mountains(ctx, L, 'near'));
    add('bg', -70, (ctx, now, L) => this.ridgeWall(ctx, L));
    add('bg', -60, (ctx, now, L) => this.road(ctx, L));
    add('bg', -50, (ctx, now, L) => this.camp(ctx, L, now));
    add('bg', 50, (ctx, now, L) => this.farRock(ctx, L));          // 远处小人藏进去的山石（在小人前面）
    // ---- 中景 ----
    add('mid', -20, (ctx, now, L) => this.ground(ctx, L));
    add('mid', 0, (ctx, now, L) => this.wall(ctx, L));
    add('mid', 2, (ctx, now, L) => this.iceOnWall(ctx, L, now));
    add('mid', 4, (ctx, now, L) => this.merlons(ctx, L));          // 垛口在城头上的人后面，不挡人
    add('mid', 15, (ctx, now, L) => this.well(ctx, L));
    add('mid', 16, (ctx, now, L) => this.torchesDraw(ctx, L, now));
    add('mid', 40, (ctx, now, L) => this.hideRock(ctx, L));        // 近处的人从这块山石后面走出来（在人前面）
    // ---- 前景 ----
    add('fg', 0, (ctx, now, L) => this.foreground(ctx, L, now));
  },
  forget() { this._fg = null; this._vig = null; this._spot = null; this._brick = null; this._glow = null; },

  // ---------------- 背景 ----------------
  sky(ctx, L) {
    const g = ctx.createLinearGradient(0, 0, 0, 900);
    g.addColorStop(0, L.sky); g.addColorStop(1, L.sky2);
    ctx.fillStyle = g;
    ctx.fillRect(-100, 0, 2400, 1080);
  },
  // 两重远山：远的淡、矮、细节少；近的深一点。左边留出关沟（两山夹一谷），路从山口绕下来
  mountains(ctx, L, which) {
    const far = which === 'far';
    // 远山的脊高过城头的垛口（垛口顶 y≈274），所以城墙后面也看得见远山；近山矮一点，从垛口之间透出来。左边低下去是关沟
    const pts = far
      ? [[-100, 760], [-40, 420], [120, 330], [260, 380], [420, 300], [560, 290], [700, 262], [880, 248], [1060, 268], [1220, 196], [1400, 250], [1560, 176], [1760, 236], [1960, 168], [2200, 240], [2300, 760]]
      : [[-100, 900], [-60, 600], [80, 520], [220, 560], [340, 620], [440, 660], [560, 600], [700, 470], [860, 380], [1040, 420], [1180, 330], [1340, 400], [1500, 350], [1660, 420], [1820, 360], [2000, 430], [2300, 400], [2300, 900]];
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    ctx.closePath();
    ctx.fillStyle = far ? Stage.mix('far', 'sky2', 0.35, 0.9) : Stage.rgba('near', 0.92);
    ctx.fill();
    if (!far) {                       // 近山上几道淡淡的皴（少、散）
      ctx.strokeStyle = Stage.rgba('ink', 0.12); ctx.lineWidth = 2;
      ctx.beginPath();
      for (const [x, y, l] of [[120, 600, 90], [900, 430, 120], [1250, 420, 70], [1700, 470, 110], [2050, 500, 80]]) { ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l * 0.4, y + 30, x + l, y + 70); }
      ctx.stroke();
    } else {                          // 远处的山冈：夜里营火和立马的骑兵在这上面
      ctx.fillStyle = Stage.mix('far', 'near', 0.5, 0.85);
      ctx.beginPath(); ctx.moveTo(470, 330); ctx.quadraticCurveTo(560, 262, 700, 256); ctx.quadraticCurveTo(860, 248, 1010, 268); ctx.quadraticCurveTo(1100, 300, 1150, 340); ctx.closePath(); ctx.fill();
    }
  },
  // 山脊上的长城线：沿近山的脊爬，几座敌台大小不一、隔得不匀
  ridgeWall(ctx, L) {
    const ridge = [[700, 476], [780, 420], [860, 386], [950, 398], [1040, 416], [1110, 370], [1180, 336], [1260, 362], [1340, 396], [1420, 372], [1500, 356], [1580, 384], [1660, 414], [1740, 384], [1820, 366], [1910, 396], [2000, 426], [2150, 414], [2300, 404]];
    ctx.strokeStyle = Stage.rgba('ink', 0.38); ctx.lineWidth = 5; ctx.lineJoin = 'round';
    ctx.beginPath(); ridge.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 10) : ctx.moveTo(x, y - 10))); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < ridge.length - 1; i++) {              // 垛口：一串小齿
      const [x0, y0] = ridge[i], [x1, y1] = ridge[i + 1];
      for (let t = 0; t < 1; t += 0.25) { const x = U.lerp(x0, x1, t), y = U.lerp(y0, y1, t) - 12; ctx.moveTo(x, y); ctx.lineTo(x, y - 5); }
    }
    ctx.stroke();
    ctx.fillStyle = Stage.rgba('ink', 0.3);
    for (const [x, y, w, h] of [[860, 386, 18, 20], [1180, 336, 24, 26], [1500, 356, 15, 16], [1820, 366, 20, 22]]) ctx.fillRect(x - w / 2, y - h - 6, w, h);
  },
  // 关沟里的路：从山口绕下来（背景），到山脚接到中景
  road(ctx, L) {
    const r = Stage.P.road;
    ctx.strokeStyle = Stage.mix('ground', 'glow', 0.25, 0.55); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(r[0].x, r[0].y);
    for (let i = 1; i < r.length - 1; i++) ctx.quadraticCurveTo(r[i].x, r[i].y, (r[i].x + r[i + 1].x) / 2, (r[i].y + r[i + 1].y) / 2);
    ctx.lineTo(r[r.length - 1].x, r[r.length - 1].y);
    ctx.lineWidth = 10; ctx.stroke();
    ctx.lineWidth = 20; ctx.globalAlpha = 0.35; ctx.stroke(); ctx.globalAlpha = 1;
  },
  camp(ctx, L, now) {
    const k = Stage.campfire;
    if (k <= 0.01) return;
    const glow = this.glowSprite();
    Stage.P.camp.forEach((p, i) => {
      const fl = 0.85 + 0.15 * Math.sin(now * (7 + i) + i * 2);
      ctx.save();
      ctx.globalAlpha = k * 0.8 * fl;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(glow, p.x - 70, p.y - 70, 140, 140);
      ctx.restore();
      ctx.fillStyle = Stage.rgba('fire', k);
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 6, 5, 9 * fl, 0, 0, Math.PI * 2); ctx.fill();
    });
  },
  farRock(ctx, L) {
    const { x, y } = Stage.P.farHide;
    ctx.fillStyle = Stage.mix('near', 'ink', 0.25, 0.95);
    ctx.beginPath();
    ctx.moveTo(x - 70, y + 14); ctx.quadraticCurveTo(x - 64, y - 46, x - 20, y - 60); ctx.quadraticCurveTo(x + 22, y - 74, x + 52, y - 40);
    ctx.quadraticCurveTo(x + 78, y - 10, x + 74, y + 14); ctx.closePath(); ctx.fill();
  },

  // ---------------- 中景 ----------------
  ground(ctx, L) {
    const G = Stage.GROUND;
    ctx.fillStyle = L.ground;
    ctx.fillRect(-60, G - 10, Stage.WORLD + 120, 1080 - G + 20);
    ctx.fillStyle = Stage.mix('ground', 'glow', 0.3, 0.6);         // 路：从左边山脚到关门前，亮一点
    ctx.beginPath(); ctx.moveTo(-60, G + 40); ctx.quadraticCurveTo(700, G + 10, 1360, G - 2); ctx.lineTo(1640, G - 2); ctx.quadraticCurveTo(1300, G + 70, -60, G + 110); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = Stage.rgba('ink', 0.14); ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [x, y, l] of [[120, 1000, 60], [520, 1030, 90], [900, 990, 50], [1180, 1050, 80], [1880, 1000, 70], [2300, 1040, 60], [2560, 990, 40]]) { ctx.moveTo(x, y); ctx.lineTo(x + l, y + 3); }
    ctx.stroke();
  },
  brick() {
    if (this._brick) return this._brick;
    const c = document.createElement('canvas'); c.width = 208; c.height = 96;
    const o = c.getContext('2d');
    o.fillStyle = '#fff'; o.fillRect(0, 0, 208, 96);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let row = 0; row < 4; row++) for (let i = -1; i < 5; i++) {        // 每块砖深浅差一点
      const x = i * 52 + (row % 2 ? 26 : 0), v = 228 + Math.floor(rnd() * 27);
      o.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; o.fillRect(x + 2, row * 24 + 2, 48, 20);
    }
    o.strokeStyle = 'rgb(150,150,150)'; o.lineWidth = 2;
    o.beginPath();
    for (let row = 0; row < 4; row++) {
      o.moveTo(0, row * 24 + 1); o.lineTo(208, row * 24 + 1);
      for (let i = 0; i < 5; i++) { const x = i * 52 + (row % 2 ? 26 : 0) + 1; o.moveTo(x, row * 24); o.lineTo(x, row * 24 + 24); }
    }
    o.stroke();
    return (this._brick = c);
  },
  wall(ctx, L) {
    const T = Stage.TOP, G = Stage.GROUND, x0 = 820, x1 = Stage.WORLD + 60, P = Stage.P.gate;
    const hw = 0.475 * Stage.H, top = G - 1.3 * Stage.H, spring = top + hw;      // 券门：净宽约 0.95H、净高 1.3H
    ctx.beginPath();                                                             // 墙面（留出券门）
    ctx.moveTo(x0, G); ctx.lineTo(x0, T + 4); ctx.lineTo(x1, T + 4); ctx.lineTo(x1, G);
    ctx.lineTo(P.x + hw, G); ctx.lineTo(P.x + hw, spring); ctx.arc(P.x, spring, hw, 0, Math.PI, true); ctx.lineTo(P.x - hw, G);
    ctx.closePath();
    ctx.fillStyle = L.wall; ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = ctx.createPattern(this.brick(), 'repeat');
    ctx.fillRect(x0, T, x1 - x0, G - T);
    ctx.globalCompositeOperation = 'source-over';
    const sh = ctx.createLinearGradient(0, T, 0, G);                    // 墙根暗一点
    sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, Stage.rgba('wallDark', 0.45));
    ctx.fillStyle = sh; ctx.fillRect(x0, T, x1 - x0, G - T);
    ctx.restore();
    ctx.strokeStyle = L.wallLine; ctx.lineWidth = 3; ctx.stroke();
    // 城头的压顶：一道深色的边，上面刻一排透光的小菱形（镂空）
    ctx.fillStyle = L.wallDark; ctx.fillRect(x0 - 6, T - 2, x1 - x0 + 6, 16);
    ctx.strokeStyle = L.wallLine; ctx.lineWidth = 2; ctx.strokeRect(x0 - 6, T - 2, x1 - x0 + 6, 16);
    ctx.fillStyle = Stage.rgba('glow', 0.55);
    for (let x = x0 + 14; x < x1; x += 37) { ctx.beginPath(); ctx.moveTo(x, T + 1); ctx.lineTo(x + 5, T + 6); ctx.lineTo(x, T + 11); ctx.lineTo(x - 5, T + 6); ctx.fill(); }
    ctx.fillStyle = L.wallDark;                                         // 墙的左头：收进去一层
    ctx.fillRect(x0 - 26, T + 60, 26, G - T - 60);
    ctx.strokeRect(x0 - 26, T + 60, 26, G - T - 60);
    // 券脸：一圈券石
    ctx.beginPath(); ctx.arc(P.x, spring, hw + 26, Math.PI, 0); ctx.lineTo(P.x + hw, spring); ctx.arc(P.x, spring, hw, 0, Math.PI, true); ctx.closePath();
    ctx.fillStyle = L.wallDark; ctx.fill(); ctx.strokeStyle = L.wallLine; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath();
    for (let i = 1; i < 13; i++) { const a = Math.PI + Math.PI * i / 13; ctx.moveTo(P.x + Math.cos(a) * hw, spring + Math.sin(a) * hw); ctx.lineTo(P.x + Math.cos(a) * (hw + 26), spring + Math.sin(a) * (hw + 26)); }
    ctx.stroke();
    // 门洞里：两扇门（开了几成看 Stage.gateOpen），门上一排排门钉
    ctx.save();
    ctx.beginPath(); ctx.moveTo(P.x - hw, G); ctx.lineTo(P.x - hw, spring); ctx.arc(P.x, spring, hw, Math.PI, 0); ctx.lineTo(P.x + hw, G); ctx.closePath();
    ctx.clip();
    ctx.fillStyle = Stage.rgba('ink', 0.82); ctx.fillRect(P.x - hw, top, hw * 2, G - top);
    const leaf = hw * (1 - 0.82 * U.ease(Stage.gateOpen));
    const dk = Math.pow(Stage.L.puppet, 2.6);                         // 门的颜色跟着光走：夜里暗下去
    for (const side of [-1, 1]) {
      const xa = side < 0 ? P.x - hw : P.x + hw - leaf;
      ctx.fillStyle = 'rgba(' + (122 * dk | 0) + ',' + (62 * dk | 0) + ',' + (34 * dk | 0) + ',0.95)'; ctx.fillRect(xa, top, leaf, G - top);
      ctx.strokeStyle = L.ink; ctx.lineWidth = 2; ctx.strokeRect(xa, top, leaf, G - top);
      ctx.fillStyle = 'rgba(' + (214 * dk | 0) + ',' + (170 * dk | 0) + ',' + (90 * dk | 0) + ',0.85)';
      for (let y = top + 70; y < G - 20; y += 44) for (let x = xa + 16; x < xa + leaf - 8; x += 28) { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  },
  // 冰：从城头往下长（每段墙一块，Stage.ice[i] 是长到几成）
  iceOnWall(ctx, L, now) {
    const T = Stage.TOP + 14, G = Stage.GROUND;
    Stage.P.segs.forEach((s, i) => {
      const k = U.clamp(Stage.ice[i] || 0, 0, 1);
      if (k <= 0.005) return;
      const len = (G - T) * k;
      const g = ctx.createLinearGradient(0, T, 0, T + len);
      g.addColorStop(0, 'rgba(226,240,250,0.82)'); g.addColorStop(1, 'rgba(196,222,240,0.55)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(s.x0, T); ctx.lineTo(s.x1, T);
      const n = Math.max(4, Math.round((s.x1 - s.x0) / 26));
      for (let j = n; j >= 0; j--) {                        // 下沿一串冰溜子，长短不一
        const x = U.lerp(s.x0, s.x1, j / n), d = ((j * 37) % 11) / 11;
        ctx.lineTo(x, T + len * (0.86 + 0.14 * d) + (j % 2 ? 18 : 0) * k);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let j = 0; j < 5; j++) { const x = U.lerp(s.x0 + 20, s.x1 - 20, j / 4); ctx.moveTo(x, T + 10); ctx.lineTo(x + 8, T + len * 0.7); }
      ctx.stroke();
    });
  },
  merlons(ctx, L) {
    const T = Stage.TOP, h = 0.42 * Stage.H, w = 52, gap = 34;
    ctx.strokeStyle = L.wallLine; ctx.lineWidth = 2.5;
    let i = 0;
    for (let x = 830; x < Stage.WORLD + 60; x += w + gap, i++) {
      const broken = (i * 7) % 13 === 5, hh = broken ? h * 0.72 : h + ((i * 5) % 3) * 2;   // 有一两个残缺的，不是一排一模一样
      const front = Math.abs(x + w / 2 - Stage.P.front.x) < 44;                                // 罗通站的那个垛口，高一点
      const H2 = front ? hh + 14 : hh;
      ctx.fillStyle = L.wall;
      ctx.beginPath(); ctx.rect(x, T - H2, w, H2); ctx.fill(); ctx.stroke();
      if (!broken) { ctx.fillStyle = Stage.rgba('glow', 0.75); ctx.fillRect(x + w / 2 - 5, T - H2 * 0.62, 10, 22); }   // 射孔（镂空透光）
    }
  },
  well(ctx, L) {
    const { x, y } = Stage.P.well;
    ctx.strokeStyle = L.wallLine; ctx.lineWidth = 2.5;
    ctx.fillStyle = L.wallDark;
    ctx.beginPath(); ctx.rect(x - 64, y - 62, 128, 62); ctx.fill(); ctx.stroke();             // 井台
    ctx.fillStyle = Stage.rgba('glow', 0.5);
    for (let i = 0; i < 4; i++) ctx.fillRect(x - 50 + i * 30, y - 44, 14, 8);
    ctx.strokeStyle = 'rgba(110,72,40,0.95)'; ctx.lineWidth = 8;                             // 辘轳架
    ctx.beginPath(); ctx.moveTo(x - 54, y - 62); ctx.lineTo(x - 50, y - 170); ctx.moveTo(x + 54, y - 62); ctx.lineTo(x + 50, y - 170); ctx.stroke();
    ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x - 58, y - 160); ctx.lineTo(x + 58, y - 160); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 58, y - 160); ctx.lineTo(x + 84, y - 140); ctx.lineTo(x + 96, y - 150); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.strokeStyle = L.ink; ctx.beginPath(); ctx.moveTo(x, y - 156); ctx.lineTo(x, y - 70); ctx.stroke();
  },
  TORCH_X: [1010, 1240, 1430, 1660, 1930, 2150, 2390, 2600],
  torchesDraw(ctx, L, now) {
    const n = Stage.torches;
    if (n <= 0.01) return;
    const glow = this.glowSprite();
    this.TORCH_X.forEach((x, i) => {
      const k = U.clamp(n - i, 0, 1);
      if (k <= 0) return;
      const y = Stage.TOP - 150 - (i % 3) * 6, fl = 0.88 + 0.12 * Math.sin(now * 9 + i * 1.7);
      ctx.strokeStyle = 'rgba(90,56,30,0.95)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x, Stage.TOP - 40); ctx.lineTo(x, y + 14); ctx.stroke();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7 * k * fl;
      ctx.drawImage(glow, x - 110, y - 110, 220, 220); ctx.restore();
      ctx.fillStyle = Stage.rgba('fire', k);
      ctx.beginPath(); ctx.ellipse(x, y, 9, 18 * fl, 0, 0, Math.PI * 2); ctx.fill();
    });
  },
  hideRock(ctx, L) {
    const { x } = Stage.P.hide, G = Stage.GROUND;
    ctx.strokeStyle = Stage.mix('near', 'ink', 0.5, 0.95); ctx.lineCap = 'round';           // 一棵枯树（在山石后面）
    ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(x - 60, G - 80); ctx.quadraticCurveTo(x - 90, G - 330, x - 40, G - 520); ctx.stroke();
    ctx.lineWidth = 9; ctx.beginPath();
    ctx.moveTo(x - 76, G - 300); ctx.quadraticCurveTo(x - 160, G - 380, x - 210, G - 400);
    ctx.moveTo(x - 50, G - 460); ctx.quadraticCurveTo(x + 30, G - 540, x + 90, G - 560);
    ctx.moveTo(x - 66, G - 380); ctx.quadraticCurveTo(x - 20, G - 420, x + 40, G - 430);
    ctx.stroke();
    ctx.fillStyle = Stage.mix('near', 'ink', 0.18, 0.97);                                    // 山石：要高过一个人
    ctx.beginPath();
    ctx.moveTo(x - 200, G + 16); ctx.quadraticCurveTo(x - 210, G - 210, x - 120, G - 300); ctx.quadraticCurveTo(x - 40, G - 380, x + 60, G - 330);
    ctx.quadraticCurveTo(x + 170, G - 260, x + 190, G - 120); ctx.quadraticCurveTo(x + 200, G - 20, x + 180, G + 16); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = Stage.rgba('ink', 0.35); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 110, G - 250); ctx.quadraticCurveTo(x - 60, G - 170, x - 70, G - 60); ctx.moveTo(x + 40, G - 300); ctx.quadraticCurveTo(x + 100, G - 200, x + 90, G - 90); ctx.stroke();
    ctx.fillStyle = Stage.rgba('glow', 0.4);                                                 // 刻几处透光的小纹
    for (const [dx, dy] of [[-130, -200], [-20, -280], [110, -170], [60, -80]]) { ctx.beginPath(); ctx.ellipse(x + dx, G + dy, 9, 4, 0.5, 0, Math.PI * 2); ctx.fill(); }
  },

  // ---------------- 前景：离幕布远、靠近灯的大片影子。大、边缘虚、淡，只压边角 ----------------
  FG: [
    { kind: 'branch', x: -40, y: -20 }, { kind: 'jvma', x: 760, y: 1080 }, { kind: 'flag', x: 1990, y: 0 },
    { kind: 'jvma', x: 2280, y: 1080 }, { kind: 'corner', x: 2760, y: 1080 }, { kind: 'branch2', x: 2960, y: -30 },
  ],
  fgSprite(kind) {
    this._fg = this._fg || {};
    if (this._fg[kind]) return this._fg[kind];
    const c = document.createElement('canvas'); c.width = 640; c.height = 560;
    const o = c.getContext('2d');
    o.filter = 'blur(7px)';                       // 只在这里画一次（存成小图），每帧不再模糊
    o.fillStyle = '#000'; o.strokeStyle = '#000'; o.lineCap = 'round'; o.lineJoin = 'round';
    o.translate(40, 40);
    if (kind === 'branch' || kind === 'branch2') {
      o.lineWidth = 30; o.beginPath(); o.moveTo(0, 0); o.quadraticCurveTo(200, 70, 400, 120); o.stroke();
      o.lineWidth = 14; o.beginPath(); o.moveTo(160, 52); o.quadraticCurveTo(220, 160, 210, 260); o.moveTo(300, 92); o.quadraticCurveTo(400, 60, 520, 70); o.moveTo(380, 116); o.quadraticCurveTo(420, 200, 470, 250); o.stroke();
      o.lineWidth = 6; o.beginPath(); o.moveTo(210, 200); o.lineTo(260, 250); o.moveTo(470, 66); o.lineTo(540, 20); o.stroke();
    } else if (kind === 'jvma') {                 // 拒马
      o.lineWidth = 22;
      o.beginPath(); o.moveTo(0, 470); o.lineTo(520, 400); o.stroke();
      o.lineWidth = 16; o.beginPath();
      for (let i = 0; i < 4; i++) { const x = 60 + i * 130; o.moveTo(x - 80, 480); o.lineTo(x + 70, 250); o.moveTo(x + 80, 480); o.lineTo(x - 50, 260); }
      o.stroke();
    } else if (kind === 'flag') {                 // 一面旗：只从上边垂下来一角，不挡戏
      o.lineWidth = 12; o.beginPath(); o.moveTo(80, -40); o.lineTo(80, 250); o.stroke();
      o.beginPath(); o.moveTo(80, -10); o.quadraticCurveTo(210, -20, 300, 10); o.quadraticCurveTo(262, 80, 312, 150); o.quadraticCurveTo(200, 132, 80, 150); o.closePath(); o.fill();
    } else if (kind === 'corner') {               // 近处一角垛口
      o.fillRect(60, 220, 600, 400); o.fillRect(140, 120, 120, 140); o.fillRect(380, 120, 120, 140);
    }
    return (this._fg[kind] = c);
  },
  foreground(ctx, L, now) {
    ctx.globalAlpha = Stage.L.fgAlpha;
    for (const f of this.FG) {
      const img = this.fgSprite(f.kind);
      const sway = (f.kind === 'flag') ? Math.sin(now * 1.3) * 6 : (f.kind.startsWith('branch') ? Math.sin(now * 0.7) * 3 : 0);
      if (f.kind === 'jvma' || f.kind === 'corner') ctx.drawImage(img, f.x, f.y - 420, 640, 560);
      else if (f.kind === 'branch2') { ctx.save(); ctx.translate(f.x + 640, f.y + sway); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, 640, 560); ctx.restore(); }
      else ctx.drawImage(img, f.x, f.y + sway, 640, 560);
    }
    ctx.globalAlpha = 1;
  },

  // ---------------- 灯：四边暗下去（画一次存起来） ----------------
  vignette() {
    if (this._vig) return this._vig;
    const c = document.createElement('canvas'); c.width = 480; c.height = 270;
    const o = c.getContext('2d');
    const lx = Stage.LAMP.x / 4, ly = Stage.LAMP.y / 4;
    const g = o.createRadialGradient(lx, ly, 20, lx, ly, 380);
    g.addColorStop(0, 'rgba(20,10,6,0)'); g.addColorStop(0.45, 'rgba(20,10,6,0.12)'); g.addColorStop(1, 'rgba(20,10,6,1)');
    o.fillStyle = g; o.fillRect(0, 0, 480, 270);
    return (this._vig = c);
  },
  spotMask() {
    if (this._spot) return this._spot;
    const c = document.createElement('canvas'); c.width = 480; c.height = 270;
    const o = c.getContext('2d');
    const g = o.createRadialGradient(240, 135, 18, 240, 135, 90);
    g.addColorStop(0, 'rgba(10,6,4,0)'); g.addColorStop(1, 'rgba(10,6,4,1)');
    o.fillStyle = g; o.fillRect(0, 0, 480, 270);
    return (this._spot = c);
  },
  glowSprite() {
    if (this._glow) return this._glow;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const o = c.getContext('2d');
    const g = o.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,190,90,0.9)'); g.addColorStop(0.4, 'rgba(240,130,50,0.35)'); g.addColorStop(1, 'rgba(240,120,40,0)');
    o.fillStyle = g; o.fillRect(0, 0, 128, 128);
    return (this._glow = c);
  },
};

// =============================================================
// 雪：三层都下，近的大而快，远的小而慢（Stage.snow 是多大）
// =============================================================
const Snow = {
  flakes: null,
  SPEC: { bg: { n: 70, r: [1.2, 2.2], v: [18, 32], a: 0.55 }, mid: { n: 46, r: [2.2, 3.6], v: [46, 74], a: 0.7 }, fg: { n: 14, r: [6, 10], v: [110, 160], a: 0.42 } },
  build() {
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    this.flakes = {};
    for (const l in this.SPEC) {
      const S = this.SPEC[l];
      this.flakes[l] = Array.from({ length: S.n }, () => ({ x: rnd() * 1920, y: rnd() * 1080, r: U.lerp(S.r[0], S.r[1], rnd()), v: U.lerp(S.v[0], S.v[1], rnd()), ph: rnd() * 6.28 }));
    }
  },
  update(dt) {
    if (!this.flakes) return;
    for (const l in this.flakes) for (const f of this.flakes[l]) {
      f.y += f.v * dt; f.ph += dt;
      if (f.y > 1090) f.y = -10;
    }
  },
  draw(ctx, l) {
    if (!this.flakes || Stage.snow <= 0.01) return;
    const S = this.SPEC[l], list = this.flakes[l], off = Stage.cam.x * Stage.PAR[l];
    const count = Math.round(list.length * Stage.snow);
    const X = f => ((f.x - off + Math.sin(f.ph * 0.8) * 14) % 1920 + 1920) % 1920;
    ctx.fillStyle = Stage.rgba('glow', S.a);
    ctx.beginPath();
    for (let i = 0; i < count; i++) { const f = list[i], x = X(f); ctx.moveTo(x + f.r, f.y); ctx.arc(x, f.y, f.r, 0, Math.PI * 2); }
    ctx.fill();
    if (l === 'fg') {                                       // 近处的大雪片：再叠一圈更大更淡的，当虚边
      ctx.fillStyle = Stage.rgba('glow', 0.12);
      ctx.beginPath();
      for (let i = 0; i < count; i++) { const f = list[i], x = X(f); ctx.moveTo(x + f.r * 2, f.y); ctx.arc(x, f.y, f.r * 2, 0, Math.PI * 2); }
      ctx.fill();
    }
  },
};
