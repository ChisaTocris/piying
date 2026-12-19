// =============================================================
// 菜单里共用的几样东西：鼠标能点的地方、按钮、键帽、操作说明。
// -------------------------------------------------------------
// “能点的地方”（zone）= 画面上的一个方块 { id, x, y, w, h }，坐标按 1280×720 算。
// 每个画面有一个 zones()，列出这一刻哪些地方能点；鼠标点中了哪块，由画面自己决定做什么。
// 键盘照旧能用：鼠标和键盘走到同一个动作上。
// =============================================================

// 一块半透明的“纸”底板
function paperPanel(ctx, x, y, w, h, alpha, border) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,246,226,' + (alpha === undefined ? 0.6 : alpha) + ')';
  ctx.strokeStyle = border || 'rgba(120,50,20,0.5)';
  ctx.lineWidth = border ? 5 : 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 10); else ctx.rect(x, y, w, h);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

const UI = {
  // (x, y) 落在哪一块上；都没落上就是 null
  hit(zones, x, y) {
    for (let i = zones.length - 1; i >= 0; i--) {
      const z = zones[i];
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
    }
    return null;
  },
  // 鼠标现在停在哪一块上（鼠标不在画面里就是 null）
  hover(zones) {
    const m = Input.mouse;
    return m.inside ? this.hit(zones, m.x, m.y) : null;
  },
  // 取走这一帧的鼠标点击，返回点中的那一块（没点中就是 null）
  clicked(zones) {
    let z = null;
    for (const c of Input.takeClicks()) z = this.hit(zones, c.x, c.y) || z;
    return z;
  },
  // 按 id 找一块
  zone(zones, id) { return zones.find(z => z.id === id) || null; },

  // 纸做的按钮。on = 选中或者鼠标正指着（红框、字大一点）
  button(ctx, z, label, on, opt) {
    opt = opt || {};
    const size = opt.size || 30;
    paperPanel(ctx, z.x, z.y, z.w, z.h, on ? 0.95 : (opt.alpha === undefined ? 0.6 : opt.alpha), on ? '#a8201a' : null);
    U.text(ctx, label, z.x + z.w / 2, z.y + z.h / 2 + 1, on ? size + 3 : size, on ? '#a8201a' : 'rgba(58,32,16,0.82)', { bold: true });
  },

  // 一个键叫什么：THEME.keyLabels 里写了就用写的，没写的字母键就是那个字母
  keyName(code) { return THEME.keyLabels[code] || code.replace(/^Key|^Digit/, ''); },

  // 一个键帽，左边在 x，竖直方向以 y 为中心。返回它有多宽
  keycap(ctx, label, x, y, size) {
    size = size || 18;
    ctx.save();
    ctx.font = U.font(size, true);
    const w = Math.max(size + 13, Math.ceil(ctx.measureText(label).width) + 18), h = size + 10;
    ctx.fillStyle = '#3a1c0f';
    ctx.strokeStyle = 'rgba(214,168,90,0.95)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y - h / 2, w, h, 6); else ctx.rect(x, y - h / 2, w, h);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    U.text(ctx, label, x + w / 2, y + 1, size, '#fbefd6', { bold: true });
    return w;
  },

  // 一排键帽。groups = [[键, 键], [键, 键]]：一组里的几个键是“按哪个都行”，中间写“或”
  keycaps(ctx, groups, x, y) {
    for (const codes of groups) {
      codes.forEach((code, i) => {
        if (i) { U.text(ctx, THEME.controls.or, x + 13, y + 1, 16, 'rgba(74,42,24,0.75)'); x += 26; }
        x += this.keycap(ctx, this.keyName(code), x, y) + 6;
      });
      x += 2;
    }
    return x;
  },

  // 操作说明：一张表，一行一个动作。mode = 'single' 只列 1P，'versus' 列 1P 和 2P。
  // 按键直接读 config.js 里的设置，所以改了按键这里自动跟着变。
  // (x, y) = 表的左上角，w = 表多宽；返回表有多高
  controls(ctx, mode, x, y, w) {
    const C = THEME.controls, K = CONFIG.keys;
    const sides = mode === 'single' ? ['p1'] : ['p1', 'p2'];
    const colX = [x + 212, x + 388];                    // 1P、2P 两列按键从哪开始
    const rowH = 33, headH = sides.length > 1 ? 32 : 0;
    if (headH) {
      U.text(ctx, '1P', colX[0], y + 14, 22, '#a8201a', { align: 'left', bold: true });
      U.text(ctx, '2P', colX[1], y + 14, 22, '#1f5a32', { align: 'left', bold: true });
      y += headH;
    }
    C.rows.forEach((row, i) => {
      const cy = y + i * rowH + rowH / 2;
      if (i % 2 === 0) { ctx.fillStyle = 'rgba(120,50,20,0.08)'; ctx.fillRect(x - 14, cy - rowH / 2, w + 28, rowH); }
      U.text(ctx, row.name, x, cy + 1, 23, '#2a1208', { align: 'left', bold: true });
      if (row.note) U.text(ctx, row.note, x + 56, cy + 2, 16, 'rgba(90,42,20,0.85)', { align: 'left' });
      sides.forEach((who, s) => this.keycaps(ctx, row.btns.map(b => K[who][b]), colX[s], cy));
    });
    return headH + C.rows.length * rowH;
  },
};
