// =============================================================
// 小工具：几个到处都要用的小函数。
// =============================================================
const U = {
  // 秒 → 逻辑帧数（每秒 60 帧）
  ticks(sec) { return Math.max(0, Math.round(sec * CONFIG.fps)); },
  clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; },
  lerp(a, b, t) { return a + (b - a) * t; },
  rad(deg) { return deg * Math.PI / 180; },
  // 过渡曲线：ease = 慢-快-慢，easeOut = 先快后慢
  ease(t) { t = U.clamp(t, 0, 1); return t * t * (3 - 2 * t); },
  easeOut(t) { t = U.clamp(t, 0, 1); return 1 - (1 - t) * (1 - t) * (1 - t); },
  // 0→1→0 的小鼓包（t 在 a 到 b 之间时从 0 升到 1 再落回 0）
  bump(t, a, b) { if (t <= a || t >= b) return 0; return Math.sin((t - a) / (b - a) * Math.PI); },
  // 两个矩形 {x, y, w, h} 是否重叠
  overlap(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; },

  // 可以设种子的随机数（自测时能复现同一局）
  seed(s) { U._s = s >>> 0; },
  random() {
    let t = (U._s = (U._s + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  range(a, b) { return a + (b - a) * U.random(); },
  chance(p) { return U.random() < p; },

  // 字体：系统自带的楷体，不放字体文件
  font(size, bold) { return (bold ? 'bold ' : '') + size + 'px KaiTi, STKaiti, "Kaiti SC", serif'; },
  // 往文字模板里填数：U.fill('{n} 连击', { n: 3 }) → '3 连击'
  fill(str, vals) { return str.replace(/\{(\w+)\}/g, (m, k) => (k in vals ? vals[k] : m)); },
  // 把一段中文按宽度折成几行（标点不放在行首）
  wrap(ctx, str, maxW) {
    const lines = [], noStart = '，。、；：！？）》”」』,.;:!?)';
    let line = '';
    for (const ch of str) {
      if (line && ctx.measureText(line + ch).width > maxW && !noStart.includes(ch)) { lines.push(line); line = ch; }
      else line += ch;
    }
    if (line) lines.push(line);
    return lines;
  },
  // 画字（居中），可带深色描边
  text(ctx, str, x, y, size, color, opt) {
    opt = opt || {};
    ctx.font = U.font(size, opt.bold);
    ctx.textAlign = opt.align || 'center';
    ctx.textBaseline = opt.baseline || 'middle';
    if (opt.stroke) { ctx.lineWidth = opt.strokeWidth || 4; ctx.strokeStyle = opt.stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  },
};
U._s = (Date.now() ^ 0x5bd1e995) >>> 0;
