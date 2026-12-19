// =============================================================
// 启动和主循环（从《皮影格斗》engine/main.js 改来）：画布按窗口等比缩放；逻辑按固定步长（每秒 60 次）更新，和画图分开。
// 这个项目只有一个“画面”：整局流程 Flow（content/game/flow.js）。
// 地址参数：?scene=day1|night|day7|ending 直接进那一段；?mute=1 不出声；?autotest=1 自测；?ruler=1 画 H 尺。
// =============================================================
const Game = {
  canvas: null,
  ctx: null,
  pixelScale: 1,        // 1 个逻辑像素 = 屏幕上几个像素
  viewScale: 1,
  screen: null,
  speed: 1,             // 自测时可以加速
  timeScale: 1,         // 慢放（Flow.slow）：游戏里的时间走多快
  frozen: false,        // 开发用：停住，只用 advance() 一帧帧走（截图时用）
  autotest: false,
  demo: false,
  errors: [],
  params: new URLSearchParams(location.search),

  start() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    window.addEventListener('error', e => this.reportError(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
    window.addEventListener('unhandledrejection', e => this.reportError('Promise: ' + e.reason));
    Input.init(this.canvas);
    Input.onFirstKey = () => { Sound.unlock(); Sfx.unlock(); };   // 浏览器要求先按过键或点过鼠标才能出声
    window.addEventListener('resize', () => this.resize());
    this.canvas.addEventListener('contextrestored', () => this.forgetCaches());
    this.resize();
    if (this.params.has('mute')) { Sfx.volume = 0; Sound.volume = 0; }
    if (this.params.has('demo')) { this.demo = true; this.frozen = true; Sound.unlock(); Sfx.unlock(); }   // 演示模式：不看真实的钟，只等 advance() 一帧帧往前走
    if ((this.params.has('autotest') || this.demo) && typeof Autotest !== 'undefined') Autotest.start();
    this.screen = Flow;
    Flow.boot();
    this.last = performance.now();
    this.acc = 0;
    requestAnimationFrame(t => this.frame(t));
  },

  resize() {
    const s = Math.min(window.innerWidth / CONFIG.width, window.innerHeight / CONFIG.height);
    const dpr = window.devicePixelRatio || 1;
    // 画布里面最多画 CONFIG.maxCanvasWidth 那么宽：屏幕再大、系统缩放比例再高，也不多画（显示时由浏览器拉大），省显卡
    const k = Math.min(s * dpr, (CONFIG.maxCanvasWidth || 1920) / CONFIG.width);
    this.canvas.style.width = Math.floor(CONFIG.width * s) + 'px';
    this.canvas.style.height = Math.floor(CONFIG.height * s) + 'px';
    this.canvas.width = Math.max(1, Math.round(CONFIG.width * k));
    this.canvas.height = Math.max(1, Math.round(CONFIG.height * k));
    this.pixelScale = k;
  },

  // 显卡偶尔会“重置”（电脑睡了一觉醒来）：事先画好存着的东西都作废，下次用到时重画
  forgetCaches() { Puppet.forget(); if (typeof Stage !== 'undefined') Stage.forget(); },

  frame(now) {
    requestAnimationFrame(t => this.frame(t));
    const step = 1 / CONFIG.fps;
    this.acc += Math.min(0.25, (now - this.last) / 1000) * this.speed * this.timeScale;
    this.last = now;
    try {
      let n = 0;
      while (!this.frozen && this.acc >= step && n++ < 1200) { this.tickOnce(); this.acc -= step; }
      if (this.frozen) this.acc = 0;
      this.render();
    } catch (e) {
      this.reportError(e && e.stack ? e.stack : String(e));
    }
  },

  tickOnce() {
    Input.tick++;
    if (this.autotest) Autotest.tick();
    this.screen.update();
  },

  render() {
    const ctx = this.ctx, k = this.pixelScale;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
    this.screen.draw(ctx);
    if (this.autotest) Autotest.draw(ctx);
    this.drawErrors(ctx);
    const hot = this.screen.zones ? UI.hover(this.screen.zones()) : null;      // 鼠标指着能点的地方时，变成小手
    const cursor = hot ? 'pointer' : 'default';
    if (this.canvas.style.cursor !== cursor) this.canvas.style.cursor = cursor;
  },

  // 开发用：停住后一帧帧往前走（截图时用）
  advance(n) {
    for (let i = 0; i < n; i++) this.tickOnce();
    this.render();
  },

  reportError(msg) {
    if (this.errors.length < 50) this.errors.push(String(msg));
    console.error('[游戏出错]', msg);
  },

  // 出了错就在左上角写出来，方便告诉开发的人
  drawErrors(ctx) {
    if (!this.errors.length) return;
    ctx.save();
    ctx.fillStyle = 'rgba(120,0,0,0.85)';
    ctx.fillRect(0, 0, 1920, 40);
    U.text(ctx, '出错了（' + this.errors.length + ' 个）：' + this.errors[0].split('\n')[0].slice(0, 110), 14, 20, 24, '#fff', { align: 'left' });
    ctx.restore();
  },
};

window.addEventListener('load', () => Game.start());
