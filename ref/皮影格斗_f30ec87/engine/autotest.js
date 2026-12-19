// =============================================================
// 自测模式：index.html?autotest=1（或者双击“自测.html”）
// 不用人操作：模拟按键和鼠标点击，从首页一路打到胜负画面，连打 9 局。
// 开打之前先试两样：开场动画（自己能不能演完、点一下能不能跳过）、首页的“这出戏”（点不点得开、退不退得回）。
// 一边打一边数：出没出错、每次大招动画多长、“斩”出现几次、鼠标点没点动、打完有没有拉远拉幕。
// 最后把结果写在画面上。
// tools/autotest.mjs 会用无头浏览器打开这个模式，跑完读结果。
// 网址参数：speed=几倍速（默认 2），seed=随机种子（同一个种子每次打得一样）
// =============================================================

// 给“试打的机器人”用的手柄：它按按钮 → 变成真的键盘事件，和人按键盘走同一条路
class KeyPad {
  constructor(side) { this.map = CONFIG.keys[side === 0 ? 'p1' : 'p2']; this.held = {}; }
  set(btn, down) {
    if (!!this.held[btn] === down) return;
    this.held[btn] = down;
    Input.simulate(this.map[btn][0], down);
  }
  releaseAll() { for (const b in this.held) if (this.held[b]) this.set(b, false); }
}

const Autotest = {
  // 要打的 9 局。pilots：两边怎么打（fight 正常打，finisher 留着大招打死对手，idle 站着不动，cpu 电脑对手）
  // after：打完在胜负画面选什么（again 再来一局，home 回首页，stop 结束）
  // mouse：这一局的菜单全用鼠标点（不写就是按键盘）。pause：打到一半用鼠标点一次暂停、再点继续
  // level：单人对战的难度（easy 简单 / hard 困难 / deadly 险恶）
  PLAN: [
    { mode: 'single', level: 'easy', p1: 'goujian', pilots: ['fight', 'cpu'], after: 'again' },                // 单人对战（简单），打完“再来一局”
    { mode: 'single', level: 'easy', p1: 'goujian', pilots: ['fight', 'cpu'], after: 'home', mouse: true },    // 打完用鼠标点“回首页”
    { mode: 'versus', p1: 'guanyu', p2: 'goujian', pilots: ['fight', 'fight'], after: 'again', mouse: true },  // 双人对战，菜单全用鼠标
    { mode: 'versus', p1: 'guanyu', p2: 'goujian', pilots: ['finisher', 'idle'], after: 'home' },              // 关羽大招打死 → 斩
    { mode: 'versus', p1: 'goujian', p2: 'guanyu', pilots: ['finisher', 'idle'], after: 'home' },              // 勾践大招打死 → 斩
    { mode: 'versus', p1: 'guanyu', p2: 'guanyu', pilots: ['fight', 'fight'], after: 'home', mouse: true, pause: true },   // 两边同一个人物（关羽对关羽）
    { mode: 'versus', p1: 'goujian', p2: 'guanyu', pilots: ['idle', 'idle'], after: 'home' },                  // 都不动 → 时间到、平局
    { mode: 'single', level: 'hard', p1: 'goujian', pilots: ['fight', 'cpu'], after: 'home' },                 // 单人对战（困难），用键盘选难度
    { mode: 'single', level: 'deadly', p1: 'guanyu', pilots: ['fight', 'cpu'], after: 'home', mouse: true },   // 单人对战（险恶），用鼠标选难度
    { mode: 'versus', p1: 'zhaoyun', p2: 'goujian', pilots: ['finisher', 'idle'], after: 'home' },   // 朋友 12-04 加的十人：各用大招打死勾践一次
    { mode: 'versus', p1: 'lvbu', p2: 'goujian', pilots: ['finisher', 'idle'], after: 'home' },
    { mode: 'versus', p1: 'zhugeliang', p2: 'goujian', pilots: ['finisher', 'idle'], after: 'home' },
    { mode: 'versus', p1: 'liubei', p2: 'goujian', pilots: ['finisher', 'idle'], after: 'home' },
    { mode: 'versus', p1: 'zhangfei', p2: 'goujian', pilots: ['finisher', 'idle'], after: 'home' },
    { mode: 'versus', p1: 'libai', p2: 'goujian', pilots: ['finisher', 'idle'], after: 'home' },
    { mode: 'versus', p1: 'dianwei', p2: 'goujian', pilots: ['finisher', 'idle'], after: 'home' },
    { mode: 'versus', p1: 'taishici', p2: 'goujian', pilots: ['finisher', 'idle'], after: 'home' },
    { mode: 'versus', p1: 'huangzhong', p2: 'goujian', pilots: ['finisher', 'idle'], after: 'home' },
    { mode: 'versus', p1: 'hanxin', p2: 'goujian', pilots: ['finisher', 'idle'], after: 'stop' },
  ],
  // 试打机器人的打法
  FIGHT: { thinkMin: 0.15, thinkMax: 0.3, guardChance: 0.3, attackChance: 0.85, comboChance: 0.7, skillChance: 0.35, ultChance: 1, dashChance: 0.1, jumpChance: 0.05, mistakeChance: 0.05 },
  FINISH: { thinkMin: 0.12, thinkMax: 0.2, guardChance: 0, attackChance: 1, comboChance: 0, skillChance: 0, dashChance: 0, jumpChance: 0, mistakeChance: 0, finisher: true },

  start() {
    Game.autotest = true;
    Sound.volume = 0;        // 自测不出声：声音照样造、照样放，只是总音量关到 0。（有的浏览器不用人按键就能出声，在那里跑自测电脑真的会响）
    Game.speed = Number(Game.params.get('speed')) || 2;
    U.seed(Number(Game.params.get('seed')) || 20261204);
    const loops = Number(Game.params.get('loops')) || 1;            // loops=3：整套打 3 遍
    this.plan = [];
    for (let k = 0; k < loops; k++) {
      this.PLAN.forEach(m => this.plan.push(Object.assign({}, m, { after: k < loops - 1 && m.after === 'stop' ? 'home' : m.after })));
    }
    this.i = 0;              // 第几局（从 0 数）
    this.keys = [];          // 排着要按的键（{code}）和要点的地方（{zone}）
    this.ups = [];           // 要松开的键
    this.mouseOn = { 首页: 0, 选人: 0, 开打前的说明: 0, 暂停: 0, 胜负画面: 0 };   // 每个画面用鼠标点了几下
    this.levels = {};        // 单人对战打过哪几档难度
    this.leaves = 0;         // 有几局打完后镜头拉到了最远、大幕全拉上了
    this.rodsOk = 0;         // 有几局的签子是：开打前看得见，打起来隐去，分出胜负再显出来
    this.mirror = null;      // 两边同一个人物的那一局：是不是只换了衣服颜色（null = 还没打到）
    this.log = [];           // 每局的记录
    this.ults = [];          // 每次大招：谁放的、动画多长
    this.zhan = 0;           // “斩”出现了几次
    this.screen = null;
    this.matchStart = 0;
    this.pilots = [];
    this.done = false;
    this.reason = '';
    this.opening = this.tryOpening();   // 开场动画：{ played 自己演完到了首页, sec 演了几秒, skipped 点一下跳过了 }
    this.about = THEME.about ? this.tryAbout() : null;   // 首页的“这出戏”：点得开、退得回（没带这一页就不查）
  },

  // 试开场动画（不等真的时间，直接一帧帧往前走）。先让它自己演完，中间画几次；再来一遍，演到一半点一下鼠标
  tryOpening() {
    const res = { played: false, sec: 0, skipped: false };
    try {
      let op = new OpeningScreen(), n = 0;
      Game.screen = op;
      while (Game.screen === op && n++ < CONFIG.fps * 40) { op.update(); if (n % 15 === 0 && Game.screen === op) op.draw(Game.ctx); }
      res.played = Game.screen instanceof TitleScreen;
      res.sec = +(n / CONFIG.fps).toFixed(1);
      if (res.played) Game.screen.draw(Game.ctx);
      op = new OpeningScreen();
      Game.screen = op;
      for (let i = 0; i < 60; i++) op.update();
      Input.simulateClick(640, 360);
      op.update();
      res.skipped = Game.screen instanceof TitleScreen;
    } catch (e) { Game.reportError('开场动画：' + (e && e.stack ? e.stack : e)); }
    Game.screen = null;
    Input.takeMenuEvents(); Input.takeClicks();
    return res;
  },

  // 试“这出戏”：在首页用鼠标点它，应该换到介绍那一页；再点“返回”，应该回到首页
  tryAbout() {
    let ok = false;
    try {
      const home = new TitleScreen();
      Game.screen = home;
      const z = UI.zone(home.zones(), 'mode:about');
      if (z) {
        Input.simulateClick(z.x + z.w / 2, z.y + z.h / 2);
        home.update();
        const page = Game.screen;
        if (page instanceof AboutScreen) {
          for (let i = 0; i < 30; i++) page.update();
          page.draw(Game.ctx);
          const b = UI.zone(page.zones(), 'back');
          Input.simulateClick(b.x + b.w / 2, b.y + b.h / 2);
          page.update();
          ok = Game.screen instanceof TitleScreen && Game.screen !== home;
        }
      }
    } catch (e) { Game.reportError('这出戏：' + (e && e.stack ? e.stack : e)); }
    Game.screen = null;
    Input.takeMenuEvents(); Input.takeClicks();
    return ok;
  },

  // 每个逻辑帧调用一次（在画面更新之前）
  tick() {
    if (this.done) return;
    const now = Input.tick, s = Game.screen;
    this.ups = this.ups.filter(u => { if (now >= u.at) { Input.simulate(u.code, false); return false; } return true; });
    if (this.keys.length && now >= this.keys[0].at) {
      const k = this.keys.shift();
      if (k.zone) this.click(k.zone);
      else { Input.simulate(k.code, true); this.ups.push({ code: k.code, at: now + 3 }); }
      if (this.keys.length) this.keys[0].at = Math.max(this.keys[0].at, now + 12);   // 像人一样，两次按键隔 0.2 秒
    }
    if (s !== this.screen) { this.screen = s; this.onScreen(s); }
    if (this.done) return;
    if (s instanceof Battle) this.watch(s);
    if (now - this.matchStart > U.ticks(240)) this.finish('第 ' + (this.i + 1) + ' 局 4 分钟还没打完');
    if (Game.errors.length) this.finish('游戏出错：' + Game.errors[0]);
  },

  // 排几个要按的键。写成 '@名字' 的不是键，是用鼠标去点画面上叫这个名字的地方
  queue(codes) {
    codes.forEach((c, n) => this.keys.push(Object.assign(c[0] === '@' ? { zone: c.slice(1) } : { code: c }, { at: Input.tick + 20 + n * 12 })));
  },

  // 用鼠标点一下当前画面上的某个地方（和真的鼠标走同一条路）；找不到这个地方就算没通过
  click(id) {
    const s = Game.screen;
    const z = s.zones ? UI.zone(s.zones(), id) : null;
    if (!z) { this.finish('鼠标要点“' + id + '”，可是画面上没有这个能点的地方'); return; }
    Input.simulateClick(z.x + z.w / 2, z.y + z.h / 2);
    const where = s instanceof TitleScreen ? '首页' : s instanceof SelectScreen ? '选人' : s instanceof ResultScreen ? '胜负画面' : s.phase === 'card' ? '开打前的说明' : '暂停';
    this.mouseOn[where]++;
  },

  // 换了画面：安排在这个画面要按的键
  onScreen(s) {
    const m = this.plan[this.i];
    const idx = id => Roster.list.findIndex(d => d.id === id);
    if (s instanceof TitleScreen) {                                              // 首页：选模式；单人对战还要选难度
      const lv = id => THEME.levels.findIndex(l => l.id === id);
      if (m.mouse) this.queue(m.mode === 'single' ? ['@mode:single', '@level:' + m.level] : ['@mode:versus']);
      else if (m.mode === 'versus') this.queue(['KeyD', 'KeyJ']);
      else {
        const n = THEME.levels.length, steps = (lv(m.level) - Math.max(0, lv(Game.level)) + n) % n;   // 难度那一排，从上次选的那一档往下按几下
        this.queue(['KeyJ', ...Array(steps).fill('KeyS'), 'KeyJ']);
      }
    } else if (s instanceof SelectScreen) {
      const n = Roster.list.length, k = [];
      for (let j = 0; j < idx(m.p1); j++) k.push(m.mouse ? '@next:0' : 'KeyD');   // 1P 从第一个人物往后换
      if (m.mode === 'versus') {
        const start = 1 % n;                                                     // 2P 从第二个人物开始
        const steps = (idx(m.p2) - start + n) % n;
        for (let j = 0; j < steps; j++) k.push(m.mouse ? '@next:1' : 'ArrowRight');
        if (m.mouse) k.push('@pick:0', '@pick:1'); else k.push('KeyJ', 'Enter');
      } else k.push(...(m.mouse ? ['@pick:0', '@pick:1'] : ['KeyJ', 'KeyJ']));   // 单人对战：电脑那一边的人物也由人来选（朋友 12-04 改的）
      this.queue(k);
    } else if (s instanceof Battle) {
      if (s.phase === 'card') this.queue([m.mouse ? '@start' : 'KeyJ']);         // 开打前贴着操作说明：点“开打”
      if (s.mirror) {                                                            // 同一个人物：右边只换衣服颜色，脸不能变
        const f = s.fighters[1], alt = f.def.alt || {};
        this.mirror = !f.tint && f.alt && !s.fighters[0].alt && !!Puppet.swapOf(f.def) && !('face' in alt) && !('skin' in alt);
      }
      if (s.mode === 'single') this.levels[s.level || '没选'] = true;
      if (s.mode === 'single' && s.level !== m.level) this.finish('第 ' + (this.i + 1) + ' 局该是“' + m.level + '”难度，实际是“' + s.level + '”');
      this.matchStart = Input.tick;
      this.battle = s;
      this.ultStart = null;
      this.sawZhan = false;
      this.far = [0, 0];                       // 散场时镜头最远拉到多少、大幕最多拉上多少
      this.rods = { before: 0, during: 0, after: 0 };   // 签子：开打前最深多少、隐去以后最深多少、散场时最深多少
      this.pauseAt = m.pause ? -1 : null;      // 要不要试一次暂停（-1 = 要试，还没到时候）
      this.pilots = m.pilots.map((kind, side) => {
        if (kind === 'cpu' || kind === 'idle') return null;
        const ai = new AI(s.fighters[side], s.fighters[1 - side], kind === 'finisher' ? this.FINISH : this.FIGHT);
        ai.pad = new KeyPad(side);                                              // 机器人按的是真的键盘键
        return ai;
      });
    } else if (s instanceof ResultScreen) {
      this.pilots.forEach(p => p && p.pad.releaseAll());
      const bt = this.battle, r = s.result;
      const T = THEME.text;
      if (this.far[0] > 0.99 && this.far[1] > 0.99) this.leaves++;
      const L = Puppet.look, R = this.rods;
      if (R.before >= L.rodStart - 0.01 && R.during <= L.rodFight + 0.01 && R.after >= L.rodStart - 0.01) this.rodsOk++;
      this.log.push({
        n: this.i + 1, mode: m.mode,
        p1: bt.fighters[0].def.name, p2: bt.fighters[1].def.name,
        winner: r.winner === null ? '平局' : bt.fighters[r.winner].def.name,
        how: r.how === 'time' ? T.howTime : r.how === 'zhan' ? T.howZhan : T.howKo,
        sec: +((Input.tick - this.matchStart) / CONFIG.fps).toFixed(1),
      });
      this.i++;
      if (m.after === 'stop' || this.i >= this.plan.length) { this.finish(); return; }
      if (m.mouse) this.queue(['@' + m.after]);
      else this.queue(m.after === 'again' ? ['KeyJ'] : ['KeyD', 'KeyJ']);
    }
  },

  // 对战中：让机器人打，量大招，数“斩”，看散场时镜头和大幕，试一次暂停
  watch(bt) {
    if (bt.phase === 'fight' && !bt.paused) this.pilots.forEach(p => p && p.update());
    if (bt.phase === 'leave') { const v = bt.view(); this.far = [Math.max(this.far[0], v.zoom), Math.max(this.far[1], v.curtain)]; }
    const R = this.rods, L = Puppet.look;                                               // 签子在各个时候画多深
    if (bt.phase === 'intro') R.before = Math.max(R.before, bt.rodShow);
    if (bt.phase === 'fight' && bt.rodT > U.ticks(L.rodHold + L.rodOut) + 2) R.during = Math.max(R.during, bt.rodShow);
    if (bt.phase === 'leave') R.after = Math.max(R.after, bt.rodShow);
    if (this.pauseAt === -1 && bt.phase === 'fight' && bt.phaseT > U.ticks(1.2)) {     // 打了一会儿：用鼠标点暂停
      this.pilots.forEach(p => p && p.pad.releaseAll());
      this.click('pause');
      this.pauseAt = Input.tick;
    } else if (this.pauseAt > 0 && Input.tick - this.pauseAt === 30) {                 // 半秒后：应该停住了，再点继续
      if (!bt.paused) this.finish('点了暂停，可是没有停下来');
      else this.click('resume');
    } else if (this.pauseAt > 0 && Input.tick - this.pauseAt === 40) {
      if (bt.paused) this.finish('点了继续，可是还停着');
      this.pauseAt = null;
    }
    if (bt.phase === 'ult' && this.ultStart === null) { this.ultStart = Input.tick; this.ultWho = bt.ultScene.caster.def.name; }
    if (bt.phase !== 'ult' && this.ultStart !== null) {
      this.ults.push({ who: this.ultWho, sec: +((Input.tick - this.ultStart) / CONFIG.fps).toFixed(2) });
      this.ultStart = null;
    }
    if (bt.phase === 'zhan' && !this.sawZhan) { this.zhan++; this.sawZhan = true; }
  },

  finish(reason) {
    if (this.done) return;
    this.done = true;
    const names = Roster.list.map(d => d.name);
    const notClicked = Object.keys(this.mouseOn).filter(k => !this.mouseOn[k]);
    const checks = [
      ['打完 ' + this.plan.length + ' 局，每局都到了胜负画面', this.log.length === this.plan.length],
      ['没有出错', Game.errors.length === 0 && !reason],
      ['每个人物都放出了大招', names.every(n => this.ults.some(u => u.who === n))],
      ['每次大招动画都在 4.5 到 6 秒之间', this.ults.length > 0 && this.ults.every(u => u.sec >= 4.5 && u.sec <= 6)],   // 朋友的长大招（用户 12-04 说先照他的来）
      ['出现过“斩”的定格', this.zhan >= 1],
      ['鼠标点得动：首页、选人、开打前的说明、暂停、胜负画面都点过' + (notClicked.length ? '（没点到：' + notClicked.join('、') + '）' : ''), notClicked.length === 0],
      ['每局打完，镜头都拉到最远、大幕都拉上了（' + this.leaves + ' / ' + this.log.length + ' 局）', this.log.length > 0 && this.leaves === this.log.length],
      ['两边同一个人物时只换衣服颜色，脸不变色', this.mirror === true],
      ['单人对战三档难度（简单、困难、险恶）都选到、打过', ['easy', 'hard', 'deadly'].every(l => this.levels[l])],
      ['开场动画自己能演完（' + this.opening.sec + ' 秒），演完到首页；演到一半点一下能跳过', this.opening.played && this.opening.skipped && this.opening.sec >= 3 && this.opening.sec <= 12],
    ];
    const soundBad = Sound.dryRun();
    checks.push(['声音：挥、打中、被挡、破甲、斟酒、战鼓、踏地、鼓，每一种都造得出来不出错' + (soundBad.length ? '（出错的：' + soundBad.join('；') + '）' : ''), soundBad.length === 0]);
    if (Puppet.look.rods) checks.push(['签子：开打前看得见，打起来隐去，分出胜负再显出来（' + this.rodsOk + ' / ' + this.log.length + ' 局）', this.log.length > 0 && this.rodsOk === this.log.length]);
    if (THEME.about) checks.push(['首页的“这出戏”用鼠标点得开，点“返回”回得到首页', this.about === true]);
    const pass = checks.every(c => c[1]);
    window.autotestResult = { pass, reason: reason || '', checks, matches: this.log, ults: this.ults, zhan: this.zhan, mouse: this.mouseOn, opening: this.opening, about: this.about, errors: Game.errors.slice() };
    document.title = pass ? '自测通过' : '自测没通过';
    Game.speed = 1;
  },

  // 画在最上面：进度，或者最后的结果
  draw(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,40,20,0.85)';
    ctx.fillRect(0, 0, 1280, 26);
    const status = this.done ? '自测结束' : '第 ' + Math.min(this.i + 1, this.plan.length) + ' / ' + this.plan.length + ' 局';
    U.text(ctx, '自测模式（不用按键，机器人在按、在点）　' + status + '　出错 ' + Game.errors.length + ' 个　' + Game.speed + ' 倍速', 640, 13, 17, '#dff5d0');
    ctx.restore();
    if (!this.done) return;
    const r = window.autotestResult;
    paperPanel(ctx, 190, 44, 900, 640, 0.96, r.pass ? '#2f7a3a' : '#a8201a');
    U.text(ctx, r.pass ? '自测通过' : '自测没通过', 640, 88, 50, r.pass ? '#2f7a3a' : '#a8201a', { bold: true });
    let y = 132;
    for (const [label, ok] of r.checks) { U.text(ctx, (ok ? '✓ ' : '✗ ') + label, 230, y, 20, ok ? '#2a1208' : '#a8201a', { align: 'left' }); y += 24.5; }
    if (r.reason) { U.text(ctx, r.reason.slice(0, 50), 230, y, 20, '#a8201a', { align: 'left' }); y += 27; }
    y += 6;
    const shown = r.matches.slice(-9);                                  // 局数多时只列最后 9 局
    for (const m of shown) {
      U.text(ctx, '第 ' + m.n + ' 局　' + (m.mode === 'single' ? '单人' : '双人') + '　' + m.p1 + ' 对 ' + m.p2 + '　→ ' + m.winner + (m.winner === '平局' ? '' : ' 胜') + '（' + m.how + '）', 230, y, 19, '#4a2a18', { align: 'left' });
      y += 23;
    }
    const secs = r.ults.map(u => u.sec);
    const per = Roster.list.map(d => d.name + ' ' + r.ults.filter(u => u.who === d.name).length + ' 次').join('、');
    U.text(ctx, '大招 ' + r.ults.length + ' 次（' + per + '），动画 ' + (secs.length ? Math.min(...secs) + '~' + Math.max(...secs) : '-') + ' 秒；“斩” ' + r.zhan + ' 次', 230, y + 8, 19, '#4a2a18', { align: 'left' });
  },
};
