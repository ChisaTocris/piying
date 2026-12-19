// =============================================================
// 界面上共用的几样东西（从《皮影格斗》engine/ui.js 改来，去掉了格斗的操作说明表）：
//   能点的地方（zone）= 画面上的一个方块 { id, x, y, w, h }，坐标按 1920×1080 算；
//   UI.hit / hover / clicked 判断鼠标；paperPanel 纸底板；UI.button 纸按钮；UI.keycap 键帽。
// =============================================================

// 一块半透明的“纸”底板（绢色，不是纯白）
function paperPanel(ctx, x, y, w, h, alpha, border) {
  ctx.save();
  ctx.fillStyle = 'rgba(246,232,204,' + (alpha === undefined ? 0.86 : alpha) + ')';
  ctx.strokeStyle = border || 'rgba(120,58,24,0.55)';
  ctx.lineWidth = border ? 4 : 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 12); else ctx.rect(x, y, w, h);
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

  // 纸做的按钮。on = 选中或者鼠标正指着（红框、字大一点）
  button(ctx, z, label, on, opt) {
    opt = opt || {};
    const size = opt.size || 40;
    paperPanel(ctx, z.x, z.y, z.w, z.h, on ? 0.96 : (opt.alpha === undefined ? 0.7 : opt.alpha), on ? '#a8201a' : null);
    U.text(ctx, label, z.x + z.w / 2, z.y + z.h / 2 + 2, on ? size + 4 : size, on ? '#a8201a' : 'rgba(58,32,16,0.86)', { bold: true });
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
