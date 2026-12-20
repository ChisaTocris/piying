// =============================================================
// 自测（?autotest=1）：机器人从首页点“开演”，一路自动走到结尾页，点“再守一次”，连走 3 遍（?loops=几 可改）。
// 不出声（Sfx、Sound 总音量都是 0）。结果放在 window.autotestResult，tools/autotest.mjs 读它。
// 每一段怎么自动玩：这一段有 autoplay(dt) 就用它（P3 的 day1、night 可以写）；没有就等 8 秒直接 Flow.next()。
// 对话卡自动按 F；选择卡轮着选（第一次选第 1 项，选错了下一次选第 2 项……），所以一定能选到对的。
// 一段走了 15 分钟（游戏里的时间）还没完，记一个错，强行进下一段。
// =============================================================
const Autotest = {
  loops: 0, want: 3, t: 0, sceneT: 0, scene: null, picks: 0, times: [], problems: [], done: false, holding: null,

  start() {
    Game.autotest = true;
    Sfx.volume = 0; Sound.volume = 0;
    U.seed(20261219);
    Game.speed = Number(Game.params.get('speed') || 8);
    this.want = (typeof Game !== 'undefined' && Game.demo) ? 1 : Number(Game.params.get('loops') || 3);
  },
  tap(code) { Input.simulate(code, true); Input.simulate(code, false); },
  hold(code) { if (this.holding === code) return; this.release(); this.holding = code; Input.simulate(code, true); },
  release() { if (this.holding) { Input.simulate(this.holding, false); this.holding = null; } },

  tick() {
    if (this.done) return;
    const dt = 1 / CONFIG.fps;
    this.t += dt;
    if (Flow.mode === 'title') {
      if (this._tpage !== Flow.titlePage) { this._tpage = Flow.titlePage; this.clicked = false; }
      if (this.t > 0.6 && !this.clicked) {
        const zs = Flow.titleZones();
        const z = Flow.titlePage === 'mingshi' ? zs.find(q => q.id === 'slip0') : zs.find(q => q.id === 'mingshi');
        if (z && (Flow.titlePage !== 'mingshi' || Flow.slipT > 2)) { this.clicked = true; Input.simulateClick(z.x + z.w / 2, z.y + z.h / 2); }
      }
      return;
    }
    if (Flow.name !== this.scene) {
      if (this.scene) this.times.push({ loop: this.loops + 1, scene: this.scene, sec: Math.round(this.sceneT) });
      this.scene = Flow.name; this.sceneT = 0; this.picks = 0; this.counted = false;
    }
    this.sceneT += dt;
    if (Flow.trans || Flow.failing) { this.release(); return; }
    if (Flow._say && Flow._say.t > 0.4 && Input.tick % 6 === 0 && this.readOk()) this.tap('KeyF');
    if (!(typeof Game !== 'undefined' && Game.demo) && Flow._choice && Flow._choice.t > 0.5) {
      const n = Flow._choice.options.length, i = this.picks++ % n;
      this.tap('Digit' + (i + 1));
    }
    const S = Flow.scene;
    if (S && S.autoplay) { try { S.autoplay(dt); } catch (e) { Game.reportError('autoplay ' + Flow.name + '：' + (e && e.stack ? e.stack : e)); } }
    else if (S && !S.builtin && this.sceneT > 8 && !Flow.busy()) Flow.next();
    if (this.sceneT > 900) { this.problems.push(Flow.name + ' 走了 15 分钟还没完'); this.sceneT = 0; Flow.next(); }
    // 结尾页出来了：记一遍，再来
    if (Flow.name === 'ending' && S && S.ready && S.ready() && !this.counted) {
      this.counted = true;
      this.loops++;
      if (this.loops >= this.want) this.finish();
      else { const z = S.zones()[0]; Input.simulateClick(z.x + z.w / 2, z.y + z.h / 2); }
    }
  },

  // 甲 12-19：演示里第一天盘问那段，观众要看得清问了什么、有哪些选项——字出完再停一会儿才翻句；选项先停着，再把高亮挪到要选的那条，然后才选
  readOk(pickIndex) {
    if (!(typeof Game !== 'undefined' && Game.demo) || Flow.name !== 'day1') return true;
    const s = Flow._say, c = Flow._choice;
    if (s) { const n = (s.text || '').length; return s.k >= n && s.t > 1.4 + n * 0.17; }
    if (c) { if (pickIndex !== undefined && c.t > 2.6) c.sel = pickIndex; return c.t > 4.6; }
    return true;
  },

  finish() {
    this.done = true;
    if (typeof Game !== 'undefined' && Game.demo) window.__demoDone = true;
    this.release();
    window.autotestResult = {
      ok: Game.errors.length === 0 && this.problems.length === 0 && this.loops >= this.want,
      loops: this.loops, errors: Game.errors.slice(), problems: this.problems.slice(), times: this.times.slice(),
      missing: ['day1', 'night'].filter(n => !Scenes.get(n)),
      puppets: typeof PUPPETS === 'undefined' ? '没有 PUPPETS（全是占位影人）' : Object.keys(PUPPETS).join(','),
      motion: typeof Motion !== 'undefined',
      gameSeconds: Math.round(this.t),
    };
  },

  draw(ctx) {
    if (Game.params.get('overlay') === '0') return;        // 截图时不画右下角这一条
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(1500, 1040, 420, 40);
    U.text(ctx, '自测 第 ' + (this.loops + 1) + ' 遍 · ' + (Flow.name || '首页') + ' · ' + Math.round(this.sceneT) + ' 秒', 1510, 1060, 22, '#fff', { align: 'left' });
    ctx.restore();
  },
};
