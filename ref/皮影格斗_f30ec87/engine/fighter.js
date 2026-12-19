// =============================================================
// 格斗者：站在幕布上的一个人物。管移动、跳、防御、冲刺、出招、挨打。
// -------------------------------------------------------------
// 招式写成几“段”：出手前（startup）→ 打得到人（active）→ 收招（recovery）。
// 每段有时长（秒）和要摆的姿势；“打得到人”那段带一个攻击框。
//
// 状态（state）：
//   idle 站着  walk 走  jump 在空中  guard 防御  block 防住了（硬直）
//   dash 冲刺  move 出招  hurt 挨打（硬直）  ko 倒下  win 赢了
// =============================================================

// 招式的写法。人物文件里用 Move.basic({...}) 写普通的三段式招式。
const Move = {
  basic(m) {
    return {
      next: m.next || null,          // 连击的下一招（普攻 1 → 2 → 3）
      air: !!m.air,                  // 空中招式
      segs: [
        { phase: 'startup',  t: m.startup,  pose: m.poses[0], step: m.stepStartup || 0 },
        { phase: 'active',   t: m.active,   pose: m.poses[1], step: m.step || 0, hit: m.hit },
        { phase: 'recovery', t: m.recovery, pose: m.poses[2] || 'idle' },
      ],
    };
  },
};

const NO_INPUT = new Pad();          // 开场、结束时不听手柄，就换成这个“没人按”的手柄

class Fighter {
  constructor(def, index, pad) {
    this.def = def;
    this.index = index;          // 0 = 左边（1P），1 = 右边（2P）
    this.pad = pad;              // 虚拟手柄：键盘、电脑或自测往里按键
    this.stats = def.stats;
    this.k = CONFIG.fighterScale || 1;   // 对战时人物多大（1 = 人物文件里写的原始大小）
    this.alt = false;                    // true = 换一套衣服颜色（两边选了同一个人物时，右边那个）
    this.puppet = Puppet.create(def);
    this.reset();
  }

  reset() {
    const st = CONFIG.stage;
    this.x = U.lerp(st.left, st.right, this.index === 0 ? 0.28 : 0.72);
    this.y = st.ground;
    this.vx = 0; this.vy = 0;
    this.facing = this.index === 0 ? 1 : -1;
    this.onGround = true;
    this.hp = this.stats.hp;
    this.state = 'idle'; this.stateT = 0;     // 当前状态，已经持续了几帧
    this.move = null; this.seg = 0; this.segT = 0;
    this.comboQueued = false;                 // 出招中又按了普攻 → 收招时接下一下
    this.hitDone = false;                     // 这一下已经打中过了
    this.stun = 0;                            // 挨打/防住后还要僵多少帧
    this.dashCD = 0;                          // 冲刺冷却还剩多少帧
    this.skillCD = 0;                         // 技能冷却还剩多少帧
    this.qi = 0;                              // 气，满了能放大招
    this.wantsUlt = false;                    // 按了大招，等 Battle 来放
    this.airDashed = false;
    this.flash = 0;                           // 闪白还剩多少帧
    this.comboTaken = 0;                      // 连着挨了几下（显示“几连击”用）
    this.koT = 0;                             // 倒地动画进度 0~1
    this.locked = false;                      // true = 不听手柄
    this.walkPhase = 0; this.age = 0;
    Puppet.snap(this.puppet, 'idle');
  }

  setState(s) { if (this.state !== s) { this.state = s; this.stateT = 0; } }

  // 现在能不能被打中（冲刺中、倒下了都打不中）
  invulnerable() { return this.state === 'dash' || this.state === 'ko'; }
  // 现在是不是在防御
  guarding() { return this.onGround && (this.state === 'guard' || this.state === 'block'); }
  // 伤害倍数（勾践的“卧薪尝胆”：血越少伤害越高）
  damageScale() { return 1 + (this.stats.lowHpBonus || 0) * (1 - Math.max(0, this.hp) / this.stats.hp); }
  addQi(n) { this.qi = U.clamp(this.qi + n, 0, CONFIG.qiMax); }
  // 普攻够得着多远（人物文件里写的是原始大小时的距离，这里按现在的大小折算）
  reach() { return this.stats.reach * this.k; }
  qiFull() { return this.qi >= CONFIG.qiMax; }

  // 每个逻辑帧调用一次
  update(opp) {
    this.age++; this.stateT++;
    if (this.dashCD > 0) this.dashCD--;
    if (this.skillCD > 0) this.skillCD--;
    if (this.flash > 0) this.flash--;
    const pad = this.locked ? NO_INPUT : this.pad;
    const buf = U.ticks(CONFIG.inputBuffer), dt = 1 / CONFIG.fps;

    // 站着、走着、防御、跳着的时候自动面向对手（没有对手就面向走的方向）
    if (this.state === 'idle' || this.state === 'walk' || this.state === 'guard' || this.state === 'jump') {
      if (opp) { const d = opp.x - this.x; if (Math.abs(d) > 6) this.facing = d > 0 ? 1 : -1; }
      else if (pad.dir() && this.onGround) this.facing = pad.dir();
    }

    switch (this.state) {
      case 'idle': case 'walk': case 'guard': this.updateGround(pad, buf); break;
      case 'jump': this.updateAir(pad, buf); break;
      case 'move': this.updateMove(pad); break;
      case 'dash': if (this.stateT >= U.ticks(CONFIG.dashTime)) this.endDash(); break;
      case 'hurt': case 'block':
        this.vx *= CONFIG.friction;
        if (--this.stun <= 0 && this.onGround) this.setState('idle');
        break;
      case 'ko': this.vx *= CONFIG.friction; this.koT = Math.min(1, this.koT + 1 / U.ticks(0.35)); break;
      case 'win': this.vx = 0; break;
    }

    this.physics(dt);
    this.animate();
  }

  updateGround(pad, buf) {
    if (pad.pressed('ult', buf) && this.qiFull()) { pad.consume('ult'); this.wantsUlt = true; return; }   // 大招：气满才能放
    if (pad.pressed('skill', buf) && this.skillCD <= 0 && this.def.moves.skill) {                       // 技能：有冷却
      pad.consume('skill');
      this.skillCD = U.ticks(this.def.moves.skill.cooldown);
      this.startMove('skill');
      return;
    }
    if (pad.pressed('dash', buf) && this.dashCD <= 0) { pad.consume('dash'); this.startDash(pad.dir()); return; }
    if (pad.pressed('attack', buf)) { pad.consume('attack'); this.startMove('atk1'); return; }
    if (pad.pressed('jump', buf)) { pad.consume('jump'); this.jump(); return; }
    if (pad.isHeld('guard')) { this.vx = 0; this.setState('guard'); return; }
    const dir = pad.dir();
    this.vx = dir * this.stats.walkSpeed;
    this.setState(dir ? 'walk' : 'idle');
  }

  updateAir(pad, buf) {
    if (pad.pressed('dash', buf) && this.dashCD <= 0 && !this.airDashed) { pad.consume('dash'); this.airDashed = true; this.startDash(pad.dir()); return; }
    if (pad.pressed('attack', buf) && this.def.moves.air) { pad.consume('attack'); this.startMove('air'); return; }
    this.vx = U.lerp(this.vx, pad.dir() * this.stats.walkSpeed, CONFIG.airControl * 0.12);
  }

  // 重力、落地、不能走出幕布两边
  physics(dt) {
    if (!this.onGround && this.state !== 'dash') this.vy += CONFIG.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y >= CONFIG.stage.ground) {
      this.y = CONFIG.stage.ground;
      if (!this.onGround) this.land();
    }
    this.x = U.clamp(this.x, CONFIG.stage.left, CONFIG.stage.right);
  }

  jump() {
    this.vy = -CONFIG.jumpSpeed;
    this.onGround = false;
    this.vx = this.pad.dir() * this.stats.walkSpeed;
    this.setState('jump');
  }

  land() {
    this.onGround = true; this.vy = 0; this.airDashed = false;
    if (this.state === 'jump' || (this.state === 'move' && this.move.air)) {
      this.move = null; this.vx = 0;
      this.setState('idle');
    }
  }

  // ---------------- 冲刺 ----------------
  startDash(dir) {
    this.dashDir = dir || this.facing;
    this.dashCD = U.ticks(CONFIG.dashCooldown);
    this.vx = this.dashDir * CONFIG.dashSpeed;
    if (!this.onGround) this.vy = 0;
    this.setState('dash');
    Puppet.to(this.puppet, 'dash', 0.5);
  }
  endDash() {
    this.vx = this.onGround ? 0 : this.vx * 0.35;
    this.setState(this.onGround ? 'idle' : 'jump');
  }

  // ---------------- 出招 ----------------
  startMove(name) {
    this.move = this.def.moves[name];
    this.moveName = name;
    this.seg = -1;
    this.comboQueued = false;
    this.state = 'move'; this.stateT = 0;
    this.nextSeg();
  }

  nextSeg() {
    this.seg++; this.segT = 0;
    const s = this.move.segs[this.seg];
    if (!s) { this.endMove(); return; }
    if (s.hit) this.hitDone = false;                 // 新的一下，又可以打中一次
    const speed = s.speed || (s.phase === 'active' ? 0.55 : s.phase === 'startup' ? 0.4 : 0.2);
    Puppet.to(this.puppet, s.pose, speed);
    if (s.phase === 'active' && s.hit && typeof Sound !== 'undefined') {                 // 挥兵器的声音：什么兵器什么声，重的一下响一点
      Sound.swing(this.def.sound && this.def.sound.weapon, s.hit.damage >= 9 || this.moveName === 'skill');
    }
  }

  endMove() {
    this.move = null;
    this.setState(this.onGround ? 'idle' : 'jump');
  }

  updateMove(pad) {
    const m = this.move, s = m.segs[this.seg];
    // 连击：出招过程中又按了普攻，就记下来；到了收招就接下一下
    if (m.next && !this.comboQueued && pad.pressed('attack', U.ticks(CONFIG.inputBuffer))) {
      pad.consume('attack');
      this.comboQueued = true;
    }
    if (this.comboQueued && m.next && s.phase === 'recovery') { this.startMove(m.next); return; }
    if (this.onGround && !m.air) this.vx = (s.step || 0) * this.k * this.facing;   // 出招时往前迈（人小了，迈得也短）
    this.segT++;
    if (this.segT >= U.ticks(s.t)) this.nextSeg();
  }

  // 现在的出招阶段：'startup' / 'active' / 'recovery'，没出招就是 null
  phase() { return this.state === 'move' ? this.move.segs[this.seg].phase : null; }
  currentHit() { return this.state === 'move' ? this.move.segs[this.seg].hit : null; }

  // ---------------- 挨打 ----------------
  // 被打中了（伤害已经在 Battle 里扣过）。guarded = 防住了
  takeHit(hit, attacker, guarded) {
    this.wantsUlt = false;                    // 挨打或防住的这一下，没放出去的大招作废，气留着（朋友 12-04 修的）
    this.move = null;
    if (!guarded) this.flash = U.ticks(CONFIG.flashTime);   // 被打中才闪白，防住了不闪
    if (guarded) {
      this.stun = U.ticks(CONFIG.blockStun);
      this.vx = 0;                                     // 防住了不后退
      this.state = 'block'; this.stateT = 0;
      Puppet.to(this.puppet, 'guard', 0.6, { body: -6 });
      return;
    }
    this.comboTaken = this.state === 'hurt' ? this.comboTaken + 1 : 1;
    this.stun = U.ticks(hit.stun);
    this.vx = attacker.facing * hit.push * this.k;       // 被打退多远，也跟着人物大小缩
    if (!this.onGround) this.vy = Math.min(this.vy, -260);
    this.state = 'hurt'; this.stateT = 0;
    Puppet.to(this.puppet, 'hurt', 0.6);
  }

  knockOut(attacker) {
    this.state = 'ko'; this.stateT = 0; this.koT = 0;
    this.move = null;
    this.vx = attacker.facing * 300 * this.k;
    Puppet.to(this.puppet, 'hurt', 0.3);
  }

  celebrate() {
    if (this.state === 'ko') return;
    this.move = null; this.vx = 0;
    this.setState('win');
  }

  // ---------------- 判定框 ----------------
  // 攻击框：这一帧打得到人的范围（画面坐标），没有就是 null
  attackBox() {
    if (this.state !== 'move' || this.hitDone) return null;
    const s = this.move.segs[this.seg];
    return s && s.hit && !s.hit.projectile ? this.toWorld(s.hit.box) : null;   // 射箭的招不算近身（朋友 12-04）
  }
  // 受击框：身体（人物文件里写的是原始大小，这里按现在的大小折算）
  hurtBox() {
    const w = this.def.size.hurt[0] * this.k, h = this.def.size.hurt[1] * this.k;
    return { x: this.x - w / 2, y: this.y - h, w, h };
  }
  // 人物文件里的框 [往前多远, 多高(负数往上), 宽, 高] → 画面坐标（同样按现在的大小折算）
  toWorld(b) {
    const k = this.k, fw = b[0] * k, w = b[2] * k;
    return { x: this.facing > 0 ? this.x + fw : this.x - fw - w, y: this.y + b[1] * k, w, h: b[3] * k };
  }

  // ---------------- 动画 ----------------
  animate() {
    const P = this.puppet, t = this.age;
    switch (this.state) {
      case 'idle':
        Puppet.to(P, 'idle', 0.15, { body: 1.5 * Math.sin(t * 0.07), armF1: 2 * Math.sin(t * 0.07 + 0.8) });
        break;
      case 'walk': {
        const backward = Math.sign(this.vx) !== this.facing;
        this.walkPhase += (backward ? -1 : 1) * this.stats.walkSpeed / CONFIG.fps * 0.045;
        const s = Math.sin(this.walkPhase), c = Math.cos(this.walkPhase);
        Puppet.to(P, 'idle', 0.35, {
          legF1: 22 * s, legB1: -22 * s,
          legF2: -18 * Math.max(0, c), legB2: -18 * Math.max(0, -c),
          armB1: -10 * s, body: 2,
        });
        break;
      }
      case 'jump': Puppet.to(P, this.vy < 0 ? 'jump' : 'fall', 0.25); break;
      case 'guard': Puppet.to(P, 'guard', 0.45); break;
      case 'win': Puppet.to(P, 'win', 0.12, { body: 2 * Math.sin(t * 0.08) }); break;
      // move / dash / hurt / block / ko 的姿势在切换状态时已经定好
    }
    Puppet.update(P);
  }

  draw(ctx) {
    const k = this.k;
    const opt = {
      scale: k,
      alt: this.alt,
      flash: this.flash > 0 ? this.flash / U.ticks(CONFIG.flashTime) : 0,
      fall: this.state === 'ko' ? U.easeOut(this.koT) : 0,
      rodShow: this.rodShow === undefined ? 1 : this.rodShow,     // 签子画多深：这一局说了算（battle.js 的 updateRods）
    };
    if (this.state === 'dash') {                    // 冲刺时身后拖两个淡影
      Puppet.draw(ctx, this.puppet, this.x - this.dashDir * 70 * k, this.y, this.facing, { scale: k, alt: this.alt, alpha: 0.18 });
      Puppet.draw(ctx, this.puppet, this.x - this.dashDir * 35 * k, this.y, this.facing, { scale: k, alt: this.alt, alpha: 0.35 });
    }
    Puppet.draw(ctx, this.puppet, this.x, this.y, this.facing, opt);
  }
}
