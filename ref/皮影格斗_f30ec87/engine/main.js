// =============================================================
// 启动和主循环：画布按窗口等比缩放；逻辑按固定步长（每秒 60 次）更新，和画图分开。
// =============================================================
const Game = {
  canvas: null,
  ctx: null,
  pixelScale: 1,        // 1 个逻辑像素 = 屏幕上几个像素
  viewScale: 1,         // 镜头拉远时，幕布上的戏又缩小了多少（平时是 1；见 engine/theater.js）
  screen: null,         // 当前画面（首页、选人、对战……）
  speed: 1,             // 自测时可以加速
  frozen: false,        // 开发用：停住，只用 advance() 一帧帧走
  autotest: false,      // 自测模式（?autotest=1）
  matchesPlayed: 0,     // 这次打开游戏以来打完了几局
  errors: [],           // 出过的错（自测会数这个）
  params: new URLSearchParams(location.search),

  start() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    window.addEventListener('error', e => this.reportError(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
    window.addEventListener('unhandledrejection', e => this.reportError('Promise: ' + e.reason));
    Input.init(this.canvas);
    Input.onFirstKey = () => Sound.unlock();     // 浏览器要求先按过键或点过鼠标才能出声
    window.addEventListener('resize', () => this.resize());
    // 显卡偶尔会“重置”（电脑睡了一觉醒来、显卡驱动出了岔子）：那以后，事先画好存着的东西（部件图、幕布、戏台）可能变成空白，都作废重画
    this.canvas.addEventListener('contextrestored', () => this.forgetCaches());
    this.resize();
    this.debugBoxes = this.params.has('boxes');
    this.go(this.firstScreen());
    this.last = performance.now();
    this.acc = 0;
    requestAnimationFrame(t => this.frame(t));
  },

  firstScreen() {
    if (this.params.has('poses')) return new PoseGallery(this.params.get('poses'));
    if (this.params.has('autotest')) { Autotest.start(); return new TitleScreen(); }   // 自测：机器人从首页开始按键
    if (this.params.has('skipintro')) return new TitleScreen();                        // 开发用：不看开场动画
    if (typeof OpeningScreen === 'undefined') return new TitleScreen();                // index.html 里没引入 opening.js：不演开场动画
    return new OpeningScreen();                                                        // 平时：先演开场动画，再到首页
  },

  // 换画面
  go(screen) {
    this.screen = screen;
    Input.takeMenuEvents();
    Input.takeClicks();
    Input.mouse.moved = false;     // 鼠标只是停在那儿不算：换了画面以后真的动过，才会改“选中的是哪个按钮”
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

  // 事先画好存着的东西都作废，下次用到时重画
  forgetCaches() {
    Puppet.forget();
    if (typeof THEME !== 'undefined') { THEME._bg = null; THEME._th = null; }
  },

  frame(now) {
    requestAnimationFrame(t => this.frame(t));
    const step = 1 / CONFIG.fps;
    this.acc += Math.min(0.25, (now - this.last) / 1000) * this.speed;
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
    // 鼠标指着能点的地方时，变成小手
    const hot = this.screen.zones ? UI.hover(this.screen.zones()) : null;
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
    ctx.fillRect(0, 0, 1280, 30);
    U.text(ctx, '出错了（' + this.errors.length + ' 个）：' + this.errors[0].split('\n')[0].slice(0, 90), 10, 15, 18, '#fff', { align: 'left' });
    ctx.restore();
  },
};

window.addEventListener('load', () => Game.start());
