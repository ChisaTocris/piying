// =============================================================
// 当夜 · 大军压境、汲水灌城（P3 写；接口见根目录 接口.md；剧本小工具 SceneKit 在 day1.js）
// -------------------------------------------------------------
// 演什么：入夜。背景的营火一处处亮起来，远处一骑立马不动（代表大军）。罗通从门楼边走到城头最前面的垛口，
//   亮相定住 2.6 秒（别处压暗），一句令“汲水灌城。”
// 玩家：井边按住 F 汲水 → 提桶走到敌兵冲着的那段墙 → 按 F 泼下去，冰从墙头往下长（几桶结满一段见 NIGHT.buckets）。
// 敌兵（一个持矛的步兵，扛着草束木板）一趟一趟从背景走到中景，冲一段墙、往上爬：冰挡着爬不上去，结满了站不住，退回背景。
// 第一段墙结满冰时慢放一下，让人看清水变成冰（第二个招牌时刻）。三趟都退了：城上火器响，敌退，Flow.next() 进第七日。
// 倒计时到 0：Flow.fail 整局重来（剧情设计第 1 节）。要调难易，只改最上面的 NIGHT。
// =============================================================
const NIGHT = {
  limit: 330,                 // 倒计时（秒），只在动手的时候走；正常玩约 2 到 3 分钟
  fail: undefined,            // 输了出的字：不写就用 content/text.js 的 TEXT.fail
  open: [['当夜', '别部攻居庸甚急。天大寒。']],      // 《明史·罗通传》原文（旧版 quest/tasks.js）
  order: ['罗通', '汲水灌城。'],                     // 《明史》“通汲水灌城”。罗通这一段只说这一句
  spotSec: 2.6,               // 罗通亮相定住几秒
  buckets: 3,                 // 几桶水结满一段墙
  fillSec: 1.4,               // 井边按住 F 多久打满一桶
  waves: [0, 1, 2],           // 敌兵一趟冲哪一段（Stage.P.segs 的下标）；这一段结满冰、他站不住退了，才来下一趟
  farSec: 8,                  // 敌兵在背景里走几秒
  walk: 160,                  // 中景里走多快（像素/秒）；退的时候快一倍
  climbSec: 32,               // 墙上一点冰都没有时，从墙脚爬到墙头要几秒（爬上去了会被城上推下来，这一段再来一趟）
  gap: 2,                     // 一趟退进山石以后，隔几秒来下一趟
  slow: [0.35, 1.8],          // 第一段结满冰：慢放（Flow.slow 的两个数）
  slipSay: '水坚，敌兵近不了城。',                  // 旧版原句（《明史》“水坚不得近”）
  hintDraw: '井边按住 F 汲水',
  hintPour: '提桶到敌兵冲着的那段墙',
  done: [['城头', '城上火器齐发，敌兵退下。']],        // 旧版原句（实录十月十四日“官军用火器击却之”）
};

// ---------- 这一段自己画的几样（泼水、结满冰那一下的亮光、火器）。营火和墙上的冰是 P1 画的，这里只改 Stage.campfire、Stage.ice ----------
const NightArt = {
  cache: {},
  // 一团光：中间亮、四周淡没。color 是色卡里的 'rgba(…)'
  glow(color) {
    const key = 'glow' + color;
    if (this.cache[key]) return this.cache[key];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    let m = String(color).match(/[\d.]+/g);
    if (!m || m.length < 3) m = [255, 170, 80];
    const o = c.getContext('2d'), rgb = m.slice(0, 3).join(',');
    const g = o.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(' + rgb + ',0.9)'); g.addColorStop(0.35, 'rgba(' + rgb + ',0.35)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    o.fillStyle = g; o.fillRect(0, 0, 128, 128);
    return (this.cache[key] = c);
  },
  // 一团烟
  smoke() {
    if (this.cache.smoke) return this.cache.smoke;
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const o = c.getContext('2d'), g = o.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, 'rgba(206,198,186,0.55)'); g.addColorStop(1, 'rgba(206,198,186,0)');
    o.fillStyle = g; o.fillRect(0, 0, 96, 96);
    return (this.cache.smoke = c);
  },
};

const NightScene = {
  title: '当夜 · 大军压境',
  light: 'night',
  music: 'night',

  start() {
    const P = Stage.P;
    this.clock = 0; this.left = NIGHT.limit; this.failed = false; this.jobs = []; this.cast = [];
    this.playing = false; this.won = false; this.bucket = 0; this.fill = 0; this.filling = false; this.pouring = 0; this.tong = null;
    this.wave = 0; this.enemy = null; this.nextWave = 0; this.frozenOnce = false; this.firesAt = -1; this.riderGo = false;
    this.hintOff = 0; this.poured = false; this.bot = null;
    this.segs = P.segs.map(s => ({ x0: s.x0, x1: s.x1, level: 0, target: 0, shine: -1 }));
    this.splash = [];     // 泼下去的水：{ x, t }
    this.shots = [];      // 火器：{ x, y, t }
    Sfx.amb(['windNight', 'enemy']);
    this.luo = this.put('luotong', { x: P.luotong.x, y: Stage.TOP, facing: -1, z: 21 });
    this.laojun = this.put('laojun', { x: P.laojun.x, y: Stage.TOP, facing: -1, z: 19 });
    this.rider = this.put('qima', { layer: 'bg', x: P.farRider.x, y: P.farRider.y, scale: P.farRider.s, facing: 1, z: 6, alpha: 0 });
    this.rider.act = 'ride';
    Stage.ice = this.segs.map(() => 0);
    Stage.campfire = 0;
    this.layers = [
      Stage.add('mid', { z: 3, draw: (ctx, now, light) => this.drawShine(ctx) }),
      Stage.add('mid', { z: 40, draw: (ctx, now, light) => this.drawFx(ctx, now, light) }),
    ];
    Flow.control = false;
    this.spawn(this.script());
  },

  update(dt) {
    if (this.failed) return;
    this.clock += dt;
    if (this.playing) {
      this.left -= dt;
      if (this.left <= 0) { this.failed = true; Flow.fail(NIGHT.fail); return; }
      this.play(dt);
    }
    if (this.hintOff && this.clock > this.hintOff) { Flow.hint(''); this.hintOff = 0; }
    this.enemyStep(dt);
    const grow = dt / (NIGHT.buckets * 1.3);          // 一桶水的冰约 1.3 秒长满（冰由 P1 照 Stage.ice 画）
    this.segs.forEach((s, i) => {
      s.level = Math.min(s.target, s.level + grow);
      Stage.ice[i] = s.level;
      if (s.shine >= 0) s.shine += dt;
    });
    if (this.firesAt >= 0) Stage.campfire = U.clamp((this.clock - this.firesAt) / 2.4, 0, 1);   // 营火亮起来
    this.splash.forEach(w => { w.t += dt; }); this.splash = this.splash.filter(w => w.t < 1.2);
    this.shots.forEach(g => { g.t += dt; }); this.shots = this.shots.filter(g => g.t < 2.4);
    const r = this.rider;
    if (this.riderGo) { r.x -= 50 * dt; r.alpha = Math.max(0, r.alpha - dt * 0.35); }
    else if (this.firesAt >= 0) r.alpha = Math.min(0.75, r.alpha + dt * 0.5);
    this.jobs = SceneKit.step(this.jobs);
  },

  draw(ctx) {
    if (this.playing) SceneKit.clock(ctx, this.left);
    // 按住 F 汲水时：守卒头上一圈，满了就是一桶
    if (this.filling) {
      const me = Flow.player, x = Stage.screenX('mid', me.x), y = me.y - Stage.H * 1.45;
      ctx.save();
      ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(30,20,14,0.45)'; ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(214,234,248,0.92)'; ctx.beginPath(); ctx.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.fill); ctx.stroke();
      ctx.restore();
    }
  },

  end() {
    this.cast.forEach(a => a.remove());
    this.cast = []; this.jobs = []; this.enemy = null; this.tong = null;
    (this.layers || []).forEach(l => Stage.remove(l));
    this.layers = [];
    if (this.filling) Sfx.stop('draw');
    this.filling = false; this.playing = false;
    Flow.hint('');
  },

  // ===== 经过 =====
  *script() {
    const P = Stage.P, luo = this.luo;
    Sfx.play('watch');
    yield* SceneKit.wait(this, 3.0);               // 等幕上的字卡（Flow 出，2.8 秒）过去
    yield* SceneKit.lines(NIGHT.open);
    this.firesAt = this.clock;                     // 营火亮起来，远处一骑立马不动
    Sfx.play('horn');
    yield* SceneKit.wait(this, 2.6);
    let there = false;                             // 罗通走到最前面的垛口，亮相
    luo.walkTo(P.front.x, 150, () => { there = true; });
    luo.act = 'stride';
    yield* SceneKit.until(() => there);
    luo.face(-1); luo.act = 'pose';                // 先摆出亮相的姿势（P2 的动作约 0.65 秒到“定”），再定住、压暗四周
    yield* SceneKit.wait(this, 0.65);
    Stage.spot(luo, NIGHT.spotSec);
    Sfx.play('drum');
    const spotEnd = this.clock + NIGHT.spotSec;
    yield* SceneKit.wait(this, 0.3);
    yield* SceneKit.say(NIGHT.order[0], NIGHT.order[1]);
    yield* SceneKit.until(() => this.clock >= spotEnd);
    luo.act = 'stand';
    this.tong = this.put('tong', { x: Flow.player.x, y: Stage.TOP, z: 22 });   // 守卒手里一只空桶（跟着他的手）
    this.tong.holder = Flow.player; this.tong.water = 0;
    Flow.control = true;                           // 开打
    Flow.hint(NIGHT.hintDraw);
    this.playing = true;
    this.nextWave = this.clock + 1.5;
    yield* SceneKit.until(() => this.wave >= NIGHT.waves.length);
    this.playing = false;
    if (this.filling) { this.filling = false; Sfx.stop('draw'); }
    Flow.control = false; Flow.hint('');
    yield* this.volley();
    yield* SceneKit.lines(NIGHT.done);
    yield* SceneKit.wait(this, 0.8);
    Flow.next();
  },

  // 守卒这边：汲水、提桶、泼水
  play(dt) {
    const P = Stage.P, me = Flow.player;
    if (this.pouring > 0) {
      this.pouring -= dt;
      if (this.pouring <= 0) { Flow.control = true; me.act = 'stand'; }
    } else if (!this.bucket) {
      if (Flow.near(P.well.x, 110) && !Flow.busy()) {
        Flow.prompt(me, '汲水');
        if (Keys.held('act')) {
          if (!this.filling) { this.filling = true; Flow.control = false; me.act = 'draw'; Sfx.play('draw'); }
          this.fill += dt / NIGHT.fillSec;
          if (this.fill >= 1) {
            this.fill = 0; this.filling = false; this.bucket = 1; this.tong.water = 1;
            Sfx.stop('draw'); Sfx.play('bucket');
            Flow.control = true; me.act = 'stand';        // 提桶的手势由 P2 按手里的桶自己摆
            if (!this.poured) Flow.hint(NIGHT.hintPour);
          }
        } else if (this.filling) { this.filling = false; Sfx.stop('draw'); Flow.control = true; me.act = 'stand'; }
      }
    } else {
      const s = this.segAt(me.x);
      if (s && !Flow.busy()) {
        Flow.prompt(me, '泼水');
        if (Keys.hit('act')) this.pour(s);
      }
    }
  },

  // 守卒脚下是哪一段还没结满的墙（两段挨着时取离得近的）
  segAt(x) {
    let best = null, dist = 1e9;
    for (const s of this.segs) {
      if (s.target >= 1 || x < s.x0 - 10 || x > s.x1 + 10) continue;
      const d = Math.abs(x - (s.x0 + s.x1) / 2);
      if (d < dist) { dist = d; best = s; }
    }
    return best;
  },

  pour(s) {
    const me = Flow.player;
    this.bucket = 0; this.poured = true;
    const mouth = typeof Puppets !== 'undefined' && Puppets.mouth ? Puppets.mouth(this.tong) : null;   // 水从桶口出来
    this.tong.water = 0;
    Flow.control = false; me.act = 'pour'; this.pouring = 0.9;
    Flow.hint('');
    this.splash.push({ x: U.clamp(mouth ? mouth.x : me.x, s.x0 + 24, s.x1 - 24), t: 0 });
    const was = s.target;
    s.target = Math.min(1, s.target + 1 / NIGHT.buckets + 0.001);
    if (s.target >= 1 && was < 1 && !this.frozenOnce) {     // 第一段结满：慢放，城墙结冰（这条声音开头自带泼水声）
      this.frozenOnce = true; s.shine = 0;
      Sfx.play('freeze');
      Flow.slow(NIGHT.slow[0], NIGHT.slow[1]);
    } else {
      Sfx.play('splash');
      this.later(1.5, () => Sfx.play('crackle'));
    }
  },

  // ===== 敌兵：far 背景里走近 → hidden 藏在山石后 → near 中景里走到墙脚 → wall 往上爬 → fall 站不住、摔下 → back 退回山石 =====
  enemyStep(dt) {
    const P = Stage.P, wallH = Stage.GROUND - Stage.TOP;
    let e = this.enemy;
    if (!e) {
      if (!this.playing || this.wave >= NIGHT.waves.length || this.clock < this.nextWave) return;
      const road = Stage.P.road;
      e = this.enemy = { seg: NIGHT.waves[this.wave], state: 'far', t: 0, climb: 0, vy: 0, slipT: 0, beaten: false };
      this.dress(e, { layer: 'bg', x: road[0].x, y: road[0].y, scale: road[0].s, z: 5, alpha: 0.72 });
    }
    const s = this.segs[e.seg];
    if (e.state === 'far') {
      e.t = Math.min(1, e.t + dt / NIGHT.farSec);
      this.onRoad(e.a, e.t, 1);
      if (e.t >= 1) { this.undress(e); e.state = 'hidden'; e.wait = 0.6; }
    } else if (e.state === 'hidden') {
      e.wait -= dt;
      if (e.wait <= 0) {
        this.dress(e, { layer: 'mid', x: P.hide.x - 120, y: Stage.GROUND, facing: 1, z: 30 });
        e.state = 'near';
        e.a.walkTo((s.x0 + s.x1) / 2, NIGHT.walk, () => { e.state = 'wall'; e.a.act = 'stand'; });
        e.a.act = 'spearWalk';
      }
    } else if (e.state === 'wall') {
      if (s.level >= 0.999) this.fall(e, true);
      else {
        e.climb = Math.min(e.climb + dt / NIGHT.climbSec, 1 - s.level);     // 冰从上往下长：爬到冰下沿就上不去了
        e.a.y = Stage.GROUND - e.climb * wallH;
        if (e.climb >= 0.999) this.fall(e, false);                            // 一点冰都没有，爬上去了：被城上推下来
      }
    } else if (e.state === 'fall') {
      e.vy += 2400 * dt;
      e.a.y = Math.min(Stage.GROUND, e.a.y + e.vy * dt);
      if (e.a.y >= Stage.GROUND && (e.slipT -= dt) <= 0) {
        e.state = 'back';
        e.a.face(-1);
        e.a.walkTo(P.hide.x - 160, NIGHT.walk * 2, () => { e.state = 'gone'; });
      }
    } else if (e.state === 'gone') {
      this.undress(e);
      this.spawn(this.retreatFar());
      this.enemy = null;
      this.nextWave = this.clock + NIGHT.gap;
      return;
    }
    // 草束木板：平时扛在肩上；他爬墙时放下来，靠在墙脚
    if (e.p) {
      const climbing = e.state === 'wall' || e.state === 'fall';
      if (climbing && e.p.holder) { e.p.holder = null; e.p.x = e.a.x - 0.3 * Stage.H; e.p.y = Stage.GROUND; e.p.facing = 1; }
      else if (!climbing && !e.p.holder) e.p.holder = e.a;
      e.p.alpha = e.a.alpha;
    }
  },

  // 站不住、摔下来。beaten = 是冰挡住的（这一趟算打退了，wave 往下数；三趟都退了，script 就进火器）
  fall(e, beaten) {
    e.state = 'fall'; e.beaten = beaten; e.vy = 0; e.slipT = 0.8;
    e.a.act = 'slip';
    if (beaten) { this.wave++; Flow.hint(NIGHT.slipSay); this.hintOff = this.clock + 2.6; }
  },

  // 退回去的那一个：背景里沿山路往回走，走远了就没了
  *retreatFar() {
    const g = {};
    const road = Stage.P.road, last = road[road.length - 1];
    this.dress(g, { layer: 'bg', x: last.x, y: last.y, scale: last.s, z: 5, alpha: 0.72 });
    for (let t = 1; t > 0; t -= 1 / (60 * NIGHT.farSec * 0.6)) {
      this.onRoad(g.a, t, -1);
      yield;
    }
    this.undress(g);
  },

  // 最后：城上火器齐发，远处那一骑掉头走了
  *volley() {
    const P = Stage.P, e = this.enemy;
    if (e && (e.state === 'far' || e.state === 'hidden')) { this.undress(e); this.enemy = null; }
    else if (e && (e.state === 'near' || e.state === 'wall')) this.fall(e, false);
    for (let i = 0; i < 7; i++) {
      this.shots.push({ x: P.topL + 80 + U.random() * (P.topR - P.topL - 300), y: Stage.TOP - 0.3 * Stage.H, t: 0 });
      if (i % 2 === 0) Sfx.play('gun');
      yield* SceneKit.wait(this, 0.2 + U.random() * 0.25);
    }
    this.riderGo = true;
    this.rider.face(-1); this.rider.act = 'rideWalk';
    yield* SceneKit.wait(this, 1.8);
  },

  // ===== 画 =====
  // 第一段结满冰的那一刻：一道亮光从墙头扫到墙脚（慢放里看得清）
  drawShine(ctx) {
    const wallH = Stage.GROUND - Stage.TOP;
    for (const s of this.segs) {
      if (s.shine < 0 || s.shine >= 1.8) continue;
      const y = Stage.TOP + U.clamp(s.shine / 1.4, 0, 1) * wallH, a = 0.55 * (1 - U.clamp((s.shine - 1.4) / 0.4, 0, 1));
      const g = ctx.createLinearGradient(0, y - 60, 0, y + 20);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,' + a + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(s.x0, y - 60, s.x1 - s.x0, 80);
    }
  },

  drawFx(ctx, now, light) {
    const wallH = Stage.GROUND - Stage.TOP;
    for (const w of this.splash) {                               // 一桶水顺着墙面往下淌
      const reach = U.clamp(w.t / 0.45, 0, 1), a = 0.75 * (1 - U.clamp((w.t - 0.7) / 0.5, 0, 1));
      const y0 = Stage.TOP - 0.3 * Stage.H, y1 = Stage.TOP + reach * wallH * 0.9;
      ctx.save();
      ctx.strokeStyle = 'rgba(214,234,250,' + a + ')'; ctx.lineCap = 'round';
      for (let j = 0; j < 3; j++) {
        ctx.lineWidth = 16 - j * 5;
        ctx.beginPath(); ctx.moveTo(w.x + (j - 1) * 10, y0);
        for (let y = y0; y <= y1; y += 30) ctx.lineTo(w.x + (j - 1) * 14 + Math.sin(y * 0.05 + j * 2 + now * 6) * 6, y);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const g of this.shots) {                                // 火器：一闪，一团烟往上散
      if (g.t < 0.22) {
        const r = 70 * (1 - g.t / 0.22) + 20;
        ctx.save(); ctx.globalAlpha = 1 - g.t / 0.22;
        ctx.drawImage(NightArt.glow(light.fire), g.x - r, g.y - r, r * 2, r * 2);
        ctx.restore();
      }
      const s = 30 + g.t * 50;
      ctx.save(); ctx.globalAlpha = 0.8 * (1 - g.t / 2.4);
      ctx.drawImage(NightArt.smoke(), g.x - s - g.t * 20, g.y - s - g.t * 40, s * 2, s * 2);
      ctx.restore();
    }
  },

  // ===== 小工具 =====
  spawn(gen) { const j = { gen, done: false }; this.jobs.push(j); return j; },
  later(sec, fn) { const self = this; this.spawn((function* () { yield* SceneKit.wait(self, sec); fn(); })()); },
  put(name, opt) {
    const a = Stage.actor(name, Object.assign({ layer: 'mid', y: Stage.GROUND, facing: 1, z: 30 }, opt));
    this.cast.push(a);
    return a;
  },
  drop(a) { a.remove(); this.cast = this.cast.filter(b => b !== a); },
  // 敌兵上台：持矛的步兵，后面跟着草束木板
  dress(e, opt) {
    e.a = this.put('bubing', opt);
    e.a.act = 'spearWalk';
    e.p = this.put('caoshu', Object.assign({}, opt, { z: opt.z + 0.5 }));
    e.p.holder = e.a;                       // 扛在肩上（P2 的画法：holder 是谁就跟着谁）
  },
  undress(e) { if (e.a) this.drop(e.a); if (e.p) this.drop(e.p); e.a = e.p = null; },
  // 背景的山路上：t 从 0（山口）到 1（山石），dir = 1 往近处走，-1 往远处走
  onRoad(a, t, dir) {
    const road = Stage.P.road, p = Stage.along(road, t), q = Stage.along(road, U.clamp(t + 0.02 * dir, 0, 1));
    a.step += Math.hypot(p.x - a.x, p.y - a.y) / Math.max(0.1, p.s);   // 走路的节奏按缩小前的步子算
    a.x = p.x; a.y = p.y; a.scale = p.s;
    if (Math.abs(q.x - p.x) > 0.5) a.facing = q.x > p.x ? 1 : -1;
    a.act = 'spearWalk';
    a.drive = a.facing; a.driveSpeed = 0.001;   // 让 Actor 知道他在走（moving），位置还是这里定
  },

  // ===== 自测（?autotest=1）：代替玩家：手里没水去井边按住 F，有水去敌兵冲的那段墙按 F =====
  autoplay() {
    const b = this.bot || (this.bot = { key: null, n: 0, cool: 0, walk: null, holdF: false });
    const me = Flow.player;
    const stop = () => { if (b.walk) { Input.simulate(b.walk, false); b.walk = null; } };
    const letGo = () => { if (b.holdF) { Input.simulate('KeyF', false); b.holdF = false; } };
    const tap = code => { Input.simulate(code, true); b.key = code; b.n = 3; };
    if (b.key) { if (--b.n <= 0) { Input.simulate(b.key, false); b.key = null; b.cool = 16; } return; }
    if (b.cool > 0) { b.cool--; return; }
    if (Flow.busy()) { stop(); letGo(); return tap('KeyF'); }
    if (!this.playing || this.pouring > 0) { stop(); return; }
    let x = Stage.P.well.x;
    if (this.bucket) {
      const e = this.enemy, aim = e && this.segs[e.seg].target < 1 ? this.segs[e.seg] : this.segs.find(s => s.target < 1);
      if (!aim) { stop(); return; }
      x = (aim.x0 + aim.x1) / 2;
    }
    if (!Flow.near(x, 40)) {
      letGo();
      const code = me.x < x ? 'KeyD' : 'KeyA';
      if (b.walk !== code) { stop(); Input.simulate(code, true); b.walk = code; }
      return;
    }
    stop();
    if (!this.bucket) { if (!b.holdF) { Input.simulate('KeyF', true); b.holdF = true; } }
    else { letGo(); tap('KeyF'); }
  },
};

if (typeof Scenes !== 'undefined') Scenes.add('night', NightScene);
