// =============================================================
// 一局对战：两个格斗者、打中判定、血、气、计时、胜负、停顿、震屏、特效、大招。
// 阶段：card 开打前（大幕关着，上面贴着操作说明，等人点“开打”）
//       → open 开幕（大幕拉开，镜头推近）
//       → intro 开场（准备、开打）→ fight 打（中间可能插 ult 放大招、zhan “斩”定格）
//       → end 分出胜负 → leave 散场（镜头拉远，大幕拉上）→ 换到胜负画面
// =============================================================

// 开幕、散场各用多久（秒）
const OPENING = { curtain: 0.65, zoomAt: 0.25, zoom: 0.8 };                // 大幕拉开用多久；第几秒开始推镜头，推多久
const LEAVING = { zoom: 1.1, curtainAt: 1.0, curtain: 0.9, hold: 0.15 };   // 镜头拉远用多久；第几秒开始拉大幕，拉多久；合上后再停多久

class Battle {
  // opts.chars = [左边人物, 右边人物]；opts.mode = 'single' 单人打电脑 / 'versus' 双人对战
  // how.card = false：不贴操作说明，直接开幕（“再来一局”时）
  // how.quick = true：连开幕也不要，直接开场（开发时模拟对局用）
  constructor(opts, how) {
    how = how || {};
    this.opts = opts;
    this.mode = opts.mode || 'versus';
    this.tick = 0;
    Input.pads.forEach(p => p.reset());
    Input.keyboardPads = [true, this.mode !== 'single'];        // 单人模式：2P 的手柄归电脑
    this.fighters = opts.chars.map((def, i) => new Fighter(def, i, Input.pads[i]));
    this.labels = this.mode === 'single' ? ['1P', THEME.text.cpu] : ['1P', '2P'];
    // 单人对战的难度：easy 简单 / hard 困难 / deadly 险恶（数值在 config.js 的 levels 里）；没给就用 ai 那组默认的数
    this.level = this.mode === 'single' && CONFIG.levels[opts.level] ? opts.level : null;
    const levelName = this.level ? (THEME.levels.find(l => l.id === this.level) || {}).name : '';
    if (levelName) this.labels[1] = THEME.text.cpu + '·' + levelName;
    this.ai = this.mode === 'single' && this.fighters.length === 2 ? new AI(this.fighters[1], this.fighters[0], this.level ? CONFIG.levels[this.level] : null) : null;
    this.paused = false;
    // 两边是同一个人物时：右边那个只换衣服的颜色（脸不变），头顶再标上 1P、2P
    this.mirror = this.fighters.length === 2 && this.fighters[0].def === this.fighters[1].def;
    if (this.mirror) this.fighters[1].alt = true;
    this.fighters.forEach(f => { f.locked = true; f.hpTrail = f.hp; });
    this.time = U.ticks(CONFIG.roundTime);     // 还剩多少帧
    this.phase = how.quick ? 'intro' : how.card === false ? 'open' : 'card';
    this.phaseT = 0;
    this.hitStop = 0;                          // 停顿还剩多少帧
    this.shake = 0;                            // 震屏幅度
    this.effects = [];                         // 火花、墨点
    this.projectiles = [];                     // 飞在半空的箭（黄忠）。朋友 12-04 加的
    this.combo = [null, null];                 // 两边的连击数显示
    this.result = null;                        // { winner, how: 'ko' / 'time' }
    this.rodT = 0;                             // 已经打了多少帧（放大招的时间不算），签子按它隐去
    this.rodShow = Puppet.look.rodStart;       // 签子现在画多深
    this.fighters.forEach(f => { f.rodShow = this.rodShow; });
  }

  opponent(f) { return this.fighters.find(o => o !== f) || null; }
  setPhase(p) { this.phase = p; this.phaseT = 0; }

  // 签子（举影人的三根细杆）画多深：开打前最明显，让人看得出影人是被举着演的；
  // 开打后先留一小会儿，再慢慢隐去，不挡着看；分出胜负再显出来。快慢和深浅在 config.js 的 puppet 里
  updateRods() {
    const L = Puppet.look, fps = CONFIG.fps;
    if (this.phase === 'fight') this.rodT++;
    const fighting = this.phase === 'fight' || this.phase === 'ult' || this.phase === 'zhan';
    const span = Math.max(0.0001, L.rodStart - L.rodFight);
    if (fighting && this.rodT > L.rodHold * fps) this.rodShow = Math.max(L.rodFight, this.rodShow - span / Math.max(1, L.rodOut * fps));
    else this.rodShow = Math.min(L.rodStart, this.rodShow + span / Math.max(1, L.rodIn * fps));
    this.fighters.forEach(f => { f.rodShow = this.rodShow; });
  }

  // ---------------- 镜头和大幕：每个阶段各是什么样 ----------------
  // 开幕：大幕先拉开，镜头跟着推近。散场：镜头先拉远，大幕再拉上。
  view() {
    const t = this.phaseT / CONFIG.fps, O = OPENING, L = LEAVING;
    if (this.phase === 'card') return { zoom: 1, curtain: 1 };
    if (this.phase === 'open') return { zoom: 1 - U.ease((t - O.zoomAt) / O.zoom), curtain: 1 - U.ease(t / O.curtain) };
    if (this.phase === 'leave') return { zoom: U.ease(t / L.zoom), curtain: U.ease((t - L.curtainAt) / L.curtain) };
    return { zoom: 0, curtain: 0 };
  }

  // ---------------- 鼠标能点的地方 ----------------
  // 开打前那张操作说明、暂停时那张，用的是同一块板子；mode 不同宽窄不同
  panel() {
    const w = this.mode === 'single' ? 600 : 780;
    return { x: 640 - w / 2, y: 112, w, h: 438 };
  }
  zones() {
    if (this.phase === 'card') {
      return [{ id: 'start', x: 540, y: 478, w: 200, h: 54 }, { id: 'back', x: this.panel().x + 22, y: 483, w: 150, h: 44 }];
    }
    if (this.paused) return [{ id: 'resume', x: 410, y: 478, w: 220, h: 54 }, { id: 'home', x: 650, y: 478, w: 220, h: 54 }];
    if (this.phase === 'fight' || this.phase === 'intro') return [HUD.PAUSE];
    return [];
  }

  update() {
    this.tick++; this.phaseT++;
    const menu = Input.takeMenuEvents();       // 菜单键每帧都取走，打架时按的 J 不会留到后面
    const click = UI.clicked(this.zones());    // 鼠标点中了哪个按钮（没点中是 null）
    const hit = id => !!click && click.id === id;
    const key = action => menu.some(e => e.action === action);
    // 开打前：大幕关着，上面贴着操作说明。点“开打”或按 J / 回车就开幕；Esc 回去重新选人
    if (this.phase === 'card') {
      if (hit('back') || key('back')) { Game.go(new SelectScreen(this.mode, this.level)); return; }   // 难度带回去，不用重选
      if (this.phaseT > U.ticks(0.25) && (hit('start') || key('ok'))) this.setPhase('open');
      return;
    }
    // 暂停：再按一次 Esc、按 J / 回车、点“继续” 都是接着打；回首页只能用鼠标点（画面上不写按键了，免得误按一下 Esc 把这一局丢了）
    if (this.paused) {
      this.tick--; this.phaseT--;
      if (hit('home')) { Game.go(new TitleScreen()); return; }
      if (hit('resume') || key('ok') || key('back')) this.paused = false;
      return;
    }
    if ((this.phase === 'fight' || this.phase === 'intro') && (hit('pause') || key('back'))) {
      this.paused = true;
      Input.pads.forEach(p => p.reset());
      return;
    }
    this.updateEffects();
    this.updateRods();
    this.shake = this.shake > 0.4 ? this.shake * 0.86 : 0;
    if (this.hitStop > 0) { this.hitStop--; return; }        // 打中时的停顿：大家都定住

    if (this.phase === 'open') {
      if (this.phaseT >= U.ticks(OPENING.zoomAt + OPENING.zoom)) this.setPhase('intro');
    } else if (this.phase === 'intro' && this.phaseT >= U.ticks(1.3)) {
      this.setPhase('fight');
      this.fighters.forEach(f => { f.locked = false; });
    } else if (this.phase === 'fight') {
      if (--this.time <= 0) this.timeUp();
    } else if (this.phase === 'ult') {                     // 放大招：打斗暂停，计时也停
      if (this.ultScene.update()) this.finishUlt();
      return;
    } else if (this.phase === 'zhan') {                    // “斩”的定格：画面停住
      if (this.zhan.update()) {
        this.ultScene.target.knockOut(this.ultScene.caster);
        this.endRound(this.ultScene.caster, 'zhan', true);
      }
      return;
    } else if (this.phase === 'end') {
      if (this.phaseT === U.ticks(0.9) && this.result.winner) this.result.winner.celebrate();
      if (this.phaseT >= U.ticks(1.3)) this.setPhase('leave');     // 散场：镜头拉远，大幕拉上
    } else if (this.phase === 'leave') {
      const L = LEAVING;
      if (this.phaseT === U.ticks(L.curtainAt + L.curtain)) Sound.drum(0.7);   // 大幕合上：一声鼓
      if (this.phaseT >= U.ticks(L.curtainAt + L.curtain + L.hold)) {        // 进胜负画面
        const w = this.result.winner;
        Game.go(new ResultScreen(this.opts, { winner: w ? w.index : null, how: this.result.how }));
        return;
      }
    }

    if (this.ai && this.phase === 'fight') this.ai.update();
    for (const f of this.fighters) f.update(this.opponent(f));
    if (this.fighters.length === 2) {
      this.pushApart();
      if (this.phase === 'fight') this.checkHits();
      const caster = this.phase === 'fight' && this.fighters.find(f => f.wantsUlt && f.onGround && f.hp > 0 && f.qiFull() && ['idle', 'walk', 'guard'].includes(f.state));   // 只在站稳、没在挨打的时候放（朋友 12-04 修的）
      if (caster) this.startUlt(caster);
    }
    this.fighters.forEach(f => { f.wantsUlt = false; if (f.hpTrail > f.hp) f.hpTrail = Math.max(f.hp, f.hpTrail - 0.35); });
  }

  // ---------------- 大招 ----------------
  startUlt(caster) {
    caster.qi = 0;
    caster.vx = 0;
    this.ultScene = new UltScene(this, caster);
    this.ultCount = (this.ultCount || 0) + 1;
    this.setPhase('ult');
  }

  // 大招播完：回到打斗，结算伤害（大招防不住）
  finishUlt() {
    const { caster, target } = this.ultScene;
    const dmg = caster.def.ult.damage;                    // 大招的伤害是固定的，不吃“血越少出手越重”的加成（不然勾践残血时一个大招能打掉一半多的血）
    target.hp = Math.max(0, target.hp - dmg);
    target.addQi(CONFIG.qiOnHurt);
    target.takeHit({ stun: 0.7, push: 520 }, caster, false);
    caster.setState('idle');
    this.hitStop = U.ticks(0.15);
    this.shake = CONFIG.shake * 2.2;
    const hb = target.hurtBox();
    this.spark(hb.x + hb.w / 2, hb.y + hb.h * 0.4, caster.facing, false);
    this.spark(hb.x + hb.w / 2, hb.y + hb.h * 0.6, caster.facing, false);
    Sound.hit(caster.def.sound && caster.def.sound.weapon, 1.5);        // 大招砍中的那一下
    if (target.hp <= 0) {                                 // 大招打死了 → “斩”的定格
      Puppet.snap(target.puppet, 'hurt');                 // 定格在挨打的样子
      target.flash = 0;
      this.zhan = new ZhanScene();
      this.setPhase('zhan');
    } else {
      this.setPhase('fight');
    }
  }

  // ---------------- 打中判定：攻击框碰到受击框 ----------------
  checkHits() {
    const [a, b] = this.fighters, hits = [];
    for (const [att, dfd] of [[a, b], [b, a]]) {
      const box = att.attackBox();
      if (box && !dfd.invulnerable() && U.overlap(box, dfd.hurtBox())) hits.push({ att, dfd, hit: att.currentHit(), box });
    }
    // 射箭的招：打得到人的那一刻放出一支箭，箭自己往前飞，碰到对手才算打中（朋友 12-04 加的）
    for (const owner of this.fighters) {
      const hit = owner.currentHit();
      if (hit && hit.projectile && !owner.hitDone && owner.phase() === 'active') {
        const local = Puppet.pointOf(owner.puppet, 'weapon', 85, 0, 0, 0, 1);
        this.projectiles.push({ owner, dir: owner.facing, x: owner.x + local[0] * owner.k * owner.facing, y: owner.y + local[1] * owner.k, vx: owner.facing * hit.speed, life: 1.5, hit: Object.assign({}, hit) });
        owner.hitDone = true;
      }
    }
    for (const arrow of this.projectiles) {
      const prev = arrow.x;
      arrow.x += arrow.vx / CONFIG.fps; arrow.life -= 1 / CONFIG.fps;
      const dfd = this.opponent(arrow.owner), box = { x: Math.min(prev, arrow.x) - 5, y: arrow.y - 5, w: Math.abs(arrow.x - prev) + 10, h: 10 };
      if (arrow.life > 0 && !dfd.invulnerable() && U.overlap(box, dfd.hurtBox())) { hits.push({ att: arrow.owner, dfd, hit: arrow.hit, box, projectile: true, direction: arrow.dir }); arrow.life = 0; }
    }
    this.projectiles = this.projectiles.filter(p => p.life > 0 && p.x > -60 && p.x < 1340);
    for (const h of hits) h.multiplier = h.att.damageScale();   // 两边同时打中时，伤害倍率按结算前的血量算（朋友 12-04 修的）
    for (const h of hits) this.applyHit(h);           // 两边同时打中就都算
    if (hits.length) this.checkKO();
  }

  applyHit({ att, dfd, hit, box, projectile = false, direction = att.facing, multiplier = att.damageScale() }) {
    if (!projectile) att.hitDone = true;
    const guarded = dfd.guarding();
    let dmg = hit.damage * multiplier;
    if (guarded) dmg *= CONFIG.guardRatio;
    dfd.hp = Math.max(0, dfd.hp - dmg);
    dfd.takeHit(hit, projectile ? { facing: direction } : att, guarded);
    const qk = guarded ? CONFIG.qiBlockedRatio : 1;      // 打中加气，挨打也加气
    att.addQi(CONFIG.qiOnHit * qk);
    dfd.addQi(CONFIG.qiOnHurt * qk);
    this.hitStop = Math.max(this.hitStop, U.ticks(guarded ? CONFIG.blockStop : CONFIG.hitStop));
    this.shake = Math.max(this.shake, guarded ? 2 : CONFIG.shake * (hit.shake || 1));
    const hb = dfd.hurtBox();
    const ix = (Math.max(box.x, hb.x) + Math.min(box.x + box.w, hb.x + hb.w)) / 2;
    const iy = (Math.max(box.y, hb.y) + Math.min(box.y + box.h, hb.y + hb.h)) / 2;
    this.spark(ix, iy, direction, guarded);
    const weapon = att.def.sound && att.def.sound.weapon;                 // 打中、被挡住的声音跟着出手那一方的兵器走
    if (guarded) Sound.clang(weapon); else Sound.hit(weapon, hit.damage >= 9 ? 1.25 : 0.95);
    if (!guarded && dfd.comboTaken >= 2) this.combo[att.index] = { n: dfd.comboTaken, t: this.tick };
  }

  checkKO() {
    const dead = this.fighters.filter(f => f.hp <= 0);
    if (!dead.length || this.phase !== 'fight') return;
    dead.forEach(f => f.knockOut(this.opponent(f)));
    this.endRound(dead.length === 2 ? null : this.opponent(dead[0]), 'ko');
  }

  timeUp() {
    const [a, b] = this.fighters;
    this.endRound(a.hp > b.hp ? a : b.hp > a.hp ? b : null, 'time');   // 时间到，血多的赢；一样多是平局
  }

  // 飞着的箭（朋友 12-04 加的）
  drawProjectiles(ctx) {
    for (const a of this.projectiles) {
      ctx.save(); ctx.translate(a.x, a.y); ctx.scale(a.dir, 1);
      ctx.strokeStyle = '#57371e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(1, 0); ctx.stroke();
      ctx.fillStyle = '#e7dfbd'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-3, -4); ctx.lineTo(-1, 0); ctx.lineTo(-3, 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b7733f'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-36, -4); ctx.lineTo(-29, 0); ctx.lineTo(-36, 4); ctx.stroke();
      ctx.restore();
    }
  }

  // how: 'ko' 打倒 / 'time' 时间到 / 'zhan' 大招打死。quiet = 不再敲锣（“斩”已经敲过了）
  endRound(winner, how, quiet) {
    this.projectiles = [];
    this.result = { winner, how };
    Game.matchesPlayed = (Game.matchesPlayed || 0) + 1;
    this.setPhase('end');
    this.fighters.forEach(f => { f.locked = true; });
    if (how === 'ko') this.hitStop = Math.max(this.hitStop, U.ticks(0.3));
  }

  // 两个人不能叠在一起；一个跳得比另一个头还高就能跳过去；冲刺能穿过去
  pushApart() {
    const [a, b] = this.fighters;
    if (a.state === 'dash' || b.state === 'dash' || a.state === 'ko' || b.state === 'ko') return;
    const ha = a.hurtBox(), hb = b.hurtBox();
    const over = 50 * (CONFIG.fighterScale || 1);
    if (ha.y + ha.h < hb.y + over || hb.y + hb.h < ha.y + over) return;
    const min = (ha.w + hb.w) / 2 * 0.8;
    const dx = b.x - a.x, s = dx >= 0 ? 1 : -1;
    if (Math.abs(dx) >= min) return;
    const push = (min - Math.abs(dx)) / 2;
    const L = CONFIG.stage.left, R = CONFIG.stage.right;
    a.x = U.clamp(a.x - s * push, L, R);
    b.x = U.clamp(b.x + s * push, L, R);
    const gap = min - Math.abs(b.x - a.x);               // 有一个顶到墙了，就把另一个推开
    if (gap > 0.5) {
      if (a.x <= L + 0.5 || a.x >= R - 0.5) b.x = U.clamp(b.x + s * gap, L, R);
      else a.x = U.clamp(a.x - s * gap, L, R);
    }
  }

  // ---------------- 特效：打中溅墨，防住迸火星 ----------------
  spark(x, y, dir, guarded) {
    const n = guarded ? 9 : 16;
    for (let i = 0; i < n; i++) {
      const a = (Math.random() - 0.5) * Math.PI * (guarded ? 1.7 : 1.1) + (dir > 0 ? 0 : Math.PI);
      const sp = 260 + Math.random() * 520;
      this.effects.push({
        kind: 'streak', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90, t: 0, life: 0.16 + Math.random() * 0.18,
        color: guarded ? '#fff3cf' : (Math.random() < 0.35 ? '#a8201a' : '#1e100a'), w: guarded ? 2 : 2 + Math.random() * 3.5,
      });
    }
    this.effects.push({ kind: 'ring', x, y, t: 0, life: 0.22, guarded });
  }

  updateEffects() {
    const dt = 1 / CONFIG.fps;
    for (const e of this.effects) {
      e.t += dt;
      if (e.kind === 'streak') { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 900 * dt; e.vx *= 0.92; }
    }
    this.effects = this.effects.filter(e => e.t < e.life);
  }

  drawEffects(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const e of this.effects) {
      const k = 1 - e.t / e.life;
      if (e.kind === 'streak') {
        ctx.globalAlpha = k; ctx.strokeStyle = e.color; ctx.lineWidth = e.w * (0.5 + k);
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - e.vx * 0.035, e.y - e.vy * 0.035); ctx.stroke();
      } else if (e.kind === 'ring') {
        ctx.globalAlpha = k * 0.9;
        ctx.strokeStyle = e.guarded ? '#ffe9a8' : '#ffffff'; ctx.lineWidth = 6 * k + 1;
        ctx.beginPath(); ctx.arc(e.x, e.y, 14 + 60 * (1 - k), 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---------------- 画 ----------------
  draw(ctx) {
    // 1. 幕布上的戏。镜头没推到最近、或者大幕没全拉开时，连戏台一起画
    const v = this.view();
    if (v.zoom > 0 || v.curtain > 0) Theater.draw(ctx, v.zoom, v.curtain, c => this.drawScene(c));
    else this.drawScene(ctx);
    if (this.phase === 'card') { this.drawCard(ctx); return; }
    // 2. 血条、计时：开幕时没有，开场时淡出来，散场时淡掉
    const t = this.phaseT / CONFIG.fps;
    const a = this.phase === 'open' ? 0 : this.phase === 'intro' ? U.easeOut(t / 0.3) : this.phase === 'leave' ? 1 - U.clamp(t / 0.25, 0, 1) : 1;
    if (a > 0) { ctx.save(); ctx.globalAlpha = a; HUD.draw(ctx, this); ctx.restore(); }
    if (this.phase === 'ult') this.ultScene.draw(ctx);      // 大招动画盖住整个画面
    if (this.phase === 'zhan') this.zhan.draw(ctx);
    this.drawOverlay(ctx);
  }

  // 幕布上的那场戏：布景、两个人、特效
  drawScene(ctx) {
    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * 2 * this.shake, (Math.random() - 0.5) * 2 * this.shake);
    THEME.drawStage(ctx, this.tick);
    // 先画挨打的，再画出招的（出招的盖在上面）
    [...this.fighters].sort((a, b) => (a.state === 'move') - (b.state === 'move')).forEach(f => f.draw(ctx));
    this.drawProjectiles(ctx);
    this.drawEffects(ctx);
    if (Game.debugBoxes) this.drawBoxes(ctx);
    ctx.restore();
  }

  // 开打前贴在大幕上的操作说明，下面一个“开打”按钮
  drawCard(ctx) {
    const T = THEME.text, zs = this.zones(), hot = UI.hover(zs);
    const a = U.easeOut(this.phaseT / 12);
    ctx.save();
    ctx.globalAlpha = a;
    this.drawPanel(ctx, THEME.controls.title);
    const start = UI.zone(zs, 'start'), back = UI.zone(zs, 'back');
    UI.button(ctx, start, T.start, true, { size: 30 });
    if (hot === start) {                                        // 鼠标指着时外面多一圈红晕
      ctx.strokeStyle = 'rgba(168,32,26,0.3)'; ctx.lineWidth = 9;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(start.x - 2, start.y - 2, start.w + 4, start.h + 4, 12); else ctx.rect(start.x - 2, start.y - 2, start.w + 4, start.h + 4);
      ctx.stroke();
    }
    U.text(ctx, '◀ ' + T.reselect, back.x + back.w / 2, back.y + back.h / 2 + 1, hot === back ? 22 : 20, hot === back ? '#a8201a' : 'rgba(90,42,20,0.9)', { bold: hot === back });
    ctx.restore();
  }

  // 一块纸板：上面是标题、模式、操作说明那张表
  drawPanel(ctx, title) {
    const p = this.panel(), C = THEME.controls;
    const m = THEME.modes.find(x => x.id === this.mode);
    paperPanel(ctx, p.x, p.y, p.w, p.h, 0.96, '#6a2a14');
    U.text(ctx, title, 640, p.y + 32, 32, '#a8201a', { bold: true });
    ctx.fillStyle = 'rgba(168,32,26,0.7)'; ctx.fillRect(640 - 150, p.y + 55, 300, 2);
    const tableW = this.mode === 'single' ? 420 : 700;
    const top = p.y + (this.mode === 'single' ? 84 : 66);
    const h = UI.controls(ctx, this.mode, 640 - tableW / 2, top, tableW);
    U.text(ctx, C.foot[this.mode] || (m ? m.desc : ''), 640, top + h + 18, 16, 'rgba(90,42,20,0.85)');
  }

  drawOverlay(ctx) {
    const T = THEME.text, t = this.phaseT / CONFIG.fps;
    if (this.phase === 'intro') {
      if (t < 0.7) HUD.bigText(ctx, T.ready, 300, 110, U.easeOut(t / 0.2));
      else HUD.bigText(ctx, T.fight, 300, 130 + 30 * (1 - U.easeOut((t - 0.7) / 0.15)), 1 - U.clamp((t - 1.1) / 0.2, 0, 1), '#a8201a');
    }
    if (this.phase === 'end' || this.phase === 'leave') {       // 散场时这两行字跟着淡掉
      const r = this.result, ending = this.phase === 'end';
      const fade = ending ? 1 : 1 - U.clamp(t / 0.25, 0, 1);
      const head = r.how === 'time' ? T.timeUp : r.how === 'zhan' ? T.zhan : T.ko;
      const who = r.winner ? r.winner.def.name + ' ' + T.win : T.draw;
      if (fade > 0) {
        HUD.bigText(ctx, head, 220, 72, (ending ? U.easeOut(t / 0.2) : 1) * fade, '#a8201a');
        if (!ending || t > 0.6) HUD.bigText(ctx, who, 330, 120, (ending ? U.easeOut((t - 0.6) / 0.25) : 1) * fade);
      }
    }
    if (this.paused) {                                          // 暂停：把操作说明再贴出来，下面“继续”“回首页”
      const zs = this.zones(), hot = UI.hover(zs);
      ctx.fillStyle = 'rgba(20,8,2,0.6)';
      ctx.fillRect(0, 0, 1280, 720);
      this.drawPanel(ctx, T.paused);
      const resume = UI.zone(zs, 'resume'), home = UI.zone(zs, 'home');
      UI.button(ctx, resume, T.resume, hot !== home, { size: 25 });
      UI.button(ctx, home, T.home, hot === home, { size: 25 });
    }
  }

  // 开发用：?boxes=1 显示受击框（蓝）和攻击框（红）
  drawBoxes(ctx) {
    ctx.save();
    ctx.lineWidth = 2;
    for (const f of this.fighters) {
      const h = f.hurtBox();
      ctx.strokeStyle = 'rgba(0,90,255,0.9)'; ctx.strokeRect(h.x, h.y, h.w, h.h);
      const a = f.attackBox();
      if (a) { ctx.strokeStyle = 'rgba(255,0,0,0.95)'; ctx.strokeRect(a.x, a.y, a.w, a.h); }
    }
    ctx.restore();
  }
}
