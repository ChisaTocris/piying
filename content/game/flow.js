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
    this.titlePage = 'home'; this.slipT = 0; this.unroll = null; this.titleSel = 0; this._demoWent = false;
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
    if (Keys.hit('pause')) { this.paused = false; this.toTitle(); Input.flush(); return; }   // Esc 回首页（整包任务 一-5）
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
    if (rest.length) { const rz = this.returnZone(); for (const c of rest) if (UI.hit([rz], c.x, c.y)) { this.toTitle(); Input.flush(); return; } }   // 角上“返回”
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
  // 首页只放“设置”“明史”（整包任务 第四节）；设置里先只有音量；明史是竹简选卷。
  slipLayout() {
    const slips = TEXT.slips || [], top = 190, w = 168, h = 620, gap = 34;
    const total = slips.length * w + Math.max(0, slips.length - 1) * gap;
    const x0 = (1920 - total) / 2;
    return slips.map((s, i) => Object.assign({}, s, { i, x: x0 + i * (w + gap), y: top, w, h, cx: x0 + i * (w + gap) + w / 2, cy: top + h / 2 }));
  },
  titleZones() {
    if (this.unroll) return [];
    if (this.titlePage === 'settings') return [{ id: 'vol', x: 660, y: 468, w: 600, h: 56 }, { id: 'back', x: 840, y: 640, w: 240, h: 84 }];
    if (this.titlePage === 'mingshi') return [...this.slipLayout().map(s => ({ id: 'slip' + s.i, i: s.i, x: s.x, y: s.y, w: s.w, h: s.h })), { id: 'back', x: 36, y: 30, w: 124, h: 56 }];
    return TEXT.menu.map((m, i) => ({ id: m.id, i, x: 150, y: 420 + i * 132, w: 320, h: 104 }));
  },
  setVolume(v) { v = U.clamp(v, 0, 1); Sfx.volume = v; if (typeof Sound !== 'undefined') Sound.volume = v; },
  startUnroll(idx) { if (this.unroll) return; this.unroll = { idx, t: 0 }; Sound.drum(0.8); },
  columnsOfText(text, col) {
    const chars = Array.from(String(text).replace(/……/g, '…')), cols = [];
    for (let k = 0; k < chars.length; k += col) cols.push(chars.slice(k, k + col));
    return cols.length ? cols : [['']];
  },
  updateTitle(dt, clicks) {
    if (!this.titlePage) this.titlePage = 'home';
    if (this.slipT === undefined) this.slipT = 0;
    if (this.slipSel === undefined) this.slipSel = 0;
    this.titleT += dt;
    if (this.titlePage === 'mingshi') this.slipT += dt;
    const wheel = Input.takeWheel ? Input.takeWheel() : 0;
    if (this.unroll) {
      this.unroll.t += dt;
      if (this.unroll.t >= 10.2) { this.unroll = null; this.titlePage = 'home'; Sound.drum(0.8); this.begin('opening'); }
      return;
    }
    if (Keys.hit('pause')) { if (this.titlePage !== 'home') { this.titlePage = 'home'; this.titleSel = 0; Input.flush(); } return; }
    if (this.titlePage === 'settings') {
      if (Keys.hit('up') || Keys.hit('left')) this.setVolume(Sfx.volume - 0.1);
      if (Keys.hit('down') || Keys.hit('right')) this.setVolume(Sfx.volume + 0.1);
      if (wheel) this.setVolume(Sfx.volume + (wheel > 0 ? -0.05 : 0.05));
      for (const c of clicks) {
        const z = UI.hit(this.titleZones(), c.x, c.y); if (!z) continue;
        if (z.id === 'vol') this.setVolume((c.x - 660) / 600);
        if (z.id === 'back') { this.titlePage = 'home'; this.titleSel = 0; }
      }
      if (Keys.hit('act') || Keys.hit('ok')) { this.titlePage = 'home'; this.titleSel = 0; }
      return;
    }
    if (this.titlePage === 'mingshi') {
      const slips = this.slipLayout(), n = slips.length;
      if (Input.takeMouseMove()) { const h = UI.hover(this.titleZones()); if (h && h.id.indexOf('slip') === 0) this.slipSel = h.i; }
      let mv = 0;
      if (Keys.hit('up') || Keys.hit('left')) mv = -1;
      if (Keys.hit('down') || Keys.hit('right')) mv = 1;
      if (wheel) mv = wheel > 0 ? 1 : -1;
      if (mv) this.slipSel = U.clamp(this.slipSel + mv, 0, n - 1);
      let pick = -1;
      for (const c of clicks) {
        const z = UI.hit(this.titleZones(), c.x, c.y); if (!z) continue;
        if (z.id === 'back') { this.titlePage = 'home'; this.titleSel = 0; return; }
        if (z.id.indexOf('slip') === 0) { this.slipSel = z.i; pick = z.i; }
      }
      if (Keys.hit('act') || Keys.hit('ok')) pick = this.slipSel;
      if (pick >= 0 && slips[pick] && slips[pick].sel) this.startUnroll(pick);
      if (typeof Game !== 'undefined' && Game.demo && this.slipT > 2.2) { const idx = slips.findIndex(s => s.sel); if (idx >= 0) this.startUnroll(idx); }
      return;
    }
    const zs = this.titleZones(), n = zs.length;
    if (Input.takeMouseMove()) { const h = UI.hover(zs); if (h) this.titleSel = h.i; }
    if (Keys.hit('up')) this.titleSel = (this.titleSel + n - 1) % n;
    if (Keys.hit('down')) this.titleSel = (this.titleSel + 1) % n;
    if (wheel) this.titleSel = (this.titleSel + (wheel > 0 ? 1 : n - 1)) % n;
    let go = null;
    if (Keys.hit('act') || Keys.hit('ok')) go = zs[this.titleSel].id;
    for (const c of clicks) { const z = UI.hit(zs, c.x, c.y); if (z) go = z.id; }
    if (typeof Game !== 'undefined' && Game.demo && this.titleT > 1 && !this._demoWent) { this._demoWent = true; go = 'mingshi'; }
    if (go) {
      Sound.drum(0.8);
      if (go === 'settings') this.titlePage = 'settings';
      else if (go === 'mingshi') { this.titlePage = 'mingshi'; this.slipT = 0; this.slipSel = 0; }
      else this.begin(go);
    }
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

  returnZone() { return { id: 'return', x: 26, y: 22, w: 116, h: 56 }; },
  zones() {
    if (this.mode === 'title') return this.titleZones();
    if (this.trans) return [];
    if (this.paused) return this.pauseZones();
    if (this._choice) return this.choiceZones();
    const S = this.scene;
    const own = (S && S.zones) ? S.zones() : [];
    return [this.returnZone(), ...own];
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
    if (this.mode === 'play' && !this.trans && !this.paused) { const rz = this.returnZone(); UI.button(ctx, rz, '返回', UI.hover([rz]) === rz, { size: 30 }); }
    if (this.paused) this.drawPause(ctx);
  },
  drawTitle(ctx) {
    const a = U.clamp(this.titleT / 0.8, 0, 1);
    ctx.fillStyle = 'rgba(14,8,5,0.74)'; ctx.fillRect(0, 0, 1920, 1080);
    ctx.save();
    ctx.globalAlpha = a;
    if (this.titlePage === 'settings') {
      U.text(ctx, '设置', 960, 340, 84, '#e9cf96', { bold: true, stroke: 'rgba(40,16,6,0.9)', strokeWidth: 7 });
      U.text(ctx, '音量', 632, 499, 40, 'rgba(236,220,186,0.95)', { align: 'right', bold: true });
      const z = this.titleZones().find(q => q.id === 'vol');
      ctx.fillStyle = 'rgba(246,232,200,0.18)'; ctx.fillRect(z.x, z.y, z.w, z.h);
      ctx.fillStyle = '#c9a04c'; ctx.fillRect(z.x, z.y, z.w * U.clamp(Sfx.volume, 0, 1), z.h);
      ctx.strokeStyle = '#e9cf96'; ctx.lineWidth = 3; ctx.strokeRect(z.x, z.y, z.w, z.h);
      ctx.fillStyle = '#f3e2bc'; ctx.beginPath(); ctx.arc(z.x + z.w * U.clamp(Sfx.volume, 0, 1), z.y + z.h / 2, 20, 0, Math.PI * 2); ctx.fill();
      U.text(ctx, Math.round(Sfx.volume * 100) + '%', 960, 562, 30, 'rgba(236,220,186,0.85)');
      U.text(ctx, '上下键或点滑杆调音量', 960, 604, 26, 'rgba(236,220,186,0.6)');
      const b = this.titleZones().find(q => q.id === 'back');
      UI.button(ctx, b, '返回', UI.hover([b]) === b, { size: 38 });
    } else if (this.titlePage === 'mingshi' || this.unroll) {
      this.drawMingshi(ctx);
      if (!this.unroll) { const b = this.titleZones().find(q => q.id === 'back'); if (b) UI.button(ctx, b, '返回', UI.hover([b]) === b, { size: 30 }); }
    } else {
      U.text(ctx, TEXT.title, 1180, 420, 132, '#e9cf96', { bold: true, stroke: 'rgba(40,16,6,0.9)', strokeWidth: 8 });
      U.text(ctx, TEXT.play, 1180, 560, 56, 'rgba(236,220,186,0.9)', { bold: true });
      U.text(ctx, TEXT.date, 1180, 640, 30, 'rgba(236,220,186,0.6)');
      this.titleZones().forEach((z, i) => UI.button(ctx, z, TEXT.menu[i].label, i === this.titleSel, { size: 46 }));
    }
    ctx.restore();
  },
  vtext(ctx, text, x, y, size, color, lh) {
    Array.from(String(text)).forEach((ch, k) => U.text(ctx, ch, x, y + k * (lh || size + 6), size, color, { bold: true }));
  },
  drawOneSlip(ctx, s, x, y, w, h, hot) {
    ctx.save();
    ctx.fillStyle = 'rgba(30,18,8,0.45)'; ctx.fillRect(x + 8, y + 10, w, h);
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#b69158'); g.addColorStop(0.5, '#d8bc82'); g.addColorStop(1, '#b69158');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(90,58,28,0.5)'; ctx.lineWidth = 2;
    for (let i = 1; i < 8; i++) { const xx = x + w * i / 8; ctx.beginPath(); ctx.moveTo(xx, y + 4); ctx.lineTo(xx, y + h - 4); ctx.stroke(); }
    ctx.fillStyle = 'rgba(240,220,170,0.85)'; ctx.fillRect(x + w / 2 - 36, y + 8, 72, h - 16);
    ctx.fillStyle = '#7a3b22';
    [26, h / 2 - 9, h - 52].forEach(dy => ctx.fillRect(x, y + dy, w, 18));
    this.vtext(ctx, s.label, x + w / 2, y + 66, 29, '#7a1d12', 32);
    this.vtext(ctx, s.sub, x + w / 2, y + h - 228, 19, '#5a3a1a', 22);
    if (!s.sel) { ctx.fillStyle = 'rgba(70,58,44,0.38)'; ctx.fillRect(x, y, w, h); }
    ctx.strokeStyle = hot && s.sel ? '#e9cf96' : 'rgba(60,36,16,0.9)';
    ctx.lineWidth = hot && s.sel ? 6 : 3; ctx.strokeRect(x, y, w, h);
    ctx.restore();
  },
  drawMingshi(ctx) {
    const slips = this.slipLayout();
    U.text(ctx, '明 史', 960, 96, 64, '#e9cf96', { bold: true, stroke: 'rgba(40,16,6,0.9)', strokeWidth: 7 });
    if (!this.unroll) {
      const t = this.slipT || 0;
      slips.forEach((s, i) => {
        const k = U.easeOut((t - i * 0.35) / 1.1); if (k <= 0) return;
        ctx.save(); ctx.globalAlpha = k;
        this.drawOneSlip(ctx, s, s.x, s.y - (1 - k) * 720, s.w, s.h, i === this.slipSel);
        ctx.restore();
      });
      const pts = slips.filter((s, i) => U.clamp((t - i * 0.35) / 1.1, 0, 1) >= 0.85).map(s => ({ x: s.cx, y: s.cy + 30 }));
      if (pts.length > 1) {
        ctx.save(); ctx.strokeStyle = '#a8201a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(pts[0].x - 80, pts[0].y);
        ctx.lineTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i], mx = (a.x + b.x) / 2;
          ctx.quadraticCurveTo(mx, a.y + 28, b.x, b.y);
        }
        ctx.lineTo(pts[pts.length - 1].x + 80, pts[pts.length - 1].y);
        ctx.stroke();
        ctx.fillStyle = '#a8201a';
        pts.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fill(); });
        ctx.restore();
      }
      U.text(ctx, '滚轮 / W / S / 上下键选卷，点选或按 F 打开', 960, 1032, 28, 'rgba(236,220,186,0.75)');
      return;
    }
    const u = this.unroll, sel = slips[u.idx];
    if (u.t < 2.2) {
      const k = U.easeOut(u.t / 1.4);
      slips.forEach((s, i) => {
        if (i === u.idx) return;
        const tx = s.cx + (s.cx - 960) * 1.7, ty = s.cy + (s.cy - 500) * 1.5 - 60;
        ctx.save(); ctx.globalAlpha = 1 - k;
        this.drawOneSlip(ctx, s, U.lerp(s.x, tx - s.w / 2, k), U.lerp(s.y, ty - s.h / 2, k), s.w, s.h, false);
        ctx.restore();
      });
      const selX = U.lerp(sel.x, 960 - 105, k), selY = U.lerp(sel.y, 180, k), selW = U.lerp(sel.w, 210, k), midY = selY + 340;
      const nb = j => {
        if (j < 0 || j >= slips.length) return null;
        const s = slips[j];
        return { x: U.lerp(s.cx, s.cx + (s.cx - 960) * 1.7, k), y: U.lerp(s.cy + 30, s.cy + (s.cy - 500) * 1.5 - 60 + 30, k) };
      };
      ctx.save(); ctx.globalAlpha = 1 - k * 0.55; ctx.strokeStyle = '#a8201a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      const L = nb(u.idx - 1), R = nb(u.idx + 1);
      if (L) { ctx.beginPath(); ctx.moveTo(selX, midY); ctx.quadraticCurveTo((selX + L.x) / 2, midY + 30, L.x, L.y); ctx.stroke(); }
      if (R) { ctx.beginPath(); ctx.moveTo(selX + selW, midY); ctx.quadraticCurveTo((selX + selW + R.x) / 2, midY + 30, R.x, R.y); ctx.stroke(); }
      ctx.restore();
      this.drawOneSlip(ctx, sel, selX, selY, selW, U.lerp(sel.h, 700, k), true);
      return;
    }
    this.drawUnrolled(ctx, sel, (u.t - 2.2) / 8);
  },
  drawUnrolled(ctx, s, p) {
    const k = U.clamp(p, 0, 1), e = U.easeOut(k);
    const pw = 210 + (1240 - 210) * e, ph = 720, x = 960 - pw / 2, y = 180;
    ctx.save();
    ctx.fillStyle = 'rgba(202,166,107,0.97)'; ctx.fillRect(x, y, pw, ph);
    ctx.strokeStyle = 'rgba(90,58,28,0.9)'; ctx.lineWidth = 3; ctx.strokeRect(x, y, pw, ph);
    ctx.strokeStyle = 'rgba(90,58,28,0.4)'; ctx.lineWidth = 2;
    for (let xx = x + 64; xx < x + pw - 8; xx += 64) { ctx.beginPath(); ctx.moveTo(xx, y + 6); ctx.lineTo(xx, y + ph - 6); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(122,59,34,0.65)'; ctx.lineWidth = 10;
    [0.32, 0.62].forEach(f => { ctx.beginPath(); ctx.moveTo(x + 4, y + ph * f); ctx.lineTo(x + pw - 4, y + ph * f); ctx.stroke(); });
    const rw = pw * e;
    ctx.save(); ctx.beginPath(); ctx.rect(x + pw - rw, y, rw, ph); ctx.clip();
    const pass = TEXT.passages[s.pass];
    const cols = this.columnsOfText(pass.text, 12);
    let cx = x + pw - 64;
    this.vtext(ctx, pass.book.replace(/[《》 ·]/g, ''), cx, y + 54, 27, '#a8201a', 34);
    cx -= 78;
    for (const col of cols) { this.vtext(ctx, col.join(''), cx, y + 54, 36, '#4a2c12', 38); cx -= 84; }
    ctx.restore();
    if (rw > 4 && rw < pw - 4) {
      const ex = x + pw - rw;
      const g = ctx.createLinearGradient(ex, 0, ex + 26, 0);
      g.addColorStop(0, 'rgba(60,36,16,0)'); g.addColorStop(0.5, 'rgba(60,36,16,0.55)'); g.addColorStop(1, 'rgba(60,36,16,0)');
      ctx.fillStyle = g; ctx.fillRect(ex, y, 26, ph);
    }
    const ta = U.clamp((k - 0.15) / 0.5, 0, 1);
    if (ta > 0 && rw > 300) {
      ctx.save(); ctx.globalAlpha = ta * 0.92;
      ctx.fillStyle = 'rgba(246,232,200,0.88)'; ctx.fillRect(x + 24, y + ph - 118, pw - 48, 94);
      ctx.font = U.font(25);
      U.wrap(ctx, pass.plain, pw - 90).slice(0, 3).forEach((l, j) => U.text(ctx, l, x + 48, y + ph - 92 + j * 32, 25, '#3a2a16', { align: 'left' }));
      ctx.restore();
    }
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
      if (Flow.player && Flow.near(this.lt.x, 240)) this.lt.face(Flow.player.x >= this.lt.x ? 1 : -1);   // 罗通面朝主人公（整包任务 一-2）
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
    let rx = 1870;   // 一对一对从右往左排：书名列、原文列、紧挨左边的译文列（整包任务 一-4：全部竖排）
    TEXT.passages.forEach((p, i) => {
      const wdt = this.pairWidth(i);
      const k = U.clamp((t - 1 - i * 2.4) / 1.2, 0, 1);
      if (k > 0) { ctx.save(); ctx.globalAlpha = U.ease(k); this.drawPair(ctx, i, rx); ctx.restore(); }
      rx -= wdt;
    });
    if (this.ready()) {
      const z = this.zones(), hot = UI.hover(z);
      UI.button(ctx, z[0], TEXT.endButtons.again, hot === z[0], { size: 40 });
      UI.button(ctx, z[1], TEXT.endButtons.home, hot === z[1], { size: 40 });
      if (TEXT.credits) U.text(ctx, TEXT.credits, 1860, 1050, 20, '#8f96a8', { align: 'right' });   // CC BY 4.0 要注明作者
    }
  },
  // 全部竖排，一对一对从右往左：书名列、原文列、紧挨着它左边（译文列）
  COL: 18, CW: 46, SIZE: 34,
  columnsOfText(text, col) {
    const chars = Array.from(String(text).replace(/……/g, '…')), cols = [];
    for (let k = 0; k < chars.length; k += col) cols.push(chars.slice(k, k + col));
    return cols.length ? cols : [['']];
  },
  pairWidth(i) {
    const p = TEXT.passages[i];
    return this.CW + 12 + this.columnsOfText(p.text, this.COL).length * this.CW + 18 + this.columnsOfText(p.plain, this.COL).length * this.CW + 40;
  },
  drawPair(ctx, i, rightX) {
    const p = TEXT.passages[i], top = 110;
    const VERT = { '，': '︐', '。': '︒', '、': '︑', '…': '︙', '：': '︓', '；': '︔' };
    let x = rightX;
    const vcol = (text, size, color, lh) => {
      Array.from(text).forEach((ch, k) => {
        const y = top + k * lh;
        if (VERT[ch]) U.text(ctx, VERT[ch], x + 10, y - 6, size - 6, color);
        else U.text(ctx, ch, x, y, size, color, { bold: true });
      });
      x -= this.CW;
    };
    vcol(p.book.replace(/[《》 ·]/g, ''), 24, '#d4573c', 32);
    x -= 12;
    for (const col of this.columnsOfText(p.text, this.COL)) vcol(col.join(''), this.SIZE, '#e8c98a', 36);
    x -= 18;
    for (const col of this.columnsOfText(p.plain, this.COL)) vcol(col.join(''), 30, '#e6e0d2', 34);
    return x;
  },
});
