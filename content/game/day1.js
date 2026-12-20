// =============================================================
// 第一日 · 叩关盘问（P3 写；接口见根目录 接口.md）
// -------------------------------------------------------------
// 演什么：守卒（玩家）在城头。四拨人一拨一拨从背景的山路走近，藏进山石，再从中景的山石后面走出来，到关下站定：
//   医者 → 教书先生 → 宣府逃来的军士 → 一骑一卒（打着龙旂、驾牌，喊“大驾回还，开关迎驾”）。
// 每一拨：守卒在喊话处按 F 喊“来者何人？”→ 来人自报 → 挑一句对口的问（问医者药，问先生书，问军士从哪来）
//   → 来人作答 →（军士、那一骑一卒）按 F 近看：特写贴到最前面，看帽子底下、衣领、腰间、鞋；真军士有网巾，冒充的没有
//   （特写用 P2 的 Puppets.closeup 画，和台上的影人是同一套样子）→ 定处置：放入 / 送回原卫 / 报上去。
//   问得不对口、处置错了，老军照敕提一句，再选。
// Tab 随时开关老军给的“盘问条”（写着正答和敕里的规矩，玩家不用自己懂这些）。
// 识破以后去门楼边报罗通，罗通说两句原文（剧情设计第 2 节），Flow.next() 进当夜。
// 改字、改问答：只改最上面的 DAY1。问答照 docs/盘问问答_出处.md（出处只写在注释里，游戏里不写）。
// 这个文件里还有 SceneKit（剧本小工具），night.js 也用它。
// =============================================================

// ---------- 数据：问答和这一段所有的字 ----------
// 出处：老军、罗通、守卒报信的话照旧版 quest/tasks.js（剧情设计第 2 节：家传十月初二敕“逐一审勘”“不许一概放入”；
// 八月二十一日敕“诈言大驾回还，胁尔开关，切勿轻听”；八月二十八日令谕；罗通“关门固，则京师亦固”）。
// 来人的身份、按身份出一问，都是演绎（方向文件第六节）。
const DAY1 = {
  limit: 420,                    // 倒计时（秒）：到 0 整局清零重来（剧情设计第 1 节）。正常玩约 3 到 4 分钟
  fail: undefined,               // 输了出的字：不写就用 content/text.js 的 TEXT.fail
  farSec: 7,                     // 来人在背景的山路上走几秒
  walk: 175,                     // 中景里走多快（像素/秒）
  open: [['老军', '朝廷有敕：逐一审勘，不许一概放入。']],
  slipHint: 'Tab 看盘问条',
  shout: '来者何人？',
  askTitle: '问他什么？',
  judgeTitle: '怎么处置？',
  verdicts: ['放入', '送回原卫', '报上去'],
  rule:    ['老军', '照敕，该回京的放入押送，该回原卫的送回，不许一概放入。'],   // 处置错了
  askRule: ['老军', '问医者药，问先生书，问军士从哪来。'],                      // 问得不对口

  // 问句。每一问要四样齐了才用：问句 q、真的答法 right、假的答法 fake、出处（只写在注释里，游戏里不写出处）。
  // 照 docs/盘问问答_出处.md（P8 12-19 15:30 核的）：
  asks: {
    // 1b：只问当归身（各书一致）。真答《脾胃论》“當歸身（和血養血）”，《医经小学》“身還養血”；假答“破血”没有一家说身破血
    yao: { q: '当归身入药，管什么？', right: '和血养血。', fake: '破血。', checked: true },
    // 3：李白《将进酒》，《河岳英灵集》《乐府诗集》《分类补注李太白诗》同句。
    shu: { q: '古来圣贤——', right: '皆寂寞，惟有饮者留其名。', fake: '古来圣贤……', checked: true },
    // 4：不考学问，照实答（家传，十月初二敕）
    wei: { q: '从哪个卫所来？往哪去？' },
    // 演绎（方向文件第六节：龙旂、驾牌也是真的）
    pai: { q: '驾牌拿来看看。' },
    // 备选（现在没有哪一拨用它）：《医经小学》十九畏歌“人參又忌五靈脂”（问句照原文写“又忌”，不写“最怕”）；
    // 假答取同一首歌里别的药（郁金、密陀僧、石脂、京三棱），不用藜芦（十八反里人参反藜芦，也是书上有的）
    can: { q: '人参又忌什么？', right: '五灵脂。', fake: '郁金。', checked: true },
  },

  // 四拨人。cast：[影人, 拿着的景片]（名字见 接口.md 第 4 节）；fit：哪几问算对口；reply：对口那一问怎么答
  //   （'right' 用真的答法，'fake' 用假的答法，字符串照说，[谁, 话] 换人说）；look：近看谁（影人名）；go：处置完往哪走
  visitors: [
    { who: '医者', cast: [['yizhe']], self: '医者，要回京城。',
      asks: ['yao', 'shu', 'wei'], fit: ['yao'], reply: { yao: 'right' }, stuckAsk: ['医者', '这……我只懂药。'],
      verdict: '放入', after: '派人押送赴京', go: 'in' },
    { who: '教书先生', cast: [['xiansheng']], self: '教书先生。',
      asks: ['shu', 'wei', 'yao'], fit: ['shu'], reply: { shu: 'right' }, stuckAsk: ['教书先生', '这……我只懂书。'],
      verdict: '报上去', go: 'in', wrong: { 放入: ['老军', '照敕，不许一概放入。'] } },
    { who: '军士', cast: [['junshi']], self: '宣府守城的军士。',
      asks: ['yao', 'wei', 'shu'], fit: ['wei'], reply: { wei: '宣府守城太苦，我带着家小逃回来了。' }, stuckAsk: ['军士', '我只知道从宣府守城逃回来。'],
      look: 'junshi', verdict: '送回原卫', go: 'back' },
    { who: '关下', cast: [['bubing', 'longqi'], ['qima', 'jiapai']], self: '大驾回还，开关迎驾！',
      light: 'dusk', music: 'standoff',
      asks: ['yao', 'shu', 'pai'], fit: ['yao', 'shu', 'pai'], reply: { yao: 'right', shu: 'right', pai: ['守卒', '驾牌是真的。'] },
      look: 'qima', verdict: '报上去', go: 'stay',
      wrong: { 放入: ['老军', '照敕：诈言大驾回还，胁尔开关，切勿轻听。'], 送回原卫: ['老军', '照敕：诈言大驾回还，胁尔开关，切勿轻听。'] } },
  ],

  // 关下的人手里举着的景片有多大：[左, 上, 宽]（景片自己的坐标，从手往上量；照 puppets.js 里 drawBanner、drawPlacard 的框）。
  // 只给 cardAvoid 用：对话卡、选择卡别挡住龙旂和驾牌
  held: { longqi: [-112, -436, 128], jiapai: [-36, -264, 72] },

  lookTags: ['帽子底下', '衣领', '腰间', '鞋'],   // 近看的四处（第一处看过，才出“返回”）
  lookBack: '返回',

  // 盘问条（Tab）：问句和正答从上面的 asks 取，这里只写标题和敕里的规矩
  slip: {
    title: '盘问条',
    who: [['yao', '医者　问药'], ['shu', '先生　问书'], ['wei', '军士　问从哪来、往哪去']],
    rules: ['回京的：放入，派人押送赴京', '宣府等处守城逃回的：送回原卫', '答不上的：报上去'],
  },

  // 识破以后：报罗通。守卒的话是旧版原句；罗通两句是令谕原文和他自己的话（家传）。罗通不看关下，只说这两句
  report: {
    hint: '报罗通',
    lines: [['守卒', '关下有人称大驾回还，要开关。'], ['罗通', '令谕有言：不分真伪，决不可听虏诈诱。'], ['罗通', '关门固，则京师亦固。']],
  },
};

// ---------- 剧本小工具（day1、night 共用） ----------
// 一段戏的经过写成生成器（function*）：yield 一次 = 等一个逻辑帧。owner.clock 是那一段自己的秒表，由它的 update(dt) 往上加。
const SceneKit = {
  *wait(owner, sec) { const end = owner.clock + sec; while (owner.clock < end) yield; },
  *until(fn) { while (!fn()) yield; },
  *say(who, text, actor) { let ok = false; Flow.say(who, text, () => { ok = true; }, actor); while (!ok) yield; },   // actor：气泡尾巴指着谁（可不给）
  *lines(list) { for (const [who, text] of list) yield* SceneKit.say(who, text); },
  *choose(title, options) { let pick = -1; Flow.choose(title, options, i => { pick = i; }); while (pick < 0) yield; return pick; },
  // 几件事同时走：jobs = [{ gen, done }]，每帧推一下
  step(jobs) { for (const j of jobs) if (!j.done && j.gen.next().done) j.done = true; return jobs.filter(j => !j.done); },
  // 右上角的倒计时（小字，不抢戏）
  clock(ctx, left) {
    const s = Math.max(0, Math.ceil(left));
    const night = Stage.lightName === 'night';
    U.text(ctx, Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), 1868, 58, 34,
      s <= 30 ? 'rgba(178,40,24,0.85)' : night ? 'rgba(244,226,190,0.6)' : 'rgba(64,32,14,0.55)', { align: 'right', bold: true });
  },
};

// ---------- 近看：用 P2 的 Puppets.closeup 把这个人的某一处放大画进框里（和台上的影人同一套样子） ----------
// 真军士（junshi）网巾裹着头发、网眼透光；冒充的（qima）帽沿下头发散着、没有网巾（《明史·舆服志》“人無貴賤，皆裹網巾”）。
// 别处两个人都看不出毛病；不提示答案。还没点哪一处时，先看大头像。
const LOOK_BOX = { x: 120, y: 64, w: 1200, h: 952 };
const LOOK_VIEW = {                  // 看哪一处：Puppets.closeup 的部位、放大几倍、画面再往右 dx、往下 dy（像素）
  all:       ['hat', 6, 0, -110],
  '帽子底下': ['hat', 9, 0, -180],
  '衣领':     ['collar', 7, 0, -60],
  '腰间':     ['waist', 7, 0, 0],
  '鞋':       ['shoes', 7, 100, 60],
};

// ---------- 这一段 ----------
const Day1Scene = {
  title: '第一日 · 叩关',
  light: 'day',
  music: 'day',

  start() {
    const P = Stage.P;
    this.clock = 0; this.left = DAY1.limit; this.failed = false; this.jobs = []; this.cast = []; this.members = [];
    this.slipOpen = false; this.look = null; this.want = null; this.wantTitle = ''; this.wait = null; this.goal = null;
    this.hintOff = 0; this.bot = null;
    this.laojun = this.put('laojun', { x: P.laojun.x, y: Stage.TOP, facing: -1, z: 20 });
    this.luo = this.put('luotong', { x: P.luotong.x, y: Stage.TOP, facing: 1, z: 20 });
    // 镜头往左偏 200（三层总方案第 6 条）：城墙左头落在画面 37% 处，左边留给关外，看得见来人从远处走近
    Stage.cam.bias = -200;
    Stage.cam.x = U.clamp(Flow.player.x - Stage.W / 2 + (Flow.player.facing || 1) * 60 - 200, 0, Stage.WORLD - Stage.W);
    Flow.control = true;
    this.spawn(this.script());
  },

  update(dt) {
    if (this.failed) return;
    this.clock += dt;
    this.left -= dt;
    if (this.left <= 0) { this.failed = true; Flow.fail(DAY1.fail); return; }
    if (Keys.hit('look')) { this.slipOpen = !this.slipOpen; if (this.hintOff) { Flow.hint(''); this.hintOff = 0; } }
    if (this.hintOff && this.clock > this.hintOff) { Flow.hint(''); this.hintOff = 0; }
    if (this.look) this.lookStep(dt);
    this.members.forEach(m => this.carry(m));
    this.jobs = SceneKit.step(this.jobs);
  },

  draw(ctx) {
    if (this.look) this.drawLook(ctx);
    if (this.slipOpen) this.drawSlip(ctx);
    SceneKit.clock(ctx, this.left);
  },

  zones() {
    if (!this.look) return [];
    return this.lookTags().map((t, i) => ({ id: t, i, x: 1420, y: 250 + i * 116, w: 330, h: 92 }));
  },

  // 对话卡、选择卡别挡住关下被问的人（Flow.cardBox 照这些方块把卡挪到旁边）：屏幕坐标，
  // 每个人一块（从头顶到脚底；骑马的连马一起），手里举着的龙旂、驾牌另一块
  cardAvoid() {
    const H = Stage.H, out = [], P = typeof Puppets !== 'undefined' ? Puppets : null;
    for (const m of this.members) {
      const a = m.a;
      if (!a || a.layer !== 'mid' || a.visible === false || a.alpha < 0.3) continue;
      const k = a.scale || 1, rider = m.name === 'qima';
      const head = P && P.pointOf ? P.pointOf(a, 'head', 0, -100) : null;
      const top = Math.min(head ? head.y : Infinity, a.y - (rider ? 1.35 : 1.05) * H * k);
      const hw = (rider ? 0.66 : 0.32) * H * k, sx = Stage.screenX('mid', a.x);
      out.push({ x: sx - hw, y: top, w: hw * 2, h: a.y - top });
      const box = m.p && m.p.def && DAY1.held[m.p.def.name];
      const pt = box && P && P.hand ? P.hand(a, m.p.hand) : null;
      if (pt) {
        const xa = Stage.screenX('mid', pt.x + pt.f * box[0] * pt.sc), xb = Stage.screenX('mid', pt.x + pt.f * (box[0] + box[2]) * pt.sc);
        out.push({ x: Math.min(xa, xb), y: pt.y + box[1] * pt.sc, w: Math.abs(xb - xa), h: -box[1] * pt.sc });
      } else if (box) out.push({ x: sx - 0.4 * H * k, y: a.y - 1.6 * H * k, w: 0.8 * H * k, h: 1.6 * H * k });
    }
    return out;
  },

  click(x, y) {
    if (!this.look || Flow.busy()) return;
    const z = UI.hit(this.zones(), x, y);
    if (z) this.pick(z.i);
  },

  end() {
    this.cast.forEach(a => a.remove());
    this.cast = []; this.members = []; this.jobs = [];
    if (this.look) Stage.focus(false);
    this.look = null; this.slipOpen = false;
    Flow.hint('');
  },

  // ===== 经过 =====
  *script() {
    const V = DAY1.visitors;
    yield* SceneKit.wait(this, 3.0);                      // 等幕上的字卡（Flow 出，2.8 秒）过去
    for (const [who, text] of DAY1.open) yield* this.talk(this.laojun, who, text);
    Flow.hint('按 F 跳过下山 · Tab 看盘问条'); this.hintOff = this.clock + 9;
    this.far = this.spawn(this.walkFar(V[0]));
    for (let i = 0; i < V.length; i++) {
      const before = new Set(this.members);
      // 甲 12-19：Shift + Enter 跳过这一个人的盘问，直接到下一个人；最后一个人跳过就直接进当夜
      const skipped = yield* this.skippable(this.visit(V, i));
      if (skipped) {
        this.skipClean(before);
        if (i === V.length - 1) { Flow.next(); return; }
      }
    }
    if (yield* this.skippable(this.report())) this.skipClean(new Set(this.members));
    Flow.next();
  },

  // 一个人：等背景里那一拨藏进山石 → 中景里走出来 → 盘问 → 处置
  *visit(V, i) {
    const v = V[i];
    yield* SceneKit.until(() => this.far.done);           // 背景里那一拨藏进山石了
    yield* SceneKit.wait(this, 0.5);
    if (v.music) Sfx.music(v.music);
    const g = yield* this.walkNear(v);                    // 中景里从山石后面走出来，到关下站定
    if (V[i + 1]) this.far = this.spawn(this.walkFar(V[i + 1]));   // 下一拨已经在远处的山路上了
    yield* this.question(v, g);
    if (v.go !== 'stay') this.spawn(this.leave(g, v.go));
  },

  // 包一层：每帧先看有没有按 Shift + Enter，按了就丢下这一段（返回 true）
  *skippable(gen) {
    for (;;) {
      if (!(typeof Game !== 'undefined' && Game.demo) && Keys.hit('skip')) { try { gen.return(); } catch (e) {} return true; }
      if (gen.next().done) return false;
      yield;
    }
  },

  // 跳过以后收拾：对话、选项、近看、提示都关掉，这一个人从台上撤掉，守卒能走
  skipClean(before) {
    Flow._say = null; Flow._queue = []; Flow._choice = null;
    if (this.look) { this.look = null; Stage.focus(false); }
    this.want = null; this.wait = null; this.goal = null;
    for (const m of this.members.slice()) if (!before.has(m) && m.a.layer === 'mid') this.drop(m);
    for (const a of [Flow.player, this.laojun, this.luo]) if (a && a.act !== 'walk') a.act = 'stand';
    Flow.hint(''); this.hintOff = 0;
    Flow.control = true;
    if (typeof Input !== 'undefined' && Input.flush) Input.flush();
  },

  // 一拨人：喊话 → 自报 → 问 → 答 →（近看）→ 处置
  *question(v, g) {
    const P = Stage.P, me = Flow.player;
    const sp = (g.find(m => m.name === 'qima') || g[0]).a;      // 说话的那个（一骑一卒里是骑马的）
    yield* this.press(P.hail.x, 150, '喊话', me);
    Flow.control = false;
    me.face(-1);
    yield* this.talk(me, '守卒', DAY1.shout, 'shout');
    yield* this.talk(sp, v.who, v.self);
    for (;;) {
      const k = v.asks[yield* this.choose(DAY1.askTitle, v.asks.map(id => DAY1.asks[id].q), v.asks.indexOf(v.fit[0]))];
      if (!v.fit.includes(k)) { if (v.stuckAsk) yield* this.talk(sp, v.stuckAsk[0], v.stuckAsk[1], v.stuckAsk[2]); yield* this.talk(this.laojun, ...DAY1.askRule); continue; }
      const r = v.reply[k], a = DAY1.asks[k];
      if (Array.isArray(r)) yield* this.talk(r[0] === '守卒' ? me : sp, r[0], r[1]);
      else yield* this.talk(sp, v.who, r === 'right' ? a.right : r === 'fake' ? a.fake : r);
      if (r === 'fake' && v.stuckFake) yield* this.talk(sp, v.stuckFake[0], v.stuckFake[1], v.stuckFake[2]);   // 答不上：往后缩半步（shrink）
      break;
    }
    if (v.look) {
      yield* this.press(P.hail.x, 400, '近看', sp);
      yield* this.closeup(v.look);
    }
    for (;;) {
      const pick = DAY1.verdicts[yield* this.choose(DAY1.judgeTitle, DAY1.verdicts, DAY1.verdicts.indexOf(v.verdict))];
      if (pick === v.verdict) break;
      yield* this.talk(this.laojun, ...((v.wrong && v.wrong[pick]) || DAY1.rule));
    }
    if (v.after) { Flow.hint(v.after); this.hintOff = this.clock + 3; }
    Flow.control = true;
  },

  // 识破以后：去门楼边报罗通（走到就说，不用按键）
  *report() {
    const me = Flow.player, luo = this.luo;
    Flow.control = true;
    Flow.hint(DAY1.report.hint); this.hintOff = 0;
    this.goal = luo.x;
    // 甲 12-19 22:28：这里“卡住了”——提示只有“报罗通”，看不出要往右走到罗通身边。不动 4 秒，守卒自己走过去
    let still = 0, lastX = me.x, auto = false;
    for (;;) {
      if (!Flow.busy() && Flow.near(luo.x, 130)) break;
      if (!auto) {
        still = Math.abs(me.x - lastX) < 1 ? still + 1 / 60 : 0; lastX = me.x;
        if (still > 4 && !Flow.busy()) { auto = true; Flow.control = false; me.walkTo(luo.x + (me.x < luo.x ? -110 : 110), CONFIG.walkSpeed * 0.8); }
      }
      yield;
    }
    if (me.walk) me.walk = null;
    this.goal = null;
    Flow.control = false; Flow.hint('');
    me.face(luo.x > me.x ? 1 : -1);
    luo.face(me.x > luo.x ? 1 : -1);
    for (const [who, text] of DAY1.report.lines) yield* this.talk(who === '罗通' ? luo : me, who, text);
    yield* SceneKit.wait(this, 0.6);
  },

  // 背景：小的、淡的，沿 Stage.P.road 从山口走到山石后面藏起来
  *walkFar(v) {
    if (v.light) Stage.light(v.light, 8);
    const road = Stage.P.road;
    // 远处的小人最淡（三层总方案第三节）：不透明度 0.5，低于 0.6 签子自动不画
    const g = v.cast.map(([name, prop], i) => this.member(name, prop, { layer: 'bg', x: road[0].x, y: road[0].y, scale: road[0].s, z: 4 + i, alpha: 0.5 }, i * 0.05));
    const t0 = this.clock;
    for (;;) {
      if (((typeof Game !== 'undefined' && Game.demo) && this.clock - t0 > 0.6) || Keys.hit('act')) {   // 按 F 跳过下山（整包任务 一-9）；演示里直接跳
        for (const m of g) { const p = Stage.along(road, 1); m.a.x = p.x; m.a.y = p.y; m.a.scale = p.s; m.a.act = 'stand'; m.a.drive = 0; }
        break;
      }
      let all = true;
      for (const m of g) {
        const t = U.clamp((this.clock - t0) / DAY1.farSec - m.lag, 0, 1);
        const p = Stage.along(road, t), q = Stage.along(road, Math.min(1, t + 0.02));
        if (t < 1) all = false;
        m.a.step += Math.hypot(p.x - m.a.x, p.y - m.a.y) / Math.max(0.1, p.s);   // 走路的节奏按缩小前的步子算
        m.a.x = p.x; m.a.y = p.y; m.a.scale = p.s;
        if (Math.abs(q.x - p.x) > 0.5) m.a.facing = q.x > p.x ? 1 : -1;
        m.a.act = m.name === 'qima' ? 'rideWalk' : 'walk';
        m.a.drive = t < 1 ? m.a.facing : 0; m.a.driveSpeed = 0.001;   // 让 Actor 知道他在走（moving），位置还是这里定
      }
      if (all) break;
      yield;
    }
    g.forEach(m => this.drop(m));
  },

  // 中景：正常大小，从山石后面（x 小于 Stage.P.hide.x）走出来，走到关下站定。两个人时步兵在前（靠关门）
  *walkNear(v) {
    const P = Stage.P, spots = v.cast.length > 1 ? [P.below.x - 100, P.below.x - 300] : [P.below.x];
    let left = v.cast.length;
    const g = v.cast.map(([name, prop], i) => {
      const m = this.member(name, prop, { layer: 'mid', x: P.hide.x - 120 - i * 190, y: Stage.GROUND, facing: 1, z: 30 + i }, 0);
      m.a.walkTo(spots[i], DAY1.walk, () => { left--; m.a.act = name === 'qima' ? 'ride' : 'stand'; });
      if (name === 'qima') m.a.act = 'rideWalk';
      return m;
    });
    while (left > 0) yield;
    return g;
  },

  // 处置完：放入、报上去的进券门（淡掉）；送回原卫的转身走回山石后面
  *leave(g, how) {
    const P = Stage.P;
    let left = g.length;
    for (const m of g) {
      if (how === 'in') m.a.walkTo(P.gate.x, DAY1.walk, () => left--);
      else { m.a.face(-1); m.a.walkTo(P.hide.x - 160, DAY1.walk * 1.2, () => left--); }
    }
    while (left > 0) yield;
    if (how === 'in') {
      const t0 = this.clock;
      while (this.clock - t0 < 0.6) { g.forEach(m => { m.a.alpha = 1 - (this.clock - t0) / 0.6; }); yield; }
    }
    g.forEach(m => this.drop(m));
  },

  // 近看：特写贴到最前面，后面虚下去；看过帽子底下才出“返回”
  *closeup(who) {
    Stage.focus(true);
    this.look = { who, sel: 0, spot: null, seen: {}, t: 0, done: false };
    while (!this.look.done) yield;
    this.look = null;
    Stage.focus(false);
  },

  lookTags() { return DAY1.lookTags.concat(this.look && this.look.seen[DAY1.lookTags[0]] ? [DAY1.lookBack] : []); },

  pick(i) {
    const L = this.look, tag = this.lookTags()[i];
    if (!L || !tag) return;
    L.sel = i;
    if (tag === DAY1.lookBack) { L.done = true; return; }
    if (L.spot !== tag) L.t = 0;
    L.spot = tag; L.seen[tag] = true;
  },

  lookStep(dt) {
    const L = this.look, n = this.lookTags().length;
    if (!Flow.busy()) {
      if (Keys.hit('up') || Keys.hit('left')) L.sel = (L.sel + n - 1) % n;
      if (Keys.hit('down') || Keys.hit('right')) L.sel = (L.sel + 1) % n;
      if (Keys.hit('act')) this.pick(L.sel);
    }
    L.t += dt;
  },

  drawLook(ctx) {
    const L = this.look, B = LOOK_BOX, v = LOOK_VIEW[L.spot] || LOOK_VIEW.all;
    paperPanel(ctx, B.x - 14, B.y - 14, B.w + 28, B.h + 28, 0.97);
    if (typeof Puppets !== 'undefined' && Puppets.closeup) {
      const pad = 400;                                             // closeup 把部位摆在它那个框的正中：框放大一圈再挪，就能挪画面
      ctx.save();
      ctx.beginPath(); ctx.rect(B.x, B.y, B.w, B.h); ctx.clip();
      ctx.globalAlpha = U.clamp(L.t / 0.3, 0, 1);                 // 换一处时淡入
      Puppets.closeup(ctx, L.who, v[0], B.x + v[2] - pad, B.y + v[3] - pad, B.w + 2 * pad, B.h + 2 * pad, { zoom: v[1], facing: 1 });
      ctx.restore();
    }
    const tags = this.lookTags(), hot = UI.hover(this.zones());
    this.zones().forEach((z, i) => UI.button(ctx, z, tags[i], i === L.sel || hot === z, { size: 38 }));
  },

  // 盘问条：问句和正答从 DAY1.asks 取。放在屏幕上方（城头那一条），不和下面的对话卡、选择卡（y 420 往下）叠在一起
  drawSlip(ctx) {
    const S = DAY1.slip, A = DAY1.asks, x = 36, y = 92, w = 404, h = 806;
    paperPanel(ctx, x, y, w, h, 0.95);
    U.text(ctx, S.title, x + 28, y + 46, 34, '#7a2414', { align: 'left', bold: true });
    let cy = y + 98;
    ctx.save();
    for (const [id, head] of S.who) {
      U.text(ctx, head, x + 28, cy, 29, 'rgba(52,26,12,0.96)', { align: 'left', bold: true }); cy += 38;
      if (!A[id].right) { cy += 14; continue; }
      ctx.font = U.font(25);
      U.wrap(ctx, A[id].q, w - 84).forEach(l => { U.text(ctx, l, x + 52, cy, 25, 'rgba(58,32,16,0.88)', { align: 'left' }); cy += 34; });
      ctx.font = U.font(25, true);
      U.wrap(ctx, '——' + A[id].right, w - 84).forEach(l => { U.text(ctx, l, x + 52, cy, 25, '#8a2a16', { align: 'left', bold: true }); cy += 34; });
      cy += 16;
    }
    cy += 8;
    ctx.strokeStyle = 'rgba(90,58,28,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 28, cy); ctx.lineTo(x + w - 28, cy); ctx.stroke(); cy += 34;
    ctx.font = U.font(25, true);
    for (const r of S.rules) {
      U.wrap(ctx, r, w - 64).forEach(l => { U.text(ctx, l, x + 32, cy, 25, 'rgba(52,26,12,0.92)', { align: 'left', bold: true }); cy += 38; });
    }
    ctx.restore();
  },

  // ===== 小工具 =====
  spawn(gen) { const j = { gen, done: false }; this.jobs.push(j); return j; },
  put(name, opt) {
    const a = Stage.actor(name, Object.assign({ layer: 'mid', y: Stage.GROUND, facing: 1, z: 30 }, opt));
    this.cast.push(a);
    return a;
  },
  // 一个人和他拿着的景片：景片设了 holder 就自己跟着他的手（P2 的画法），这里只让它跟着人一起淡入淡出
  member(name, prop, opt, lag) {
    const m = { name, a: this.put(name, opt), p: prop ? this.put(prop, Object.assign({}, opt, { z: opt.z + 0.5 })) : null, lag };
    if (m.p) m.p.holder = m.a;
    this.members.push(m);
    return m;
  },
  carry(m) { if (m.p) m.p.alpha = m.a.alpha; },
  drop(m) {
    for (const a of [m.a, m.p]) { if (!a) continue; a.remove(); this.cast = this.cast.filter(b => b !== a); }
    this.members = this.members.filter(n => n !== m);
  },
  // 说一句：说话的人换成说话的动作，说完换回来
  *talk(actor, who, text, act) {
    const was = actor.act;
    actor.act = act || 'answer';
    yield* SceneKit.say(who, text, actor);
    actor.act = was && was !== 'walk' ? was : 'stand';
  },
  *choose(title, options, want) {
    this.want = want; this.wantTitle = title;
    const i = yield* SceneKit.choose(title, options);
    this.want = null;
    return i;
  },
  // 等守卒走到 x 附近按 F（那一刻在 target 头上出“F label”）
  *press(x, r, label, target) {
    this.wait = { x, r };
    for (;;) {
      if (!Flow.busy() && Flow.near(x, r)) {
        Flow.prompt(target, label);
        if (Keys.hit('act')) break;
      }
      yield;
    }
    this.wait = null;
  },

  // ===== 自测（?autotest=1）：代替玩家按键。每种选择先选错一次，再选对 =====
  autoplay() {
    const b = this.bot || (this.bot = { key: null, n: 0, cool: 0, walk: null, wrong: {} });
    const tap = code => { Input.simulate(code, true); b.key = code; b.n = 3; };
    const stop = () => { if (b.walk) { Input.simulate(b.walk, false); b.walk = null; } };
    if (b.key) { if (--b.n <= 0) { Input.simulate(b.key, false); b.key = null; b.cool = 16; } return; }
    if (b.cool > 0) { b.cool--; return; }
    if (Flow.busy()) {
      stop();
      if (this.want === null) return Autotest.readOk() ? tap('KeyF') : undefined;
      let i = this.want;
      if (!(typeof Game !== 'undefined' && Game.demo) && !b.wrong[this.wantTitle]) { b.wrong[this.wantTitle] = true; i = (i + 1) % 3; }
      if (!Autotest.readOk(i)) return;
      return tap('Digit' + (i + 1));
    }
    if (this.look) { this.look.sel = this.look.seen[DAY1.lookTags[0]] ? this.lookTags().length - 1 : 0; return tap('KeyF'); }
    const x = this.wait ? this.wait.x : this.goal;
    if (x === null || x === undefined) return stop();
    if (!Flow.near(x, 50)) {
      const code = Flow.player.x < x ? 'KeyD' : 'KeyA';
      if (b.walk !== code) { stop(); Input.simulate(code, true); b.walk = code; }
      return;
    }
    stop();
    if (this.wait) tap('KeyF');
  },
};

if (typeof Scenes !== 'undefined') Scenes.add('day1', Day1Scene);
