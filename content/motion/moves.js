// =============================================================
// 影人的动作：走、跑、马走，和一段段的动作（喊话、答话、汲水、泼水、冰上滑退、罗通亮相、转身）。
// 姿势本身（每个关节摆多少度）在 poses.js；这里只管“怎么从一个姿势演到下一个、演多久”。
// 归乙那边改顺；content/game/puppets.js 只按名字来调，不用改它。
// -------------------------------------------------------------
// 一段动作：
//   keys  = [[第几秒, '姿势名'], ...]，两个姿势之间慢-快-慢地过渡。'base' = 影人平时摆的那个姿势（a.hold 定的）。
//   loop  = true：演完从头再来（汲水是按住 F 一直拽）；不写就演一遍，完了回到平时的姿势。
//   at    = { 名字: 第几秒 }：到点通知做这段戏的人（a.act(名字, { on: { release() {} } })），比如泼水“水出手”那一下。
//   move  = [[第几秒, 往前挪多远], ...]：这段动作自己带着影人挪（负数 = 往后退），单位同影人（影人约 300 高）。
//   prop  = [[第几秒, 度数], ...]：手里那件东西歪多少（不写就照姿势里的 prop）。
//   shake = [从第几秒, 到第几秒]：这段时间里轻轻一颤（亮相“定”之前那一下）。
// 走（walk 这几个）：stride = 一个整步（两只脚各迈一步）走多远；speed = 每秒走多远；legs(ph, k) 给出这一刻腿、胳膊、身子的角度。
// =============================================================
(function () {
  const M = window.Motion = window.Motion || { poses: {}, moves: {} };
  const S = Math.sin, C = Math.cos, P = Math.max;

  // 走路的一步：ph 是走到一个整步的哪儿（弧度）。amp 腿摆多大、knee 抬脚时膝盖弯多少、arm 胳膊摆多大、lean 身子前倾
  function gait(amp, knee, arm, lean) {
    return function (ph) {
      const f = ph, b = ph + Math.PI;
      const leg = p => [4 + amp * S(p), -4 - knee * P(0, C(p))];
      const [tF, kF] = leg(f), [tB, kB] = leg(b);
      return {
        body: lean, legF1: tF, legF2: kF, legB1: tB, legB2: kB,
        footF: P(-4, 6 * S(f)), footB: P(-4, 6 * S(b)),
        armF1: -arm * S(f), armB1: arm * S(f),      // 胳膊和同一侧的腿反着摆（加在平时的姿势上）
      };
    };
  }

  M.moves.walk   = { stride: 230, speed: 190, legs: gait(22, 34, 14, 3) };      // 守卒、老军、军士、步兵
  M.moves.run    = { stride: 330, speed: 380, legs: gait(36, 62, 30, 12) };     // 跑：提桶跑、跑去报罗通
  M.moves.robeWalk = { stride: 200, speed: 150, legs: gait(18, 24, 8, 4) };     // 长衣的人：步子小
  M.moves.officialWalk = { stride: 210, speed: 125, legs: gait(17, 20, 5, 2) };  // 罗通：方步，慢，袖子轻轻晃
  // 拿着东西走时胳膊不摆（只摆这么一点）
  M.moves.armsFixed = { carry: 0.15, banner: 0.1, placard: 0.1, spear: 0.2, charge: 0.1, torch: 0.15, ride: 0 };

  // 马走：四条腿一条接一条（后近、前近、后远、前远各差四分之一步）；body 前身、rear 后身、head 马头（正数低头）
  M.moves.horseWalk = {
    stride: 300, speed: 170,
    legs(ph) {
      const q = Math.PI / 2;
      const leg = p => [16 * S(p), -34 * P(0, C(p))];
      const [hF1, hF2] = leg(ph), [fF1, fF2] = leg(ph + q), [hB1, hB2] = leg(ph + 2 * q), [fB1, fB2] = leg(ph + 3 * q);
      return { fF1, fF2, fB1, fB2, hF1, hF2, hB1, hB2, front: 1.5 * S(2 * ph), rear: -1.5 * S(2 * ph + 0.5), head: 5 * S(2 * ph + 1) };
    },
  };
  // 马站着（立马不动）：t 秒。头轻轻点、腿基本不动
  M.moves.horseStand = {
    legs(t) { return { fF1: 2, fB1: -3, hF1: -2, hB1: 3, fF2: 0, fB2: 0, hF2: 0, hB2: 0, front: 0, rear: 0, head: 3 * S(t * 1.3) }; },
  };

  // ---- 一段段的动作 ----
  M.moves.shout  = { keys: [[0, 'base'], [0.22, 'shout'], [1.4, 'shout'], [1.7, 'base']] };            // 抬手喊话（“来者何人？”）
  M.moves.answer = { keys: [[0, 'base'], [0.25, 'answer'], [1.5, 'answer'], [1.8, 'base']] };          // 答话、回禀：拱手
  M.moves.draw   = { loop: true, keys: [[0, 'draw1'], [0.35, 'draw2'], [0.7, 'draw1']] };            // 汲水：按住一直拽
  M.moves.splash = {                                                                                  // 泼水
    keys: [[0, 'base'], [0.28, 'splash1'], [0.46, 'splash2'], [0.95, 'splash2'], [1.3, 'base']],
    prop: [[0, 0], [0.28, -26], [0.46, 100], [0.95, 112], [1.3, 0]],
    at: { release: 0.44 },
  };
  M.moves.slip = {                                                                                    // 冰上站不住，往后退
    keys: [[0, 'base'], [0.18, 'slip1'], [0.55, 'slip2'], [0.9, 'slip1'], [1.3, 'slip2'], [1.7, 'base']],
    move: [[0, 0], [0.18, 12], [0.6, -60], [1.3, -150], [1.7, -170]],
  };
  M.moves.liangxiang = {                                                                              // 罗通亮相：定住 2.5 秒
    keys: [[0, 'base'], [0.35, 'liang1'], [0.65, 'liang2'], [3.15, 'liang2'], [3.55, 'base']],
    move: [[0, 0], [0.35, 26], [0.65, 34]],
    shake: [0.62, 0.95],
    at: { pose: 0.65, done: 3.15 },
  };
  M.moves.turn = { dur: 0.32 };     // 转身：皮影是把影人翻个面，翻到一半时影子最窄
})();
