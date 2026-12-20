// =============================================================
// 当夜 · 大军压境、汲水灌城（P3 写；接口见根目录 接口.md；剧本小工具 SceneKit 在 day1.js）
// -------------------------------------------------------------
// 演什么：入夜。背景的营火一处处亮起来，远处一骑立马不动（代表大军）。罗通从门楼边走到城头最前面的垛口，
//   亮相定住 2.6 秒（别处压暗），一句令“汲水灌城。”
// 玩家：水缸边按住 F 汲水 → 提桶走到敌兵冲着的那段墙 → 按 F 泼下去，冰从墙头往下长（几桶结满一段见 NIGHT.buckets）。
// 敌兵（一个持矛的步兵，扛着草束木板）一趟一趟从背景走到中景，冲一段墙、往上爬：只爬得上没结冰的那一截，
//   一摸到冰就脚下一滑、落回地面，往外退几步再回来爬（不会挂在墙面半空）；结满了站不住，退回背景。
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
  fillSec: 1.4,               // 水缸边按住 F 多久打满一桶
  waves: [0, 1, 2],           // 敌兵一趟冲哪一段（Stage.P.segs 的下标）；这一段结满冰、他站不住退了，才来下一趟
  farSec: 8,                  // 敌兵在背景里走几秒
  walk: 160,                  // 中景里走多快（像素/秒）；退的时候快一倍
  climbSec: 32,               // 墙上一点冰都没有时，从墙脚爬到墙头要几秒（爬上去了会被城上推下来，这一段再来一趟）
  reel: 150,                  // 摸到冰滑下来以后，往外退几步（像素），再走回墙脚接着爬
  gap: 2,                     // 一趟退进山石以后，隔几秒来下一趟
  slow: [0.35, 1.8],          // 第一段结满冰：慢放（Flow.slow 的两个数）
  slipSay: '水坚，敌兵近不了城。',                  // 旧版原句（《明史》“水坚不得近”）
  hintDraw: '水缸边按住 F 汲水',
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
    // 城头弓手两个（整包任务 三-3）：拿弓往关下射；关下敌兵也回射。弓箭对射标“演绎”（史料写火器击却之）
    this.archers = [1180, 2020].map((x, i) => {
      const a = this.put('shouzu', { x, y: Stage.TOP, facing: -1, z: 20 });
      const g = this.put('gong', { x, y: Stage.TOP, z: 21 }); g.holder = a;
      return { a, g, cool: 1 + i * 0.9 };
    });
    // 白发老人、小孩也提桶浇（军民协守）；身份用“留关协守”的军余家小，浇水标“演绎”（整包任务 三-5）
    this.helpers = [
      { a: this.put('laojun', { x: 1860, y: Stage.TOP, facing: -1, z: 20 }), seg: 1, cool: 3 },
      { a: this.put('shouzu', { x: 2280, y: Stage.TOP, facing: -1, z: 20, scale: 0.58 }), seg: 2, cool: 5 },
    ];
    this.helpers.forEach(h => { h.tong = this.put('tong', { x: h.a.x, y: Stage.TOP, z: 22 }); h.tong.holder = h.a; h.tong.water = 1; });
    this.arrows = []; this.arrowCool = 2; this.helpCool = 0;
    // 关下敌兵：同时五六个，多数骑马（整包任务 三-1）；瓦剌军，持矛步兵拿着弓
    this.group = [];
    [740, 1090, 1440, 1780].forEach((x, i) => { this.group.push(this.put('qima', { x, y: Stage.GROUND, facing: 1, z: 30 + i })); });
    [920, 1620].forEach((x, i) => {
      const a = this.put('bubing', { x, y: Stage.GROUND, facing: 1, z: 34 + i });
      a.act = 'spearWalk'; a._spear = true;
      this.group.push(a);
    });
    { const g = this.put('gong', { x: 1620, y: Stage.GROUND, z: 36 }); g.holder = this.group[5]; }
    this.rider = this.put('qima', { layer: 'bg', x: P.farRider.x, y: P.farRider.y, scale: P.farRider.s, facing: 1, z: 6, alpha: 0 });
    this.rider.act = 'ride';
    this.rider.visible = false; this._riderSp = null;   // 立着不动的时候贴存好的小图（drawRider），掉头走时才照常画
    if (this.rider.inst) { Puppet.snap(this.rider.inst, 'ride'); this._riderSp = this.riderSprite(); }   // 幕还黑着时先画好（第一次画骑马的人要两百来毫秒）
    Stage.ice = this.segs.map(() => 0);
    Stage.campfire = 0;
    this.layers = [
      Stage.add('bg', { z: 6, draw: (ctx) => this.drawRider(ctx) }),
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
    this.helpersStep(dt);
    this.arrowsStep(dt);
    // 甲 12-19：Shift + Enter 跳过这一竖列：这一段墙的冰直接长满
    if (this.playing && !(typeof Game !== 'undefined' && Game.demo) && Keys.hit('skip')) {
      const e = this.enemy, s = (e && this.segs[e.seg] && this.segs[e.seg].target < 1 ? this.segs[e.seg] : null) || this.segAt(Flow.player.x) || this.segs.find(q => q.target < 1);
      if (s) { s.target = 1; s.level = 1; this.frozenOnce = true; Sfx.play('freeze'); }
      // 甲 12-19 22:52：三段都结满冰以后，敌兵还要一趟趟走来、滑下去，要等很久才火器齐发；这时再按 Shift + Enter，直接火器齐发
      else {
        this.wave = NIGHT.waves.length;          // 关下正冲着的那个敌兵，volley() 里会让他摔下去
      }
    }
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
    else if (this.firesAt >= 0) r.alpha = Math.min(0.58, r.alpha + dt * 0.4);   // 背景里的人最淡，不到 0.6（签子就不画）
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
    yield* SceneKit.say(NIGHT.order[0], NIGHT.order[1], luo);       // 气泡尾巴指着罗通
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

  // 老人小孩自己也浇（力气小、倒得慢：冰涨得比主人公一桶慢）；主人公走过去按 F 帮忙倒（整包任务 三-5）
  helpersStep(dt) {
    if (!this.playing) return;
    for (const h of this.helpers) {
      h.cool -= dt;
      const s = this.segs[h.seg];
      if (h.cool <= 0 && s && s.target < 1) {
        h.cool = h.seg === 1 ? 4.5 : 6.5;
        h.a.act = 'pour';
        this.splash.push({ x: U.clamp(h.a.x - 260, s.x0 + 24, s.x1 - 24), t: 0 });
        s.target = Math.min(1, s.target + 0.5 / NIGHT.buckets);
        Sfx.play('splash', 0.4);
        this.later(1.5, () => { if (h.a.act === 'pour') h.a.act = 'stand'; });
      }
    }
  },
  // 弓箭飞（对射是演绎）：城上射关下，关下隔一阵回射城头
  arrowsStep(dt) {
    if (!this.playing) return;
    for (const ar of this.archers) {
      ar.cool -= dt;
      if (ar.cool <= 0) {
        ar.cool = 2.2 + U.random() * 1.6;
        const e = this.enemy;
        const tx = e && e.a ? e.a.x + 30 : 1080 + U.random() * 500, ty = e && e.a ? e.a.y - 120 : Stage.GROUND - 140;
        this.looseArrow(ar.a.x - 40, Stage.TOP - 190, tx, ty);
      }
    }
    this.arrowCool -= dt;
    if (this.arrowCool <= 0) {
      this.arrowCool = 3 + U.random() * 2;
      const gx = [900, 1100, 1500][Math.floor(U.random() * 3)];
      this.looseArrow(gx, Stage.GROUND - 200, 1200 + U.random() * 800, Stage.TOP - 60);
    }
    for (const a of this.arrows) { a.t += dt; a.vy += 900 * dt; a.x += a.vx * dt; a.y += a.vy * dt; }
    this.arrows = this.arrows.filter(a => a.t < 1.6 && a.x > -60 && a.x < Stage.WORLD + 80 && a.y < Stage.GROUND + 40);
  },
  looseArrow(x, y, tx, ty) {
    const T = 1.0;
    this.arrows.push({ x, y, vx: (tx - x) / T, vy: (ty - y) / T - 450 * T, t: 0 });
  },

  // 守卒这边：汲水、提桶、泼水
  play(dt) {
    const P = Stage.P, me = Flow.player;
    if (this.pouring > 0) {
      this.pouring -= dt;
      if (this.pouring <= 0) { Flow.control = true; me.act = 'stand'; }
    } else if (!this.bucket) {
      const hh = (this.helpers || []).find(h => Math.abs(me.x - h.a.x) < 120);
      this.helpCool -= dt;
      if (hh && hh.cool <= 0.6 && this.helpCool <= 0 && !Flow.busy()) {
        Flow.prompt(me, '帮忙倒');
        if (Keys.hit('act')) {
          const s = this.segs[hh.seg];
          if (s && s.target < 1) {
            me.act = 'pour'; hh.a.act = 'pour'; hh.cool = Math.max(hh.cool, 1.5);
            this.pouring = 0.9; this.helpCool = 1.6; Flow.control = false;
            this.splash.push({ x: U.clamp(me.x - 200, s.x0 + 24, s.x1 - 24), t: 0 });
            s.target = Math.min(1, s.target + 1 / NIGHT.buckets + 0.001);
            Sfx.play('splash', 0.7);
            this.later(1.5, () => { if (hh.a.act === 'pour') hh.a.act = 'stand'; });
            return;
          }
        }
      } else if (Flow.near(P.well.x, 110) && !Flow.busy()) {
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

  // ===== 敌兵：far 背景里走近 → hidden 藏在山石后 → near 中景里走到墙脚 → wall 往上爬（只爬没结冰的那一截）
  //   → 摸到冰的下沿：fall 脚下一滑、落回地面 → reel 往外退几步 → return 走回墙脚 → wall 再爬；
  //   这一段结满了冰（或一点冰没有、爬到顶被城上推下来）：fall 落回地面 → back 退回山石 → gone =====
  enemyStep(dt) {
    const P = Stage.P, wallH = Stage.GROUND - Stage.TOP;
    let e = this.enemy;
    if (!e) {
      if (!this.playing || this.wave >= NIGHT.waves.length || this.clock < this.nextWave) return;
      const road = Stage.P.road;
      e = this.enemy = { seg: NIGHT.waves[this.wave], state: 'far', t: 0, climb: 0, vy: 0, slipT: 0, beaten: false };
      this.dress(e, { layer: 'bg', x: road[0].x, y: road[0].y, scale: road[0].s, z: 5, alpha: 0.5 });   // 远处的小人 0.5（不带签子）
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
      const bare = 1 - s.level;                                               // 冰从上往下长：没结冰的只剩下面这一截
      if (s.level >= 0.999) this.fall(e, true);
      else if (s.level > 0.02 && e.climb >= bare - 0.004) this.fall(e, false, false);   // 摸到冰的下沿：站不住，滑下来
      else {
        e.climb = Math.min(e.climb + dt / NIGHT.climbSec, bare);
        e.a.y = Stage.GROUND - e.climb * wallH;
        if (e.climb >= 0.999) this.fall(e, false);                            // 一点冰都没有，爬上去了：被城上推下来
      }
    } else if (e.state === 'fall') {                                          // 落回地面，脚下一滑站一会儿，再走
      e.vy += 2400 * dt;
      e.a.y = Math.min(Stage.GROUND, e.a.y + e.vy * dt);
      if (e.a.y >= Stage.GROUND && (e.slipT -= dt) <= 0) {
        e.climb = 0;
        e.a.face(-1);
        if (e.retreat) {
          e.state = 'back';
          e.a.walkTo(P.hide.x - 160, NIGHT.walk * 2, () => { e.state = 'gone'; });
        } else {
          e.state = 'reel';                                                   // 往外退几步，转回来再走到墙脚
          e.a.walkTo(e.a.x - NIGHT.reel, NIGHT.walk * 1.2, () => {
            e.state = 'return'; e.a.act = 'spearWalk';
            e.a.walkTo((s.x0 + s.x1) / 2, NIGHT.walk, () => { e.state = 'wall'; e.a.act = 'stand'; });
          });
        }
      }
    } else if (e.state === 'gone') {
      this.undress(e);
      this.spawn(this.retreatFar());
      this.enemy = null;
      this.nextWave = this.clock + NIGHT.gap;
      return;
    }
    // 草束木板：平时扛在肩上；他爬墙时放下来，靠在墙脚（滑下来退几步、再回来爬的时候也留在墙脚）
    if (e.p) {
      const climbing = e.state === 'wall' || e.state === 'fall' || e.state === 'reel' || e.state === 'return';
      if (climbing && e.p.holder) { e.p.holder = null; e.p.x = e.a.x - 0.3 * Stage.H; e.p.y = Stage.GROUND; e.p.facing = 1; }
      else if (!climbing && !e.p.holder) e.p.holder = e.a;
      e.p.alpha = e.a.alpha;
    }
  },

  // 站不住、摔下来。beaten = 这一段结满了冰（这一趟算打退了，wave 往下数；三趟都退了，script 就进火器）；
  // retreat = 落地以后退回山石（不写就是退）；false = 只是摸到冰滑下来，退几步再回来爬
  fall(e, beaten, retreat) {
    e.state = 'fall'; e.beaten = beaten; e.retreat = retreat !== false; e.vy = 0; e.slipT = 0.8;
    e.a.walk = null;                        // 正走着（退几步、走回墙脚）的时候也就地停下
    e.a.act = 'slip';
    if (beaten) { this.wave++; Flow.hint(NIGHT.slipSay); this.hintOff = this.clock + 2.6; }
  },

  // 退回去的那一个：背景里沿山路往回走，走远了就没了
  *retreatFar() {
    const g = {};
    const road = Stage.P.road, last = road[road.length - 1];
    this.dress(g, { layer: 'bg', x: last.x, y: last.y, scale: last.s, z: 5, alpha: 0.5 });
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
    else if (e && (e.state === 'near' || e.state === 'wall' || e.state === 'reel' || e.state === 'return')) this.fall(e, false);
    for (let i = 0; i < 10; i++) {   // 火器齐发（整包任务 三-4）：一排齐响，火光带放射光芒
      this.shots.push({ x: P.topL + 120 + (P.topR - P.topL - 320) * (i / 9) + (U.random() - 0.5) * 60, y: Stage.TOP - 0.32 * Stage.H, t: 0 });
      if (i % 2 === 0) Sfx.play('gun');
      yield* SceneKit.wait(this, 0.04);
    }
    yield* SceneKit.wait(this, 0.5);
    this.riderGo = true;
    this.rider.visible = true;                      // 要走了：不再贴小图，照常画（腿会动）
    this.rider.face(-1); this.rider.act = 'rideWalk';
    yield* SceneKit.wait(this, 1.8);
  },

  // ===== 画 =====
  // 远处立马的一骑：一整晚立着不动（最后才掉头走），用 P2 的骑马人画法在小画布上画一次存起来，每帧只贴这一张
  // （12-19 量帧数：照常画时它每帧要重新拼一次马，一个就占了当夜画图时间的约两成）
  drawRider(ctx) {
    const r = this.rider;
    if (this.riderGo || !r || r.alpha <= 0.01) return;
    const sp = this._riderSp || (this._riderSp = this.riderSprite());
    ctx.globalAlpha = r.alpha;
    ctx.globalCompositeOperation = 'multiply';      // 和影人贴到幕上的叠法一样
    ctx.drawImage(sp.c, r.x - sp.ox, r.y - sp.oy, sp.w, sp.h);
  },
  riderSprite() {
    const r = this.rider, s = r.scale || 1, res = 2;
    const w = Math.ceil(660 * s), h = Math.ceil(560 * s), ox = w / 2, oy = h - 40 * s;   // 马的小画布 600×440，人骑在上头，四边再留一点
    const c = document.createElement('canvas'); c.width = w * res; c.height = h * res;
    const o = c.getContext('2d'); o.scale(res, res);
    const keep = [r.x, r.y, r.alpha, r.visible];
    r.x = ox; r.y = oy; r.alpha = 1; r.visible = true;
    try { r.draw(o, Stage.time, Stage.Lc); } finally { [r.x, r.y, r.alpha, r.visible] = keep; }
    return { c, w, h, ox, oy };
  },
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
    for (const a of this.arrows) {                                 // 箭：杆顺着飞的方向
      ctx.save(); ctx.strokeStyle = 'rgba(46,26,12,0.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a.x - a.vx * 0.045, a.y - a.vy * 0.045); ctx.lineTo(a.x, a.y); ctx.stroke();
      ctx.fillStyle = 'rgba(46,26,12,0.95)';
      ctx.beginPath(); ctx.arc(a.x, a.y, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    for (const g of this.shots) {                                // 火器：一闪，一团烟往上散
      if (g.t < 0.22) {
        const r = 70 * (1 - g.t / 0.22) + 20;
        ctx.save(); ctx.globalAlpha = 1 - g.t / 0.22;
        ctx.drawImage(NightArt.glow(light.fire), g.x - r, g.y - r, r * 2, r * 2);
        ctx.strokeStyle = light.fire; ctx.lineWidth = 4; ctx.lineCap = 'round';
        for (let k = 0; k < 6; k++) { const ang = k * Math.PI / 3 + g.x * 0.01; ctx.beginPath(); ctx.moveTo(g.x + Math.cos(ang) * 14, g.y + Math.sin(ang) * 14); ctx.lineTo(g.x + Math.cos(ang) * r * 1.7, g.y + Math.sin(ang) * r * 1.7); ctx.stroke(); }
        ctx.fillStyle = Stage.mix('glow', 'lamp', 0.5, 0.95);
        ctx.beginPath(); ctx.arc(g.x, g.y, 10, 0, Math.PI * 2); ctx.fill();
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
    // 敌兵是关下的人：爬梯子爬到半截也不换方向，签子一直从下面来（不然爬过半墙那一下，签子会从脚底一下跳到头顶）
    e.a.rodsUp = false;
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

  // ===== 自测（?autotest=1）：代替玩家：手里没水去水缸边按住 F，有水去敌兵冲的那段墙按 F =====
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
