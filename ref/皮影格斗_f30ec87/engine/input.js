// =============================================================
// 键盘 → 两个玩家的“虚拟手柄”。
// 电脑对手和自测也是往虚拟手柄里“按键”，所以人物代码不用管是谁在按。
// 手柄上的按钮：left right jump guard attack skill ult dash
// 鼠标：只管菜单（点按钮）。记下鼠标在哪、点了哪，坐标都换算成 1280×720 里的位置。
// =============================================================

class Pad {
  constructor() { this.reset(); }
  reset() { this.held = {}; this.pressedAt = {}; }
  // 按下 / 松开一个按钮
  set(btn, down) {
    if (down && !this.held[btn]) this.pressedAt[btn] = Input.tick;
    this.held[btn] = down;
  }
  isHeld(btn) { return !!this.held[btn]; }
  // 最近 within 帧之内按过（预输入：按早了一点也算）
  pressed(btn, within) {
    const t = this.pressedAt[btn];
    return t !== undefined && Input.tick - t <= within;
  }
  // 这次按键已经用掉了
  consume(btn) { delete this.pressedAt[btn]; }
  // 左右方向：-1 左，0 不动，1 右
  dir() { return (this.isHeld('right') ? 1 : 0) - (this.isHeld('left') ? 1 : 0); }
}

const Input = {
  tick: 0,                          // 当前逻辑帧号，主循环每帧加 1
  down: new Set(),                  // 键盘上正按着的键
  pads: [new Pad(), new Pad()],     // 1P、2P 的虚拟手柄
  keyboardPads: [true, true],       // 哪个手柄听键盘的（单人模式时 2P 归电脑）
  menuEvents: [],                   // 菜单用：按下的键 {action, player}
  onFirstKey: null,                 // 第一次按键或点鼠标时要做的事（打开声音）
  canvas: null,                     // 游戏画布（换算鼠标位置用）
  mouse: { x: 0, y: 0, inside: false, moved: false },   // 鼠标在画面上的哪里；moved = 刚动过
  clicks: [],                       // 菜单用：鼠标点了哪里 {x, y}

  init(canvas) {
    window.addEventListener('keydown', e => this.onKey(e, true));
    window.addEventListener('keyup', e => this.onKey(e, false));
    window.addEventListener('blur', () => this.releaseAll());
    this.canvas = canvas || null;
    if (!canvas) return;
    canvas.addEventListener('mousemove', e => this.onMouse(e, false));
    canvas.addEventListener('mouseleave', () => { this.mouse.inside = false; this.mouse.moved = true; });
    canvas.addEventListener('click', e => this.onMouse(e, true));
  },

  // 鼠标动了，或者点了一下（左键）
  onMouse(e, isClick) {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const m = this.mouse;
    m.x = (e.clientX - r.left) / r.width * CONFIG.width;
    m.y = (e.clientY - r.top) / r.height * CONFIG.height;
    m.inside = true; m.moved = true;
    if (!isClick || e.button) return;
    if (this.onFirstKey) { const f = this.onFirstKey; this.onFirstKey = null; f(); }
    this.clicks.push({ x: m.x, y: m.y });
  },

  onKey(e, isDown) {
    const code = e.code;
    if (this.isGameKey(code)) e.preventDefault();   // 别让空格、方向键去滚动网页
    if (isDown) {
      if (e.repeat) return;
      this.down.add(code);
      if (this.onFirstKey) { const f = this.onFirstKey; this.onFirstKey = null; f(); }
    } else {
      this.down.delete(code);
    }
    // 1. 虚拟手柄
    ['p1', 'p2'].forEach((who, i) => {
      if (!this.keyboardPads[i]) return;
      const map = CONFIG.keys[who];
      for (const btn in map) {
        if (map[btn].includes(code)) this.pads[i].set(btn, map[btn].some(c => this.down.has(c)));
      }
    });
    // 2. 菜单
    if (isDown) {
      if (CONFIG.keys.menu.back.includes(code)) { this.menuEvents.push({ action: 'back', player: -1 }); return; }
      ['p1', 'p2'].forEach((who, i) => {
        const map = CONFIG.keys.menu[who];
        for (const act in map) if (map[act].includes(code)) this.menuEvents.push({ action: act, player: i });
      });
    }
  },

  isGameKey(code) {
    const k = CONFIG.keys;
    const lists = [k.p1, k.p2, k.menu.p1, k.menu.p2].flatMap(m => Object.values(m));
    return k.menu.back.includes(code) || lists.some(l => l.includes(code));
  },

  // 菜单每帧取一次按下的键
  takeMenuEvents() { const ev = this.menuEvents; this.menuEvents = []; return ev; },
  // 菜单每帧取一次鼠标的点击
  takeClicks() { const c = this.clicks; this.clicks = []; return c; },
  // 鼠标刚才动过没有（问过一次就清掉）。菜单用它决定“鼠标指到哪个按钮，就选中哪个”
  takeMouseMove() { const m = this.mouse.moved; this.mouse.moved = false; return m; },

  releaseAll() { this.down.clear(); this.pads.forEach(p => p.reset()); },

  // 模拟按键（自测用）：和真的按键盘走同一条路
  simulate(code, isDown) {
    window.dispatchEvent(new KeyboardEvent(isDown ? 'keydown' : 'keyup', { code, bubbles: true }));
  },

  // 模拟鼠标点一下画面上的 (x, y)（自测用）：先换算成屏幕上的位置，再和真的鼠标走同一条路
  simulateClick(x, y) {
    const r = this.canvas.getBoundingClientRect();
    const at = { clientX: r.left + x / CONFIG.width * r.width, clientY: r.top + y / CONFIG.height * r.height, button: 0, bubbles: true };
    this.canvas.dispatchEvent(new MouseEvent('mousemove', at));
    this.canvas.dispatchEvent(new MouseEvent('click', at));
  },
};
