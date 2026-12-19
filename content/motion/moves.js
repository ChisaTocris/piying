// =============================================================
// 影人的动作：每个逻辑帧 Stage 的 Actor 调一次 Motion.step(actor, dt)，这里按 actor.act 摆姿势。
// 写法照《皮影格斗》engine/fighter.js 的 animate()：Puppet.to(影人, 姿势名, 速度, 加在姿势上的角度)。
//   速度 = 每帧往目标靠多少（0~1，越大越快）；Puppet.update 由 Actor 自己调，这里不调。
//   走路照《皮影格斗》：按走了多远算出一个相位，腿和胳膊在站姿上按 sin、cos 摆（脚落地不打滑：相位跟着真走的距离走）。
//   一段动作照《皮影格斗》招式的 segs：[{ t: 这一段多少秒, pose: 姿势名, speed: 速度 }, ...]，'base' = 平时的姿势。
// 姿势本身在 poses.js。这个文件夹归乙那边改，content/game/puppets.js 不用跟着改。
// actor.act（《接口.md》第 4 节）：stand 站 walk 走 turn 转身 shout 抬手喊话 answer 答话 carry 提桶走 draw 汲水
//   pour 泼水 ride 骑马立住 rideWalk 骑马走 spearWalk 持矛走 slip 冰上站不住 stride 罗通走到垛口 pose 罗通亮相；
//   另外 shrink 往后缩半步、charge 端矛冲。走着的时候（actor.moving）腿自动走起来，不管 act 是什么。
// =============================================================
(function () {
  const M = window.Motion = window.Motion || { poses: {}, moves: {} };

  // 走路的样子：amp 腿摆几度、knee 抬脚时膝盖弯几度、arm 胳膊摆几度、lean 身子前倾几度。
  // stride = 一个整步（两只脚各迈一步）走多远：照腿长和摆幅算的，改了 amp 这个也要跟着改（4 × 112 × sin(amp)），脚才不打滑
  const gait = (amp, knee, arm, lean) => ({ amp, knee, arm, lean, stride: 4 * 112 * Math.sin(amp * Math.PI / 180) });
  M.moves.walk     = gait(22, 30, 12, 2);     // 守卒、老军、军士、步兵
  M.moves.run      = gait(32, 55, 26, 10);    // 跑（走得快时自动换成跑）
  M.moves.carry    = gait(15, 20, 0, -3);     // 提桶走：步子小而沉
  M.moves.spear    = gait(20, 28, 3, 4);      // 持矛走
  M.moves.charge   = gait(32, 50, 0, 14);     // 端矛冲：身子前倾
  M.moves.robe     = gait(16, 20, 6, 3);      // 长衣的人：步子小
  M.moves.official = gait(13, 16, 4, 2);      // 罗通：慢、稳，步子不大
  M.moves.runSpeed = 280;                     // 每秒走多少像素以上算跑

  // 拿着东西时那只手不跟着摆（摆幅乘这个数）
  const ARM = { idle: 1, carry: 0.1, banner: 0.1, placard: 0.1, spear: 0.25, charge: 0, torch: 0.15, ride: 0 };
  // 拿着哪样景片，平时摆哪个姿势（景片由 content/game/puppets.js 告诉影人：actor._carry）
  const HOLD = { tong: 'carry', longqi: 'banner', jiapai: 'placard', changmao: 'spear', huoba: 'torch' };

  // ---- 一段段的动作 ----
  M.moves.shout  = { segs: [{ t: 0.16, pose: 'shout1', speed: 0.3 }, { t: 1.2, pose: 'shout', speed: 0.16 }, { t: 0.6, pose: 'base', speed: 0.1 }] };   // 手先抬，身子跟上，喊完手落稳
  M.moves.answer = { segs: [{ t: 0.3, pose: 'answer', speed: 0.18 }, { t: 1.4, pose: 'answer', speed: 0.2 }, { t: 0.6, pose: 'base', speed: 0.1 }] };
  M.moves.shrink = { segs: [{ t: 0.25, pose: 'shrink', speed: 0.22 }, { t: 1.2, pose: 'shrink', speed: 0.12 }, { t: 0.6, pose: 'base', speed: 0.08 }] };  // 迟疑，往后缩半步
  M.moves.turn   = { segs: [{ t: 0.12, pose: 'turn', speed: 0.4 }, { t: 0.3, pose: 'base', speed: 0.2 }] };
  M.moves.draw   = { loop: true, segs: [{ t: 0.45, pose: 'draw1', speed: 0.14 }, { t: 0.6, pose: 'draw2', speed: 0.07 }] };   // 汲水：慢慢拽上来，看得出桶沉
  M.moves.pour   = { segs: [{ t: 0.26, pose: 'pour1', speed: 0.18 }, { t: 0.22, pose: 'pour2', speed: 0.45 }, { t: 0.4, pose: 'pour2', speed: 0.2 }, { t: 0.5, pose: 'base', speed: 0.1 }] };   // 先往后收，再一下泼出去
  M.moves.slip   = { segs: [{ t: 0.14, pose: 'slip1', speed: 0.5 }, { t: 0.4, pose: 'slip2', speed: 0.22 }, { t: 0.3, pose: 'slip1', speed: 0.3 }, { t: 0.5, pose: 'slip2', speed: 0.18 }, { t: 0.5, pose: 'base', speed: 0.12 }] };   // 脚下一滑，矛撑一下
  // 罗通亮相：0.3 秒一迈，0.35 秒到“定”的姿势，然后一直定着（《接口.md》：Stage.spot 定住时 Actor 不再调这里，姿势会照最后的目标走完）
  M.moves.pose   = { segs: [{ t: 0.3, pose: 'pose1', speed: 0.2 }, { t: 99, pose: 'pose2', speed: 0.1 }] };

  // 这一刻在一段动作的哪一段
  function segAt(clip, T) {
    const segs = clip.segs;
    let total = 0;
    for (const s of segs) total += s.t;
    if (clip.loop && total > 0) T = T % total;
    for (const s of segs) { if (T < s.t) return s; T -= s.t; }
    return null;                                                   // 演完了
  }
  function has(poses, n) { return !!(poses && poses[n]); }

  M.step = function (a, dt) {
    const P = a.inst;
    if (!P || !P.def || P.def.prop) return;
    const d = P.def, poses = d.poses, fam = d.family || 'man';
    const st = a._mo || (a._mo = { t: 0, prop: 0, y: a.y, step: a.step || 0, speed: 0 });
    st.t += dt;
    const k = (a.scale || 1) * (d.size.scale || 1), T = a.actT || 0, act = a.act || 'stand';
    // 这一帧走得多快（像素/秒）：看 Actor 记的 step 涨了多少
    const v = dt > 0 ? Math.max(0, (a.step || 0) - st.step) / dt : 0;
    st.step = a.step || 0;
    st.speed += (v - st.speed) * 0.2;
    const climbing = !a.moving && a.y < st.y - 0.01;               // 往上挪（步兵爬墙）
    st.y = a.y;

    // 平时的姿势：手里拿着什么就摆什么
    const carry = a.carry || (a._carryAt && performance.now() - a._carryAt < 400 ? a._carry : null);
    if (act === 'spearWalk' || act === 'charge') a._spear = true;  // 持过矛就一直拿着（步兵：夜里）
    let base = 'idle';
    if (fam === 'rider') base = 'ride';
    else if (act === 'carry') base = 'carry';
    else if (act === 'charge') base = 'charge';
    else if (carry && HOLD[carry] && has(poses, HOLD[carry])) base = HOLD[carry];
    else if (a._spear && has(poses, 'spear')) base = 'spear';

    const clip = M.moves[act] && M.moves[act].segs ? M.moves[act] : null;
    const seg = clip ? segAt(clip, T) : null;
    let pose = base, speed = 0.15, add = null;

    if (seg) {                                                     // 一段动作正在演
      pose = seg.pose === 'base' ? base : (has(poses, seg.pose) ? seg.pose : base);
      speed = seg.speed || 0.2;
    }
    if (a.moving && fam !== 'rider' && (!seg || act === 'pose' || act === 'turn')) {
      // 走：相位跟着真走的距离走，所以脚落地不打滑
      let g = fam === 'robe' ? M.moves.robe : fam === 'official' ? M.moves.official
        : act === 'carry' ? M.moves.carry : act === 'charge' ? M.moves.charge : (base === 'spear' ? M.moves.spear : M.moves.walk);
      if (fam === 'man' && act !== 'carry' && base !== 'spear' && st.speed > M.moves.runSpeed) g = M.moves.run;
      const ph = (a.step || 0) / (g.stride * k) * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph);
      const arm = g.arm * (ARM[base] === undefined ? 1 : ARM[base]);
      add = {
        legF1: g.amp * s, legB1: -g.amp * s,
        legF2: -g.knee * Math.max(0, c), legB2: -g.knee * Math.max(0, -c),
        footF: 4 * s, footB: -4 * s,
        armF1: -arm * s, armB1: arm * s, body: g.lean,
      };
      if (!seg) { pose = base; speed = 0.35; }
    } else if (climbing && fam === 'man' && has(poses, 'climb')) {
      const s = Math.sin(st.t * 7);
      pose = 'climb'; speed = 0.25; add = { armF1: 12 * s, armB1: -12 * s, legF1: 10 * s, legB1: -10 * s };
    } else if (!seg) {
      // 站：不是死的，有很轻的晃动（照《皮影格斗》的 idle）
      const s = Math.sin(st.t * 2.4);
      add = { body: 1.2 * s, armF1: 1.6 * Math.sin(st.t * 2.4 + 0.8), head: 0.8 * Math.sin(st.t * 2.4 + 1.6) };
      speed = 0.15;
    }
    if (fam === 'rider') {                                         // 骑在马上：跟着马一颠一颠
      const h = st.horseSpeed || 0;
      add = Object.assign(add || {}, { body: (add && add.body || 0) + (h > 1 ? 1.2 * Math.sin(st.t * 9) : 0) });
    }
    Puppet.to(P, pose, speed, add);
    // 手里的东西歪多少：照姿势里的 prop，慢慢靠过去
    const want = (Puppet.pose(d, pose).prop) || 0;
    st.prop += (want - st.prop) * Math.min(1, speed * 1.5);
    a._propAngle = st.prop;

    if (fam === 'rider') stepHorse(a, st, dt, k);
  };

  // ---- 马：立住时马头轻轻点；走起来四条腿一条接一条（后近、前近、后远、前远各差四分之一步）----
  // 角度：前身 front、后身 rear、马头 head 正数 = 往下低；腿正数 = 往前摆。骨架在 content/game/puppets.js 的马那一节
  M.moves.horseWalk = { amp: 16, knee: 34, stride: 300 };
  function stepHorse(a, st, dt, k) {
    const h = st.horse || (st.horse = {});
    const v = st.speed;
    st.horseSpeed = v;
    let want;
    if (a.moving || v > 5) {
      const g = M.moves.horseWalk, ph = (a.step || 0) / (g.stride * k) * Math.PI * 2, q = Math.PI / 2;
      const leg = p => [g.amp * Math.sin(p), -g.knee * Math.max(0, Math.cos(p))];
      const [hF1, hF2] = leg(ph), [fF1, fF2] = leg(ph + q), [hB1, hB2] = leg(ph + 2 * q), [fB1, fB2] = leg(ph + 3 * q);
      want = { fF1, fF2, fB1, fB2, hF1, hF2, hB1, hB2, front: 1.5 * Math.sin(2 * ph), rear: -1.5 * Math.sin(2 * ph + 0.5), head: 5 * Math.sin(2 * ph + 1) };
    } else {
      const t = st.t;
      want = { fF1: 2, fB1: -3, hF1: -2, hB1: 3, fF2: 0, fB2: 0, hF2: 0, hB2: 0, front: 0, rear: 0.6 * Math.sin(t * 0.9), head: 3 * Math.sin(t * 1.3) + 2 * Math.max(0, Math.sin(t * 0.35)) };
    }
    const s = a.moving ? 0.35 : 0.12;
    for (const j in want) h[j] = (h[j] === undefined ? want[j] : h[j] + (want[j] - h[j]) * s);
  }
})();
