// =============================================================
// 影人的姿势（一组关节角度）。动作怎么一段段演，在同一个文件夹的 moves.js。
// 这个文件夹（content/motion/）粗版推上去以后归乙那边改；影人长什么样在 content/game/puppets.js，不在这里。
// -------------------------------------------------------------
// 关节角度的规矩照《皮影格斗》engine/puppet.js（单位：度，按影人朝右来想）：
//   0 = 胳膊腿自然下垂、身子和头竖直；数越大越往“前”转（往影人面朝的方向抬），负数往后。
//   下一节（armF2 下臂、legF2 小腿）的角度是接着上一节算的；脚（footF、footB）是脚底和地面的夹角。
//   F = 前面那只（离观众近），B = 后面那只（画暗一点）。身子 body、头 head。
//   prop = 手里那件东西（旂杆、矛、火把、桶）往前歪多少度（0 = 竖直）。
// 三套身子各一组：man 穿胖袄的（守卒、老军、宣府军士、步兵、骑马的人），robe 长衣的（医者、教书先生），official 罗通。
// 没写到的关节照 stand。改了数刷新页面就能看到。
// =============================================================
(function () {
  const M = window.Motion = window.Motion || { poses: {}, moves: {} };

  M.poses.man = {
    stand:   { body: 2, head: -2, armF1: 8, armF2: 10, armB1: -8, armB2: 8, legF1: 8, legF2: -4, legB1: -6, legB2: -4, prop: 0 },
    // 抬手喊话：前手往前上方举起，头微仰
    shout:   { body: -3, head: -8, armF1: 138, armF2: 26, armB1: -16, armB2: 14 },
    // 答话：拱手（两只小臂抬到胸前，手碰在一起），身子略躬
    answer:  { body: 12, head: 6, armF1: 36, armF2: 70, armB1: 42, armB2: 64 },
    // 提桶：前手直直垂下拎着桶，身子往后仰一点（桶沉），后手往外撑着
    carry:   { body: -4, head: -2, armF1: 4, armF2: 0, armB1: -18, armB2: 14, prop: 0 },
    // 汲水：弯腰往井里够 → 直起来往上拽
    draw1:   { body: 30, head: 12, armF1: 34, armF2: 14, armB1: 44, armB2: 16, legF1: 26, legF2: -30, legB1: -14, legB2: -18, prop: 0 },
    draw2:   { body: 12, head: 0, armF1: 104, armF2: 40, armB1: 18, armB2: 60, legF1: 20, legF2: -18, legB1: -12, legB2: -12, prop: 0 },
    // 泼水：先把桶往后下方悠 → 往前上方甩出去
    splash1: { body: -10, head: -4, armF1: -44, armF2: 8, armB1: -32, armB2: 16, legF1: 24, legF2: -12, legB1: -18, legB2: -8, prop: -26 },
    splash2: { body: 18, head: 6, armF1: 116, armF2: 6, armB1: 102, armB2: 12, legF1: 34, legF2: -26, legB1: -26, legB2: -4, prop: 104 },
    // 举龙旂：前手在胸前攥着旂杆，杆子竖直；后手在下面扶着
    banner:  { body: -2, armF1: 24, armF2: 74, armB1: 20, armB2: 52, prop: 0 },
    // 举驾牌：举得高一点
    placard: { body: -3, head: -4, armF1: 44, armF2: 86, armB1: -10, armB2: 20, prop: 4 },
    // 持矛：矛竖着，前手攥在胸口高
    spear:   { armF1: 18, armF2: 72, armB1: -10, armB2: 14, prop: 4 },
    // 端矛冲：矛放平往前，两只手都在前面
    charge:  { body: 12, head: -4, armF1: 50, armF2: 34, armB1: 66, armB2: 20, legF1: 22, legF2: -16, legB1: -20, legB2: -8, prop: 80 },
    // 举火把
    torch:   { armF1: 120, armF2: 28, prop: -6 },
    // 冰上站不住：前脚往前一滑，身子往后仰，两手乱抓 → 蹲下来往后退
    slip1:   { body: -22, head: -14, armF1: 148, armF2: 10, armB1: 168, armB2: -10, legF1: 52, legF2: -6, legB1: -26, legB2: -26, prop: 30 },
    slip2:   { body: -6, head: -4, armF1: 80, armF2: 30, armB1: 100, armB2: 20, legF1: 30, legF2: -42, legB1: -30, legB2: -30, prop: 20 },
    // 骑在马上：腿跨着（两条腿摆一样，后面那条正好藏在前面那条后头），两手拉着缰绳
    ride:    { body: 2, head: -2, armF1: 34, armF2: 54, armB1: 28, armB2: 56, legF1: 74, legF2: -80, legB1: 74, legB2: -80, footF: 4, footB: 4 },
  };
  M.poses.man.idle = M.poses.man.stand;      // 引擎（puppet.js）认 idle 这个名字

  M.poses.robe = {
    // 长衣的人站着：两手在身前，宽袖垂下来
    stand:   { body: 3, head: -1, armF1: 12, armF2: 40, armB1: -2, armB2: 36, legF1: 6, legF2: -3, legB1: -5, legB2: -3, prop: 0 },
    shout:   { body: 4, head: -6, armF1: 64, armF2: 50, armB1: 10, armB2: 40 },
    answer:  { body: 14, head: 6, armF1: 34, armF2: 72, armB1: 40, armB2: 66 },
  };
  M.poses.robe.idle = M.poses.robe.stand;

  M.poses.official = {
    // 罗通站着：身子微微前倾，两只大袖垂着
    stand:   { body: 3, head: -1, armF1: 14, armF2: 32, armB1: -4, armB2: 30, legF1: 6, legF2: -3, legB1: -5, legB2: -3, prop: 0 },
    // 说话：前手抬到胸前
    shout:   { body: 2, head: -4, armF1: 48, armF2: 42, armB1: -6, armB2: 30 },
    answer:  { body: 12, head: 6, armF1: 34, armF2: 72, armB1: 40, armB2: 66 },
    // 亮相：先往前一迈 → 前手往前伸直、大袖垂下，后手背到身后，头抬起来，定住
    liang1:  { body: 6, head: -6, armF1: 70, armF2: 20, armB1: -30, armB2: 40, legF1: 20, legF2: -10, legB1: -14, legB2: -6 },
    liang2:  { body: -2, head: -10, armF1: 106, armF2: -6, armB1: -38, armB2: 30, legF1: 22, legF2: -8, legB1: -16, legB2: -6 },
  };
  M.poses.official.idle = M.poses.official.stand;
})();
