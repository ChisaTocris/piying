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
    // 背景层坐标。路在左边的关沟里：从敌营山冈下面的山口（约 y 390）之字形下到山脚（约 y 850），全程在 x 450 到 700
    // （叩关停镜时正好落在中景山石和城墙左端之间）；s = 远处小人缩到多大。最后一点就是背景的山石 farHide（12-19 Q3 照三层总方案挪的）
    road: [{ x: 640, y: 392, s: 0.14 }, { x: 540, y: 440, s: 0.16 }, { x: 660, y: 505, s: 0.19 }, { x: 530, y: 585, s: 0.23 },
      { x: 650, y: 672, s: 0.27 }, { x: 540, y: 765, s: 0.32 }, { x: 470, y: 850, s: 0.36 }],
    farHide: { x: 470, y: 850 },
    // 敌营山冈（三层总方案第五节第 9 条，12-19 Q2 挪过）：营火 4 堆，都在 x 1000 以左，高低错开、不等距；
    // r = 这一堆多大（0.5~1，光 0.25H 到 0.5H）。罗通亮相那一刻（镜头 x≈310）营火都不在他身后。
    // 立马的一骑：站在山冈左头外面的近山脊上，罗通亮相时朝左正对着它。x 一定要小于 320：背景只走 0.3，
    // 镜头往右挪到头（780）时，x 520 的一骑正好叠在城头最左的罗通身后（总方案写的 520 试过会叠），x 290 怎么挪都在他左边
    camp: [{ x: 578, y: 318, r: 0.7 }, { x: 900, y: 266, r: 1 }, { x: 470, y: 330, r: 0.55 }, { x: 958, y: 292, r: 0.5 }],
    farRider: { x: 290, y: 350, s: 0.26 },
  },

  // ---------------- 色卡：一档一行。数是 [红, 绿, 蓝]，单个的数是 0~1 ----------------
  // 照 docs/三层总方案.md 第二节换的（12-19 Q3）：背景只用最浅的几档、彼此只差一点；最深的墨线只在中景；前景深，但是虚、淡。
  // 黄昏天是杏色、远山灰赭，红袍才跳得出来；夜里靛青作底、人身后的远山亮（月下的雪山），火是唯一的暖色，冰最亮。
  // lamp × lampA = 一盏灯照在幕上的那团亮（SET.lampPool 画）；edge = 四边暗角多深。glow、ink、fire、puppet 没动
  PALETTE: {
    day: {
      silk: [238, 224, 192], sky: [226, 212, 178], sky2: [242, 231, 204], far: [208, 197, 172], near: [186, 170, 140],
      wall: [226, 204, 160], wallDark: [190, 158, 112], wallLine: [112, 76, 44], ground: [212, 192, 152],
      ink: [44, 24, 12], glow: [255, 247, 224], fire: [236, 140, 54], fgInk: [70, 46, 28], fgAlpha: 0.30, puppet: 1, edge: 0.42,
      lamp: [255, 244, 214], lampA: 0.55,
    },
    dusk: {
      silk: [232, 198, 154], sky: [212, 158, 122], sky2: [242, 208, 162], far: [196, 156, 134], near: [170, 130, 106],
      wall: [218, 178, 130], wallDark: [178, 132, 90], wallLine: [100, 60, 34], ground: [198, 160, 116],
      ink: [40, 18, 10], glow: [255, 228, 184], fire: [248, 150, 56], fgInk: [64, 34, 22], fgAlpha: 0.34, puppet: 0.92, edge: 0.52,
      lamp: [255, 216, 150], lampA: 0.60,
    },
    // 夜里（12-19 Q3 第二版，照审美文件“磁青底上的泥金泥银”）：天、远山、城墙、地面压到磁青，四边更暗；
    // 灯晕改成泥金泥银、加亮，照在城头的人身后（影人是正片叠底贴上去的，身后亮人才看得清颜色）；红袍、冰、火把靠它亮出来
    night: {
      silk: [36, 46, 84], sky: [16, 24, 56], sky2: [64, 78, 124], far: [84, 98, 140], near: [44, 54, 94],
      wall: [76, 88, 130], wallDark: [52, 62, 100], wallLine: [20, 26, 50], ground: [42, 52, 90],
      ink: [16, 12, 16], glow: [232, 222, 194], fire: [255, 168, 64], fgInk: [10, 14, 34], fgAlpha: 0.42, puppet: 0.78, edge: 0.86,
      lamp: [212, 218, 232], lampA: 0.62,
    },
    dawn: {
      silk: [222, 212, 202], sky: [176, 176, 192], sky2: [240, 220, 200], far: [178, 174, 182], near: [152, 146, 152],
      wall: [206, 188, 166], wallDark: [166, 148, 130], wallLine: [92, 76, 62], ground: [188, 172, 154],
      ink: [38, 24, 20], glow: [255, 242, 222], fire: [240, 150, 70], fgInk: [58, 46, 42], fgAlpha: 0.30, puppet: 0.96, edge: 0.46,
      lamp: [255, 238, 216], lampA: 0.50,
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
    this.cam.bias = 0;                 // 镜头偏移归 0（哪一段要偏，自己在 start() 里设）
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
    // 镜头：跟着一个影人（或看着某个 x），慢慢靠过去。cam.bias = 跟人时再往左（负）或往右挪多少（叩关 -200：左边留给关外）
    const c = this.cam;
    let want = c.x;
    if (c.look !== null && c.look !== undefined) want = c.look - this.W / 2;
    else if (c.follow) want = c.follow.x - this.W / 2 + (c.follow.facing || 1) * 60 + (c.bias || 0);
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
    if (this.rise.bg < 1) SET.lampPool(ctx, this.LAMP.x, this.LAMP.y);   // 开头背景还没立起来：幕布一亮先看见灯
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
    SET.drawFrame(ctx);   // 戏台边框在最上层（UI 在 Flow 里画，盖在框上）
    // 亮相：别处压暗。夜里幕本来就暗，照白天那样压看不出来：夜里压得更深，亮的那一圈也收紧（12-19 Q2）
    if (this.spotting && this.spotting.actor) {
      const s = this.spotting, a = s.actor;
      const k = Math.min(1, s.t / 0.45, (s.dur - s.t) / 0.5);
      const cx = this.screenX(a.layer, a.x), cy = a.y - this.H * 0.55 * (a.scale || 1);
      const nk = U.clamp((0.96 - this.L.puppet) / 0.18, 0, 1);       // 夜里 1，白天、天亮 0（看色卡里影人整体多亮）
      ctx.save();
      ctx.globalAlpha = U.lerp(0.7, 0.9, nk) * U.ease(k);
      ctx.drawImage(SET.spotMask(nk > 0.5), cx - this.W, cy - this.HGT, this.W * 2, this.HGT * 2);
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
    this.rodsUp = opt.rodsUp;                        // 签子方向：不写就按站在哪层自动定（城头从上牵、地面从下牵）；true / false 强制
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
      Puppet.draw(ctx, this.inst, this.x, this.y + bob, this.facing, { scale: this.scale, alpha: this.alpha, rodShow: this.rodShow, rodsUp: this.rodsUp });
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
    add('bg', -55, (ctx, now, L) => this.lampPool(ctx, Stage.layerX('bg', Stage.LAMP.x), Stage.LAMP.y - (1 - U.easeOut(Stage.rise.bg)) * 160));   // 灯晕：不跟镜头走，开头背景立起来时也不跟着动
    add('bg', -50, (ctx, now, L) => this.camp(ctx, L, now));
    add('bg', 50, (ctx, now, L) => this.farRock(ctx, L));          // 远处小人藏进去的山石（在小人前面）
    // ---- 中景 ----
    add('mid', -20, (ctx, now, L) => this.ground(ctx, L));
    add('mid', -1, (ctx, now, L) => this.clampMountains(ctx, L));   // 两山夹关：城墙两头接上山（整包任务 二-5）
    add('mid', 0, (ctx, now, L) => this.wall(ctx, L));
    add('mid', 1, (ctx, now, L) => this.towerAndFlags(ctx, L, now));   // 城楼、两块匾、无字旗（整包任务 二-3、二-4）
    add('mid', 2, (ctx, now, L) => this.iceOnWall(ctx, L, now));
    add('mid', 4, (ctx, now, L) => this.merlons(ctx, L));          // 垛口在城头上的人后面，不挡人
    add('mid', 15, (ctx, now, L) => this.waterStation(ctx, L));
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
  // 两重远山的山脊（背景层坐标）。画的时候点和点之间用二次曲线连（点是控制点，真的山脊比山头的点略低）。
  // 远山：右半是长城爬的那道山脊（ridgeWall 照这条线现算高低），x 1045 上下是一道山坳；左边是敌营那道山冈（mountains 里另画，只到 x 1000）。
  // 近山：左边开一道关沟，山口在 x 620、y 393 上下，路从这里之字形下到山脚；下沿画到 y 1000，和中景的地接上，不露天色（12-19 Q3）
  MOUNT: {
    far: [[-100, 1000], [-40, 420], [120, 330], [260, 380], [420, 300], [560, 290], [700, 262], [880, 250], [1000, 272], [1060, 306],
      [1220, 196], [1400, 250], [1560, 176], [1760, 236], [1960, 168], [2200, 240], [2300, 1000]],
    near: [[-100, 1000], [-90, 560], [0, 470], [120, 400], [250, 352], [380, 336], [500, 372], [620, 400], [720, 372], [840, 318],
      [980, 344], [1120, 324], [1280, 372], [1440, 336], [1620, 388], [1800, 352], [1980, 398], [2180, 366], [2300, 384], [2300, 1000]],
  },
  // 两重远山：远的淡、细节少；近的深一点（背景只用最浅的几档，平涂，不描边、不镂空）
  mountains(ctx, L, which) {
    const far = which === 'far', pts = this.MOUNT[which];
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    ctx.closePath();
    ctx.fillStyle = far ? Stage.mix('far', 'sky2', 0.35, 0.9) : L.near;      // 近山不透：后面的山冈、远山的下沿不会透出来
    ctx.fill();
    if (!far) {                       // 近山上几道淡淡的皴（少、散，避开路）
      ctx.strokeStyle = Stage.rgba('ink', 0.1); ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath();
      for (const [x, y, l] of [[40, 520, 90], [262, 404, 70], [800, 372, 110], [1240, 400, 80], [1720, 400, 100]]) { ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l * 0.4, y + 30, x + l, y + 70); }
      ctx.stroke();
    } else {                          // 远处的山冈（敌营）：只到 x 1000，下半截藏在近山后面；夜里营火和立马的骑兵在这上面。山脊约 y 250~300
      const hg = ctx.createLinearGradient(0, 250, 0, 430);      // 山脚淡进远山里，没有硬边
      hg.addColorStop(0, Stage.mix('far', 'near', 0.5, 0.85)); hg.addColorStop(0.55, Stage.mix('far', 'near', 0.5, 0.7)); hg.addColorStop(1, Stage.mix('far', 'near', 0.5, 0));
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.moveTo(330, 430); ctx.quadraticCurveTo(430, 300, 600, 266);
      ctx.quadraticCurveTo(780, 244, 920, 256); ctx.quadraticCurveTo(974, 262, 1000, 302); ctx.lineTo(1004, 430); ctx.closePath(); ctx.fill();
    }
  },
  // 山脊上的长城线：从垛口后面（山坳里，x 1040）升起来，沿远山的脊往右爬，越远越细越淡（线 3 到 2 像素，墨 0.22 降到 0.08），
  // 到 x 2100 淡没；三座敌台在三个山头上，一座比一座小（0.1H、0.075H、0.05H），平涂。高低照 MOUNT.far 按画山的同一条曲线取样，只算一次
  ridgeWall(ctx, L) {
    const R = this._ridge || (this._ridge = (() => {
      const p = this.MOUNT.far, tab = [];
      let a = p[0];
      for (let i = 1; i < p.length - 1; i++) {
        const c = p[i], b = [(c[0] + p[i + 1][0]) / 2, (c[1] + p[i + 1][1]) / 2];
        for (let k = 0; k < 16; k++) { const t = k / 16, u = 1 - t; tab.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); }
        a = b;
      }
      const yAt = x => { for (let i = 1; i < tab.length; i++) if (tab[i][0] >= x) { const m = tab[i - 1], n = tab[i]; return U.lerp(m[1], n[1], (x - m[0]) / ((n[0] - m[0]) || 1)); } return tab[tab.length - 1][1]; };
      const line = [];
      for (let x = 1040; x <= 2100; x += 10) line.push([x, yAt(x) - 2]);
      const towers = [[1222, 0.1], [1560, 0.075], [1960, 0.05]].map(([cx, k]) => {
        let x = cx; for (let t = cx - 50; t <= cx + 50; t += 2) if (yAt(t) < yAt(x)) x = t;
        return [x, yAt(x) + 2, k * Stage.H];
      });
      return { line, towers };
    })());
    const g = ctx.createLinearGradient(1040, 0, 2100, 0);
    g.addColorStop(0, Stage.rgba('ink', 0)); g.addColorStop(0.04, Stage.rgba('ink', 0.22));
    g.addColorStop(0.8, Stage.rgba('ink', 0.08)); g.addColorStop(1, Stage.rgba('ink', 0));
    ctx.strokeStyle = g; ctx.fillStyle = g; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [a, b, w] of [[1040, 1420, 3], [1420, 1780, 2.5], [1780, 2100, 2]]) {
      ctx.lineWidth = w; ctx.beginPath();
      for (const [x, y] of R.line) if (x >= a && x <= b) { if (x === a) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
    }
    for (const [x, y, h] of R.towers) {
      const w = h * 0.9;
      ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w * 0.42, y - h); ctx.lineTo(x + w * 0.42, y - h); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
    }
  },
  // 关沟里的路：从山口（Stage.P.road 第一点）一段一段之字形下到山脚（最后一点，背景山石后面），越近越宽（宽 = 0.5H × 那一点的 s）。
  // 路面平涂，山口那一头淡进去；路上两道断续的车辙线。路面、车辙和中景的路（SET.ground）同一个颜色
  road(ctx, L) {
    const r = Stage.P.road, gr = Stage.L.ground, gl = Stage.L.glow;
    const rgb = [0, 1, 2].map(j => U.lerp(gr[j], gl[j], 0.22) | 0).join(',');
    const g = ctx.createLinearGradient(0, r[0].y - 14, 0, r[0].y + 36);
    g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(1, 'rgba(' + rgb + ',1)');
    ctx.globalAlpha *= 0.55;                            // 背景最淡：路面半透，压在近山上只亮一点
    ctx.beginPath();                                    // 每段一个梯形、每个拐角一个圆，同一个方向绕，一次填满（叠着的地方不会更亮）
    for (let i = 0; i < r.length - 1; i++) {
      const a = r[i], b = r[i + 1], wa = 0.25 * Stage.H * a.s, wb = 0.25 * Stage.H * b.s;
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      let q = [[a.x + nx * wa, a.y + ny * wa], [b.x + nx * wb, b.y + ny * wb], [b.x - nx * wb, b.y - ny * wb], [a.x - nx * wa, a.y - ny * wa]];
      let area = 0;
      for (let j = 0; j < 4; j++) { const p = q[j], n = q[(j + 1) % 4]; area += p[0] * n[1] - n[0] * p[1]; }
      if (area < 0) q = q.reverse();
      ctx.moveTo(q[0][0], q[0][1]); for (let j = 1; j < 4; j++) ctx.lineTo(q[j][0], q[j][1]); ctx.closePath();
    }
    for (const p of r.slice(0, -1)) { const w = 0.25 * Stage.H * p.s; ctx.moveTo(p.x + w, p.y); ctx.arc(p.x, p.y, w, 0, Math.PI * 2); }   // 最后一点在山石后面，不画圆头
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = Stage.mix('ground', 'wallDark', 0.6, 0.5); ctx.lineCap = 'butt';
    for (let i = 2; i < r.length - 1; i++) {            // 车辙：只画近处几段，远的看不清
      const a = r[i], b = r[i + 1], s = (a.s + b.s) / 2, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len, o = 0.11 * Stage.H * s;
      ctx.lineWidth = Math.max(1, 3.4 * s); ctx.setLineDash([120 * s, 50 * s, 40 * s, 70 * s]);
      ctx.beginPath();
      for (const k of [-1, 1]) { ctx.moveTo(a.x + nx * o * k, a.y + ny * o * k); ctx.lineTo(b.x + nx * o * k, b.y + ny * o * k); }
      ctx.stroke();
    }
    ctx.setLineDash([]);
  },
  // 营火：Stage.P.camp 每堆 {x, y, r}，r = 这一堆多大（光的直径 150r：0.25H 到 0.5H）；平涂，不描边。
  // Stage.campfire 从 0 涨到 1 时一堆接一堆亮起来（照数组的先后）
  camp(ctx, L, now) {
    const k = Stage.campfire;
    if (k <= 0.01) return;
    const glow = this.glowSprite(), n = Stage.P.camp.length;
    Stage.P.camp.forEach((p, i) => {
      const r = p.r || 0.8, ki = U.clamp(k * 1.6 - i * 0.6 / Math.max(1, n - 1), 0, 1);
      if (ki <= 0.01) return;
      const fl = 0.85 + 0.15 * Math.sin(now * (7 + i) + i * 2), d = 150 * r;
      ctx.save();
      ctx.globalAlpha = ki * 0.8 * fl;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(glow, p.x - d / 2, p.y - d / 2, d, d);
      ctx.restore();
      ctx.fillStyle = Stage.rgba('fire', ki);
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 6 * r, 1.5 + 4 * r, (2 + 8 * r) * fl, 0, 0, Math.PI * 2); ctx.fill();
    });
  },
  // 背景里的山石：远处的小人走到路的最后一点（Stage.P.farHide）就藏进去。和中景的山石（SET.ROCKS）同一个样子，缩到 0.4；
  // 背景只平涂，不描边、不刻
  farRock(ctx, L) {
    const { x, y } = Stage.P.farHide, k = 0.4;
    ctx.fillStyle = Stage.mix('near', 'wallDark', 0.65);
    for (const rock of this.ROCKS) {
      ctx.beginPath();
      rock.pts.forEach(([px, py], i) => (i ? ctx.lineTo(x + px * k, y + 14 + py * k) : ctx.moveTo(x + px * k, y + 14 + py * k)));
      ctx.closePath(); ctx.fill();
    }
  },

  // ---------------- 中景 ----------------
  // 地：平涂；路从山石后面接着出来、到关门前，只比地亮一点，路上两道断续的车辙线，和背景的路同一个颜色（SET.road）
  ground(ctx, L) {
    const G = Stage.GROUND;
    ctx.fillStyle = L.ground;
    ctx.fillRect(-60, G - 10, Stage.WORLD + 120, 1080 - G + 20);
    ctx.fillStyle = Stage.mix('ground', 'glow', 0.22);       // 左头藏在山石脚下（山石最右到 x 520），往右宽出来，到关门前收窄
    ctx.beginPath(); ctx.moveTo(330, G - 6); ctx.quadraticCurveTo(820, G - 10, 1380, G - 2); ctx.lineTo(1630, G - 2);
    ctx.quadraticCurveTo(1000, G + 76, 440, G + 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = Stage.mix('ground', 'wallDark', 0.6, 0.45); ctx.lineWidth = 2; ctx.lineCap = 'butt';
    ctx.setLineDash([90, 40, 36, 60]);
    ctx.beginPath(); ctx.moveTo(470, G + 4); ctx.quadraticCurveTo(940, G + 16, 1420, G + 4); ctx.stroke();
    ctx.lineDashOffset = 50;
    ctx.beginPath(); ctx.moveTo(480, G + 14); ctx.quadraticCurveTo(960, G + 40, 1480, G + 12); ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
    ctx.strokeStyle = Stage.rgba('ink', 0.1); ctx.lineWidth = 2;         // 地上几道短的皴（少、散）
    ctx.beginPath();
    for (const [x, y, l] of [[660, 1040, 70], [1900, 1000, 70], [2340, 1044, 50]]) { ctx.moveTo(x, y); ctx.lineTo(x + l, y + 3); }
    ctx.stroke();
  },
  // ---- 城墙、券门（皮影景片的样子；Q1 12-19 照《三层总方案》第五节第 2 条改）----
  // 景片是一张染了色、半透明的皮子：墙面平涂皮子本色（wall），不满铺砖格；只在四处刻十来块砖（左端、券门右边、墙根、右头），
  // 刻透的缝透灯光（glow），一段一段、不连成网，往外散开。关下站人的地方（x 1000~1350）和三段泼水的墙面中间不刻。
  // 城头一道压顶、墙根一道条石、券脸一圈券石用阴面的色（wallDark）；描边用 wallLine。颜色全从色卡取，换光跟着变。
  // 形状和刻缝的位置开始时算一次，存成 Path2D（放在 _brick 里，forget() 会一起清掉），每帧只是按这一刻的色填、描。
  brick() {
    if (this._brick) return this._brick;
    const S = Stage, T = S.TOP, G = S.GROUND, H = S.H, X1 = S.WORLD + 60, P = S.P.gate;
    const hw = 0.475 * H, top = G - 1.3 * H, spring = top + hw, R2 = hw + 28;      // 券门净宽约 0.95H、净高 1.3H（不变）；券脸宽 28
    const XT = 820, XB = 804, PT = G - 40;                                        // 墙的左头上 820、下 804（下宽上窄）；条石顶
    const leftAt = y => XT + (XB - XT) * (y - T) / (G - T);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const seg = (pa, x0, y0, x1, y1) => { pa.moveTo(x0, y0); pa.lineTo(x1, y1); };
    const A = { hw, top, spring, R2, PT };
    // 墙面（留出券门）、门洞
    const face = A.face = new Path2D();
    face.moveTo(XT, T); face.lineTo(X1, T); face.lineTo(X1, G); face.lineTo(P.x + hw, G); face.lineTo(P.x + hw, spring);
    face.arc(P.x, spring, hw, 0, Math.PI, true); face.lineTo(P.x - hw, G); face.lineTo(XB, G); face.closePath();
    const hole = A.hole = new Path2D();
    hole.moveTo(P.x - hw, G); hole.lineTo(P.x - hw, spring); hole.arc(P.x, spring, hw, Math.PI, 0); hole.lineTo(P.x + hw, G); hole.closePath();
    // 城头的压顶、墙根的条石
    A.cope = new Path2D(); A.cope.rect(XT - 8, T - 2, X1 - XT + 8, 18);
    const plinth = A.plinth = new Path2D();
    plinth.moveTo(leftAt(PT), PT); plinth.lineTo(P.x - hw, PT); plinth.lineTo(P.x - hw, G); plinth.lineTo(XB, G); plinth.closePath();
    plinth.rect(P.x + hw, PT, X1 - P.x - hw, G - PT);
    // 券脸：一圈 15 块券石，当中一块券心石高出一点；门洞两边各一条门垛石
    const ring = A.ring = new Path2D(), N = 15, ka = Math.PI / N;
    const at = (a, r) => [P.x + Math.cos(a) * r, spring + Math.sin(a) * r];
    ring.arc(P.x, spring, R2, Math.PI, 0); ring.lineTo(P.x + hw, spring); ring.arc(P.x, spring, hw, 0, Math.PI, true); ring.closePath();
    const k0 = 1.5 * Math.PI - ka / 2, k1 = 1.5 * Math.PI + ka / 2;
    let q = at(k0, hw); ring.moveTo(q[0], q[1]); q = at(k0 - 0.015, R2 + 9); ring.lineTo(q[0], q[1]);
    q = at(k1 + 0.015, R2 + 9); ring.lineTo(q[0], q[1]); q = at(k1, hw); ring.lineTo(q[0], q[1]); ring.closePath();
    ring.rect(P.x - hw - 16, spring, 16, PT - spring); ring.rect(P.x + hw, spring, 16, PT - spring);
    // 刻透的缝（cuts，透灯光）和墨线（lines）
    const cuts = A.cuts = new Path2D(), lines = A.lines = new Path2D();
    const CH = 26, C0 = T + 22;                                                   // 一层砖高 26
    const avoid = (x, y) => (x > 990 && x < 1360)                                  // 关下站人的地方
      || S.P.segs.some(s => Math.abs(x - (s.x0 + s.x1) / 2) < (s.x1 - s.x0) * 0.3)   // 泼水的墙面中间
      || (Math.abs(x - P.x) < R2 + 24 && y > top - 50);                            // 券门和券脸
    // 整齐的条砖（整包任务 二-2）：横缝一道道到底，竖缝错开半块；缝是墨线，只有零星几处刻透（透一点光）
    for (let k = 0; C0 + (k + 1) * CH <= PT; k++) {
      const by = C0 + k * CH;
      const rowX0 = leftAt(by) + 8, rowX1 = X1 - 8;
      const spans = by > top - 60 ? [[rowX0, P.x - R2 - 30], [P.x + R2 + 30, rowX1]] : [[rowX0, rowX1]];
      for (const [sx0, sx1] of spans) {
        if (sx1 <= sx0 + 20) continue;
        seg(lines, sx0, by, sx1, by);
        for (let jx = rowX0 + (k % 2 ? 46 : 92); jx < sx1 - 4; jx += 92) {
          if (jx < sx0 + 4) continue;
          seg(lines, jx, by, jx, by + CH);
          if (rnd() < 0.10) seg(cuts, jx, by + 4, jx, by + CH - 4);
        }
        for (let xx = sx0 + 30 + rnd() * 60; xx < sx1 - 30; xx += 150 + rnd() * 140) seg(cuts, xx, by, xx + 18 + rnd() * 16, by);
      }
    }
    // 压顶当中一道刻槽，断断续续；压顶下沿隔一阵刻一个小口（刀口）
    for (let x = XT + 4; x < X1 - 6;) { const l = 70 + rnd() * 170; seg(cuts, x, T + 7, Math.min(X1, x + l), T + 7); x += l + 7 + rnd() * 9; }
    for (let x = XT + 30 + rnd() * 60; x < X1 - 20; x += 110 + rnd() * 160) { seg(cuts, x, T + 16, x + 3, T + 20.5); seg(cuts, x + 3, T + 20.5, x + 6, T + 16); }
    // 左头里面一道刻槽（顺着斜边），断成几截
    for (let y = T + 34; y < PT - 20;) { const l = 60 + rnd() * 90, y1 = Math.min(PT - 16, y + l); seg(cuts, leftAt(y) + 10, y, leftAt(y1) + 10, y1); y = y1 + 10 + rnd() * 8; }
    // 条石：长短不一的几道竖缝，缝里透光
    for (let x = leftAt(PT) + 90 + rnd() * 80; x < X1; x += 120 + rnd() * 110) {
      if (Math.abs(x - P.x) < hw + 30) continue;
      seg(cuts, x, PT + 6, x - 1.5, G - 6);
    }
    seg(lines, leftAt(PT), PT, P.x - hw - 16, PT); seg(lines, P.x + hw + 16, PT, X1, PT);
    // 券石的缝：一道道往外放射，两头不碰边；券心石上刻一道
    for (let i = 1; i < N; i++) { const a = Math.PI + ka * i, p0 = at(a, hw + 5), p1 = at(a, R2 - 4); seg(cuts, p0[0], p0[1], p1[0], p1[1]); }
    q = at(1.5 * Math.PI, hw + 10); const q2 = at(1.5 * Math.PI, R2 + 2); seg(cuts, q[0], q[1], q2[0], q2[1]);
    // 门垛石：两三道横缝，高低不一
    for (const [sx, ys] of [[P.x - hw - 16, [744, 812, 868]], [P.x + hw, [770, 846]]]) for (const y of ys) seg(cuts, sx + 3, y, sx + 13, y);
    return (this._brick = A);
  },
  // 刻透的地方透多少光：白天最亮，夜里暗一点（灯还在幕后，只是整台压暗了）
  cutAlpha() { return 0.38 + 0.37 * U.clamp((Stage.L.puppet - 0.78) / 0.22, 0, 1); },
  wall(ctx, L) {
    const A = this.brick(), S = Stage, G = S.GROUND, P = S.P.gate, hw = A.hw, top = A.top, cut = this.cutAlpha();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // 皮子：墙面平涂本色，半透明（后面的山透一点）；墙根暗一点
    ctx.fillStyle = S.rgba('wall', 0.92); ctx.fill(A.face);
    const sh = ctx.createLinearGradient(0, S.TOP + 200, 0, G);
    sh.addColorStop(0, S.rgba('wallDark', 0)); sh.addColorStop(1, S.rgba('wallDark', 0.32));
    ctx.fillStyle = sh; ctx.fill(A.face);
    // 压顶、条石、券脸：阴面的色
    ctx.fillStyle = S.rgba('wallDark', 0.92); ctx.fill(A.cope); ctx.fill(A.plinth); ctx.fill(A.ring);
    // 刻透的缝：透灯光
    ctx.strokeStyle = S.rgba('glow', cut); ctx.lineWidth = 2.2; ctx.stroke(A.cuts);
    // 墨线：描边 2.8，细线 1.6
    ctx.strokeStyle = L.wallLine;
    ctx.lineWidth = 1.6; ctx.stroke(A.lines); ctx.stroke(A.cope); ctx.stroke(A.ring);
    ctx.lineWidth = 2.8; ctx.stroke(A.face);
    // 门洞里：两扇门（开了几成看 Stage.gateOpen；门往里开，看着变窄）。开着时看得见门洞深处，尽头那一头透亮
    ctx.save();
    ctx.clip(A.hole);
    const leaf = hw * (1 - 0.82 * U.ease(S.gateOpen));
    if (leaf < hw - 0.5) {
      ctx.fillStyle = S.rgba('ink', 0.86); ctx.fill(A.hole);
      const k = 0.6, vy = 660, fs = vy + k * (A.spring - vy), fb = vy + k * (G - vy), fh = k * hw;   // 尽头的券门：远小近大
      ctx.fillStyle = S.rgba('ground', 0.3);
      ctx.beginPath(); ctx.moveTo(P.x - hw, G); ctx.lineTo(P.x - fh, fb); ctx.lineTo(P.x + fh, fb); ctx.lineTo(P.x + hw, G); ctx.closePath(); ctx.fill();
      ctx.fillStyle = S.mix('silk', 'glow', 0.4, 0.55);
      ctx.beginPath(); ctx.moveTo(P.x - fh, fb); ctx.lineTo(P.x - fh, fs); ctx.arc(P.x, fs, fh, Math.PI, 0); ctx.lineTo(P.x + fh, fb); ctx.closePath(); ctx.fill();
    }
    // 门扇：颜色从色卡取（阴面的色压深一点，像木头）；门板的缝刻透、淡；门钉每扇三列，刻透的小孔；当中一对门环
    const wood = S.mix('wallDark', 'ink', 0.42, 0.95);
    for (const side of [-1, 1]) {
      const xa = side < 0 ? P.x - hw : P.x + hw - leaf;
      ctx.fillStyle = wood; ctx.fillRect(xa, top, leaf, G - top);
      ctx.strokeStyle = S.rgba('glow', cut * 0.45); ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (const f of [0.34, 0.67]) { const x = xa + leaf * f; ctx.moveTo(x, top + 8); ctx.lineTo(x, G - 8); }
      ctx.stroke();
      ctx.fillStyle = S.rgba('glow', cut);
      ctx.beginPath();
      for (const f of [0.2, 0.5, 0.8]) for (const y of [622, 692, 762, 832, 898]) { const x = xa + leaf * (side < 0 ? f : 1 - f); ctx.moveTo(x + 3.2, y); ctx.arc(x, y, 3.2, 0, Math.PI * 2); }
      ctx.fill();
      const rx = side < 0 ? xa + leaf - 12 : xa + 12;
      ctx.strokeStyle = L.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rx, 792, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = L.wallLine; ctx.lineWidth = 2.4; ctx.strokeRect(xa, top, leaf, G - top);
    }
    ctx.restore();
  },
  // 冰：从城头往下长（每段墙一块，Stage.ice[i] 是长到几成）。左右两边参差、各往外出 10 到 30；下沿冰溜子长短差到 3 倍；
  // 里面刻几条长裂、带短岔（暗的一道、旁边亮的一道）；上白下透（0.85 到 0.4），盖着还看得见墙。
  // 颜色从色卡取：glow 往 lamp 那边调（夜里偏青，是全场最亮的一块）。每段的样子（两边、冰溜子、裂纹）只算一次，每帧按长到几成截
  iceOnWall(ctx, L, now) {
    const T = Stage.TOP + 14, G = Stage.GROUND, full = G - T, DRIP = 66;
    const shapes = this._ice || (this._ice = Stage.P.segs.map((s, i) => {
      let seed = 41 + i * 977; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const side = () => { const out = []; for (let d = 0; d < full; d += 34 + rnd() * 40) out.push([d, 10 + rnd() * 20]); out.push([full, 10 + rnd() * 20]); return out; };
      const w = s.x1 - s.x0, n = Math.round(w / 22), drips = [], cracks = [];
      for (let j = 0; j <= n; j++) if (rnd() > 0.18) drips.push({ u: U.clamp((j + (rnd() - 0.5) * 0.6) / n, 0, 1), l: 22 + rnd() * 44, hw: 4 + rnd() * 5, dy: (rnd() - 0.5) * 24 });
      const nc = 3 + (i % 2);
      for (let c = 0; c < nc; c++) {
        let x = w * (0.1 + 0.8 * (c + 0.2 + rnd() * 0.6) / nc), d = 12 + rnd() * full * 0.45;
        const ang = (rnd() - 0.5) * 1.1, line = [[x, d]], steps = 3 + Math.floor(rnd() * 3);
        for (let q = 0; q < steps; q++) {
          const a = ang + (rnd() - 0.5) * 0.9, len = 36 + rnd() * 48;
          x += Math.sin(a) * len; d += Math.cos(a) * len;
          line.push([x, d]);
          if (rnd() < 0.6) { const b = a + (rnd() < 0.5 ? -1 : 1) * (0.7 + rnd() * 0.6), bl = 12 + rnd() * 22; cracks.push([[x, d], [x + Math.sin(b) * bl, d + Math.cos(b) * bl]]); }
        }
        cracks.push(line);
      }
      return { left: side(), right: side(), drips, cracks };
    }));
    const edgeAt = (side, d) => {
      for (let j = 1; j < side.length; j++) if (side[j][0] >= d) { const a = side[j - 1], b = side[j]; return U.lerp(a[1], b[1], (d - a[0]) / ((b[0] - a[0]) || 1)); }
      return side[side.length - 1][1];
    };
    Stage.P.segs.forEach((s, i) => {
      const k = U.clamp(Stage.ice[i] || 0, 0, 1);
      if (k <= 0.005 || !shapes[i]) return;
      const S = shapes[i], body = (full - DRIP) * k, by = T + body, w = s.x1 - s.x0;
      ctx.beginPath();
      ctx.moveTo(s.x0 - S.left[0][1], T);
      for (const [d, o] of S.left) if (d > 0 && d < body) ctx.lineTo(s.x0 - o, T + d);
      ctx.lineTo(s.x0 - edgeAt(S.left, body), by);
      const dk = 0.45 + 0.55 * k;                          // 冰溜子先长出来：刚泼上去下沿就挂着几根
      for (const dr of S.drips) {                          // 下沿的冰溜子
        const x = s.x0 + dr.u * w, yb = by + dr.dy * k;
        ctx.lineTo(x - dr.hw, yb); ctx.lineTo(x, yb + dr.l * dk); ctx.lineTo(x + dr.hw, yb);
      }
      ctx.lineTo(s.x1 + edgeAt(S.right, body), by);
      for (let j = S.right.length - 1; j >= 0; j--) { const [d, o] = S.right[j]; if (d > 0 && d < body) ctx.lineTo(s.x1 + o, T + d); }
      ctx.lineTo(s.x1 + S.right[0][1], T);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, T, 0, by + DRIP * k);
      g.addColorStop(0, Stage.mix('glow', 'lamp', 0.7, 0.85)); g.addColorStop(1, Stage.mix('glow', 'lamp', 0.7, 0.4));
      ctx.fillStyle = g; ctx.fill();
      ctx.lineJoin = 'round'; ctx.strokeStyle = Stage.mix('wallLine', 'lamp', 0.45, 0.35); ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); ctx.clip();                              // 冰裂纹只在冰里
      ctx.lineCap = 'round';
      const crack = dx => { ctx.beginPath(); for (const c of S.cracks) c.forEach(([px, d], j) => (j ? ctx.lineTo(s.x0 + px + dx, T + d) : ctx.moveTo(s.x0 + px + dx, T + d))); ctx.stroke(); };
      ctx.strokeStyle = Stage.mix('wallLine', 'wall', 0.3, 0.42); ctx.lineWidth = 1.8; crack(0);
      ctx.strokeStyle = Stage.rgba('glow', 0.75); ctx.lineWidth = 1; crack(1.6);
      ctx.restore();
    });
  },
  // ---- 两山夹关（整包任务 二-5）：左右两座山在中景接住城墙两头，样子和背景的山同色系（near 往 wallDark 调）
  clampMountains(ctx, L) {
    const G = Stage.GROUND, T = Stage.TOP;
    ctx.fillStyle = Stage.mix('near', 'wallDark', 0.45, 0.96);
    ctx.strokeStyle = L.wallLine; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();   // 左山：从关沟边升起来，接城墙左头（x 约 820）
    ctx.moveTo(270, G); ctx.lineTo(370, T - 215); ctx.lineTo(520, T - 175); ctx.lineTo(690, T - 95); ctx.lineTo(826, T); ctx.lineTo(826, G); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = Stage.mix('near', 'ink', 0.35, 0.35);   // 左山向阳面再暗一面，有棱角
    ctx.beginPath(); ctx.moveTo(430, G); ctx.lineTo(520, T - 175); ctx.lineTo(700, T - 95); ctx.lineTo(700, G); ctx.closePath(); ctx.fill();
    ctx.beginPath();   // 右山：接城墙右头
    ctx.moveTo(2380, G); ctx.lineTo(2510, T - 110); ctx.lineTo(2630, T - 185); ctx.lineTo(2764, T - 225); ctx.lineTo(2764, G); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = Stage.rgba('glow', this.cutAlpha() * 0.45); ctx.lineWidth = 1.8;   // 山上几道皴
    ctx.beginPath();
    ctx.moveTo(440, T - 170); ctx.lineTo(500, T - 95);
    ctx.moveTo(2560, T - 155); ctx.lineTo(2645, T - 85);
    ctx.stroke();
  },
  // ---- 城楼、两块匾、无字旗（整包任务 二-3、二-4；匾字是今天关城的样子，清单里标演绎；旗不写字）
  towerAndFlags(ctx, L, now) {
    const S = Stage, T = S.TOP, gx = S.P.gate.x;
    const wood = S.mix('wallDark', 'ink', 0.42, 0.95), dark = S.mix('wallDark', 'ink', 0.6, 0.97);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // 甲 12-19：匾不融入——颜色和字迹都要改，照实拍照片（灰白底、深色细框、黑色楷书，从右往左读，写“關”）。
    // 字是先用开源楷书字体（马善政楷书，SIL OFL 1.1）写成的透明图，放在 assets/parts/plaque/；图没取到时退回电脑上的字
    const IMG = Stage._plaqueImg || (Stage._plaqueImg = (() => {
      const m = {};
      for (const k of ['xiongguan']) { const im = new Image(); im.src = 'assets/parts/plaque/plaque_' + k + '.png'; m[k] = im; }
      return m;
    })());
    const Lw = (Stage.L && Array.isArray(Stage.L.wall)) ? Stage.L.wall : [226, 204, 160], Li = (Stage.L && Array.isArray(Stage.L.ink)) ? Stage.L.ink : [40, 24, 12];   // 这里的 L 是颜色字符串，取数要从 Stage.L
    const mixc = (u, v, k, al) => 'rgba(' + (U.lerp(u[0], v[0], k) | 0) + ',' + (U.lerp(u[1], v[1], k) | 0) + ',' + (U.lerp(u[2], v[2], k) | 0) + ',' + (al === undefined ? 1 : al) + ')';
    const plaque = (cx, cy, w, h, key, text, size) => {
      ctx.fillStyle = mixc(Lw, Li, 0.78); ctx.fillRect(cx - w / 2 - 7, cy - h / 2 - 7, w + 14, h + 14);      // 外框：深色木框
      const g = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);                                        // 匾面：灰白，跟着灯光一起变
      g.addColorStop(0, mixc(Lw, [238, 235, 226], 0.62)); g.addColorStop(1, mixc(Lw, [214, 210, 200], 0.55));
      ctx.fillStyle = g; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
      ctx.strokeStyle = mixc(Lw, Li, 0.7, 0.75); ctx.lineWidth = 1.6; ctx.strokeRect(cx - w / 2 + 5, cy - h / 2 + 5, w - 10, h - 10);   // 里面一道细线
      const im = IMG[key];
      if (im && im.complete && im.naturalWidth) {
        const sc = Math.min(w * 0.97 / im.naturalWidth, h * 1.06 / im.naturalHeight), dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
        ctx.save(); ctx.globalAlpha = 0.93; ctx.drawImage(im, cx - dw / 2, cy - dh / 2, dw, dh); ctx.restore();
      } else U.text(ctx, text, cx, cy + 2, size, mixc(Li, [10, 10, 10], 0.6), { bold: true });
    };
    // 甲 12-19 19:25：照实拍照片，券门上方没有匾，城楼上也没有“居庸关”匾；只有城楼二层檐下一块“天下第一雄關”（画在下面城楼那里）
    // 城楼：券门正上、城台在城头走道那一层；五根柱、两重檐歇山顶（今天的样子，借形制）
    const bx = gx - 230, bw = 460;
    ctx.fillStyle = dark; ctx.fillRect(bx, T - 118, bw, 118); ctx.strokeStyle = L.wallLine; ctx.lineWidth = 2.5; ctx.strokeRect(bx, T - 118, bw, 118);
    ctx.fillStyle = wood;
    for (let i = 0; i < 5; i++) ctx.fillRect(bx + 24 + i * ((bw - 48) / 4) - 7, T - 218, 14, 100);
    ctx.strokeStyle = L.wallLine; ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) ctx.strokeRect(bx + 24 + i * ((bw - 48) / 4) - 7, T - 218, 14, 100);
    const roof = (cx, y, w, hgt) => {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, y - 10);
      ctx.quadraticCurveTo(cx - w * 0.22, y - hgt, cx, y - hgt);
      ctx.quadraticCurveTo(cx + w * 0.22, y - hgt, cx + w / 2, y - 10);
      ctx.lineTo(cx + w / 2 - 24, y + 14); ctx.lineTo(cx - w / 2 + 24, y + 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - w / 2 + 34, y + 2); ctx.lineTo(cx + w / 2 - 34, y + 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - w * 0.2, y - hgt + 4); ctx.lineTo(cx + w * 0.2, y - hgt + 4); ctx.stroke();
    };
    roof(gx, T - 218, 500, 70);
    ctx.fillStyle = dark; ctx.fillRect(gx - 135, T - 298, 270, 42); ctx.strokeRect(gx - 135, T - 298, 270, 42);
    roof(gx, T - 298, 380, 66);
    plaque(gx, T - 336, 300, 46, 'xiongguan', '關雄一第下天', 28);   // 城楼二层檐下：天下第一雄關（照实拍照片的位置）
    // 城墙上插旗：三面燕尾旗，不写字，随风轻轻摆
    const flag = (fx, fy) => {
      ctx.strokeStyle = wood; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(fx, T + 8); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.fillStyle = '#c9a04c'; ctx.beginPath(); ctx.arc(fx, fy - 4, 6, 0, Math.PI * 2); ctx.fill();
      const sw = 4 * Math.sin(now * 1.7 + fx * 0.01);
      ctx.fillStyle = 'rgba(122,36,20,0.92)';
      ctx.beginPath();
      ctx.moveTo(fx, fy + 6);
      ctx.quadraticCurveTo(fx + 80, fy + 12 + sw, fx + 158, fy + 18 + sw);
      ctx.lineTo(fx + 134, fy + 48 + sw * 0.6);
      ctx.lineTo(fx + 158, fy + 78 + sw);
      ctx.quadraticCurveTo(fx + 80, fy + 84, fx, fy + 82);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = L.ink; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(233,207,150,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx + 4, fy + 14); ctx.lineTo(fx + 128, fy + 24 + sw); ctx.stroke();
    };
    flag(1010, T - 238); flag(2050, T - 238); flag(2440, T - 238);
    // 城楼前一道栏杆：城头上的人站在栏杆后（栏杆在人前面一点点，z 比人小，画在人后，这里只画台基沿）
    ctx.strokeStyle = L.wallLine; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx - 10, T - 118); ctx.lineTo(bx + bw + 10, T - 118); ctx.stroke();
  },
  // ---- 垛口（Q1 12-19 照《三层总方案》第五节第 3 条改）：宽 44~62、高 0.36~0.44H、间隔 28~44，各不相同；
  // 射孔三四个里刻一个，高低不一；隔一阵一个缺角、偶尔一个塌了半截的；不透明度 0.85，后面的山透一点。
  // 罗通站的那个（正对 Stage.P.front）高一点。画在城头上的人后面，不挡人。形状开始时算一次（存在 _brick 里）。
  merlonShapes() {
    const A = this.brick();
    if (A.merl) return A.merl;
    const T = Stage.TOP, H = Stage.H, X1 = Stage.WORLD + 60;
    // 等距、等高、等宽（整包任务 二-2）：宽 56、高 0.42H、间隔 30，每垛一个望孔
    const w = 56, gap = 30, mh = 0.42 * H;
    const body = new Path2D(), holes = new Path2D(), cuts = new Path2D();
    for (let x = 836; x + w <= X1 - 20; x += w + gap) {
      body.rect(x, T - mh, w, mh + 1);
      const cx = x + w / 2, cy = T - mh * 0.52, hw2 = 5, hh = 13;
      holes.moveTo(cx - hw2, cy + hh); holes.lineTo(cx - hw2, cy - hh + hw2); holes.arc(cx, cy - hh + hw2, hw2, Math.PI, 0); holes.lineTo(cx + hw2, cy + hh); holes.closePath();
      cuts.moveTo(x + 4, T - 14); cuts.lineTo(x + w - 4, T - 14);   // 下沿一道收边槽
    }
    return (A.merl = { body, holes, cuts });
  },
  merlons(ctx, L) {
    const M = this.merlonShapes(), cut = this.cutAlpha();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.fillStyle = Stage.rgba('wall', 0.85); ctx.fill(M.body);
    ctx.fillStyle = Stage.rgba('glow', cut); ctx.fill(M.holes);
    ctx.strokeStyle = Stage.rgba('glow', cut * 0.8); ctx.lineWidth = 1.8; ctx.stroke(M.cuts);
    ctx.strokeStyle = L.wallLine; ctx.lineWidth = 2.5; ctx.stroke(M.body);
  },
  // ---- 水缸和水桶（城头右端，汲水处；12-19 整包任务 一-1：城墙上不会有井，去掉井和辘轳，改一口水缸加一排水桶）
  waterStation(ctx, L) {
    const { x, y } = Stage.P.well, S = Stage, cut = this.cutAlpha();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // 石台：低低一道，缸和桶都搁在上面
    ctx.fillStyle = S.rgba('wallDark', 0.94); ctx.strokeStyle = L.wallLine; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - 190, y - 6); ctx.lineTo(x + 170, y - 6); ctx.lineTo(x + 164, y); ctx.lineTo(x - 184, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 水缸：大口、圆肚、窄底，缸沿一圈，缸里水面透光
    const vx = x + 66;
    ctx.fillStyle = S.rgba('wallDark', 0.96);
    ctx.beginPath();
    ctx.moveTo(vx - 78, y - 118);
    ctx.quadraticCurveTo(vx - 88, y - 52, vx - 58, y - 12);
    ctx.lineTo(vx + 58, y - 12);
    ctx.quadraticCurveTo(vx + 88, y - 52, vx + 78, y - 118);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = S.mix('wallDark', 'ink', 0.25, 0.95);
    ctx.beginPath(); ctx.ellipse(vx, y - 118, 84, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = S.mix('glow', 'ground', 0.45, 0.8);
    ctx.beginPath(); ctx.ellipse(vx, y - 119, 66, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = S.rgba('glow', cut * 0.7); ctx.lineWidth = 1.8; ctx.beginPath();
    ctx.moveTo(vx - 70, y - 96); ctx.lineTo(vx + 70, y - 96);
    ctx.moveTo(vx - 76, y - 66); ctx.lineTo(vx + 76, y - 66);
    ctx.moveTo(vx - 30, y - 40); ctx.lineTo(vx - 10, y - 40);
    ctx.stroke();
    // 一排水桶：缸左边三个立着的（提手在上），一个倒扣在右边
    const bucket = (bx, bw, bh, full) => {
      ctx.fillStyle = S.mix('wallDark', 'ink', 0.18, 0.95);
      ctx.beginPath(); ctx.moveTo(bx - bw / 2, y - bh); ctx.lineTo(bx + bw / 2, y - bh); ctx.lineTo(bx + bw * 0.38, y - 8); ctx.lineTo(bx - bw * 0.38, y - 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = L.wallLine; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx, y - bh, bw * 0.44, Math.PI, 0); ctx.stroke();
      if (full) { ctx.fillStyle = S.mix('glow', 'ground', 0.4, 0.75); ctx.beginPath(); ctx.ellipse(bx, y - bh + 2, bw * 0.4, 5, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = S.rgba('glow', cut * 0.6); ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.moveTo(bx - bw * 0.3, y - bh * 0.55); ctx.lineTo(bx + bw * 0.26, y - bh * 0.55); ctx.stroke();
    };
    bucket(x - 160, 48, 58, true); bucket(x - 102, 48, 58, false); bucket(x - 44, 44, 52, true);
    // 倒扣的桶：缸右边，口朝下搁着
    ctx.fillStyle = S.mix('wallDark', 'ink', 0.18, 0.95);
    ctx.beginPath(); ctx.moveTo(x + 168, y - 8); ctx.lineTo(x + 172, y - 44); ctx.lineTo(x + 216, y - 44); ctx.lineTo(x + 220, y - 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 170, y - 38); ctx.lineTo(x + 218, y - 38); ctx.stroke();
    // 水瓢靠在缸边：一根短柄加个小瓢头
    ctx.strokeStyle = S.mix('wallDark', 'ink', 0.3, 0.95); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(vx - 96, y - 8); ctx.lineTo(vx - 118, y - 74); ctx.stroke();
    ctx.fillStyle = S.rgba('glow', cut * 0.5);
    ctx.beginPath(); ctx.ellipse(vx - 120, y - 80, 13, 7, -0.5, 0, Math.PI * 2); ctx.fill();
  },
  TORCH_X: [1010, 1240, 1430, 1660, 1930, 2150, 2390, 2600],
  torchesDraw(ctx, L, now) {
    const n = Stage.torches;
    if (n <= 0.01) return;
    const glow = this.glowSprite();
    const wood = Stage.mix('wallDark', 'ink', 0.42, 0.95);
    this.TORCH_X.forEach((x, i) => {
      const k = U.clamp(n - i, 0, 1);
      if (k <= 0) return;
      const y = Stage.TOP - 150 - (i % 3) * 6, fl = 0.88 + 0.12 * Math.sin(now * 9 + i * 1.7);
      const sway = 3 * Math.sin(now * 2.1 + i * 1.3);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // 支杆：立杆加两根斜撑（撑在垛口边上）
      ctx.strokeStyle = wood; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x, Stage.TOP - 30); ctx.lineTo(x, y + 26); ctx.stroke();
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(x, y + 44); ctx.lineTo(x - 26, Stage.TOP - 26); ctx.moveTo(x + 26, Stage.TOP - 26); ctx.lineTo(x, y + 44); ctx.stroke();
      // 缠头：杆顶一截深色缠布，三道箍
      ctx.fillStyle = Stage.mix('wallDark', 'ink', 0.55, 0.97);
      ctx.fillRect(x - 8, y + 12, 16, 34);
      ctx.strokeStyle = 'rgba(233,207,150,0.55)'; ctx.lineWidth = 2;
      [20, 30, 40].forEach(dy => { ctx.beginPath(); ctx.moveTo(x - 8, y + dy); ctx.lineTo(x + 8, y + dy); ctx.stroke(); });
      // 火：外焰、内焰、焰心，三层，尖略偏
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.65 * k * fl;
      ctx.drawImage(glow, x - 110, y - 110, 220, 220); ctx.restore();
      ctx.fillStyle = Stage.rgba('fire', k);
      ctx.beginPath(); ctx.moveTo(x - 13, y + 14); ctx.quadraticCurveTo(x - 16, y - 16, x + sway, y - 34 * fl); ctx.quadraticCurveTo(x + 16, y - 14, x + 13, y + 14); ctx.quadraticCurveTo(x, y + 22, x - 13, y + 14); ctx.fill();
      ctx.fillStyle = Stage.mix('fire', 'glow', 0.55, k);
      ctx.beginPath(); ctx.moveTo(x - 7, y + 13); ctx.quadraticCurveTo(x - 8, y - 6, x + sway * 0.6, y - 20 * fl); ctx.quadraticCurveTo(x + 8, y - 5, x + 7, y + 13); ctx.quadraticCurveTo(x, y + 18, x - 7, y + 13); ctx.fill();
      ctx.fillStyle = Stage.mix('glow', 'lamp', 0.4, k * 0.9);
      ctx.beginPath(); ctx.ellipse(x + sway * 0.3, y + 4, 3.5, 8 * fl, 0, 0, Math.PI * 2); ctx.fill();
    });
  },
  // ---- 戏台边框（整包任务 二-1）：四周留出边界，台口、边框都在，戏在中间演（照《皮影格斗》当时的戏台）
  drawFrame(ctx) {
    const W = Stage.W, HGT = Stage.HGT, b = 44;
    ctx.save();
    ctx.fillStyle = 'rgba(34,17,7,0.97)';
    ctx.fillRect(0, 0, W, b); ctx.fillRect(0, HGT - b, W, b); ctx.fillRect(0, 0, b, HGT); ctx.fillRect(W - b, 0, b, HGT);
    ctx.fillStyle = 'rgba(201,160,76,0.9)';
    ctx.fillRect(b, b - 4, W - 2 * b, 4); ctx.fillRect(b, HGT - b, W - 2 * b, 4);
    ctx.fillRect(b - 4, b, 4, HGT - 2 * b); ctx.fillRect(W - b, b, 4, HGT - 2 * b);
    ctx.fillStyle = '#c9a04c';
    [[10, 10], [W - 34, 10], [10, HGT - 34], [W - 34, HGT - 34]].forEach(([x, y]) => ctx.fillRect(x, y, 24, 24));
    ctx.restore();
  },
  // 山石的样子（相对 Stage.P.hide 和地面，中景原大）：三块高低错开、有棱角，后面的浅、前面的深；最高 1.3H（挡得住骑马的人），最右到 x 520。
  // tone = 颜色在 near 和 wallDark 之间取几成；cut = 刻透的皴（几道短线，透 glow）。背景的山石（farRock）用同一个样子缩小
  ROCKS: [
    { tone: 0.3, pts: [[-250, 14], [-247, -64], [-241, -128], [-228, -196], [-200, -232], [-174, -262], [-140, -264], [-114, -272],
      [-92, -244], [-82, -198], [-69, -152], [-63, -82], [-60, 14]],
      cut: [[[-208, -190], [-178, -150], [-172, -96]], [[-132, -238], [-112, -204]]] },
    { tone: 0.55, pts: [[-160, 14], [-157, -92], [-150, -186], [-133, -244], [-116, -300], [-90, -332], [-66, -362], [-42, -378],
      [-26, -390], [-8, -378], [12, -368], [28, -332], [46, -298], [55, -248], [67, -174], [72, -92], [76, 14]],
      cut: [[[-94, -318], [-62, -270], [-58, -190]], [[-8, -350], [18, -302]], [[30, -232], [44, -172], [40, -112]]] },
    { tone: 0.8, pts: [[-30, 14], [-28, -52], [-21, -98], [-6, -128], [8, -162], [32, -178], [54, -196], [78, -188], [100, -182],
      [117, -148], [130, -120], [135, -80], [140, -40], [138, 14]],
      cut: [[[20, -140], [44, -112], [46, -70]], [[96, -160], [112, -122]]] },
  ],
  // 中景的山石和枯树：近处的人从它后面走出来（画在人前面）。枯树在山石后面，细，枝朝右（风从关外来）
  hideRock(ctx, L) {
    const { x } = Stage.P.hide, G = Stage.GROUND;
    ctx.strokeStyle = Stage.mix('near', 'ink', 0.5, 0.95); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(x - 92, G - 220); ctx.quadraticCurveTo(x - 112, G - 390, x - 72, G - 524); ctx.stroke();
    ctx.lineWidth = 6; ctx.beginPath();
    ctx.moveTo(x - 102, G - 340); ctx.quadraticCurveTo(x - 30, G - 392, x + 42, G - 402);
    ctx.moveTo(x - 84, G - 452); ctx.quadraticCurveTo(x - 12, G - 502, x + 72, G - 522);
    ctx.moveTo(x - 74, G - 512); ctx.quadraticCurveTo(x - 52, G - 560, x - 10, G - 584);
    ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(x + 6, G - 397); ctx.lineTo(x + 50, G - 432); ctx.moveTo(x + 28, G - 512); ctx.lineTo(x + 82, G - 550);
    ctx.moveTo(x - 106, G - 300); ctx.lineTo(x - 140, G - 320);
    ctx.stroke();
    for (const r of this.ROCKS) {
      ctx.beginPath();
      r.pts.forEach(([px, py], i) => (i ? ctx.lineTo(x + px, G + py) : ctx.moveTo(x + px, G + py)));
      ctx.closePath();
      ctx.fillStyle = Stage.mix('near', 'wallDark', r.tone, 0.97); ctx.fill();
      ctx.strokeStyle = Stage.rgba('wallLine', 0.75); ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = Stage.rgba('glow', 0.5); ctx.beginPath();
      for (const c of r.cut) c.forEach(([px, py], i) => (i ? ctx.lineTo(x + px, G + py) : ctx.moveTo(x + px, G + py)));
      ctx.stroke();
    }
  },

  // ---------------- 前景：离幕布远、靠近灯的大片影子。深而虚，只压边带：上边不过 y=95（关外那一侧的枯枝可以垂到 320），
  // 下边都在 y 950 以下；一屏最多三件。x = 这一件在前景层里的左边，y = 上边，w、h = 多大（屏幕像素，一件 1.5H 到 2.5H）----------------
  FG: [
    { kind: 'branch', x: -40, y: -30, w: 720, h: 360 },     // 枯枝：左上，关外那一侧，枝朝右
    { kind: 'jvma', x: 220, y: 870, w: 640, h: 260 },       // 拒马：左下，一根横木上六根长短、斜度不一的尖木
    { kind: 'flag', x: 1560, y: -40, w: 640, h: 150 },      // 旗：贴着上沿一条，长 1.8H，燕尾朝右
    { kind: 'corner', x: 2760, y: 900, w: 760, h: 240 },    // 近处垛口一角：从右下斜着切进来
  ],
  FG_PAD: 42, FG_SOFT: 14,
  // 一件前景的小图：用这一档光的 fgInk 上色，四档光各存一张。虚边照 puppet.js 影子那层的办法：先画在 1/4 大的纸上，
  // 再缩到 1/14，贴的时候放大回去，边自然虚出约 0.1H。不用 ctx.filter（有的浏览器不认，不认就成了硬边黑块）
  fgSprite(kind, light) {
    const box = this._fg || (this._fg = {}), key = kind + '|' + light;
    if (box[key]) return box[key];
    const f = this.FG.find(g => g.kind === kind), P = this.FG_PAD, S = this.FG_SOFT;
    const v = (Stage.PALETTE[light] || Stage.PALETTE.day).fgInk, col = 'rgb(' + v[0] + ',' + v[1] + ',' + v[2] + ')';
    const A = document.createElement('canvas'); A.width = Math.ceil((f.w + 2 * P) / 4); A.height = Math.ceil((f.h + 2 * P) / 4);
    const o = A.getContext('2d');
    o.scale(0.25, 0.25); o.translate(P, P);
    o.fillStyle = col; o.strokeStyle = col; o.lineCap = 'round'; o.lineJoin = 'round';
    const stroke = (w, p) => { o.lineWidth = w; o.beginPath(); o.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) o.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); o.stroke(); };
    const poly = p => { o.beginPath(); p.forEach(([x, y], i) => (i ? o.lineTo(x, y) : o.moveTo(x, y))); o.closePath(); o.fill(); };
    if (kind === 'branch') {          // 从左上角外面伸进来，越往右越细；几根小枝朝右、往下垂
      stroke(36, [-30, 40, 200, 70, 430, 150]);
      stroke(22, [430, 150, 540, 186, 660, 182]);
      stroke(16, [170, 66, 250, 130, 320, 228]);
      stroke(10, [320, 228, 360, 280, 420, 306]);
      stroke(14, [340, 120, 440, 92, 560, 96]);
      stroke(9, [560, 96, 620, 90, 700, 66]);
      stroke(9, [520, 172, 560, 240, 612, 290]);
      stroke(7, [250, 150, 270, 176, 310, 180]);
    } else if (kind === 'jvma') {     // 一根横木贴着下沿；六根尖木插在上面，长短、斜度都不一样
      stroke(34, [10, 206, 320, 196, 630, 184]);
      for (const [bx, ang, tip, w] of [[60, -0.62, 104, 40], [150, 0.4, 132, 32], [250, -0.25, 90, 44], [350, 0.62, 140, 32], [450, -0.48, 96, 40], [560, 0.22, 122, 36]]) {
        const by = U.lerp(206, 184, bx / 640) + 40, len = (by - tip) / Math.cos(ang);
        const tx = bx + Math.sin(ang) * len, nx = Math.cos(ang) * w / 2, ny = Math.sin(ang) * w / 2;
        poly([[bx - nx, by - ny], [tx, tip], [bx + nx, by + ny]]);
      }
    } else if (kind === 'flag') {     // 杆从上沿外面下来；旗面朝右飘，燕尾
      stroke(12, [40, -40, 42, 40, 44, 118]);
      o.beginPath();
      o.moveTo(44, 14); o.quadraticCurveTo(200, 2, 340, 22); o.quadraticCurveTo(470, 38, 600, 40);
      o.lineTo(500, 74); o.lineTo(588, 110);
      o.quadraticCurveTo(460, 98, 340, 104); o.quadraticCurveTo(190, 114, 44, 100);
      o.closePath(); o.fill();
    } else if (kind === 'corner') {   // 近处垛口的一角：顶边从左下往右上斜，中间一个缺口
      poly([[0, 250], [0, 232], [250, 176], [262, 124], [448, 84], [456, 136], [560, 114], [570, 62], [760, 56], [760, 250]]);
    }
    const B = document.createElement('canvas'); B.width = Math.ceil((f.w + 2 * P) / S); B.height = Math.ceil((f.h + 2 * P) / S);
    const b = B.getContext('2d'); b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high';
    b.drawImage(A, 0, 0, B.width, B.height);
    return (box[key] = B);
  },
  // 前景每帧：贴小图（放大回原大），不透明度照色卡 fgAlpha。换光时新旧两档的小图交叠着过；旗和枯枝朝右轻轻摆（风从关外来）
  foreground(ctx, L, now) {
    const st = this._fgLight || (this._fgLight = { cur: Stage.lightName, prev: null });
    if (st.cur !== Stage.lightName) { st.prev = st.cur; st.cur = Stage.lightName; }
    const fade = Stage._fade, k = (fade && st.prev) ? U.ease(U.clamp(fade.t / fade.dur, 0, 1)) : 1;
    if (k >= 1) st.prev = null;
    const base = ctx.globalAlpha * Stage.L.fgAlpha, P = this.FG_PAD, left = Stage.cam.x * Stage.PAR.fg;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    for (const f of this.FG) {
      if (f.x + f.w + P < left || f.x - P > left + Stage.W) continue;          // 不在屏幕里的不画
      const sw = f.kind === 'flag' ? Math.sin(now * 1.3) : f.kind === 'branch' ? Math.sin(now * 0.7) : 0;
      const dx = (sw + 1) * (f.kind === 'flag' ? 4 : 3), dy = sw * (f.kind === 'flag' ? 2 : 1.5);
      for (const [name, a] of (st.prev ? [[st.prev, 1 - k], [st.cur, k]] : [[st.cur, 1]])) {
        if (a <= 0.004) continue;
        ctx.globalAlpha = base * a;
        ctx.drawImage(this.fgSprite(f.kind, name), f.x - P + dx, f.y - P + dy, f.w + 2 * P, f.h + 2 * P);
      }
    }
  },

  // ---------------- 灯 ----------------
  // 灯晕：一盏灯照在幕上的那团亮，中心在 Stage.LAMP（屏幕坐标，不跟镜头走）。色卡的 lamp × lampA，中心最亮，往外横向 4.2H、
  // 纵向 3.4H 淡没：白天像雾里的日头，黄昏像落日，夜里像月晕，不另画太阳月亮。一张 256 的小图存圆形渐变，lamp 的颜色变了才重画；
  // 每帧只贴一次：在背景里（层内次序 -55，山和路之后、营火和远处小人之前），开头背景还没立起来时 Stage.draw 先在幕布上贴一次
  lampPool(ctx, cx, cy) {
    const key = Stage.Lc.lamp + '|' + (typeof Puppet !== 'undefined' ? Puppet.gen : 0);
    if (!this._pool || this._poolKey !== key) {
      const c = this._pool || (this._pool = document.createElement('canvas'));
      c.width = c.height = 256;
      const o = c.getContext('2d'), v = Stage.L.lamp, rgb = (v[0] | 0) + ',' + (v[1] | 0) + ',' + (v[2] | 0);
      const g = o.createRadialGradient(128, 128, 0, 128, 128, 128);
      for (const [t, a] of [[0, 1], [0.15, 0.9], [0.45, 0.42], [0.75, 0.12], [1, 0]]) g.addColorStop(t, 'rgba(' + rgb + ',' + a + ')');
      o.fillStyle = g; o.fillRect(0, 0, 256, 256);
      this._poolKey = key;
    }
    const rx = 4.2 * Stage.H, ry = 3.4 * Stage.H, a = ctx.globalAlpha;
    ctx.globalAlpha = a * Stage.L.lampA;
    ctx.drawImage(this._pool, cx - rx, cy - ry, rx * 2, ry * 2);
    ctx.globalAlpha = a;
  },
  // 四边暗下去（画一次存起来）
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
  // 亮相的压暗（画一次存起来，按 8 倍画到屏幕上）：中间一圈亮、往外暗下去。
  // night = 夜里用的那张：亮的一圈半径约 150 像素，约 460 像素外就全暗（白天那张是 145 到 720，暗得慢）
  spotMask(night) {
    const box = this._spot || (this._spot = {}), key = night ? 'night' : 'day';
    if (box[key]) return box[key];
    const c = document.createElement('canvas'); c.width = 480; c.height = 270;
    const o = c.getContext('2d');
    const g = night ? o.createRadialGradient(240, 135, 19, 240, 135, 58) : o.createRadialGradient(240, 135, 18, 240, 135, 90);
    const ink = night ? '6,6,14' : '10,6,4';
    g.addColorStop(0, 'rgba(' + ink + ',0)'); g.addColorStop(1, 'rgba(' + ink + ',1)');
    o.fillStyle = g; o.fillRect(0, 0, 480, 270);
    return (box[key] = c);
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
// 雪：三层都下，同一个颜色（glow），都往右斜（风从关外来，wind = 横着走的速度是往下的几成）。
// 远的小而慢（1 到 2 像素），中景 2 到 4，前景是 14 到 26 的虚片、快，一屏最多 10 片（Stage.snow 是多大）。
// 前景的雪片贴一张虚的小圆（画一次存起来，glow 变了才重画），不画一圈圈的靶心
// =============================================================
const Snow = {
  flakes: null,
  SPEC: {
    bg: { n: 70, r: [1, 2], v: [16, 28], wind: 0.35, a: 0.55 },
    mid: { n: 46, r: [2, 4], v: [44, 70], wind: 0.4, a: 0.7 },
    fg: { n: 18, max: 10, r: [14, 26], v: [150, 220], wind: 0.45, a: 0.5 },
  },
  WRAP: 2000,                       // 雪片横着在 -40 到 1960 之间绕（大雪片出了右边再从左边进来，不在边上一下子没了）
  build() {
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    this.flakes = {};
    for (const l in this.SPEC) {
      const S = this.SPEC[l];
      this.flakes[l] = Array.from({ length: S.n }, () => ({ x: rnd() * this.WRAP, y: rnd() * 1080, r: U.lerp(S.r[0], S.r[1], rnd()), v: U.lerp(S.v[0], S.v[1], rnd()), ph: rnd() * 6.28 }));
    }
  },
  update(dt) {
    if (!this.flakes) return;
    for (const l in this.flakes) {
      const S = this.SPEC[l];
      for (const f of this.flakes[l]) {
        f.y += f.v * dt; f.x += f.v * S.wind * dt; f.ph += dt;
        if (f.y > 1080 + f.r * 2 + 10) f.y = -f.r * 2 - 10;
      }
    }
  },
  soft() {                          // 前景雪片：一张虚的小圆
    const key = Stage.Lc.glow + '|' + (typeof Puppet !== 'undefined' ? Puppet.gen : 0);
    if (this._soft && this._softKey === key) return this._soft;
    const c = this._soft || (this._soft = document.createElement('canvas'));
    c.width = c.height = 64;
    const o = c.getContext('2d'), v = Stage.L.glow, rgb = (v[0] | 0) + ',' + (v[1] | 0) + ',' + (v[2] | 0);
    const g = o.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(' + rgb + ',0.9)'); g.addColorStop(0.35, 'rgba(' + rgb + ',0.55)'); g.addColorStop(0.7, 'rgba(' + rgb + ',0.16)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    o.fillStyle = g; o.fillRect(0, 0, 64, 64);
    this._softKey = key;
    return c;
  },
  draw(ctx, l) {
    if (!this.flakes || Stage.snow <= 0.01) return;
    const S = this.SPEC[l], list = this.flakes[l], off = Stage.cam.x * Stage.PAR[l], W = this.WRAP;
    const count = Math.min(S.max || list.length, Math.round(list.length * Stage.snow));
    const X = f => ((f.x - off + Math.sin(f.ph * 0.8) * 12) % W + W) % W - 40;
    if (S.max) {
      const img = this.soft(), a = ctx.globalAlpha;
      ctx.globalAlpha = a * S.a;
      for (let i = 0; i < count; i++) { const f = list[i], x = X(f); ctx.drawImage(img, x - f.r, f.y - f.r, f.r * 2, f.r * 2); }
      ctx.globalAlpha = a;
      return;
    }
    ctx.fillStyle = Stage.rgba('glow', S.a);
    ctx.beginPath();
    for (let i = 0; i < count; i++) { const f = list[i], x = X(f); ctx.moveTo(x + f.r, f.y); ctx.arc(x, f.y, f.r, 0, Math.PI * 2); }
    ctx.fill();
  },
};
