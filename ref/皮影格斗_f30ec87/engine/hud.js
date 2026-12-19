// =============================================================
// 对战时屏幕上的东西：血条、计时、名字、连击数、暂停按钮、大字。
// 按键不再一直写在屏幕下面：开打前贴一张操作说明，暂停时也能看（见 battle.js）。
// =============================================================
const HUD = {
  PAUSE: { id: 'pause', x: 1150, y: 667, w: 112, h: 40 },      // 右下角的暂停按钮（鼠标能点）

  draw(ctx, battle) {
    const fs = battle.fighters;
    fs.forEach((f, i) => this.player(ctx, f, i, battle));
    if (fs.length === 2) this.timer(ctx, battle);
    if (battle.mirror && (battle.phase === 'intro' || battle.phase === 'fight')) fs.forEach((f, i) => this.tag(ctx, f, battle.labels[i], i));
    this.pauseButton(ctx, battle);
  },

  // 两边是同一个人物时，头顶上标一下谁是谁
  tag(ctx, f, label, side) {
    const hb = f.hurtBox();
    const x = f.x, y = hb.y - 46 * f.k - 16;
    const col = side === 0 ? '#a8201a' : '#1f5a32';
    ctx.save();
    ctx.fillStyle = 'rgba(255,246,226,0.92)'; ctx.strokeStyle = col; ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - 22, y - 13, 44, 26, 6); else ctx.rect(x - 22, y - 13, 44, 26);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(x - 6, y + 14); ctx.lineTo(x + 6, y + 14); ctx.lineTo(x, y + 22); ctx.closePath(); ctx.fill();
    ctx.restore();
    U.text(ctx, label, x, y + 1, 18, col, { bold: true });
  },

  // 右下角的暂停按钮：鼠标点它，或者按 Esc
  pauseButton(ctx, battle) {
    if (battle.phase !== 'fight' && battle.phase !== 'intro') return;
    const z = this.PAUSE, on = UI.hover([z]) === z;
    ctx.save();
    ctx.fillStyle = on ? 'rgba(250,232,196,0.16)' : 'rgba(250,232,196,0.05)';
    ctx.strokeStyle = on ? 'rgba(250,232,196,0.95)' : 'rgba(214,168,90,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(z.x, z.y, z.w, z.h, 8); else ctx.rect(z.x, z.y, z.w, z.h);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    U.text(ctx, THEME.text.pauseKey, z.x + z.w / 2, z.y + z.h / 2 + 1, 19, on ? '#fff3d6' : 'rgba(250,232,196,0.8)');
  },

  // 一边玩家的名字和血条
  player(ctx, f, side, battle) {
    const W = 480, H = 24, y = 40;
    const x = side === 0 ? 70 : 1280 - 70 - W;
    const label = battle.labels ? battle.labels[side] : (side === 0 ? '1P' : '2P');
    const name = side === 0 ? label + '  ' + f.def.name : f.def.name + '  ' + label;
    U.text(ctx, name, side === 0 ? x : x + W, y - 16, 24, '#2a1208', { align: side === 0 ? 'left' : 'right', bold: true, stroke: 'rgba(255,240,210,0.8)', strokeWidth: 4 });
    this.bar(ctx, x, y, W, H, f.hp / f.stats.hp, f.hpTrail / f.stats.hp, side === 1, '#b8281c', '#f6e7c8');

    // 气条：满了会闪，提示按哪个键放大招
    const keys = THEME.keyNames[side === 0 ? 'p1' : 'p2'];
    const qw = 300, qh = 12, qy = y + H + 12;
    const qx = side === 0 ? x : x + W - qw;
    const full = f.qiFull(), blink = Math.sin(battle.tick * 0.25) > 0;
    this.bar(ctx, qx, qy, qw, qh, f.qi / CONFIG.qiMax, 0, side === 1, full ? (blink ? '#ffe07a' : '#f0a020') : '#d39a34', '#000');
    const cpu = battle.ai && battle.ai.me === f;                     // 电脑那边不用提示按键
    const T = THEME.text;
    const qlabel = full ? (cpu ? T.qiFull : U.fill(T.qiFullKey, { key: keys.ult })) : T.qi;
    U.text(ctx, qlabel, side === 0 ? qx + qw + 14 : qx - 14, qy + 6, full ? 22 : 19, full ? '#a8201a' : '#2a1208', { align: side === 0 ? 'left' : 'right', bold: true, stroke: 'rgba(255,240,210,0.85)', strokeWidth: 4 });

    // 技能：冷却好了亮，没好时显示还要几秒
    const cd = Math.ceil(f.skillCD / CONFIG.fps);
    const sk = (cpu ? '' : keys.skill + ' ') + f.def.skillName + (cd > 0 ? ' ' + cd : '');
    U.text(ctx, sk, side === 0 ? x : x + W, qy + 32, 20, cd > 0 ? 'rgba(60,40,30,0.55)' : '#7a1a10', { align: side === 0 ? 'left' : 'right', bold: true, stroke: 'rgba(255,240,210,0.8)', strokeWidth: 4 });

    // 连击数
    const c = battle.combo[side];
    if (c && battle.tick - c.t < U.ticks(0.9)) {
      U.text(ctx, U.fill(T.combo, { n: c.n }), side === 0 ? x + 10 : x + W - 10, y + 104, 34, '#a8201a', { align: side === 0 ? 'left' : 'right', bold: true, stroke: 'rgba(255,240,210,0.9)', strokeWidth: 5 });
    }
  },

  // 一条横条：ratio = 现在剩多少，trail = 刚掉的那截（白色，慢慢缩回去）
  bar(ctx, x, y, w, h, ratio, trail, fromRight, color, trailColor) {
    ratio = U.clamp(ratio, 0, 1); trail = U.clamp(trail, 0, 1);
    ctx.save();
    ctx.fillStyle = 'rgba(28,12,6,0.82)';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    const seg = (r, col) => {
      ctx.fillStyle = col;
      if (fromRight) ctx.fillRect(x + w * (1 - r), y, w * r, h);
      else ctx.fillRect(x, y, w * r, h);
    };
    seg(trail, trailColor);
    seg(ratio, color);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';                     // 一点高光
    ctx.fillRect(x, y + 2, w, h * 0.3);
    ctx.strokeStyle = 'rgba(214,168,90,0.9)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
    ctx.restore();
  },

  // 中间的倒计时
  timer(ctx, battle) {
    const sec = Math.ceil(battle.time / CONFIG.fps);
    ctx.save();
    ctx.beginPath(); ctx.arc(640, 52, 38, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(120,26,16,0.92)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#d6a85a'; ctx.stroke();
    ctx.restore();
    U.text(ctx, String(Math.max(0, sec)), 640, 55, 44, sec <= 10 ? '#ffd27a' : '#fbefd6', { bold: true });
  },

  // 屏幕中间的大字（准备、开打、胜负）
  bigText(ctx, str, y, size, alpha, color, stroke) {
    ctx.save();
    ctx.globalAlpha = U.clamp(alpha, 0, 1);
    U.text(ctx, str, 640, y, size, color || '#2a0e06', { bold: true, stroke: stroke || 'rgba(255,244,222,0.95)', strokeWidth: size / 9 });
    ctx.restore();
  },
};
