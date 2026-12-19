// =============================================================
// 界面上共用的几样东西（从《皮影格斗》engine/ui.js 改来，去掉了格斗的操作说明表）：
//   能点的地方（zone）= 画面上的一个方块 { id, x, y, w, h }，坐标按 1920×1080 算；
//   UI.hit / hover / clicked 判断鼠标；paperPanel 底板；UI.bubble 说话的气泡（带尾巴）；UI.button 选项条；UI.keycap 键帽。
// 颜色和样子（12-19 Q2，照甲认过的旧作，见 docs/甲的旧作_可用清单.md 第 8、10、24 条）：
//   开场视频“演绎”匾那一套——面 #EFE7D2 到 #DED1B4（竖向渐变）、框 #283F47、字 #1B1A17；
//   气泡、选项条的形状照问礼（圆角气泡加一个小尾巴；两头圆的选项条，选中的一条是深青灰底、米色字）。
//   夜里整体压暗约两成（看 Stage 现在的光）。简约：不描亮边、不加花边。
// =============================================================
const CARD = {
  top: [239, 231, 210], bottom: [222, 209, 180], frame: [40, 63, 71], ink: 'rgba(27,26,23,0.94)', name: 'rgba(40,63,71,0.86)',
  // 夜里压暗多少：色卡里影人整体多亮（白天 1，夜里 0.78）→ 白天 1，夜里 0.78
  dim() {
    const L = typeof Stage !== 'undefined' && Stage.L;
    return L ? 1 - 0.22 * U.clamp((0.96 - L.puppet) / 0.18, 0, 1) : 1;
  },
  rgb(c, a, k) { k = k === undefined ? this.dim() : k; return 'rgba(' + (c[0] * k | 0) + ',' + (c[1] * k | 0) + ',' + (c[2] * k | 0) + ',' + a + ')'; },
  face(ctx, y, h, a) {
    const k = this.dim(), g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, this.rgb(this.top, a, k)); g.addColorStop(1, this.rgb(this.bottom, a, k));
    return g;
  },
};

// 一块底板（提示、键位卡、盘问条、近看框、头顶冒的话都用它）。alpha = 面有多不透明；border = 框色（不给就是深青灰）；r = 圆角
function paperPanel(ctx, x, y, w, h, alpha, border, r) {
  ctx.save();
  ctx.fillStyle = CARD.face(ctx, y, h, alpha === undefined ? 0.9 : alpha);
  ctx.strokeStyle = border || CARD.rgb(CARD.frame, 0.88);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r === undefined ? 14 : r); else ctx.rect(x, y, w, h);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

const UI = {
  hit(zones, x, y) {
    for (let i = zones.length - 1; i >= 0; i--) {
      const z = zones[i];
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
    }
    return null;
  },
  hover(zones) {
    const m = Input.mouse;
    return m.inside ? this.hit(zones, m.x, m.y) : null;
  },
  zone(zones, id) { return zones.find(z => z.id === id) || null; },

  // 选项条（照问礼的选项条）：两头圆的长条、细框。on = 选中或者鼠标正指着：深青灰底、米色字。
  // opt.size 字号；opt.alpha 没选中时面多不透明；opt.pop 0~1，选中那一下微微弹大一点
  button(ctx, z, label, on, opt) {
    opt = opt || {};
    const size = opt.size || 40, k = CARD.dim(), s = 1 + 0.035 * (opt.pop || 0);
    const cx = z.x + z.w / 2, cy = z.y + z.h / 2, w = z.w * s, h = z.h * s, x = cx - w / 2, y = cy - h / 2;
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2); else ctx.rect(x, y, w, h);
    if (on) { ctx.fillStyle = CARD.rgb(CARD.frame, 0.96, k); ctx.fill(); }
    else {
      ctx.fillStyle = CARD.face(ctx, y, h, opt.alpha === undefined ? 0.92 : opt.alpha); ctx.fill();
      ctx.strokeStyle = CARD.rgb(CARD.frame, 0.5, k); ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
    U.text(ctx, label, cx, cy + 2, size * s, on ? CARD.rgb(CARD.top, 1, 1) : CARD.ink, { bold: true });
  },

  // 说话的气泡（照问礼的气泡）：圆角框，一边伸出一个小尾巴指着说话的人。
  // tail = { side: 'top'|'bottom'|'left'|'right', at: 尾巴根在这条边上的位置（top、bottom 是 x，left、right 是 y），
  //          to: 尾巴尖偏向哪（同一个方向上的坐标） }；不给 tail 就没有尾巴（旁白）
  bubble(ctx, x, y, w, h, tail, alpha) {
    const r = 22, tw = 16, tl = 24, T = tail || {};
    const base = (lo, hi) => U.clamp(T.at, lo + r + tw, hi - r - tw), tip = c => U.clamp(T.to === undefined ? c : T.to, c - 46, c + 46);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    if (T.side === 'top') { const c = base(x, x + w); ctx.lineTo(c - tw, y); ctx.lineTo(tip(c), y - tl); ctx.lineTo(c + tw, y); }
    ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    if (T.side === 'right') { const c = base(y, y + h); ctx.lineTo(x + w, c - tw); ctx.lineTo(x + w + tl, tip(c)); ctx.lineTo(x + w, c + tw); }
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    if (T.side === 'bottom') { const c = base(x, x + w); ctx.lineTo(c + tw, y + h); ctx.lineTo(tip(c), y + h + tl); ctx.lineTo(c - tw, y + h); }
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    if (T.side === 'left') { const c = base(y, y + h); ctx.lineTo(x, c + tw); ctx.lineTo(x - tl, tip(c)); ctx.lineTo(x, c - tw); }
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
    ctx.fillStyle = CARD.face(ctx, y, h, alpha === undefined ? 0.95 : alpha); ctx.fill();
    ctx.strokeStyle = CARD.rgb(CARD.frame, 0.92); ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
  },

  // 一个键帽，左边在 x，竖直方向以 y 为中心。返回它有多宽
  keycap(ctx, label, x, y, size) {
    size = size || 26;
    ctx.save();
    ctx.font = U.font(size, true);
    const w = Math.max(size + 18, Math.ceil(ctx.measureText(label).width) + 24), h = size + 14;
    ctx.fillStyle = 'rgba(58,28,15,0.92)';
    ctx.strokeStyle = 'rgba(214,168,90,0.95)'; ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y - h / 2, w, h, 8); else ctx.rect(x, y - h / 2, w, h);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    U.text(ctx, label, x + w / 2, y + 1, size, '#fbefd6', { bold: true });
    return w;
  },
};
