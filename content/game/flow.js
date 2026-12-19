// =============================================================
// 整局流程：首页 → 开头（幕布亮起、三层一层层立起来）→ 第一日（P3 的 day1）→ 当夜（P3 的 night）
//          → 第七日（报罗通、开关、一骑一卒出关）→ 结尾（火把一支支点起来；结尾页：右边原文、左边白话）。
// 幕和幕之间（甲 12-19 15:20 定的）：两边红幕布往中间拉上（1 秒）→ 全场灯灭（1 秒）→ 灯亮 → 幕布慢慢拉开（1.5 秒）。
//   用在第一日→当夜、当夜→第七日、第七日→结尾；首页跳到“叩关”“当夜”也从“灯亮、幕布拉开”进。这几秒里不收按键。
//   幕全黑的时候摆好下一段（调它的 start），拉开时景、人、光都已经换好。大幕的画法照《皮影格斗》content/theme.js 的 drawCurtain。
// 还管：对话卡、选择卡、F 提示、上方一行提示、每段开头的字卡、键位卡、Esc 暂停、输了重来、慢放。
// 对话是问礼那样的气泡，尾巴指着说话的影人，一个字一个字出（按 F 先出完，再按翻句）；选择卡是气泡加一条一行的选项条。
//   这一段写了 cardAvoid()（屏幕上要露出来的方块，比如关下骑马的人、龙旂）时，气泡和选择卡躲开它们（见下面 place）。
// P3 的段怎么接进来、能调哪些函数，见《接口.md》第 5 节。地址加 ?scene=day1 直接进那一段。画面上的字都在 content/text.js。
// =============================================================
const Flow = {
  ORDER: ['opening', 'day1', 'night', 'day7', 'ending'],
  CURTAIN_BETWEEN: ['day1', 'night', 'day7'],          // 从这几段往下走时拉幕
  // 每一段没写时用的光、音乐、环境声
  DEFAULTS: {
    opening: { light: 'day', music: 'day', amb: ['windDay'] },
    day1: { light: 'day', music: 'day', amb: ['windDay'] },
    night: { light: 'night', music: 'night', amb: ['windNight', 'wallWork', 'enemy'] },
    day7: { light: 'dawn', music: 'day', amb: ['windDay'] },
    ending: { light: 'night', music: 'end', amb: ['windNight'] },
  },
  mode: 'title',            // 'title' 首页 | 'play' 在演
  paused: false,
  name: null, scene: null, t: 0,
  player: null, control: false,
  dark: 0,                  // 幕布有多暗（0 亮，1 全黑）：开头“幕布亮起”用
  trans: null,              // 正在拉幕：{ phase: 'close'|'dark'|'light'|'open', t, to }
  curtain: 0,               // 大幕拉上了几成（0 全开，1 全合）
  blackout: 0,              // 全场灯灭（0 亮，1 全黑），盖在大幕上面
  _say: null, _queue: [], _choice: null, _hint: '', _prompts: [], _caption: null,
  keycard: null, keycardShown: false,
  slowLeft: 0, failing: null, titleSel: 0, titleT: 0,
  TRANS: { close: 1.0, dark: 1.0, light: 0.45, open: 1.5 },

  // ---------------- 开机 ----------------
  boot() {
    Stage.init();
    const jump = Game.params.get('scene');
    if (jump && this.ORDER.includes(jump)) this.begin(jump);
    else this.toTitle();
  },
  toTitle() {
    this.endScene();
    this.mode = 'title'; this.paused = false; this.titleT = 0; this.trans = null; this.curtain = 0; this.blackout = 0;
    Stage.rise = { bg: 1, mid: 1, fg: 1 };
    Stage.light('dusk', 0); Stage.cam.look = 1300; Stage.cam.follow = null;
    Sfx.stopAll();
    if (this.player) this.player.visible = false;
  },
  // 开一局：从哪一段开始。开演从“幕布亮起”起；跳到某一段从“灯亮、幕布拉开”起
  begin(name) {
    this.mode = 'play'; this.paused = false; this.keycardShown = false;
    if (name === 'opening') { this.trans = null; this.curtain = 0; this.blackout = 0; this.start(name); return; }
    this.start(name);
    this.curtain = 1; this.blackout = 1;
    this.trans = { phase: 'light', t: 0, to: null, ctrl: this.control };
    this.control = false;
  },

  // ---------------- 一段一段 ----------------
  start(name) {
    this.endScene();
    this.name = name;
    this.scene = Scenes.get(name) || this.missingScene(name);
    this.t = 0;
    this._say = null; this._queue = []; this._choice = null; this._hint = ''; this._prompts = []; this._caption = null;
    this.failing = null; this.slowLeft = 0; Game.timeScale = 1;
    if (name === 'opening' || name === 'day1' || name === 'night') Stage.resetProps();
    if (name !== 'night') Stage.campfire = 0;
    Stage.rise = { bg: 1, mid: 1, fg: 1 };
    this.dark = 0;
    const D = this.DEFAULTS[name] || {}, S = this.scene;
    Stage.light(S.light || D.light || 'day', 0);
    Sfx.music(S.music !== undefined ? S.music : D.music);
    Sfx.amb(S.amb || D.amb || []);
    this.placePlayer();
    Stage.cam.follow = this.player; Stage.cam.look = null;
    Stage.cam.x = U.clamp(this.player.x - Stage.W / 2, 0, Stage.WORLD - Stage.W);
    this.control = true;
    const title = S.title !== undefined ? S.title : TEXT.titles[name];
    if (title && name !== 'opening') this.caption(title, '', 2.8);
    try { if (S.start) S.start(); } catch (e) { Game.reportError(e && e.stack ? e.stack : String(e)); }
    if (!this.keycardShown && (name === 'day1' || name === 'night')) { this.keycardShown = true; this.keycard = { t: 0, from: this.player.step }; }
  },
  endScene() {
    if (this.scene && this.scene.end) { try { this.scene.end(); } catch (e) { Game.reportError(e && e.stack ? e.stack : String(e)); } }
    this.scene = null;
    Stage.clearScene();
    Stage.cam.look = null;
    Game.timeScale = 1;
  },
  // 这一段做完，进下一段（第一日、当夜、第七日之后拉幕）
  next() {
    if (this.trans) return;
    const i = this.ORDER.indexOf(this.name);
    if (i < 0 || i >= this.ORDER.length - 1) { this.toTitle(); return; }
    const to = this.ORDER[i + 1];
    if (this.CURTAIN_BETWEEN.includes(this.name)) this.curtainTo(to);
    else this.start(to);
  },
  curtainTo(to) {
    this.trans = { phase: 'close', t: 0, to };
    this.control = false;
    if (this.player) this.player.drive = 0;
    Input.flush();
  },
  // 输了（倒计时到 0）：出一行字，拉幕，从第一日重来（剧情设计第 1 节）
  fail(msg) {
    if (this.failing || this.trans) return;
    this.failing = { t: 0, msg: msg || TEXT.fail };
    this.control = false;
    this.caption(this.failing.msg, '', 2.6);
  },
  placePlayer() {
    if (!this.player) {
      this.player = Stage.actor('shouzu', { x: Stage.P.hail.x, y: Stage.TOP, facing: -1, z: 20 });
      this.player.keep = true;
    }
    const p = this.player;
    if (!Stage.layers.mid.includes(p)) { Stage.add('mid', p); Stage.actors.push(p); }
    p.visible = true; p.x = Stage.P.hail.x; p.y = Stage.TOP; p.facing = -1; p.act = 'stand'; p.walk = null; p.drive = 0; p.hold = false; p.alpha = 1;
  },
  // P3 的段还没写好时，占位：出一行字，6 秒后进下一段（按 F 也行）
  missingScene(name) {
    return {
      title: TEXT.titles[name],
      start() { Flow.hint(TEXT.titles[name] + TEXT.missing); },
      update() { if (Flow.t > 6 || (Flow.t > 1 && Keys.hit('act'))) Flow.next(); },
    };
  },

  // ---------------- 给各段用的 ----------------
  // actor（可不给）= 说话的是台上哪个影人，气泡的尾巴指着他；不给就按名字找（见 speakerOf）
  say(name, text, done, actor) { this._queue.push({ name, text, done, actor }); if (!this._say) this.nextLine(); },
  lines(list, done) { list.forEach((l, i) => this._queue.push({ name: l[0], text: l[1], actor: l[2], done: i === list.length - 1 ? done : null })); if (!this._say) this.nextLine(); },
  nextLine() { const l = this._queue.shift(); this._say = l ? Object.assign({ t: 0, k: 0, wait: 0 }, l) : null; },
  choose(title, options, pick) { this._choice = { title, options, pick, sel: 0, t: 0, popT: 1, lastSel: 0 }; },
  busy() { return !!(this._say || this._choice || this.trans); },
  hint(text) { this._hint = text || ''; },
  prompt(target, label) { this._prompts.push({ target, label }); },
  near(x, r) { return !!this.player && Math.abs(this.player.x - x) < r; },
  slow(k, sec) { Game.timeScale = k; this.slowLeft = sec; },
  caption(text, sub, dur) { this._caption = { text, sub: sub || '', t: 0, dur: dur || 3 }; },

  // ---------------- 每帧 ----------------
  update() {
    const dt = 1 / CONFIG.fps;
    Sfx.update(dt);
    const clicks = Input.takeClicks();
    if (this.mode === 'title') { this.updateTitle(dt, clicks); Stage.update(dt); return; }
    if (this.trans) { this.updateTrans(dt); Stage.update(dt); return; }       // 拉幕的这几秒：不收按键，这一段不走
    if (Keys.hit('pause')) { this.paused = !this.paused; Input.flush(); return; }
    if (this.paused) { this.updatePause(clicks); return; }
    this.t += dt;
    if (this.slowLeft > 0) { this.slowLeft -= dt / Math.max(0.05, Game.timeScale); if (this.slowLeft <= 0) Game.timeScale = 1; }
    if (this._caption && (this._caption.t += dt) > this._caption.dur) this._caption = null;
    if (this.failing) {
      this.failing.t += dt;
      Stage.update(dt);
      if (this.failing.t > 2.6) { this.failing = null; this.curtainTo('day1'); }
      return;
    }
    const rest = this.updateCards(dt, clicks);
    const p = this.player, can = this.control && !this.busy();
    if (p) {
      p.drive = can ? Keys.dir() : 0;
      p.driveSpeed = CONFIG.walkSpeed;
      if (can && p.drive && p.act === 'stand') p.act = 'walk';
      if (!p.drive && !p.walk && p.act === 'walk') p.act = 'stand';
    }
    this._prompts = [];
    const S = this.scene;
    try {
      if (S && S.click) for (const c of rest) S.click(c.x, c.y);
      if (S && S.update) S.update(dt);
    } catch (e) { Game.reportError(e && e.stack ? e.stack : String(e)); }
    Stage.update(dt);
    if (p && this.control) p.x = U.clamp(p.x, Stage.P.topL, Stage.P.topR);
    if (this.keycard) {
      const k = this.keycard;
      k.t += dt;
      if (!k.out && (k.t > 14 || (p && p.step - k.from > 170))) k.out = k.t;
      if (k.out && k.t - k.out > 0.8) this.keycard = null;
    }
  },
  // 拉幕：合上 → 灯灭（这时摆好下一段）→ 灯亮 → 拉开
  updateTrans(dt) {
    const T = this.trans, D = this.TRANS;
    T.t += dt;
    if (this.player) this.player.drive = 0;
    if (T.phase === 'close') {
      this.curtain = U.ease(T.t / D.close);
      if (T.t >= D.close) { T.phase = 'dark'; T.t = 0; }
    } else if (T.phase === 'dark') {
      this.blackout = U.clamp(T.t / 0.35, 0, 1);
      if (T.to && T.t >= 0.4) { const to = T.to; T.to = null; this.start(to); T.ctrl = this.control; this.control = false; }
      if (T.t >= D.dark) { T.phase = 'light'; T.t = 0; }
    } else if (T.phase === 'light') {
      this.blackout = 1 - U.clamp(T.t / D.light, 0, 1);
      if (T.t >= D.light) { T.phase = 'open'; T.t = 0; }
    } else {
      this.curtain = 1 - U.ease(T.t / D.open);
      if (T.t >= D.open) { this.trans = null; this.curtain = 0; this.blackout = 0; this.control = T.ctrl === undefined ? true : T.ctrl; Input.flush(); }
    }
  },
  // 对话卡、选择卡吃掉的按键和点击；没吃掉的点击还给这一段
  updateCards(dt, clicks) {
    if (this._say) {
      const s = this._say, n = s.text.length;
      s.t += dt;
      if (s.k < n) { s.wait -= dt; while (s.wait <= 0 && s.k < n) { s.k++; s.wait += this.beat(s.text, s.k - 1); } }   // 一个字一个字出
      if (s.t > 0.25 && (Keys.hit('act') || Keys.hit('ok') || clicks.length)) {
        if (s.k < n) s.k = n;                                  // 按一下先把这一句出完，再按一下才翻句
        else { const done = s.done; this.nextLine(); if (done) done(); }
      }
      return [];
    }
    if (this._choice) {
      const c = this._choice, n = c.options.length;
      c.t += dt;
      let pick = -1;
      if (Keys.hit('up') || Keys.hit('left')) c.sel = (c.sel + n - 1) % n;
      if (Keys.hit('down') || Keys.hit('right')) c.sel = (c.sel + 1) % n;
      for (let i = 0; i < Math.min(3, n); i++) if (Keys.hit(String(i + 1))) pick = i;
      if (c.t > 0.25 && (Keys.hit('act') || Keys.hit('ok'))) pick = c.sel;
      const zs = this.choiceZones();
      if (Input.takeMouseMove()) { const h = UI.hover(zs); if (h) c.sel = h.i; }
      for (const k of clicks) { const z = UI.hit(zs, k.x, k.y); if (z) pick = z.i; }
      if (c.sel !== c.lastSel) { c.lastSel = c.sel; c.popT = 0; } else c.popT += dt;   // 换了一条：那一条微微弹一下
      if (pick >= 0 && c.t > 0.2) { this._choice = null; if (c.pick) c.pick(pick); }
      return [];
    }
    return clicks;
  },

  // ---------------- 首页 ----------------
  titleZones() { return TEXT.menu.map((m, i) => ({ id: m.id, i, x: 150, y: 420 + i * 132, w: 320, h: 104 })); },
  updateTitle(dt, clicks) {
    this.titleT += dt;
    const zs = this.titleZones(), n = zs.length;
    if (Input.takeMouseMove()) { const h = UI.hover(zs); if (h) this.titleSel = h.i; }
    if (Keys.hit('up')) this.titleSel = (this.titleSel + n - 1) % n;
    if (Keys.hit('down')) this.titleSel = (this.titleSel + 1) % n;
    let go = null;
    if (Keys.hit('act') || Keys.hit('ok')) go = zs[this.titleSel].id;
    for (const c of clicks) { const z = UI.hit(zs, c.x, c.y); if (z) go = z.id; }
    if (go) { Sound.drum(0.8); this.begin(go); }
  },

  // ---------------- 暂停 ----------------
  pauseZones() { return [{ id: 'resume', x: 810, y: 470, w: 300, h: 96 }, { id: 'home', x: 810, y: 600, w: 300, h: 96 }]; },
  updatePause(clicks) {
    for (const c of clicks) {
      const z = UI.hit(this.pauseZones(), c.x, c.y);
      if (z && z.id === 'resume') this.paused = false;
      if (z && z.id === 'home') this.toTitle();
    }
  },

  zones() {
    if (this.mode === 'title') return this.titleZones();
    if (this.trans) return [];
    if (this.paused) return this.pauseZones();
    if (this._choice) return this.choiceZones();
    const S = this.scene;
    return (S && S.zones) ? S.zones() : [];
  },

  // ---------------- 画 ----------------
  draw(ctx) {
    Stage.draw(ctx);
    if (this.mode === 'title') { this.drawTitle(ctx); return; }
    if (this.dark > 0.001) { ctx.fillStyle = 'rgba(14,8,5,' + this.dark + ')'; ctx.fillRect(0, 0, 1920, 1080); }
    if (!this.trans) for (const pr of this._prompts) this.drawPrompt(ctx, pr);
    const S = this.scene;
    if (S && S.draw) { ctx.save(); try { S.draw(ctx); } catch (e) { Game.reportError(e && e.stack ? e.stack : String(e)); } ctx.restore(); }
    if (this._hint) this.drawHint(ctx);
    if (this._caption && !this.trans) this.drawCaption(ctx);
    if (this._say) this.drawSay(ctx);
    else if (this._choice) this.drawChoice(ctx);
    if (this.keycard && !this.trans) this.drawKeycard(ctx);
    if (this.curtain > 0.001) Curtain.draw(ctx, this.curtain);        // 大幕在最前面，三层都盖住
    if (this.blackout > 0.001) { ctx.fillStyle = 'rgba(0,0,0,' + this.blackout + ')'; ctx.fillRect(0, 0, 1920, 1080); }
    if (this.paused) this.drawPause(ctx);
  },
  drawTitle(ctx) {
    const a = U.clamp(this.titleT / 0.8, 0, 1);
    ctx.fillStyle = 'rgba(14,8,5,0.74)'; ctx.fillRect(0, 0, 1920, 1080);
    ctx.save();
    ctx.globalAlpha = a;
    U.text(ctx, TEXT.title, 1180, 420, 132, '#e9cf96', { bold: true, stroke: 'rgba(40,16,6,0.9)', strokeWidth: 8 });
    U.text(ctx, TEXT.play, 1180, 560, 56, 'rgba(236,220,186,0.9)', { bold: true });
    U.text(ctx, TEXT.date, 1180, 640, 30, 'rgba(236,220,186,0.6)');
    this.titleZones().forEach((z, i) => UI.button(ctx, z, TEXT.menu[i].label, i === this.titleSel, { size: 46 }));
    ctx.restore();
  },
  // 屏幕上某个影人或某一点的位置（画 F 提示用）
  screenOf(target) {
    const layer = target.layer || 'mid';
    const y = (target instanceof Actor) ? target.y - Stage.H * (target.scale || 1) - 60 : target.y - 40;
    return { x: Stage.screenX(layer, target.x), y };
  },
  drawPrompt(ctx, pr) {
    const p = this.screenOf(pr.target);
    ctx.save();
    ctx.font = U.font(30, true);
    const w = 66 + ctx.measureText(pr.label || '').width + 26;
    paperPanel(ctx, p.x - w / 2, p.y - 32, w, 64, 0.88);
    UI.keycap(ctx, 'F', p.x - w / 2 + 12, p.y, 26);
    U.text(ctx, pr.label || '', p.x - w / 2 + 70, p.y + 1, 30, '#3a2010', { align: 'left', bold: true });
    ctx.restore();
  },
  drawHint(ctx) {
    ctx.save();
    ctx.font = U.font(34, true);
    const w = ctx.measureText(this._hint).width + 80;
    paperPanel(ctx, 960 - w / 2, 22, w, 62, 0.82);
    U.text(ctx, this._hint, 960, 54, 34, '#5a2412', { bold: true });
    ctx.restore();
  },
  drawCaption(ctx) {
    const c = this._caption, a = Math.min(1, c.t / 0.5, (c.dur - c.t) / 0.6);
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = U.ease(a);
    U.text(ctx, c.text, 960, 500, 72, '#f3e2bc', { bold: true, stroke: 'rgba(40,16,6,0.85)', strokeWidth: 8 });
    if (c.sub) U.text(ctx, c.sub, 960, 580, 34, '#f3e2bc', { stroke: 'rgba(40,16,6,0.8)', strokeWidth: 5 });
    ctx.restore();
  },
  // ---------------- 对话（气泡）、选择卡：放在哪、怎么画 ----------------
  // 样子照甲认过的问礼气泡和选项条（颜色、形状在 engine/ui.js 的 UI.bubble、UI.button）。放在哪：
  //   · 说话的是城头上的人（守卒、老军、罗通）→ 气泡在他脚下的墙面上，尾巴朝上指着他；
  //   · 是关下的人 → 气泡在他头顶上，尾巴朝下；头顶上放不下（骑马的、举着龙旂的人高）→ 放在他旁边，尾巴朝他；
  //   · 旁白（找不到说话的人）→ 墙面那一条正中，没有尾巴。选择卡 = 守卒问的那一句（气泡）+ 下面一条一行的选项条。
  // 都不压住这一段 cardAvoid() 给的方块（关下被问的人、龙旂驾牌；屏幕坐标 [{x, y, w, h}]）：挡着就往右、往左挪开。
  // 一打开就定下放在哪（存在卡上），开着的时候不跟着挪。出字照问礼的节奏（beat）。
  BUB: { padX: 30, padY: 22, maxW: 880, minW: 240, name: 30, text: 40, line: 52, gap: 34 },
  SPEAKER: { 老军: 'laojun', 罗通: 'luotong', 医者: 'yizhe', 教书先生: 'xiansheng', 军士: 'junshi', 关下: 'qima' },
  speakerOf(s) {
    if (s.actor) return s.actor;
    if (s.name === '守卒') return this.player;
    const id = this.SPEAKER[s.name], def = id ? Stage.findDef(id) : null;
    return (def && Stage.actors.find(a => a.def === def && a.layer === 'mid' && a.visible !== false && a.alpha > 0.3)) || null;
  },
  avoidRects() {
    const S = this.scene;
    try { return (S && S.cardAvoid && S.cardAvoid()) || []; } catch (e) { Game.reportError(e && e.stack ? e.stack : String(e)); return []; }
  },
  // 影人的头在屏幕上的哪：x、top 头顶、cy 脸中间（有 P2 的 Puppets 就照关节算，没有就照尺子估）
  headOf(a) {
    const P = typeof Puppets !== 'undefined' && Puppets.pointOf ? Puppets : null, k = a.scale || 1;
    const t = P && P.pointOf(a, 'head', 0, -100), c = P && P.pointOf(a, 'head', 0, -45);
    return { x: Stage.screenX(a.layer, c ? c.x : a.x), top: t ? t.y : a.y - Stage.H * k, cy: c ? c.y : a.y - 0.86 * Stage.H * k };
  },
  // w×h 的一块放在哪：返回 { x, y, side 尾巴在哪条边, at 尾巴根的位置, to 尾巴尖偏向哪 }
  place(w, h, a) {
    const avoid = this.avoidRects(), G = this.BUB.gap;
    const free = b => b.x >= 30 && b.x + w <= 1890 && b.y >= Stage.TOP + 14 && b.y + h <= 1070 && !avoid.some(r => U.overlap({ x: b.x, y: b.y, w, h }, r));
    const slide = b => {                                                   // 挡着就挪到挡着它的那几块右边、左边
      if (free(b)) return b;
      const hit = avoid.filter(r => r.y < b.y + h && r.y + r.h > b.y);
      if (!hit.length) return null;
      for (const x of [Math.max(...hit.map(r => r.x + r.w)) + G, Math.min(...hit.map(r => r.x)) - G - w]) { const c = Object.assign({}, b, { x }); if (free(c)) return c; }
      return null;
    };
    const tries = [];
    if (a && a.visible !== false) {
      const hd = this.headOf(a);
      if (a.y < Stage.GROUND - 100) tries.push({ x: hd.x - w / 2, y: Stage.TOP + 40, side: 'top', at: hd.x });   // 城头上的人：脚下
      else {
        tries.push({ x: hd.x - w / 2, y: hd.top - G - h, side: 'bottom', at: hd.x });                           // 关下的人：头顶上
        const y = U.clamp(hd.cy - h / 2, Stage.TOP + 30, Stage.GROUND - 20 - h);
        tries.push({ x: hd.x + 60 + G, y, side: 'left', at: hd.cy }, { x: hd.x - 60 - G - w, y, side: 'right', at: hd.cy });   // 旁边（右边先）
      }
    }
    tries.push({ x: 960 - w / 2, y: 432, side: null });                                                           // 旁白：正中
    for (const t of tries) {
      const b = slide(Object.assign({}, t, { x: U.clamp(t.x, 30, 1890 - w) }));
      if (b) return Object.assign(b, { to: b.at });
    }
    return { x: 960 - w / 2, y: 432, side: null };
  },
  // 出字的节奏（照问礼 app.js 的 beat）：一个字约 50 毫秒；逗号、顿号、分号、冒号后多停 3.5 个字，
  // 句号、问号、叹号后停 7 个，省略号停 13 个（“……”只在第二个后面停）；句号后面紧跟引号、括号先不停
  CHAR: 0.05,
  beat(t, i) {
    const c = t[i], n = t[i + 1], ms = this.CHAR;
    if (c === '…') return n === '…' ? ms : ms * 13;
    if ('。！？'.includes(c)) return n && '”」）'.includes(n) ? ms : ms * 7;
    if ('，、；：'.includes(c)) return ms * 3.5;
    return ms;
  },
  // 气泡多大：照整句的字量好（出字时不变大小），最多三行
  sayBox(s) {
    if (s.box) return s.box;
    const B = this.BUB, ctx = Game.ctx;
    ctx.save();
    ctx.font = U.font(B.text, true); const tw = ctx.measureText(s.text).width;
    ctx.font = U.font(B.name, true); const nw = s.name ? ctx.measureText(s.name).width + 64 : 0;   // 名字那一行右头留给 F
    const inner = U.clamp(Math.max(tw, nw), B.minW - 2 * B.padX, B.maxW - 2 * B.padX);
    ctx.font = U.font(B.text, true); const lines = U.wrap(ctx, s.text, inner).slice(0, 3);
    ctx.restore();
    const w = Math.ceil(inner + 2 * B.padX), h = 2 * B.padY + (s.name ? B.name + 10 : 0) + lines.length * B.line - 8;
    return (s.box = Object.assign(this.place(w, h, this.speakerOf(s)), { w, h, lines }));
  },
  drawSay(ctx) {
    const s = this._say, B = this.sayBox(s), P = this.BUB, x = B.x, y = B.y;
    ctx.save();
    ctx.globalAlpha = Math.min(1, s.t / 0.15);
    UI.bubble(ctx, x, y, B.w, B.h, B.side ? { side: B.side, at: B.at, to: B.to } : null);
    let ty = y + P.padY, left = s.k;                                     // left = 还有几个字该出
    if (s.name) { U.text(ctx, s.name, x + P.padX, ty + P.name / 2, P.name, CARD.name, { align: 'left', bold: true }); ty += P.name + 10; }
    B.lines.forEach((l, i) => {
      const part = l.slice(0, Math.max(0, left)); left -= l.length;
      if (part) U.text(ctx, part, x + P.padX, ty + i * P.line + P.text / 2, P.text, CARD.ink, { align: 'left', bold: true });
    });
    if (s.k >= s.text.length && s.t > 0.25) UI.keycap(ctx, 'F', x + B.w - 58, y + P.padY + P.name / 2, 20);
    ctx.restore();
  },
  // 选择卡：上面一个气泡（守卒问的那一句，尾巴指着守卒），下面选项条一条一行
  choiceBox(c) {
    if (c.box) return c.box;
    const B = this.BUB, ctx = Game.ctx, n = c.options.length, CH = 62, CG = 12, TS = 36;
    ctx.save();
    ctx.font = U.font(TS, true); const tw = ctx.measureText(c.title || '').width;
    ctx.font = U.font(32, true); const ow = Math.ceil(Math.max(...c.options.map(o => ctx.measureText(o).width)) + 72);
    ctx.restore();
    const bw = Math.ceil(Math.max(B.minW, tw + 2 * B.padX)), bh = TS + 2 * B.padY, top = bh + 20;
    const w = Math.max(bw, ow), h = top + n * (CH + CG);
    const p = this.place(w, h, this.player);
    const zones = c.options.map((o, i) => ({ id: 'opt' + i, i, x: p.x, y: p.y + top + i * (CH + CG), w: ow, h: CH }));
    return (c.box = Object.assign(p, { w, h, bw, bh, zones }));
  },
  choiceZones() {
    const c = this._choice;
    return c ? this.choiceBox(c).zones : [];
  },
  drawChoice(ctx) {
    const c = this._choice, B = this.choiceBox(c), P = this.BUB;
    ctx.save();
    ctx.globalAlpha = Math.min(1, c.t / 0.15);
    UI.bubble(ctx, B.x, B.y, B.bw, B.bh, B.side ? { side: B.side, at: B.at, to: B.to } : null);
    U.text(ctx, c.title || '', B.x + P.padX, B.y + B.bh / 2 + 1, 36, CARD.ink, { align: 'left', bold: true });
    ctx.restore();
    B.zones.forEach((z, i) => {                                          // 进场：一条接一条从下面升上来（每条错开 0.04 秒）
      const k = U.easeOut((c.t - i * 0.04) / 0.32);
      if (k <= 0) return;
      ctx.save();
      ctx.globalAlpha = k;
      const on = i === c.sel;
      UI.button(ctx, Object.assign({}, z, { y: z.y + 8 * (1 - k) }), c.options[i], on, { size: 32, pop: on ? U.bump(c.popT, 0, 0.2) : 0 });
      ctx.restore();
    });
  },
  drawKeycard(ctx) {
    const k = this.keycard, a = k.out ? 1 - (k.t - k.out) / 0.8 : Math.min(1, k.t / 0.4);
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    paperPanel(ctx, 40, 960, 1010, 84, 0.86);
    let x = 70;
    for (const item of TEXT.keys) {
      for (const cap of item.caps) x += UI.keycap(ctx, cap, x, 1002, 26) + 8;
      U.text(ctx, item.label, x + 4, 1003, 30, '#3a2010', { align: 'left', bold: true });
      ctx.font = U.font(30, true);
      x += ctx.measureText(item.label).width + 40;
    }
    ctx.restore();
  },
  drawPause(ctx) {
    ctx.fillStyle = 'rgba(14,8,5,0.6)'; ctx.fillRect(0, 0, 1920, 1080);
    U.text(ctx, TEXT.pause.title, 960, 380, 72, '#f3e2bc', { bold: true });
    const z = this.pauseZones(), hot = UI.hover(z);
    UI.button(ctx, z[0], TEXT.pause.resume, hot === z[0], { size: 40 });
    UI.button(ctx, z[1], TEXT.pause.home, hot === z[1], { size: 40 });
  },
};

// =============================================================
// 大幕：两边红幕布往中间拉上。照《皮影格斗》content/theme.js 的 drawCurtain，放大到整个画面。
// closed：0 = 全拉开（收到画面外），1 = 全拉上
// =============================================================
const Curtain = {
  draw(ctx, closed) {
    const W = 1920, H = 1080, e = U.clamp(closed, 0, 1), folds = 12;
    ctx.save();
    for (const dir of [1, -1]) {                                  // 左半、右半（右半后画，拉上时压在左半上面）
      const wHalf = (W / 2 + (dir > 0 ? 14 : 4)) * e;
      if (wHalf < 1) continue;
      const fw = wHalf / folds, hang = dir > 0 ? 0 : W, edge = hang + dir * wHalf;
      if (e < 1) {                                                // 幕布在后面投的影子
        const sh = ctx.createLinearGradient(edge, 0, edge + dir * 40, 0);
        sh.addColorStop(0, 'rgba(0,0,0,0.42)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sh; ctx.fillRect(Math.min(edge, edge + dir * 40), 0, 40, H);
      }
      for (let i = 0; i < folds; i++) {                           // 一道道褶
        const a = hang + dir * fw * i, b = hang + dir * fw * (i + 1);
        const x0 = Math.min(a, b), x1 = Math.max(a, b);
        const fold = ctx.createLinearGradient(x0, 0, x1, 0);
        fold.addColorStop(0, '#4a0a07'); fold.addColorStop(0.42, '#9c2018'); fold.addColorStop(0.62, '#b62a1e'); fold.addColorStop(1, '#560d09');
        ctx.fillStyle = fold; ctx.fillRect(x0 - 0.5, 0, x1 - x0 + 1, H);
      }
      const x0 = Math.min(hang, edge), w = Math.abs(edge - hang);  // 下摆的黄边和流苏
      ctx.fillStyle = 'rgba(40,6,4,0.55)'; ctx.fillRect(x0, H - 46, w, 46);
      ctx.fillStyle = '#c9a04c'; ctx.fillRect(x0, H - 40, w, 7);
      ctx.strokeStyle = 'rgba(201,160,76,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = x0 + 6; x < x0 + w; x += 10) { ctx.moveTo(x, H - 30); ctx.lineTo(x, H - 8); }
      ctx.stroke();
      ctx.fillStyle = '#c9a04c'; ctx.fillRect(dir > 0 ? edge - 7 : edge, 0, 7, H - 40);   // 拉着走的那条边：镶一道黄
      ctx.fillStyle = 'rgba(30,4,2,0.5)'; ctx.fillRect(dir > 0 ? edge - 10 : edge + 7, 0, 3, H);
    }
    const top = ctx.createLinearGradient(0, 0, 0, 180);           // 上头暗一点
    top.addColorStop(0, 'rgba(10,2,1,0.6)'); top.addColorStop(1, 'rgba(10,2,1,0)');
    const wHalf = (W / 2 + 6) * e;
    ctx.fillStyle = top; ctx.fillRect(0, 0, wHalf, 180); ctx.fillRect(W - wHalf, 0, wHalf, 180);
    ctx.restore();
  },
};

// =============================================================
// 开头：幕布亮起，背景、中景、前景一层层立起来；出戏名，然后进第一日
// =============================================================
Scenes.add('opening', {
  builtin: true,
  title: '',
  start() {
    Stage.rise = { bg: 0, mid: 0, fg: 0 };
    Flow.dark = 1;
    Flow.control = false;
    this.named = false;
    Stage.cam.follow = null; Stage.cam.look = Stage.P.hail.x + 120; Stage.cam.x = Stage.P.hail.x + 120 - 960;
  },
  update() {
    const t = Flow.t;
    Flow.dark = 1 - U.clamp(t / 1.4, 0, 1);                    // 幕布亮起
    Stage.rise.bg = U.clamp((t - 0.9) / 1.4, 0, 1);            // 背景先立起来
    Stage.rise.mid = U.clamp((t - 2.0) / 1.4, 0, 1);           // 再中景
    Stage.rise.fg = U.clamp((t - 3.1) / 1.2, 0, 1);            // 最后前景
    if (t > 1.2 && !this.named) { this.named = true; Flow.caption(TEXT.play, TEXT.date, 5.2); }
    if (t > 7.2) Flow.next();
  },
  end() { Stage.rise = { bg: 1, mid: 1, fg: 1 }; Flow.dark = 0; },
});

// =============================================================
// 第七日：营火没了 → 报罗通（“敌兵退了。”“开关，追击。”）→ 开关，一骑一卒出关 → 两句原文 → 结尾
// 剧情设计第 4 节；主人公跟着出关是演绎，粗版先不做
// =============================================================
Scenes.add('day7', {
  builtin: true,
  start() {
    Stage.campfire = 0; Stage.gateOpen = 0;
    this.lt = Stage.actor('luotong', { x: Stage.P.luotong.x, y: Stage.TOP, facing: -1, z: 19 });
    this.phase = 'report'; this.pt = 0; this.out = null; this.said1 = this.said2 = false;
    Flow.hint(TEXT.day7.hint);
  },
  update(dt) {
    this.pt += dt;
    if (this.phase === 'report') {
      if (Flow.near(this.lt.x, 150) && !Flow.busy()) {
        Flow.prompt(this.lt, TEXT.day7.hint);
        if (Keys.hit('act')) {
          this.phase = 'talk'; Flow.hint('');
          Flow.player.face(this.lt.x > Flow.player.x ? 1 : -1); this.lt.face(Flow.player.x > this.lt.x ? 1 : -1);
          Flow.lines(TEXT.day7.report, () => { this.phase = 'open'; this.pt = 0; Flow.control = false; Sfx.play('gate'); Stage.cam.look = Stage.P.gate.x - 260; });
        }
      }
    } else if (this.phase === 'open') {
      Stage.gateOpen = U.clamp((this.pt - 3) / 4, 0, 1);       // 关门开闭.mp3：先三下云板，第 3 秒起门开始转
      if (this.pt > 4.2 && !this.out) {                         // 一骑一卒出关，代表杨俊的八百人
        const zu = Stage.actor('shouzu', { x: Stage.P.gate.x, y: Stage.GROUND, facing: -1, z: 31 });
        const qi = Stage.actor('qima', { x: Stage.WORLD + 140, y: Stage.GROUND, facing: -1, z: 32, act: 'rideWalk' });
        zu.walkTo(-200, 200); qi.walkTo(-300, 300);
        this.out = [zu, qi];
      }
      if (this.pt > 6.5 && !this.said1) { this.said1 = true; Flow.caption(TEXT.day7.chase, '', 5); }
      if (this.pt > 12 && !this.said2) { this.said2 = true; Flow.caption(TEXT.day7.end, '', 4); }
      if (this.pt > 16.5) Flow.next();
    }
  },
  end() { Flow.hint(''); },
  // 自测：走到罗通身边按 F
  autoplay() {
    if (this.phase !== 'report' || Flow.busy()) { Autotest.release(); return; }
    const d = this.lt.x - Flow.player.x;
    if (Math.abs(d) > 100) Autotest.hold(d > 0 ? 'KeyD' : 'KeyA');
    else { Autotest.release(); Autotest.tap('KeyF'); }
  },
});

// =============================================================
// 结尾：天黑，火把一支支点起来；然后结尾页（剧情设计 4.6）：右边书里的原文（竖排），左边白话，一对一对淡入；
// 背景里很淡地轮换这一局的原话；“再守一次”“回首页”
// =============================================================
Scenes.add('ending', {
  builtin: true,
  title: '',
  start() {
    Flow.control = false;
    Stage.torches = 0; this.pt = 0; this.page = false; this.pageT = 0;
    Stage.cam.follow = null; Stage.cam.look = 1700;
  },
  update(dt) {
    this.pt += dt;
    Stage.torches = U.clamp((this.pt - 1.2) / 1.1, 0, 8);
    if (this.pt > 11 && !this.page) { this.page = true; this.pageT = 0; }
    if (this.page) this.pageT += dt;
    if (this.ready() && Keys.hit('ok')) this.again();
  },
  again() { Flow.begin('opening'); },
  ready() { return this.page && this.pageT > 1 + TEXT.passages.length * 2.4; },
  zones() {
    if (!this.ready()) return [];
    return [{ id: 'again', x: 150, y: 930, w: 300, h: 92 }, { id: 'home', x: 490, y: 930, w: 300, h: 92 }];
  },
  click(x, y) {
    const z = UI.hit(this.zones(), x, y);
    if (z && z.id === 'again') this.again();
    if (z && z.id === 'home') Flow.toTitle();
  },
  draw(ctx) {
    if (!this.page) return;
    const t = this.pageT, a = U.clamp(t / 1.2, 0, 1);
    ctx.fillStyle = 'rgba(22,26,42,' + (0.9 * a) + ')';           // 磁青底（不是纯白）
    ctx.fillRect(0, 0, 1920, 1080);
    // 背景：这一局的原话，很淡，四秒左右换一条
    const M = TEXT.moments, idx = Math.floor(t / 4) % M.length, f = (t % 4) / 4, ma = Math.min(1, f / 0.2, (1 - f) / 0.2);
    ctx.save(); ctx.globalAlpha = 0.1 * ma * a;
    U.text(ctx, M[idx], 960, 540, 120, '#e8d3a0', { bold: true });
    ctx.restore();
    TEXT.passages.forEach((p, i) => {
      const k = U.clamp((t - 1 - i * 2.4) / 1.2, 0, 1);
      if (k <= 0) return;
      ctx.save(); ctx.globalAlpha = U.ease(k);
      this.drawOriginal(ctx, i);
      this.drawPlain(ctx, i);
      ctx.restore();
    });
    if (this.ready()) {
      const z = this.zones(), hot = UI.hover(z);
      UI.button(ctx, z[0], TEXT.endButtons.again, hot === z[0], { size: 40 });
      UI.button(ctx, z[1], TEXT.endButtons.home, hot === z[1], { size: 40 });
      if (TEXT.credits) U.text(ctx, TEXT.credits, 1860, 1050, 20, '#8f96a8', { align: 'right' });   // CC BY 4.0 要注明作者
    }
  },
  // 右半边竖排：从上到下、从右到左。每段前面一列是书名
  COL: 18, CW: 58, SIZE: 42,
  columnsOf(i) {
    const chars = Array.from(TEXT.passages[i].text.replace(/……/g, '…')), cols = [];
    for (let k = 0; k < chars.length; k += this.COL) cols.push(chars.slice(k, k + this.COL));
    return cols;
  },
  drawOriginal(ctx, i) {
    let x = 1830;
    for (let j = 0; j < i; j++) x -= (this.columnsOf(j).length + 1) * this.CW + 34;
    const top = 120, p = TEXT.passages[i];
    Array.from(p.book.replace(/[《》 ·]/g, '')).forEach((ch, k) => U.text(ctx, ch, x, top + k * 34, 28, '#d4573c', { bold: true }));   // 书名一列（小一点，朱色）
    x -= this.CW;
    const VERT = { '，': '︐', '。': '︒', '、': '︑', '…': '︙', '：': '︓' };
    for (const col of this.columnsOf(i)) {
      col.forEach((ch, k) => {
        const y = top + k * (this.SIZE + 4);
        if (VERT[ch]) U.text(ctx, VERT[ch], x + 12, y - 8, 30, '#e8c98a');
        else U.text(ctx, ch, x, y, this.SIZE, '#e8c98a', { bold: true });
      });
      x -= this.CW;
    }
  },
  // 左半边横排白话
  drawPlain(ctx, i) {
    const p = TEXT.passages[i], x = 120, w = 780;
    let y = 150;
    for (let j = 0; j < i; j++) y += this.plainHeight(ctx, j);
    U.text(ctx, p.book, x, y, 26, '#d4573c', { align: 'left', bold: true });
    ctx.font = U.font(32);
    U.wrap(ctx, p.plain, w).forEach((l, k) => U.text(ctx, l, x, y + 46 + k * 44, 32, '#e6e0d2', { align: 'left' }));
  },
  plainHeight(ctx, j) { ctx.font = U.font(32); return 46 + U.wrap(ctx, TEXT.passages[j].plain, 780).length * 44 + 40; },
});
