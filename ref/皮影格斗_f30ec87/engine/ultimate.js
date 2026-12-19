// =============================================================
// 大招播放（所有人物通用）
//   打斗暂停 → 幕布暗下来 → 播动画 → 出大字 → 回到打斗、结算伤害。
// 播什么，按这个顺序找：
//   1. assets/ult/人物名.mp4 存在，就全屏播这段视频；
//   2. 不存在，就播人物文件里 ult.placeholder 写的占位动画（代码画的），声音照 ult.cues 里写的时间放。
// 大招把对手打死时，出一个“斩”字的定格（ZhanScene），然后进胜负画面。
// =============================================================
const Ultimate = {
  videos: {},     // 人物 id → 找到了的大招视频

  // 游戏一打开就试着找视频（找不到就算了）
  probe(def) {
    try {
      const v = document.createElement('video');
      v.preload = 'auto';
      v.playsInline = true;
      v.addEventListener('loadeddata', () => { Ultimate.videos[def.id] = v; }, { once: true });
      v.src = 'assets/ult/' + def.name + '.mp4';
    } catch (e) { /* 没有视频就用占位动画 */ }
  },
};

class UltScene {
  constructor(battle, caster) {
    this.battle = battle;
    this.caster = caster;
    this.target = battle.opponent(caster);
    this.ult = caster.def.ult;
    this.t = 0;                                       // 已经播了几帧
    this.puppet = Puppet.create(caster.def);          // 动画里专用的皮影人，不打扰对战里的那个
    Object.assign(this.puppet.cur, caster.puppet.cur);
    this.video = Game.autotest ? null : (Ultimate.videos[caster.def.id] || null);   // 自测时不播视频
    if (this.video) this.startVideo();
    this.cue = 0;                                     // 占位动画里的声音放到第几个了（人物文件的 ult.cues）
  }

  startVideo() {
    const v = this.video;
    try {
      v.currentTime = 0;
      v.muted = false;
      const p = v.play();
      if (p && p.catch) p.catch(() => { v.muted = true; v.play().catch(() => { this.video = null; }); });
    } catch (e) { this.video = null; }
  }

  // 每个逻辑帧调用一次；播完了返回 true
  update() {
    this.t++;
    Puppet.update(this.puppet);
    if (this.video) {
      if (this.video.ended || this.video.error) {
        this.endT = this.endT || this.t;
        return this.t - this.endT >= U.ticks(1.0);    // 视频播完，大字再停 1 秒
      }
      return this.t >= U.ticks(20);                   // 保险：视频卡住也别一直等
    }
    // 占位动画的声音：人物文件里写了“第几秒响哪个声音”，到点就放，这样声音和画面对得上
    const cues = this.ult.cues || [];
    while (this.cue < cues.length && this.t >= U.ticks(cues[this.cue].at)) {
      const c = cues[this.cue++];
      if (typeof Sound[c.sound] === 'function') Sound[c.sound].apply(Sound, c.args || []);
    }
    return this.t >= U.ticks(this.ult.duration);
  }

  draw(ctx) {
    const sec = this.t / CONFIG.fps;
    // 1. 幕布暗下来
    ctx.save();
    ctx.fillStyle = 'rgba(16,6,2,' + (0.82 * U.easeOut(sec / 0.25)).toFixed(3) + ')';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.restore();
    // 2. 视频，或者占位动画
    if (this.video) {
      this.drawVideo(ctx);
      if (this.endT) this.drawBigText(ctx, (this.t - this.endT) / CONFIG.fps);
    } else {
      ctx.save();
      this.ult.placeholder(this.api(ctx, sec));
      ctx.restore();
      if (sec >= this.ult.textAt) this.drawBigText(ctx, sec - this.ult.textAt);
    }
  }

  // 视频全屏播（保持比例，多出来的地方是黑边）
  drawVideo(ctx) {
    const v = this.video;
    if (!v.videoWidth) return;
    const s = Math.min(CONFIG.width / v.videoWidth, CONFIG.height / v.videoHeight);
    const w = v.videoWidth * s, h = v.videoHeight * s;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    try { ctx.drawImage(v, (CONFIG.width - w) / 2, (CONFIG.height - h) / 2, w, h); } catch (e) { /* 还没解出画面 */ }
  }

  // 3. 大字：像毛笔字一样从左往右写出来，旁边盖一个红印（人物名）
  drawBigText(ctx, s) {
    const ult = this.ult, size = 150, y = 300;
    ctx.save();
    const a = U.clamp(s / 0.15, 0, 1);
    const g = ctx.createLinearGradient(0, y - 110, 0, y + 110);   // 大字后面一条亮光
    g.addColorStop(0, 'rgba(255,238,205,0)');
    g.addColorStop(0.3, 'rgba(255,238,205,' + 0.92 * a + ')');
    g.addColorStop(0.7, 'rgba(255,238,205,' + 0.92 * a + ')');
    g.addColorStop(1, 'rgba(255,238,205,0)');
    ctx.fillStyle = g; ctx.fillRect(0, y - 110, CONFIG.width, 220);
    ctx.font = U.font(size, true);
    const w = ctx.measureText(ult.bigText).width;
    const x0 = 640 - w / 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(x0 - 20, 0, (w + 40) * U.easeOut(s / 0.4), CONFIG.height); ctx.clip();
    U.text(ctx, ult.bigText, 640, y, size, '#1a0904', { bold: true });
    ctx.restore();
    // 红印
    if (s > 0.35) {
      const k = U.easeOut((s - 0.35) / 0.15);
      ctx.save();
      ctx.translate(x0 + w + 58, y - 30); ctx.rotate(-0.08); ctx.scale(1.5 - 0.5 * k, 1.5 - 0.5 * k);
      ctx.globalAlpha = k;
      ctx.fillStyle = '#b3241a'; ctx.fillRect(-34, -34, 68, 68);
      ctx.strokeStyle = '#f6e1c0'; ctx.lineWidth = 3; ctx.strokeRect(-28, -28, 56, 56);
      const n = this.caster.def.name;
      if (n.length === 2) { U.text(ctx, n[0], 0, -12, 26, '#fbeedd', { bold: true }); U.text(ctx, n[1], 0, 14, 26, '#fbeedd', { bold: true }); }
      else U.text(ctx, n, 0, 0, 22, '#fbeedd', { bold: true });
      ctx.restore();
    }
    // 大字不是招式名时，下面再写一行招式名
    if (ult.bigText !== this.caster.def.ultName && s > 0.4) {
      U.text(ctx, THEME.text.ultCaption + this.caster.def.ultName, 640, y + 92, 34, 'rgba(120,24,14,' + U.clamp((s - 0.4) / 0.2, 0, 1) + ')', { bold: true });
    }
    ctx.restore();
  }

  // 给占位动画用的小工具
  api(ctx, sec) {
    const scene = this;
    return {
      ctx, t: sec,
      caster: this.caster, target: this.target,
      dir: this.caster.x <= this.target.x ? 1 : -1,     // 对手在右边是 1，在左边是 -1
      ground: CONFIG.stage.ground,
      // 让动画里的皮影人过渡到一个姿势
      pose(name, speed) { Puppet.to(scene.puppet, name, speed || 0.3); },
      // 画动画里的皮影人（在暗下来的幕布上直接盖上去）。大招是打到一半放的，那时候签子已经隐去了，这里也不画
      drawCaster(x, y, facing, opt) { Puppet.draw(ctx, scene.puppet, x, y, facing, Object.assign({ mode: 'source-over', alt: scene.caster.alt, rods: false }, opt || {})); },
      // 一圈暖光：让皮影在暗下来的幕布上看得见
      glow(x, y, r, alpha) {
        if (alpha <= 0) return;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(255,226,170,' + 0.85 * alpha + ')');
        g.addColorStop(0.6, 'rgba(240,170,90,' + 0.35 * alpha + ')');
        g.addColorStop(1, 'rgba(240,170,90,0)');
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      },
    };
  }
}

// “斩”的定格用的小工具
const Ink = {
  // 说不准的小数（同一个 i 每次都一样）：让飞白、墨点每处不同，又不会一帧一个样
  rnd(i) { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); },
  // 把几圈点（每圈是 [横, 竖, 横, 竖, …]）连成一个形状。圈套圈的地方是空的（比如字里的窟窿）。
  // 点和点之间走弧线，边才是顺的；拐得急的地方（笔锋的尖、两笔相交的角）照原样留着尖
  shape(loops) {
    const p = new Path2D();
    loops.forEach(l => {
      const n = l.length / 2, X = i => l[((i % n) + n) % n * 2], Y = i => l[((i % n) + n) % n * 2 + 1];
      p.moveTo((X(-1) + X(0)) / 2, (Y(-1) + Y(0)) / 2);
      for (let i = 0; i < n; i++) {
        const ax = X(i) - X(i - 1), ay = Y(i) - Y(i - 1), bx = X(i + 1) - X(i), by = Y(i + 1) - Y(i);
        const turn = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by));
        const mx = (X(i) + X(i + 1)) / 2, my = (Y(i) + Y(i + 1)) / 2;
        if (turn > 0.66) { p.lineTo(X(i), Y(i)); p.lineTo(mx, my); } else p.quadraticCurveTo(X(i), Y(i), mx, my);
      }
      p.closePath();
    });
    return p;
  },
};

// “斩”的定格：画面停住，正中用毛笔写出一个行书的“斩”，然后一刀劈下，留下一弯月牙形的红色刀痕；同时是利刃破甲的一声。
// 写完、劈完以后停 3 秒左右（镜头慢慢推近一点），再淡出，回到戏台上。
//   字：元代赵孟頫的行书“斩”，轮廓和笔走的路线在 content/theme.js 的 zhanGlyph。
//   刀痕：一弯月牙。在字的右上落刀（最粗，圆头），顺着字的右边往下兜，从字底下穿过，在左下收成一个尖；
//         “斤”的长竖从月牙上穿过去。怎么弯、多宽在 content/theme.js 的 zhanMoon。
// 刀痕只画一次、存成一张图；字和刀痕停稳以后也合成一张图，之后每帧只贴这张图。
class ZhanScene {
  constructor() {
    this.t = 0; this.cut = false; this.still = null;
    ZhanScene.glyph();                                                  // 字和刀痕先备好：这一帧画面本来就停着，下刀的那一帧就不会卡
    ZhanScene.moon((typeof Game !== 'undefined' && Game.pixelScale) || 1);
  }
  update() {
    this.t++;
    if (!this.cut && this.t >= U.ticks(ZhanScene.CUT - 0.03)) { this.cut = true; Sound.cleave(); }     // 声音比刀痕早一点点起：先听到刀破空
    return this.t >= U.ticks(ZhanScene.END);
  }

  // 把 1000 格里的画摆到画面上：字和刀痕一起，正中在 (CX, CY)，一共 SIZE 那么大
  place(ctx) { const k = ZhanScene.SIZE / 1000; ctx.translate(ZhanScene.CX - ZhanScene.SIZE / 2, ZhanScene.CY - ZhanScene.SIZE / 2); ctx.scale(k, k); }

  // 刀痕划到哪了（0~1）：落刀的一顿慢，越往后越快，到尖上甩出去
  cutK(s) { const t = U.clamp((s - ZhanScene.CUT) / ZhanScene.SWEEP, 0, 1); return Math.pow(t, 1.6); }

  // ---- 字 ----
  // 字的形状和笔走的路线，算一次存着
  static glyph() {
    if (ZhanScene._glyph !== undefined) return ZhanScene._glyph;
    const G = (typeof THEME !== 'undefined' && THEME.zhanGlyph) || null;
    if (!G || typeof Path2D === 'undefined') return (ZhanScene._glyph = null);
    let total = 0;
    const pens = G.pen.map(p => {                        // 每一笔：一串 [横, 竖, 笔尖多大]，再量出每个点离这一笔起笔多远
      const d = [];
      for (let i = 0; i < p.length; i += 3) { if (i) total += Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2]); d.push(total); }
      total += 60;                                       // 两笔之间提笔的那一下
      return { p, d };
    });
    return (ZhanScene._glyph = { shape: Ink.shape(G.outline), pens, total });
  }
  // 写字。k = 写到哪了（0~1）。做法：笔尖走过的地方是一串圆，字只在这些圆里露出来
  drawGlyph(ctx, k) {
    const G = ZhanScene.glyph();
    if (!G || k <= 0) return;
    ctx.save();
    this.place(ctx);
    ctx.fillStyle = '#140705';
    if (k < 1) {
      const upto = G.total * k;
      ctx.beginPath();
      for (const st of G.pens) {
        const p = st.p, d = st.d;
        for (let i = 0; i < d.length; i++) {
          let x = p[i * 3], y = p[i * 3 + 1], r = p[i * 3 + 2];
          if (d[i] > upto) {                             // 笔尖正走在这两个点之间
            if (!i || d[i - 1] >= upto) break;
            const f = (upto - d[i - 1]) / (d[i] - d[i - 1]);
            x = U.lerp(p[i * 3 - 3], x, f); y = U.lerp(p[i * 3 - 2], y, f); r = U.lerp(p[i * 3 - 1], r, f);
          }
          ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2);
          if (d[i] > upto) break;
        }
      }
      ctx.clip();
    }
    ctx.fill(G.shape, 'evenodd');
    ctx.restore();
  }

  // ---- 刀痕 ----
  // 月牙上的一处。t = 0 落刀的那一头（右上），1 = 收刀的尖（左下）。
  // 外沿是一条越收越紧的弧；宽度：落刀那头一下子就很粗（blunt = 一落下来就有最宽的几成），很快鼓到最宽，再一路收细到尖。
  // 两段接头的地方是平的，里沿不会折出一个角；最开头一小段（round）按半个圆收拢，落刀的那一头是圆的，像毛笔按下去的一团
  static moonAt(M, t) {
    const a = (M.from + (M.to - M.from) * t) * Math.PI / 180, r = M.r0 + (M.r1 - M.r0) * t, b = M.blunt || 0;
    let w = M.wide * (t < M.peak ? b + (1 - b) * Math.pow(Math.sin(t / M.peak * Math.PI / 2), M.heel) : Math.pow(1 - Math.pow((t - M.peak) / (1 - M.peak), M.ease), M.taper));
    if (M.round && t < M.round) w *= Math.sqrt(Math.max(0, 1 - Math.pow(1 - t / M.round, 2)));
    const ro = r + w * M.out;
    return { co: Math.cos(a), si: Math.sin(a), w, ro, ri: ro - w };
  }
  // 把整弯月牙画出来（在 1000 格里）
  static paintMoon(b, M) {
    const N = 420, at = t => ZhanScene.moonAt(M, t);
    const X = (q, r) => M.cx + r * q.co, Y = (q, r) => M.cy + r * q.si;
    // 一条顺着月牙走的带子：从 t0 到 t1，离外沿多远、多宽由 edge(t) 说了算（返回 [靠外的半径, 靠里的半径]）
    const band = (t0, t1, edge, n) => {
      const out = [], inn = [];
      for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, q = at(t), e = edge(t, q, i / n); out.push([X(q, e[0]), Y(q, e[0])]); inn.push([X(q, e[1]), Y(q, e[1])]); }
      b.beginPath();
      out.forEach((p, i) => i ? b.lineTo(p[0], p[1]) : b.moveTo(p[0], p[1]));
      for (let i = inn.length - 1; i >= 0; i--) b.lineTo(inn[i][0], inn[i][1]);
      b.closePath();
    };
    // 1. 月牙本身：朱砂红，落刀那头浓，往尖上亮一点
    const h = at(0), tip = at(1);
    const g = b.createLinearGradient(X(h, h.ro), Y(h, h.ro), X(tip, tip.ro), Y(tip, tip.ro));
    g.addColorStop(0, '#8a1510'); g.addColorStop(0.4, '#b3221a'); g.addColorStop(1, '#cf3b24');
    b.fillStyle = g;
    band(0, 1, (t, q) => [q.ro, q.ri], N); b.fill();
    // 2. 飞白：越往尖上笔里越干，红里拉出一丝一丝的空
    b.globalCompositeOperation = 'destination-out';
    b.fillStyle = '#000';
    for (let j = 0; j < 17; j++) {
      const r1 = Ink.rnd(j + 1), r2 = Ink.rnd(j + 51), r3 = Ink.rnd(j + 101), fine = j >= 10;
      const f = 0.1 + 0.8 * r1;                                        // 这一丝在笔的哪里（0 外沿，1 里沿）
      const ts = fine ? 0.14 + 0.3 * r2 : 0.4 + 0.42 * r2;             // 从哪里开始断
      const wide = fine ? 0.012 + 0.014 * r3 : 0.035 + 0.075 * r3;     // 断开的地方最宽占笔宽的几成
      band(ts, 1, (t, q, u) => { const c = q.ro - f * q.w, hw = Math.max(0.5, wide * q.w * Math.pow(u, 0.55) / 2 + (fine ? 0 : 1.2 * u)); return [c + hw, c - hw]; }, 50);
      b.fill();
    }
    b.globalCompositeOperation = 'source-over';
    // 3. 刀口上的一线亮：贴着外沿
    b.fillStyle = 'rgba(255,232,196,' + (M.gleam === undefined ? 0.7 : M.gleam) + ')';
    band(0.05, 0.9, (t, q, u) => { const th = 6 * Math.pow(Math.sin(u * Math.PI), 0.7); return [q.ro - 5, q.ro - 5 - th]; }, 80);
    b.fill();
    // 4. 甩出去的墨点：收刀的尖前面一串，落刀那头外面几点
    const tx = -tip.si, ty = tip.co, ang = Math.atan2(ty, tx);          // 尖上刀正往哪走
    b.fillStyle = '#c0301f';
    for (let i = 0; i < 13; i++) {
      const r1 = Ink.rnd(i + 200), r2 = Ink.rnd(i + 300), r3 = Ink.rnd(i + 400);
      const d = 18 + 190 * r1 * r1, side = (r2 - 0.5) * (8 + d * 0.5), size = (10 - 7 * Math.sqrt(r1)) * (0.55 + 0.6 * r3);
      const x = X(tip, tip.ro) + tx * d - tip.co * (side + d * d * 0.0012), y = Y(tip, tip.ro) + ty * d - tip.si * (side + d * d * 0.0012);
      b.beginPath(); b.ellipse(x, y, size * (1.3 + 1.2 * r3), size * 0.6, ang, 0, Math.PI * 2); b.fill();
    }
    b.fillStyle = '#8f1711';
    for (let i = 0; i < 6; i++) {
      const r1 = Ink.rnd(i + 500), r2 = Ink.rnd(i + 600), r3 = Ink.rnd(i + 700);
      const q = at(0.02 + 0.1 * r1), out = q.ro + 14 + 46 * r2, size = 3 + 6 * r3;
      b.beginPath(); b.ellipse(X(q, out), Y(q, out), size * 1.3, size * 0.8, r3 * 3, 0, Math.PI * 2); b.fill();
    }
  }
  // 整弯月牙的图：画一次存着（画面大小变了才重画）
  static moon(px) {
    const M = (typeof THEME !== 'undefined' && THEME.zhanMoon) || null;
    if (!M || typeof document === 'undefined') return null;
    if (ZhanScene._moon && ZhanScene._moon.px === px) return ZhanScene._moon.c;
    const c = document.createElement('canvas');
    c.width = Math.round(CONFIG.width * px); c.height = Math.round(CONFIG.height * px);
    const b = c.getContext('2d'), k = ZhanScene.SIZE / 1000;
    b.setTransform(px, 0, 0, px, 0, 0);
    b.translate(ZhanScene.CX - ZhanScene.SIZE / 2, ZhanScene.CY - ZhanScene.SIZE / 2); b.scale(k, k);
    ZhanScene.paintMoon(b, M);
    ZhanScene._moon = { px, c };
    return c;
  }
  // 画刀痕。k = 划到哪了（0~1）：从落刀那头起，像扇子一样打开
  drawMoon(ctx, k, px) {
    const M = (typeof THEME !== 'undefined' && THEME.zhanMoon) || null, img = k > 0 && ZhanScene.moon(px);
    if (!img) return;
    const z = ZhanScene.SIZE / 1000, cx = ZhanScene.CX - ZhanScene.SIZE / 2 + M.cx * z, cy = ZhanScene.CY - ZhanScene.SIZE / 2 + M.cy * z;
    ctx.save();
    if (k < 1) {
      const a0 = (M.from - 40) * Math.PI / 180, a1 = (M.from + (M.to - M.from) * k) * Math.PI / 180;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 1500, a0, a1); ctx.closePath(); ctx.clip();
    }
    ctx.drawImage(img, 0, 0, CONFIG.width, CONFIG.height);
    ctx.restore();
  }

  // 墨：红色的刀痕在下，字压在上面（墨压朱砂，字不会被刀痕盖住）。s = 第几秒
  ink(ctx, s, px) {
    this.drawMoon(ctx, this.cutK(s), px);
    if (ZhanScene.glyph()) this.drawGlyph(ctx, U.ease((s - 0.05) / ZhanScene.WRITE));
    else U.text(ctx, THEME.text.zhan, ZhanScene.CX, ZhanScene.CY, ZhanScene.SIZE * 0.7, '#140705', { bold: true });
  }

  draw(ctx) {
    const s = this.t / CONFIG.fps, cx = ZhanScene.CX, cy = ZhanScene.CY;
    const k = this.cutK(s), after = Math.max(0, s - ZhanScene.CUT - ZhanScene.SWEEP);      // after：刀痕划完以后过了几秒
    const px = (typeof Game !== 'undefined' && Game.pixelScale) || 1;
    const M = (typeof THEME !== 'undefined' && THEME.zhanMoon) || null;
    const hold = ZhanScene.END - ZhanScene.CUT - ZhanScene.SWEEP;                         // 写完、劈完以后停多久（最后一段在淡出）
    ctx.save();
    ctx.globalAlpha = 1 - U.clamp((s - ZhanScene.END + ZhanScene.FADE) / ZhanScene.FADE, 0, 1);   // 最后淡出，回到戏台上
    ctx.fillStyle = 'rgba(12,4,2,' + (0.62 * U.easeOut(s / 0.2)).toFixed(3) + ')';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    const jolt = after > 0 && after < 0.25 ? Math.sin(after * 70) * 7 * (1 - after / 0.25) : 0;     // 劈完的那一下，画面一震
    ctx.translate(-jolt, jolt * 0.6);
    const push = 1 + ZhanScene.PUSH * U.ease(after / hold);                              // 停着的时候镜头慢慢推近一点，画面不是死的
    ctx.translate(cx, cy); ctx.scale(push, push); ctx.translate(-cx, -cy);
    // 一片纸色的亮：墨字要落在亮处才看得清
    const lit = U.easeOut(s / 0.18);
    const g = ctx.createRadialGradient(cx, cy, 30, cx, cy, 470);
    g.addColorStop(0, 'rgba(250,236,206,' + (0.96 * lit).toFixed(3) + ')');
    g.addColorStop(0.66, 'rgba(244,222,180,' + (0.8 * lit).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(240,210,160,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - 480, cy - 480, 960, 960);
    // 字和刀痕：还在变的时候每帧现画；停稳了就合成一张图存起来，之后只贴图
    if (after >= 0.02 && typeof document !== 'undefined') {
      if (!this.still) {
        const c = document.createElement('canvas');
        c.width = Math.round(CONFIG.width * px); c.height = Math.round(CONFIG.height * px);
        const b = c.getContext('2d');
        b.setTransform(px, 0, 0, px, 0, 0);
        this.ink(b, s, px);
        this.still = c;
      }
      ctx.drawImage(this.still, 0, 0, CONFIG.width, CONFIG.height);
    } else this.ink(ctx, s, px);
    if (M && k > 0 && k < 1) {                                          // 刀尖：正在走的那一点最亮
      const q = ZhanScene.moonAt(M, k), z = ZhanScene.SIZE / 1000, r = q.ro - q.w / 2;
      const hx = cx - ZhanScene.SIZE / 2 + (M.cx + r * q.co) * z, hy = cy - ZhanScene.SIZE / 2 + (M.cy + r * q.si) * z;
      const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, 80);
      hg.addColorStop(0, 'rgba(255,250,235,0.95)'); hg.addColorStop(0.35, 'rgba(255,214,150,0.5)'); hg.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = hg; ctx.fillRect(hx - 80, hy - 80, 160, 160);
    }
    ctx.restore();
  }
}
ZhanScene.WRITE = 0.7;                 // 字用几秒写完
ZhanScene.CUT = 0.76;                  // 第几秒下刀
ZhanScene.SWEEP = 0.22;                // 刀痕用几秒划完
ZhanScene.END = 4.1;                   // 一共几秒（劈完以后停 3 秒左右，含最后的淡出）
ZhanScene.FADE = 0.35;                 // 最后用几秒淡出
ZhanScene.PUSH = 0.03;                 // 停着的时候镜头推近几成
ZhanScene.CX = 640; ZhanScene.CY = 356; ZhanScene.SIZE = 520;   // 字和刀痕一起，正中在哪、多大
