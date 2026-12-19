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
  // stride = 一个整步（两只脚各迈一步）走多远：照腿长和摆幅算的，改了 amp 这个也要跟着改（4 × 106 × sin(amp)），脚才不打滑
  const gait = (amp, knee, arm, lean) => ({ amp, knee, arm, lean, stride: 4 * 106 * Math.sin(amp * Math.PI / 180) });  // 106 = thigh 54 + shin 52（puppets.js 的 SIZE）
  M.moves.walk     = gait(22, 30, 12, 2);     // 守卒、老军、军士、步兵
  M.moves.run      = gait(32, 55, 26, 10);    // 跑（走得快时自动换成跑）
  M.moves.carry    = gait(15, 20, 0, -3);     // 提桶走：步子小而沉
  M.moves.spear    = gait(20, 28, 3, 4);      // 持矛走
  M.moves.charge   = gait(32, 50, 0, 14);     // 端矛冲：身子前倾
  M.moves.robe     = gait(16, 20, 6, 3);      // 长衣的人：步子小
  M.moves.official = gait(13, 16, 4, 2);      // 罗通：慢、稳，步子不大
  // 来人三个人的走路要有分别（甲方动作清单第二批）：同速 175 下靠步幅/摆臂分人，快慢一致、脚不打滑
  M.moves.yizhe      = gait(18, 24, 7, 4);     // 医者：步子稳，身子略前倾（急着给人看病）
  M.moves.xiansheng  = gait(12, 15, 5, 0);     // 教书先生：小步迟疑，不前倾
  M.moves.junshi     = gait(25, 34, 15, 5);    // 宣府军士：当兵的大步，胳膊摆得开
  M.moves.runSpeed = 440;                     // 每秒走多少像素以上算跑（玩家走路 330 不算跑；原来 280 会让正常走路摆成跑步的大步）

  // 拿着东西时那只手不跟着摆（摆幅乘这个数）
  const ARM = { idle: 1, carry: 0.1, banner: 0.1, placard: 0.1, spear: 0.25, charge: 0, torch: 0.15, ride: 0, bow: 0.15 };
  // 拿着哪样景片，平时摆哪个姿势（景片由 content/game/puppets.js 告诉影人：actor._carry）
  const HOLD = { tong: 'carry', longqi: 'banner', jiapai: 'placard', changmao: 'spear', huoba: 'torch', gong: 'bow' };

  // ---- 一段段的动作 ----
  M.moves.shout  = { segs: [{ t: 0.18, pose: 'shout1', speed: 0.3 }, { t: 2.2, pose: 'shout', speed: 0.16 }, { t: 0.6, pose: 'base', speed: 0.1 }] };   // 手先抬，身子跟上喊完；停 2.2 秒等玩家看对话卡，再落稳
  M.moves.answer = { segs: [{ t: 0.3, pose: 'answer', speed: 0.18 }, { t: 1.4, pose: 'answer', speed: 0.2 }, { t: 0.6, pose: 'base', speed: 0.1 }] };
  M.moves.shrink = { segs: [{ t: 0.25, pose: 'shrink', speed: 0.22 }, { t: 1.2, pose: 'shrink', speed: 0.12 }, { t: 0.6, pose: 'base', speed: 0.08 }] };  // 迟疑，往后缩半步
  M.moves.turn   = { segs: [{ t: 0.12, pose: 'turn', speed: 0.4 }, { t: 0.3, pose: 'base', speed: 0.2 }] };
  M.moves.draw   = { loop: true, segs: [{ t: 0.45, pose: 'draw1', speed: 0.14 }, { t: 0.6, pose: 'draw2', speed: 0.07 }] };   // 汲水：慢慢拽上来，看得出桶沉
  M.moves.pour   = { segs: [{ t: 0.18, pose: 'pour1', speed: 0.22 }, { t: 0.2, pose: 'pour2', speed: 0.5 }, { t: 0.45, pose: 'pour2', speed: 0.2 }, { t: 0.5, pose: 'base', speed: 0.1 }] };   // 先往后收，再一下泼出去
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

  // ---- 关节的连接感（照真皮影）：每块皮片是钉在上一个关节上的，被签子甩着走，
  // 近端（身子、上臂、大腿）先到，远端（小臂、小腿、手、脚、头）滞后半拍、冲过头再回摆——
  // 那一点回摆就是钉子眼的松动。原来 Puppet.to 是所有关节同速指数靠近，像平滑动画、不像皮片。
  // 做法：每个关节一个弹簧， stiffness 由这段动作的 speed 折算（speed 越大整段越利索），
  // 系数 [快慢倍率, 阻尼]：近端 >1 不回摆，远端 <1 欠阻尼回摆。走路时 speed=0.5，弹簧很硬，脚不拖后腿。
  const SPRING = {
    body: [1.25, 0.95], head: [0.72, 0.55],
    armF1: [1.2, 0.9], armB1: [1.2, 0.9], armF2: [0.78, 0.44], armB2: [0.78, 0.44], handF: [0.65, 0.38], handB: [0.65, 0.38],
    legF1: [1.2, 0.9], legB1: [1.2, 0.9], legF2: [0.8, 0.46], legB2: [0.8, 0.46], footF: [0.65, 0.5], footB: [0.65, 0.5],
    weapon: [0.7, 0.5],
  };
  function applyPose(P, pose, speed, add, dt, st) {
    const base = Puppet.pose(P.def, pose);
    const s = Math.max(0.03, Math.min(0.9, speed || 0.2));
    const om0 = Math.max(5, Math.min(36, -60 * Math.log(1 - s)));   // speed（每帧靠近几成）→ 角速度
    const d = Math.max(0, Math.min(dt || 0, 1 / 30));
    st.j = st.j || {};
    for (const j in base) {
      if (j === 'prop') continue;
      const want = base[j] + ((add && add[j]) || 0);
      let J = st.j[j];
      if (!J || Math.abs((P.cur[j] || 0) - J.x) > 3) J = st.j[j] = { x: P.cur[j] !== undefined ? P.cur[j] : want, v: 0 };   // 别人 snap 过（新建等）：跟着现状起步
      const pr = SPRING[j] || [1, 0.8];
      const om = Math.max(4, Math.min(40, om0 * pr[0]));
      J.v += (om * om * (want - J.x) - 2 * pr[1] * om * J.v) * d;
      J.x += J.v * d;
      P.target[j] = J.x;
    }
    P.speed = 1;   // 弹簧已经算好了每个关节这一帧在哪，Puppet.update 直接落到那儿
  }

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
      let g = (act === 'carry' || base === 'carry') ? M.moves.carry : act === 'charge' ? M.moves.charge : (base === 'spear' ? M.moves.spear : (
        d.name === 'junshi' ? M.moves.junshi : d.name === 'yizhe' ? M.moves.yizhe : d.name === 'xiansheng' ? M.moves.xiansheng
        : fam === 'robe' ? M.moves.robe : fam === 'official' ? M.moves.official : M.moves.walk));
      if (fam === 'man' && act !== 'carry' && base !== 'spear' && st.speed > M.moves.runSpeed) g = M.moves.run;
      const ph = (a.step || 0) / (g.stride * k) * Math.PI * 2, s = Math.sin(ph), c = Math.cos(ph);
      const arm = g.arm * (ARM[base] === undefined ? 1 : ARM[base]);
      add = {
        legF1: g.amp * s, legB1: -g.amp * s,
        legF2: -g.knee * Math.max(0, c), legB2: -g.knee * Math.max(0, -c),
        footF: 4 * s, footB: -4 * s,
        armF1: -arm * s, armB1: arm * s, body: g.lean,
      };
      if (!seg) { pose = base; speed = 0.5; }
      st.ph = ph;
    } else if (climbing && fam === 'man' && has(poses, 'climb')) {
      const s = Math.sin(st.t * 7);
      pose = 'climb'; speed = 0.25; add = { armF1: 12 * s, armB1: -12 * s, legF1: 10 * s, legB1: -10 * s };
    } else if (!seg) {
      // 站：不是死的，有很轻的晃动（照《皮影格斗》的 idle）
      const wf = fam === 'official' ? 0.35 : fam === 'robe' ? 0.65 : 1;   // 罗通站得稳，长衣的人晃得少些
      const s = Math.sin(st.t * 2.4);
      add = { body: 1.5 * wf * s, armF1: 1.9 * wf * Math.sin(st.t * 2.4 + 0.8), head: 1.0 * wf * Math.sin(st.t * 2.4 + 1.6), legF1: 0.7 * wf * Math.sin(st.t * 1.2) };
      speed = 0.15;
    }
    // 转身：face() 是瞬翻面的，站着翻向时给个 0.38 秒的小转身（身子一收、膝盖弯一下、胳膊摆过去）
    if (st.face === undefined) st.face = a.facing;
    if (a.facing !== st.face) { st.face = a.facing; st.turnT = 0; }
    if (st.turnT !== undefined && st.turnT < 0.38 && !seg && !a.moving && fam !== 'rider') {
      const e = Math.sin(Math.PI * st.turnT / 0.38);
      add = Object.assign(add || {}, { legF1: 10 * e, legB1: 6 * e, legF2: -18 * e, legB2: -14 * e, body: 4 * e, head: 5 * e, armF1: 14 * e, armB1: -12 * e });
    }
    if (st.turnT !== undefined) st.turnT += dt;
    // 提桶走：桶跟着步子前后晃，略滞后半拍
    if (base === 'carry' && a.moving) st.bucketSwing = 4.5 * Math.sin((st.ph || 0) - 0.6);
    else st.bucketSwing = (st.bucketSwing || 0) * 0.9;
    // 汲水往上拽那一段：胳膊和身子有一下没一下的小颤（桶沉）
    if (act === 'draw' && seg && seg.pose === 'draw2') {
      add = Object.assign(add || {}, { armF1: 1.3 * Math.sin(st.t * 11), body: 0.8 * Math.sin(st.t * 11 + 1) });
    }
    // 罗通亮相：袖子最后落稳（到“定”之后小幅衰减摆动）
    if (act === 'pose' && seg) {
      const dec = Math.exp(-Math.max(0, T - 0.3) * 2.6);
      add = Object.assign(add || {}, { armF1: 3.2 * Math.sin(T * 9) * dec, armF2: 2.2 * Math.sin(T * 9 + 0.7) * dec, body: 0.8 * Math.sin(T * 7) * dec });
    }
    if (fam === 'rider') {                                         // 骑在马上：跟着马一颠一颠
      const h = st.horseSpeed || 0;
      add = Object.assign(add || {}, { body: (add && add.body || 0) + (h > 1 ? 1.2 * Math.sin((a.step || 0) / (300 * k) * Math.PI * 4) : 0) });
      // 拨马回头的那 0.9 秒：人先拽缰往回带（头跟着缰绳的方向走、身子一拧），马在下面小步挪
      if (st.hTurn !== undefined && st.hTurn < 0.9) {
        const e = Math.sin(Math.PI * st.hTurn / 0.9);
        add = Object.assign(add || {}, { body: (add.body || 0) + 3 * e, head: -5 * e, armF1: (add.armF1 || 0) + 8 * e, armB1: (add.armB1 || 0) - 6 * e });
      }
    }
    applyPose(P, pose, speed, add, dt, st);
    // 签子（牵着影人的杆）：两根在手上、从下方伸上去（身上那根甲方定了不画，config.js 的 bodyRod）。
    // 手在动时签子显出来跟着手走，不动手时淡下去半分——杆子全程都在，只按动静分深浅。
    const rodWant = (a.moving || seg) ? 1 : 0.55;
    st.rod = st.rod === undefined ? rodWant : st.rod + (rodWant - st.rod) * Math.min(1, dt * 6);
    a.rodShow = st.rod;
    // 手里的东西歪多少：照姿势里的 prop，慢慢靠过去
    const want = ((Puppet.pose(d, pose).prop) || 0) + (st.bucketSwing || 0);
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
    // 拨马回头：朝向一翻面，给 0.9 秒原地小步挪着转（整匹马真掉头要改 puppets.js 的画法，归甲方；动作这边先垫步态）
    if (st.hFace === undefined) st.hFace = a.facing;
    if (a.facing !== st.hFace) { st.hFace = a.facing; st.hTurn = 0; }
    const turning = st.hTurn !== undefined && st.hTurn < 0.9;
    if (st.hTurn !== undefined) st.hTurn += dt;
    let want;
    if (turning) {
      const e = Math.sin(Math.PI * st.hTurn / 0.9), ph = st.t * 8, q = Math.PI / 2;
      const leg = p => [10 * e * Math.sin(p), -26 * e * Math.max(0, Math.cos(p))];
      const [hF1, hF2] = leg(ph), [fF1, fF2] = leg(ph + q), [hB1, hB2] = leg(ph + 2 * q), [fB1, fB2] = leg(ph + 3 * q);
      want = { fF1, fF2, fB1, fB2, hF1, hF2, hB1, hB2, front: 3 * e * Math.sin(ph), rear: -3 * e * Math.sin(ph + 0.6), head: 10 * e - 3 };
    } else if (a.moving || v > 5) {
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
