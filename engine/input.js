// =============================================================
// 键盘和鼠标（从《皮影格斗》engine/input.js 改来：两个手柄改成一个玩家，按钮名见 config.js 的 keys）。
//   Keys.hit('act')   这一帧刚按下（用掉了，同一下不会算两次）
//   Keys.held('act')  正按着
// 鼠标：坐标都换算成 1920×1080 里的位置；点击排队，由画面自己取（Input.takeClicks）。
// 自测用 Input.simulate(键位名, 按下?) 和 Input.simulateClick(x, y)，和真按走同一条路。
// =============================================================
const Input = {
  tick: 0,                          // 当前逻辑帧号，主循环每帧加 1
  down: new Set(),                  // 键盘上正按着的键（键位名）
  held: {},                         // 按钮名 → 正按着
  pressedAt: {},                    // 按钮名 → 哪一帧按下的
  onFirstKey: null,                 // 第一次按键或点鼠标时要做的事（打开声音）
  canvas: null,
  mouse: { x: 0, y: 0, inside: false, moved: false },
  clicks: [],
  wheel: 0,

  init(canvas) {
    window.addEventListener('keydown', e => this.onKey(e, true));
    window.addEventListener('keyup', e => this.onKey(e, false));
    window.addEventListener('blur', () => this.releaseAll());
    this.canvas = canvas || null;
    if (!canvas) return;
    canvas.addEventListener('mousemove', e => this.onMouse(e, false));
    canvas.addEventListener('mouseleave', () => { this.mouse.inside = false; this.mouse.moved = true; });
    canvas.addEventListener('click', e => this.onMouse(e, true));
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.wheel += Math.sign(e.deltaY || 1); this.first(); }, { passive: false });
  },

  onMouse(e, isClick) {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const m = this.mouse;
    m.x = (e.clientX - r.left) / r.width * CONFIG.width;
    m.y = (e.clientY - r.top) / r.height * CONFIG.height;
    m.inside = true; m.moved = true;
    if (!isClick || e.button) return;
    this.first();
    this.clicks.push({ x: m.x, y: m.y });
  },

  first() { if (this.onFirstKey) { const f = this.onFirstKey; this.onFirstKey = null; f(); } },

  onKey(e, isDown) {
    const code = e.code;
    if (this.isGameKey(code)) e.preventDefault();   // Tab 不去切换焦点，空格、方向键不滚网页
    // 甲 12-19：Shift + Enter = 跳过（盘问时跳过这一个人；泼水时这一段墙直接结满冰）。记成 skip，不当 Enter 确认用
    if (isDown && (code === 'Enter' || code === 'NumpadEnter') && (e.shiftKey || this.down.has('ShiftLeft') || this.down.has('ShiftRight'))) {
      e.preventDefault();
      if (!e.repeat) this.pressedAt.skip = this.tick;
      this.first();
      return;
    }
    if (isDown) {
      if (e.repeat) return;
      this.down.add(code);
      this.first();
    } else this.down.delete(code);
    const map = CONFIG.keys;
    for (const btn in map) {
      if (!map[btn].includes(code)) continue;
      const now = map[btn].some(c => this.down.has(c));
      if (now && !this.held[btn]) this.pressedAt[btn] = this.tick;
      this.held[btn] = now;
    }
  },

  isGameKey(code) { return Object.values(CONFIG.keys).some(l => l.includes(code)); },

  takeClicks() { const c = this.clicks; this.clicks = []; return c; },
  takeMouseMove() { const m = this.mouse.moved; this.mouse.moved = false; return m; },
  takeWheel() { const w = this.wheel; this.wheel = 0; return w; },
  releaseAll() { this.down.clear(); this.held = {}; },
  // 换画面、开关卡片时：之前按下的都不算了
  flush() { this.pressedAt = {}; this.clicks = []; },

  simulate(code, isDown, shift) { window.dispatchEvent(new KeyboardEvent(isDown ? 'keydown' : 'keyup', { code, shiftKey: !!shift, bubbles: true })); },
  simulateClick(x, y) {
    const r = this.canvas.getBoundingClientRect();
    const at = { clientX: r.left + x / CONFIG.width * r.width, clientY: r.top + y / CONFIG.height * r.height, button: 0, bubbles: true };
    this.canvas.dispatchEvent(new MouseEvent('mousemove', at));
    this.canvas.dispatchEvent(new MouseEvent('click', at));
  },
};

const Keys = {
  // 这一帧刚按下（最近 6 帧以内按的也算，免得正好落在两帧之间漏掉）；问过就用掉
  hit(btn) {
    const t = Input.pressedAt[btn];
    if (t === undefined || Input.tick - t > 6) return false;
    delete Input.pressedAt[btn];
    return true;
  },
  held(btn) { return !!Input.held[btn]; },
  // 左右：-1 左，0 不动，1 右
  dir() { return (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0); },
};
