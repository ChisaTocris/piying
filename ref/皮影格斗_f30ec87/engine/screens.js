// =============================================================
// 菜单画面：首页（选模式、选难度）、选人（看武器和典故）、胜负画面。
// 每个画面都有 update()（每帧的逻辑）、draw(ctx)（画出来）、zones()（鼠标能点哪些地方）。
// 菜单都用鼠标点；键盘也照旧能用（方向键或 A D 选，J 或回车确认，Esc 返回），但画面上不写这些提示。
// 首页和胜负画面是同一个“观众视角”：整个戏台在眼前，大幕关着，台下是看戏的人，左边一竖排选项。
// =============================================================

// 菜单里的皮影人站着轻轻晃
function breathe(p, t, k) {
  Puppet.to(p, 'idle', 0.1, { body: 1.5 * Math.sin(t * 0.05 + k), armF1: 2 * Math.sin(t * 0.05 + k + 1) });
  Puppet.update(p);
}

// 观众视角里，左边那一竖排选项放在哪：n 个按钮竖着排，整体以 y = 330 为中心
function menuZones(ids) {
  const x = 232, w = 240, h = 68, gap = 18;
  const y0 = 330 - (ids.length * h + (ids.length - 1) * gap) / 2;
  return ids.map((id, i) => ({ id, i, x, y: y0 + i * (h + gap), w, h }));
}
// 观众视角里，大幕右半边写的大字（游戏名、谁赢了）：字多就自动小一点
function curtainTitle(ctx, str, y, alpha) {
  const size = Math.min(100, Math.floor(540 / Math.max(1, str.length)));
  ctx.save();
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  U.text(ctx, str, 776, y, size, '#fff1d0', { bold: true, stroke: 'rgba(46,8,5,0.9)', strokeWidth: Math.max(6, size / 9) });
  ctx.restore();
  return size;
}

// ---------------------------------------------------------------
// 首页：观众视角。左边选“单人对战”还是“双人对战”；选了单人对战，再选难度
// ---------------------------------------------------------------
class TitleScreen {
  // opt.fade = true：左边的选项和游戏名淡着出来（开场动画刚演完、大幕刚合上的时候）
  constructor(opt) {
    this.step = 'mode';            // 'mode' 选模式 / 'level' 选难度
    this.sel = 0;
    this.t = 0;
    this.fade = !!(opt && opt.fade);
    Input.keyboardPads = [true, true];
  }

  items() { return this.step === 'mode' ? THEME.modes : THEME.levels; }

  // 左边一竖排按钮；选难度时下面多一个“返回”
  zones() {
    const its = this.items();
    const zs = menuZones(its.map(it => this.step + ':' + it.id));
    if (this.step === 'level') { const last = zs[zs.length - 1]; zs.push({ id: 'back', x: last.x, y: last.y + last.h + 14, w: 116, h: 40 }); }
    return zs;
  }

  update() {
    this.t++;
    const zs = this.zones(), n = this.items().length;
    if (Input.takeMouseMove()) { const h = UI.hover(zs); if (h && h.i !== undefined) this.sel = h.i; }   // 鼠标指到哪个，就选中哪个
    const c = UI.clicked(zs);
    if (c) {
      if (c.id === 'back') this.back(); else { this.sel = c.i; this.choose(); }
      return;
    }
    for (const e of Input.takeMenuEvents()) {
      if (e.action === 'left' || e.action === 'up') this.sel = (this.sel + n - 1) % n;
      if (e.action === 'right' || e.action === 'down') this.sel = (this.sel + 1) % n;
      if (e.action === 'back' && this.step === 'level') { this.back(); return; }
      if (e.action === 'ok') { this.choose(); return; }
    }
  }

  back() { this.step = 'mode'; this.sel = 0; }

  choose() {
    Sound.drum(0.6);
    const it = this.items()[this.sel];
    if (this.step === 'level') {                     // 选好难度 → 去选人
      Game.level = it.id;
      Game.go(new SelectScreen('single', it.id));
    } else if (it.id === 'single') {                 // 单人对战 → 再选难度（记着上次选的那一档）
      this.step = 'level';
      this.sel = Math.max(0, THEME.levels.findIndex(l => l.id === Game.level));
    } else if (it.id === 'about') {                  // 这出戏 → 看介绍
      Game.go(new AboutScreen());
    } else {
      Game.go(new SelectScreen(it.id));
    }
  }

  draw(ctx) {
    Theater.draw(ctx, 1, 1, null);                   // 整个戏台，大幕关着
    const zs = this.zones(), its = this.items(), ink = 'rgba(46,8,5,0.9)';
    ctx.save();
    if (this.fade) ctx.globalAlpha = U.easeOut(this.t / 24);
    // 大幕右半边：游戏名，下面一行小字（指着哪个模式就说哪个；选难度时写“选难度”）
    const size = curtainTitle(ctx, THEME.title, 282, ctx.globalAlpha);
    ctx.fillStyle = 'rgba(214,168,90,0.85)';
    ctx.fillRect(776 - 150, 282 + size * 0.7, 300, 3);
    const sub = this.step === 'mode' ? its[this.sel].desc : THEME.text.chooseLevel;
    U.text(ctx, sub, 776, 282 + size * 0.7 + 36, 23, 'rgba(255,236,200,0.92)', { stroke: ink, strokeWidth: 4 });
    // 左边：一竖排选项
    its.forEach((it, i) => UI.button(ctx, zs[i], it.name, i === this.sel, { size: 30, alpha: 0.8 }));
    const back = UI.zone(zs, 'back');
    if (back) {
      const on = UI.hover(zs) === back;
      U.text(ctx, '◀ ' + THEME.text.back, back.x + 4, back.y + back.h / 2 + 1, on ? 24 : 22, on ? '#ffd27a' : 'rgba(255,236,200,0.92)', { align: 'left', bold: on, stroke: ink, strokeWidth: 4 });
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------
// 这出戏：首页左边第三个选项点进来。还是观众视角，大幕上贴一张纸，写两段介绍（文字在 content/theme.js 的 about 里）。
// ---------------------------------------------------------------
class AboutScreen {
  constructor() {
    this.t = 0;
    Input.keyboardPads = [true, true];
  }
  panel() { return { x: 244, y: 106, w: 792, h: 462 }; }
  zones() { const p = this.panel(); return [{ id: 'back', x: p.x + 20, y: p.y + p.h - 50, w: 124, h: 40 }]; }

  update() {
    this.t++;
    const keys = Input.takeMenuEvents(), click = UI.clicked(this.zones());
    if (this.t < U.ticks(0.2)) return;                // 刚换过来的一小会儿不接按键
    if (click || keys.some(e => e.action === 'back' || e.action === 'ok')) { Sound.drum(0.5); Game.go(new TitleScreen()); }
  }

  draw(ctx) {
    const A = THEME.about, p = this.panel(), zs = this.zones(), back = zs[0], on = UI.hover(zs) === back;
    Theater.draw(ctx, 1, 1, null);
    ctx.save();
    ctx.globalAlpha = U.easeOut(this.t / 12);
    paperPanel(ctx, p.x, p.y, p.w, p.h, 0.96, '#6a2a14');
    U.text(ctx, A.name, 640, p.y + 34, 32, '#a8201a', { bold: true });
    ctx.fillStyle = 'rgba(168,32,26,0.7)'; ctx.fillRect(640 - 150, p.y + 57, 300, 2);
    const x = p.x + 36, maxW = p.w - 72, size = 18, lh = 25.5;
    let y = p.y + 74;
    for (const part of A.parts) {
      U.text(ctx, '【' + part.head + '】', x - 8, y + 10, 21, '#a8201a', { align: 'left', bold: true });
      y += 30;
      ctx.font = U.font(size);
      for (const line of U.wrap(ctx, part.text, maxW)) { U.text(ctx, line, x, y + 9, size, '#2a1208', { align: 'left' }); y += lh; }
      y += 10;
    }
    U.text(ctx, '◀ ' + THEME.text.back, back.x + back.w / 2, back.y + back.h / 2 + 1, on ? 23 : 21, on ? '#a8201a' : 'rgba(90,42,20,0.9)', { bold: on });
    if (A.draft) U.text(ctx, A.draft, p.x + p.w - 24, back.y + back.h / 2 + 1, 16, 'rgba(120,60,30,0.75)', { align: 'right' });
    ctx.restore();
  }
}

// ---------------------------------------------------------------
// 选人：左边 1P，右边 2P（单人对战右边是电脑）。每边显示人物、武器、典故。
// ---------------------------------------------------------------
class SelectScreen {
  // mode = 'single' 单人对战 / 'versus' 双人对战；level = 单人对战的难度（easy / hard / deadly）
  constructor(mode, level) {
    this.mode = mode;
    this.level = mode === 'single' ? (level || null) : null;
    this.t = 0;
    this.cur = [0, 1 % Roster.list.length];        // 两边各指着名单里第几个人物
    this.done = [false, false];                    // 选定了没有（单人对战时，电脑那一边的人物也由人来选：朋友 12-04 改的）
    this.readyT = -1;                              // 两边都选定后的倒计时
    this.puppets = [null, null];
    Input.keyboardPads = [true, true];
    this.refresh(0); this.refresh(1);
  }

  refresh(i) {
    this.puppets[i] = Puppet.create(Roster.list[this.cur[i]]);
  }

  // 电脑选一个和 1P 不一样的人物
  cpuPick() {
    const n = Roster.list.length;
    return n > 1 ? (this.cur[0] + 1) % n : 0;
  }

  // 这一边是不是人在选（单人对战右边是电脑）
  human(i) { return true; }   // 两边都由人来选（单人对战时右边是给电脑选的人物）
  // 这一边的立像站在哪（横坐标）
  px(i) { return (i === 0 ? 34 : 662) + 112; }

  // 鼠标能点的：左上角“回首页”；每一边的 ◀ ▶ 换人和“选定”
  zones() {
    if (this.readyT >= 0) return [];
    const zs = [{ id: 'back', x: 34, y: 26, w: 138, h: 44 }];
    for (let i = 0; i < 2; i++) {
      if (!this.human(i) || this.done[i]) continue;
      const px = this.px(i);
      if (Roster.list.length > 1) {
        zs.push({ id: 'prev:' + i, i, dir: -1, x: px - 120, y: 150, w: 56, h: 56 });
        zs.push({ id: 'next:' + i, i, dir: 1, x: px + 64, y: 150, w: 56, h: 56 });
      }
      zs.push({ id: 'pick:' + i, i, x: px - 62, y: 216, w: 124, h: 46 });
    }
    return zs;
  }

  // 换人：dir = -1 上一个，1 下一个
  change(p, dir) {
    const n = Roster.list.length;
    this.cur[p] = (this.cur[p] + (dir < 0 ? n - 1 : 1)) % n;
    this.refresh(p);
  }
  pick(p) { this.done[p] = true; Sound.drum(0.6); }

  update() {
    this.t++;
    const events = Input.takeMenuEvents();
    const click = UI.clicked(this.zones());
    if (this.readyT >= 0) {
      if (++this.readyT >= U.ticks(0.8)) this.start();
      return;
    }
    if (click) {
      if (click.id === 'back') { Game.go(new TitleScreen()); return; }
      if (click.dir) this.change(click.i, click.dir);
      else this.pick(click.i);
    }
    for (const e of events) {
      if (e.action === 'back') { Game.go(new TitleScreen()); return; }
      const p = this.mode === 'single' ? 0 : e.player;     // 单人对战：两套键都管 1P
      if (p < 0 || this.done[p]) continue;
      if (e.action === 'left' || e.action === 'right') this.change(p, e.action === 'left' ? -1 : 1);
      if (e.action === 'ok') this.pick(p);
    }
    if (this.done[0] && this.done[1]) this.readyT = 0;
    this.puppets.forEach((p, i) => breathe(p, this.t, i * 2));
  }

  start() {
    Game.go(new Battle({ chars: [Roster.list[this.cur[0]], Roster.list[this.cur[1]]], mode: this.mode, level: this.level }));
  }

  draw(ctx) {
    const zs = this.zones(), hot = UI.hover(zs);
    THEME.drawStage(ctx, this.t);
    U.text(ctx, THEME.text.choose, 640, 46, 40, '#2a0e06', { bold: true, stroke: 'rgba(255,244,222,0.9)', strokeWidth: 6 });
    const m = THEME.modes.find(x => x.id === this.mode);
    const lv = THEME.levels.find(x => x.id === this.level);
    U.text(ctx, (m ? m.name : '') + (lv ? ' · ' + lv.name : ''), 640, 84, 20, '#6a2a14');
    const back = UI.zone(zs, 'back');
    if (back) {
      const on = hot === back;
      paperPanel(ctx, back.x, back.y, back.w, back.h, on ? 0.92 : 0.5, on ? '#a8201a' : null);
      U.text(ctx, '◀ ' + THEME.text.home, back.x + back.w / 2, back.y + back.h / 2 + 1, 21, on ? '#a8201a' : 'rgba(58,32,16,0.8)', { bold: true });
    }
    this.column(ctx, 0, zs, hot);
    this.column(ctx, 1, zs, hot);
    // 两块板子中间一个“对”字
    ctx.save();
    ctx.beginPath(); ctx.arc(640, 370, 19, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(150,30,20,0.92)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#d6a85a'; ctx.stroke();
    ctx.restore();
    U.text(ctx, THEME.text.vs, 640, 371, 22, '#fbefd6', { bold: true });
    if (this.readyT >= 0) {
      ctx.fillStyle = 'rgba(20,8,2,' + 0.35 * U.easeOut(this.readyT / 10) + ')';
      ctx.fillRect(0, 0, 1280, 720);
      HUD.bigText(ctx, THEME.text.go, 330, 120, U.easeOut(this.readyT / 8), '#a8201a');
    }
  }

  // 一边：人物立像 + 名字 + 介绍文字
  column(ctx, i, zs, hot) {
    const x0 = i === 0 ? 34 : 662, w = 584;
    const def = Roster.list[this.cur[i]];
    const label = i === 0 ? '1P' : (this.mode === 'single' ? THEME.text.cpu : '2P');
    const human = this.human(i);
    paperPanel(ctx, x0, 104, w, 532, 0.55);
    // 立像（两边选了同一个人物时，右边那个换一套衣服颜色，和对战时一样）
    const px = this.px(i);
    const glow = ctx.createRadialGradient(px, 470, 10, px, 470, 190);
    glow.addColorStop(0, 'rgba(255,248,230,0.9)'); glow.addColorStop(1, 'rgba(255,248,230,0)');
    ctx.fillStyle = glow; ctx.fillRect(px - 190, 280, 380, 360);
    Puppet.draw(ctx, this.puppets[i], px, 610, i === 0 ? 1 : -1, { scale: 0.95, alt: i === 1 && this.cur[0] === this.cur[1] });
    U.text(ctx, label, px, 134, 26, i === 0 ? '#a8201a' : '#1f5a32', { bold: true });
    U.text(ctx, def.name, px, 178, 50, '#2a0e06', { bold: true });
    const prev = UI.zone(zs, 'prev:' + i), next = UI.zone(zs, 'next:' + i), pick = UI.zone(zs, 'pick:' + i);
    if (prev && next) {                              // ◀ ▶ 换人
      const k = 3 * Math.sin(this.t * 0.15);
      U.text(ctx, '◀', px - 92 - k, 178, hot === prev ? 34 : 26, '#a8201a');
      U.text(ctx, '▶', px + 92 + k, 178, hot === next ? 34 : 26, '#a8201a');
    }
    if (pick) UI.button(ctx, pick, THEME.text.pick, hot === pick, { size: 24, alpha: 0.8 });   // “选定”按钮
    if (this.done[i] && human) {                     // 选定了：盖个红印
      ctx.save();
      ctx.translate(px, 240); ctx.rotate(-0.12);
      ctx.strokeStyle = '#b3241a'; ctx.lineWidth = 4; ctx.strokeRect(-48, -22, 96, 44);
      U.text(ctx, THEME.text.confirmed, 0, 1, 26, '#b3241a', { bold: true });
      ctx.restore();
    }
    this.info(ctx, def, x0 + 226, 124, w - 240);
  }

  // 介绍文字：人物文件里 info 写了什么就按顺序显示什么（只用开工说明第六节的原文）
  // 第一项（身份）当小标题，后面每项一段，前两段（武器、典故）标题大一点
  info(ctx, def, x, y, maxW) {
    const [first, ...rest] = Object.entries(def.info), size = 18, lh = 24.5;
    const block = (title, str, big) => {
      U.text(ctx, '【' + title + '】', x, y + 9, big ? 21 : 18, '#a8201a', { align: 'left', bold: true });
      y += big ? 28 : 25;
      ctx.font = U.font(size);
      for (const line of U.wrap(ctx, str, maxW)) {
        U.text(ctx, line, x, y + 9, size, '#2a1208', { align: 'left' });
        y += lh;
      }
      y += 6;
    };
    ctx.font = U.font(size);
    for (const line of U.wrap(ctx, first[1], maxW)) {
      U.text(ctx, line, x, y + 9, size, '#5a2a14', { align: 'left' });
      y += lh;
    }
    y += 8;
    rest.forEach(([title, str], i) => block(title, str, i < 2));
  }
}

// ---------------------------------------------------------------
// 胜负画面：一场戏演完，镜头已经拉远，大幕已经拉上，停在和首页一样的观众视角。
// 大幕上写着谁赢了、怎么赢的；左边还是那一竖排选项：再来一局、回首页。
// ---------------------------------------------------------------
class ResultScreen {
  // opts = 这一局的设置（人物、模式、难度）；result = { winner: 0 / 1 / null（平局）, how: 'ko' / 'time' / 'zhan' }
  constructor(opts, result) {
    this.opts = opts;
    this.result = result;
    this.sel = 0;
    this.t = 0;
    Input.keyboardPads = [true, true];
  }

  // 左边两个按钮：“再来一局”“回首页”（和首页的选项在同一个位置）
  zones() { return menuZones(['again', 'home']); }

  update() {
    this.t++;
    const zs = this.zones();
    const menu = Input.takeMenuEvents(), click = UI.clicked(zs);
    if (Input.takeMouseMove()) { const h = UI.hover(zs); if (h) this.sel = h.i; }
    if (this.t < U.ticks(0.25)) return;              // 刚换过来的一小会儿不接按键，免得上一局连按的键带过来
    if (click) { this.sel = click.i; this.choose(); return; }
    for (const e of menu) {
      if (e.action === 'left' || e.action === 'up') this.sel = 0;
      if (e.action === 'right' || e.action === 'down') this.sel = 1;
      if (e.action === 'back') { Game.go(new TitleScreen()); return; }
      if (e.action === 'ok') { this.choose(); return; }
    }
  }

  choose() {
    Sound.drum(0.6);
    Game.go(this.sel === 0 ? new Battle(this.opts, { card: false }) : new TitleScreen());   // 再来一局：不用再贴操作说明，直接开幕
  }

  draw(ctx) {
    const T = THEME.text, r = this.result, defs = this.opts.chars;
    Theater.draw(ctx, 1, 1, null);                   // 整个戏台，大幕关着
    const labels = this.opts.mode === 'single' ? ['1P', T.cpu] : ['1P', '2P'];
    const head = r.winner === null ? T.draw : defs[r.winner].name + ' ' + T.win;
    const how = r.how === 'time' ? T.howTime : r.how === 'zhan' ? T.howZhan : T.howKo;
    const sub = r.winner === null ? how : labels[r.winner] + ' ' + T.win + ' · ' + how;
    const a = U.easeOut(this.t / 14), ink = 'rgba(46,8,5,0.9)', zs = this.zones();
    const size = curtainTitle(ctx, head, 262 + 10 * (1 - a), a);
    ctx.save();
    ctx.globalAlpha = a;
    U.text(ctx, sub, 776, 262 + size * 0.7 + 22, 30, '#ffd27a', { bold: true, stroke: ink, strokeWidth: 5 });
    U.text(ctx, U.fill(T.played, { n: Game.matchesPlayed || 0 }), 776, 262 + size * 0.7 + 66, 21, 'rgba(255,236,200,0.9)', { stroke: ink, strokeWidth: 4 });
    [T.again, T.home].forEach((s, i) => UI.button(ctx, zs[i], s, i === this.sel, { size: 30, alpha: 0.8 }));
    ctx.restore();
  }
}
