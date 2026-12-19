// =============================================================
// 放甲的音乐包（assets/sound/，原件在甲桌面《居庸七日_配乐和声音》，规矩见那里的《使用说明.md》）。
//   Sfx.music('day' | 'standoff' | 'night' | 'end' | null)  换背景音乐：旧的 1.5 秒淡出、新的 1.5 秒淡入
//   Sfx.amb(['windDay', 'enemy'])                           同时放的环境声（循环）；给一个新列表就换
//   Sfx.play('draw')  放一次；Sfx.stop('draw') 停掉
// 用的是网页自带的 <audio>（双击打开 index.html 也能放；WebAudio 读不了本机文件）。
// 浏览器规定先点过、按过才出声：之前要放的先记着，第一次按键或点鼠标时（Sfx.unlock）再放。
// 自测（?autotest=1）和 ?mute=1 时 Sfx.volume = 0：什么都不放，只记状态。
// 不用：鸣金（就是锣）、夜里守城（里面有锣）——甲不要锣。
// =============================================================
const Sfx = {
  DIR: 'assets/sound/',
  FILES: {
    day: '关城日常_循环.ogg', standoff: '关门前对峙_循环.ogg', night: '备战_循环.ogg', end: '结尾.mp3',
    windDay: '风_白天_循环.ogg', windNight: '风_夜里_循环.ogg', wallWork: '守城_循环.ogg', enemy: '敌人那边_循环.ogg',
    gate: '关门开闭.mp3', horn: '号角.mp3', drum: '擂鼓.mp3', watch: '更鼓.mp3',
    draw: '守城_提水.mp3', bucket: '守城_木桶.mp3', splash: '守城_泼水.mp3', crackle: '守城_结冰细响.mp3', freeze: '城墙结冰.mp3',
  },
  LOOP: new Set(['day', 'standoff', 'night', 'windDay', 'windNight', 'wallWork', 'enemy']),
  LEVEL: { enemy: 0.6 },              // 敌人那边在关外，调小一点（使用说明：50% 到 70%）
  FADE: 1.5,
  volume: 1,
  unlocked: false,
  cur: null, ambs: [],                // 现在该放的音乐、环境声（名字）
  loops: {},                          // 名字 → { el, g（0~1 淡入淡出到哪了）, want（要淡到多少） }
  shots: {},                          // 名字 → [正在放的 <audio>]

  muted() { return this.volume <= 0; },
  // 演示录制用：每放一段声音往 window.__soundLog 记一条（帧号、文件、音量、是否循环）；stop 也记。
  _log(action, n, vol, loop) {
    try {
      window.__soundLog = window.__soundLog || [];
      window.__soundLog.push({ frame: (typeof Input !== 'undefined' ? Input.tick : 0), action, name: n || null, file: n ? (this.FILES[n] || ('(synth) ' + n)) : null, volume: Math.round((vol === undefined ? this.volume : vol) * 1000) / 1000, loop: !!loop });
    } catch (e) { /* 记不上不影响玩 */ }
  },
  unlock() { this.unlocked = true; this.sync(); },

  music(name) { this.cur = name || null; this._log(name ? 'music' : 'musicStop', name, name ? (this.LEVEL[name] || 1) * this.volume : 0, !!(name && this.LOOP.has(name))); this.sync(); },
  amb(list) { this.ambs = (list || []).slice(); this.ambs.forEach(n => this._log('amb', n, (this.LEVEL[n] || 1) * this.volume, true)); this.sync(); },

  // 让正在放的循环和“该放的”对上：该放的淡入，不该放的淡出
  sync() {
    const want = new Set([this.cur, ...this.ambs].filter(Boolean));
    for (const n in this.loops) if (!want.has(n)) this.loops[n].want = 0;
    for (const n of want) {
      if (n === 'end') { if (!this.loops.end) this.startLoop(n, false); else this.loops.end.want = 1; continue; }
      if (this.loops[n]) this.loops[n].want = 1; else this.startLoop(n, true);
    }
  },
  startLoop(n, loop) {
    const L = this.loops[n] = { el: null, g: 0, want: 1 };
    if (this.muted() || !this.unlocked || !this.FILES[n]) return;
    try {
      const el = new Audio(this.DIR + this.FILES[n]);
      el.loop = loop; el.volume = 0;
      const p = el.play(); if (p && p.catch) p.catch(() => {});
      L.el = el;
    } catch (e) { /* 放不了就算了，不影响玩 */ }
  },

  play(n, vol) {
    this._log('play', n, Math.min(1, (vol === undefined ? 1 : vol) * (this.LEVEL[n] || 1) * this.volume), false);
    if (n === 'gun') { try { if (typeof Sound !== 'undefined' && Sound.gun) Sound.gun(1); } catch (e) {} return; }   // 火器是合成声（engine/sound.js），包里没有这个文件
    if (this.muted() || !this.unlocked || !this.FILES[n]) return;
    try {
      const el = new Audio(this.DIR + this.FILES[n]);
      el.volume = Math.min(1, (vol === undefined ? 1 : vol) * (this.LEVEL[n] || 1) * this.volume);
      const p = el.play(); if (p && p.catch) p.catch(() => {});
      const list = this.shots[n] || (this.shots[n] = []);
      list.push(el);
      el.addEventListener('ended', () => { const i = list.indexOf(el); if (i >= 0) list.splice(i, 1); });
    } catch (e) { /* 同上 */ }
  },
  stop(n) { this._log('stop', n, (this.LEVEL[n] || 1) * this.volume, this.LOOP.has(n)); for (const el of this.shots[n] || []) { try { el.pause(); } catch (e) {} } this.shots[n] = []; },
  stopAll() { for (const n in this.shots) this.stop(n); this.cur = null; this.ambs = []; this.sync(); },

  // 每个逻辑帧：淡入淡出。还没解锁时，解锁后再补放
  update(dt) {
    for (const n in this.loops) {
      const L = this.loops[n];
      if (!L.el && L.want > 0 && this.unlocked && !this.muted()) { const w = L.want; this.startLoop(n, n !== 'end'); this.loops[n].want = w; continue; }
      const step = dt / this.FADE;
      L.g = L.want > L.g ? Math.min(L.want, L.g + step) : Math.max(L.want, L.g - step);
      if (L.el) L.el.volume = Math.max(0, Math.min(1, L.g * (this.LEVEL[n] || 1) * this.volume));
      if (L.want === 0 && L.g === 0) { if (L.el) { this._log('stop', n, 0, n !== 'end'); try { L.el.pause(); } catch (e) {} } delete this.loops[n]; }
    }
  },
};
