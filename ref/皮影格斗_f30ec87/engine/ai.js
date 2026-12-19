// =============================================================
// 电脑对手：和人一样往虚拟手柄里按键。会走位、进攻、防御、放技能和大招。
// 难度要求：新手三局里能赢一局。所以它反应慢一点、偶尔发呆、不会一直防。
// 难度数值在 config.js 的 ai 里；自测里的“新手”也是用这个类，只是数值不同。
// =============================================================
class AI {
  constructor(me, foe, level) {
    this.me = me;
    this.foe = foe;
    this.pad = me.pad;
    this.L = Object.assign({}, CONFIG.ai, level || {});
    this.think = U.ticks(0.4);     // 还有几帧再想下一步
    this.plan = null;              // 正在做的事：{ type: 'walk' / 'guard' / 'wait', dir }
    this.planT = 0;                // 还要做几帧
    this.queue = [];               // 排着要按的键：{ btn, at, dir }
    this.releaseAt = {};           // 按下的键什么时候松开
  }

  update() {
    const pad = this.pad, now = Input.tick;
    for (const b in this.releaseAt) if (now >= this.releaseAt[b]) { pad.set(b, false); delete this.releaseAt[b]; }
    this.queue = this.queue.filter(q => {
      if (now < q.at) return true;
      if (q.dir) { pad.set('left', q.dir < 0); pad.set('right', q.dir > 0); }   // 冲刺、跳要带方向
      pad.set(q.btn, true);
      this.releaseAt[q.btn] = now + 2;
      return false;
    });
    if (--this.think <= 0) {
      this.decide();
      this.think = U.ticks(U.range(this.L.thinkMin, this.L.thinkMax));
    }
    this.hold();
  }

  // 排一个按键：btn 按哪个，dir 同时往哪边，delay 过多久按（秒）
  press(btn, dir, delay) { this.queue.push({ btn, dir: dir || 0, at: Input.tick + U.ticks(delay || 0) }); }
  setPlan(type, sec, dir) { this.plan = { type, dir: dir || 0 }; this.planT = U.ticks(sec); }

  // 想一想下一步做什么
  decide() {
    const me = this.me, foe = this.foe, L = this.L;
    if (this.queue.length) return;                                   // 上一步还没按完
    if (me.state === 'move' || me.state === 'hurt' || me.state === 'block' || me.state === 'dash' || me.state === 'ko') return;
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x >= me.x ? 1 : -1;
    const K = me.k;                                                  // 人物多大：下面这些“离多远”的数都按它折算
    const reach = me.reach() + (L.sloppy ? 80 : -10) * K;          // “新手”够不着也乱打

    if (U.chance(L.mistakeChance)) {                                 // 发呆，或者乱走两步
      if (U.chance(0.5)) this.setPlan('wait', U.range(0.2, 0.5));
      else this.setPlan('walk', U.range(0.2, 0.4), U.chance(0.5) ? toward : -toward);
      return;
    }
    if (me.qiFull() && me.onGround) {
      if (L.finisher) {                                              // 自测用：留着大招，等能一下打死再放
        if (foe.hp <= me.def.ult.damage) { this.press('ult'); return; }
      } else if (U.chance(L.ultChance)) { this.press('ult'); return; }
    }
    // 弓手被贴身先往后撤；退到边上没路了，就原地射（朋友 12-04 加的）
    if (me.def.ranged && dist < 220) {
      const away = -toward, next = me.x + away * 35;
      if (next > CONFIG.stage.left && next < CONFIG.stage.right) { this.setPlan('walk', 0.3, away); return; }
      this.press(me.skillCD <= 0 ? 'skill' : 'attack'); this.setPlan('wait', 0.15); return;
    }

    // 对手在出招、打得到我：防，或者闪开
    const threat = foe.state === 'move' && foe.phase() !== 'recovery' && dist < foe.reach() + 60 * K;
    if (threat && me.onGround) {
      if (U.chance(L.guardChance)) { this.setPlan('guard', U.range(0.3, 0.6)); return; }
      if (me.dashCD <= 0 && U.chance(L.dashChance)) { this.press('dash', -toward); return; }
    }

    if (me.skillCD <= 0 && me.onGround && dist < me.reach() + 140 * K && U.chance(L.skillChance)) { this.press('skill'); return; }

    if (dist < reach) {                                              // 够得着：打
      if (U.chance(L.attackChance)) {
        const n = U.chance(L.comboChance) ? 3 : U.chance(0.5) ? 2 : 1;
        for (let i = 0; i < n; i++) this.press('attack', 0, i * 0.12);
        return;
      }
      if (U.chance(0.5)) this.setPlan('walk', U.range(0.2, 0.35), -toward);   // 退一点
      else this.setPlan('guard', U.range(0.25, 0.45));
      return;
    }
    // 够不着：靠过去，偶尔冲刺或者跳
    if (me.dashCD <= 0 && dist > 380 * K && U.chance(L.dashChance)) { this.press('dash', toward); return; }
    if (U.chance(L.jumpChance)) { this.press('jump', toward); return; }
    this.setPlan('walk', U.range(0.25, 0.5), toward);
  }

  // 每帧按住该按住的方向键、防御键
  hold() {
    if (this.queue.length) return;
    const pad = this.pad, p = this.plan;
    let dir = 0, guard = false;
    if (p && this.planT-- > 0) {
      if (p.type === 'walk') dir = p.dir;
      if (p.type === 'guard') guard = true;
    } else this.plan = null;
    if (!this.releaseAt.dash && !this.releaseAt.jump) { pad.set('left', dir < 0); pad.set('right', dir > 0); }
    pad.set('guard', guard);
  }
}
