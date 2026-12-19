// =============================================================
// 开场动画：打开游戏先演一小段，再进首页。点一下鼠标、或者按任何一个菜单键就跳过。
//   黑着 → 幕后一盏灯亮起来 → 两个影人从两边上场 → 亮相 → 过一招 → 出游戏名
//   → 大幕拉上、镜头拉远，停在首页的观众视角。
// 谁上场、每一段多长，写在 content/theme.js 的 opening 里；这里只管怎么演。
// =============================================================
class OpeningScreen {
  constructor() {
    const O = THEME.opening || {};
    // 每一段多长（秒）
    this.T = Object.assign({ dark: 0.35, lamp: 1.0, enter: 1.5, show: 0.55, clash: 0.6, title: 1.5, leave: 1.6 }, O.times || {});
    // 上场的两个人物：没写，或者写的人物不在名单里，就用名单里的头两个
    const cast = (O.cast || []).map(id => Roster.get(id)).filter(Boolean);
    while (cast.length < 2) cast.push(Roster.list[cast.length % Roster.list.length]);
    this.defs = cast.slice(0, 2);
    this.puppets = this.defs.map(d => Puppet.create(d));
    this.mirror = this.defs[0] === this.defs[1];
    this.seal = O.seal || '';
    this.showPose = this.defs.map(d => (O.show && O.show[d.id] && d.poses[O.show[d.id]]) ? O.show[d.id] : 'win');   // 亮相时各摆什么姿势
    this.scale = O.scale || 1.4;        // 开场时影人画多大（比对战时大，看得清刻的花纹）
    this.t = 0;                         // 已经演了几帧
    this.walk = 0;                      // 走路时腿摆到哪了
    this.cued = {};                     // 哪几声已经敲过了
    this.at = {};                       // 每一段从第几秒开始
    let s = 0;
    for (const k of ['dark', 'lamp', 'enter', 'show', 'clash', 'title', 'leave']) { this.at[k] = s; s += this.T[k]; }
    this.total = s;
    this.windup = Math.min(0.22, this.T.clash * 0.4);    // 过招：先蓄一下势，再出手
    Input.keyboardPads = [true, true];
  }

  zones() { return []; }
  sec() { return this.t / CONFIG.fps; }
  // 到了第几秒就敲一声（只敲一次）
  cue(name, when, fn) { if (!this.cued[name] && this.sec() >= when) { this.cued[name] = true; fn(); } }

  update() {
    this.t++;
    const keys = Input.takeMenuEvents(), clicks = Input.takeClicks();
    if (this.t > 6 && (keys.length || clicks.length)) { this.finish(false); return; }   // 点一下 / 按一下：跳过
    const s = this.sec(), A = this.at, T = this.T;
    if (s >= this.total) { this.finish(true); return; }

    this.cue('show', A.show, () => Sound.drum(0.8));                         // 亮相：一声鼓
    this.cue('clash', A.clash + this.windup, () => Sound.drum(1.1));         // 过招：一声鼓
    this.cue('close', A.leave + T.leave - 0.15, () => Sound.drum(0.6));      // 大幕合上：一声鼓

    // 两个影人的姿势
    const hitAt = A.clash + this.windup;
    this.puppets.forEach((p, i) => {
      const atk = this.defs[i].moves.atk1.segs;
      if (s < A.show) {                                                      // 上场：走进来
        const going = s >= this.enterStart() && s < A.show - 0.12;
        if (going) {
          if (i === 0) this.walk += 0.2;
          const w = this.walk + i * 1.3, sn = Math.sin(w), c = Math.cos(w);
          Puppet.to(p, 'idle', 0.35, { legF1: 22 * sn, legB1: -22 * sn, legF2: -18 * Math.max(0, c), legB2: -18 * Math.max(0, -c), armB1: -10 * sn, body: 3 });
        } else Puppet.to(p, 'idle', 0.2);
      } else if (s < A.clash) Puppet.to(p, this.showPose[i], 0.16);           // 亮相
      else if (s < hitAt) Puppet.to(p, atk[0].pose, 0.4);                    // 蓄势
      else Puppet.to(p, atk[1].pose, 0.55, { body: 1.2 * Math.sin(this.t * 0.07 + i) });   // 出手，定在那儿
      Puppet.update(p);
    });
  }

  finish(playedOut) {
    this.over = true;
    Game.go(new TitleScreen({ fade: playedOut }));
  }

  // 影人从第几秒开始往里走（灯亮到一大半就上场）
  enterStart() { return this.at.enter - Math.min(0.3, this.T.lamp * 0.3); }

  // 两个影人各站在哪（横坐标）
  spots() {
    const s = this.sec(), A = this.at;
    const k0 = this.scale;
    const mark = [640 - 172 * k0, 640 + 172 * k0], off = [-200 * k0, 1280 + 150 * k0], meet = [640 - 92 * k0, 640 + 92 * k0];
    const k = U.ease((s - this.enterStart()) / (A.show - 0.12 - this.enterStart()));
    const hitAt = A.clash + this.windup;
    const j = U.easeOut((s - hitAt) / 0.1);
    return [0, 1].map(i => s < hitAt ? U.lerp(off[i], mark[i], k) : U.lerp(mark[i], meet[i], j));
  }

  // 灯亮了多少（0 = 全黑，1 = 全亮）。刚点着时火苗会跳一下
  lamp() {
    const k = U.clamp((this.sec() - this.at.lamp) / this.T.lamp, 0, 1);
    return U.ease(k) * (1 - 0.4 * U.bump(k, 0.1, 0.34));
  }

  draw(ctx) {
    const s = this.sec(), A = this.at, T = this.T;
    const t = s - A.leave;
    const zoom = U.ease(t / (T.leave * 0.7)), curtain = U.ease((t - T.leave * 0.34) / (T.leave * 0.58));
    if (t > 0) Theater.draw(ctx, zoom, curtain, c => this.drawScene(c));
    else this.drawScene(ctx);
  }

  // 幕布上的这一段戏
  drawScene(ctx) {
    const s = this.sec(), A = this.at;
    const hitAt = A.clash + this.windup, since = s - hitAt;
    ctx.save();
    if (since > 0 && since < 0.22) {                                         // 过招的那一下：画面震一震
      const k = (1 - since / 0.22) * 6;
      ctx.translate(Math.sin(this.t * 1.9) * k, Math.cos(this.t * 2.3) * k);
    }
    THEME.drawStage(ctx, this.t);
    const xs = this.spots(), y = CONFIG.stage.ground;
    this.puppets.forEach((p, i) => {
      const bob = s < A.show - 0.12 && s >= this.enterStart() ? 3 * Math.abs(Math.sin(this.walk + i * 1.3)) : 0;   // 走路时一颠一颠
      // 开场动画里签子画得最明显：让人一上来就看出影人是被三根细杆举着演的
      Puppet.draw(ctx, p, xs[i], y - bob, i === 0 ? 1 : -1, { scale: this.scale, alt: this.mirror && i === 1, rodShow: Puppet.look.rodStart });
    });
    if (since > 0 && since < 0.45) this.drawSpark(ctx, 640, y - 190 * this.scale, since / 0.45);
    ctx.restore();
    if (s >= A.title) this.drawTitle(ctx, s - A.title);
    this.drawDark(ctx, this.lamp());
  }

  // 过招时迸出来的一圈光和几道墨
  drawSpark(ctx, x, y, k) {
    ctx.save();
    ctx.lineCap = 'round';
    const a = 1 - k;
    ctx.globalAlpha = a * 0.9;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7 * a + 1;
    ctx.beginPath(); ctx.arc(x, y, 16 + 90 * U.easeOut(k), 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const ang = i * 0.3927 + Math.sin(i * 12.9) * 0.3, r0 = 20 + 150 * U.easeOut(k) * (0.6 + 0.4 * Math.abs(Math.sin(i * 7.3)));
      ctx.globalAlpha = a;
      ctx.strokeStyle = i % 3 === 0 ? '#a8201a' : '#1e100a'; ctx.lineWidth = (2 + (i % 4)) * (0.4 + a);
      ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * r0, y + Math.sin(ang) * r0); ctx.lineTo(x + Math.cos(ang) * (r0 + 26 * a), y + Math.sin(ang) * (r0 + 26 * a)); ctx.stroke();
    }
    ctx.restore();
  }

  // 游戏名：像毛笔字一样从左往右写出来，旁边盖一个红印
  drawTitle(ctx, s) {
    const str = THEME.title, y = 112;
    const size = Math.min(100, Math.floor(860 / Math.max(1, str.length)));
    ctx.save();
    const a = U.clamp(s / 0.2, 0, 1);
    ctx.save();                                                              // 字后面一团扁扁的亮光（两头淡下去）
    ctx.translate(640, y); ctx.scale(1, 0.2);
    const g = ctx.createRadialGradient(0, 0, 60, 0, 0, 620);
    g.addColorStop(0, 'rgba(255,242,214,' + 0.9 * a + ')');
    g.addColorStop(0.55, 'rgba(255,242,214,' + 0.62 * a + ')');
    g.addColorStop(1, 'rgba(255,242,214,0)');
    ctx.fillStyle = g; ctx.fillRect(-640, -640, 1280, 1280);
    ctx.restore();
    ctx.font = U.font(size, true);
    const w = ctx.measureText(str).width, x0 = 640 - w / 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(x0 - 20, 0, (w + 40) * U.easeOut(s / 0.5), CONFIG.height); ctx.clip();
    U.text(ctx, str, 640, y, size, '#1a0904', { bold: true });
    ctx.restore();
    if (this.seal && s > 0.45) {                                             // 红印
      const k = U.easeOut((s - 0.45) / 0.15);
      ctx.translate(Math.min(x0 + w + 52, 1210), y - 22); ctx.rotate(-0.08); ctx.scale(1.5 - 0.5 * k, 1.5 - 0.5 * k);
      ctx.globalAlpha = k;
      ctx.fillStyle = '#b3241a'; ctx.fillRect(-30, -30, 60, 60);
      ctx.strokeStyle = '#f6e1c0'; ctx.lineWidth = 2.6; ctx.strokeRect(-24.5, -24.5, 49, 49);
      const n = this.seal;
      if (n.length === 2) { U.text(ctx, n[0], 0, -11, 23, '#fbeedd', { bold: true }); U.text(ctx, n[1], 0, 12, 23, '#fbeedd', { bold: true }); }
      else U.text(ctx, n, 0, 0, 20, '#fbeedd', { bold: true });
    }
    ctx.restore();
  }

  // 灯还没全亮时，幕布是暗的：正中先亮起一团，再往四周亮开
  drawDark(ctx, L) {
    if (L >= 0.999) return;
    const W = CONFIG.width, H = CONFIG.height, cx = 640, cy = 400;
    const outer = Math.pow(1 - L, 0.9), inner = outer * (1 - U.clamp(L * 2.6, 0, 1));
    const r = 70 + 900 * U.easeOut(L);
    const g = ctx.createRadialGradient(cx, cy, r * 0.12, cx, cy, r);
    g.addColorStop(0, 'rgba(6,3,2,' + inner.toFixed(3) + ')');
    g.addColorStop(1, 'rgba(6,3,2,' + outer.toFixed(3) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (L > 0) {                                                             // 灯芯那一点暖光
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const hot = ctx.createRadialGradient(cx, cy, 0, cx, cy, 60 + 260 * L);
      const a = 0.3 * U.bump(L, 0, 1);
      hot.addColorStop(0, 'rgba(255,190,110,' + a.toFixed(3) + ')'); hot.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = hot; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }
}
