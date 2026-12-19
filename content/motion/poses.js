// =============================================================
// 影人的姿势：一组关节角度，写法和《皮影格斗》人物文件里的 poses 一样（idle 是站姿，别的姿势没写到的关节照 idle）。
// 动作（走、喊话、汲水……怎么从一个姿势演到下一个）在同一个文件夹的 moves.js。
// 这个文件夹（content/motion/）粗版推上去以后归乙那边改；影人长什么样在 content/game/puppets.js，不在这里。
// -------------------------------------------------------------
// 关节角度（单位：度，按影人朝右来想）：0 = 胳膊腿自然下垂、身子和头竖直；数越大越往“前”转，负数往后。
//   下臂 armF2、小腿 legF2 的角度接着上一节算；脚 footF、footB 是脚底和地面的夹角。F = 前面那只，B = 后面那只。
//   prop = 手里那件东西（旂杆、矛、火把、桶）往前歪多少度（0 = 竖直），不是关节，Motion.step 拿去转景片。
// 三套身子各一组：man 穿胖袄的（守卒、老军、宣府军士、步兵、骑马的人），robe 长衣的（医者、教书先生），official 罗通。
// =============================================================
(function () {
  const M = window.Motion = window.Motion || { poses: {}, moves: {} };

  M.poses.man = {
    idle:    { body: 2, head: -2, armF1: 8, armF2: 10, armB1: -8, armB2: 8, legF1: 8, legF2: -4, legB1: -6, legB2: -4, prop: 0 },
    // 抬手喊话：手先抬（shout1），身子再跟上（shout）
    shout1:  { body: 2, head: 4, armF1: 76, armF2: 46, armB1: -12, armB2: 16 },
    shout:   { body: 6, head: 10, armF1: 122, armF2: 18, armB1: -22, armB2: 24 },
    // 答话：拱手（两只小臂抬到胸前，手碰在一起），身子略躬
    answer:  { body: 12, head: 6, armF1: 36, armF2: 70, armB1: 42, armB2: 64 },
    // 往后缩半步（答不上来，迟疑）
    shrink:  { body: -8, head: 4, armF1: 30, armF2: 60, armB1: 36, armB2: 60, legF1: 14, legF2: -10, legB1: -14, legB2: -8 },
    // 转身的一瞬：身子一收
    turn:    { body: 0, head: 0, armF1: 16, armF2: 30, armB1: 10, armB2: 30, legF1: 4, legB1: -4 },
    // 提桶：前手直直垂下拎着桶，身子往后仰一点（桶沉），后手往外撑着
    carry:   { body: -6, head: -2, armF1: 12, armF2: 6, armB1: -24, armB2: 18, prop: 0 },
    // 汲水：弯腰往井里够（draw1）→ 直起来往上拽（draw2）
    draw1:   { body: 30, head: 12, armF1: 34, armF2: 14, armB1: 44, armB2: 16, legF1: 26, legF2: -30, legB1: -14, legB2: -18, prop: 0 },
    draw2:   { body: 1, head: -6, armF1: 104, armF2: 38, armB1: 30, armB2: 52, legF1: 20, legF2: -18, legB1: -12, legB2: -12, prop: 0 },
    // 泼水：先把桶往后下方收（pour1）→ 一下往前上方泼出去（pour2）
    pour1:   { body: -10, head: -4, armF1: -44, armF2: 8, armB1: -32, armB2: 16, legF1: 24, legF2: -12, legB1: -18, legB2: -8, prop: -26 },
    pour2:   { body: 26, head: 16, armF1: 80, armF2: 14, armB1: 72, armB2: 18, legF1: 34, legF2: -26, legB1: -26, legB2: -4, prop: 135 },   // 手臂别举到脸前：往前下方泼，桶在垛口外翻透
    // 举龙旂：前手在胸前攥着旂杆，杆子竖直；后手在下面扶着
    banner:  { body: -2, armF1: 24, armF2: 74, armB1: 20, armB2: 52, prop: 0 },
    // 举驾牌：举得高一点
    placard: { body: -3, head: -4, armF1: 44, armF2: 86, armB1: -10, armB2: 20, prop: 4 },
    // 持矛：矛竖着，前手攥在胸口高
    spear:   { armF1: 18, armF2: 72, armB1: -10, armB2: 14, prop: 4 },
    // 持弓：前手往前推弓，后手拉弦到颊边
    bow:     { body: 5, head: 2, armF1: 62, armF2: 30, armB1: 34, armB2: 52, prop: 0 },
    // 端矛冲：矛放平往前，身子前倾
    charge:  { body: 14, head: -4, armF1: 50, armF2: 34, armB1: 66, armB2: 20, legF1: 22, legF2: -16, legB1: -20, legB2: -8, prop: 80 },
    // 爬墙：两手往上够
    climb:   { body: 6, head: -10, armF1: 160, armF2: 10, armB1: 150, armB2: 20, legF1: 40, legF2: -50, legB1: -10, legB2: -30, prop: 20 },
    // 举火把
    torch:   { armF1: 120, armF2: 28, prop: -6 },
    // 冰上站不住：前脚往前一滑，身子往后仰，两手乱抓（slip1）→ 蹲下来、矛往地上一撑（slip2）
    slip1:   { body: -22, head: -14, armF1: 148, armF2: 10, armB1: 168, armB2: -10, legF1: 52, legF2: -6, legB1: -26, legB2: -26, prop: 30 },
    slip2:   { body: -6, head: -4, armF1: 70, armF2: 20, armB1: 100, armB2: 20, legF1: 30, legF2: -42, legB1: -30, legB2: -30, prop: 14 },
    // 骑在马上：腿跨着（两条腿摆一样，后面那条正好藏在前面那条后头），两手拉着缰绳
    ride:    { body: 2, head: -2, armF1: 34, armF2: 54, armB1: 28, armB2: 56, legF1: 74, legF2: -80, legB1: 74, legB2: -80, footF: 4, footB: 4 },
  };

  M.poses.robe = {
    // 长衣的人站着：两手在身前，宽袖垂下来
    idle:    { body: 3, head: -1, armF1: 12, armF2: 40, armB1: -2, armB2: 36, legF1: 6, legF2: -3, legB1: -5, legB2: -3, prop: 0 },
    shout1:  { armF1: 50, armF2: 50 },
    shout:   { body: 4, head: -6, armF1: 64, armF2: 50, armB1: 10, armB2: 40 },
    bow:     { armF1: 52, armF2: 34, armB1: 30, armB2: 48 },
    answer:  { body: 14, head: 6, armF1: 34, armF2: 72, armB1: 40, armB2: 66 },
    shrink:  { body: -8, head: 6, armF1: 30, armF2: 66, armB1: 36, armB2: 62, legF1: 12, legF2: -8, legB1: -12, legB2: -6 },
    turn:    { armF1: 16, armF2: 44, armB1: 6, armB2: 40 },
  };

  M.poses.official = {
    // 罗通站着：身子微微前倾，两只大袖垂着
    idle:    { body: 3, head: -1, armF1: 14, armF2: 32, armB1: -4, armB2: 30, legF1: 6, legF2: -3, legB1: -5, legB2: -3, prop: 0 },
    // 说话：前手抬到胸前
    shout1:  { armF1: 40, armF2: 40 },
    shout:   { body: 2, head: -4, armF1: 48, armF2: 42, armB1: -6, armB2: 30 },
    answer:  { body: 12, head: 6, armF1: 34, armF2: 72, armB1: 40, armB2: 66 },
    turn:    { armF1: 18, armF2: 36, armB1: 0, armB2: 32 },
    // 亮相：先往前一迈（pose1）→ 前手往前伸、大袖垂下，后手背到身后，头抬起来，定住（pose2）
    pose1:   { body: 6, head: -6, armF1: 70, armF2: 20, armB1: -30, armB2: 40, legF1: 20, legF2: -10, legB1: -14, legB2: -6 },
    pose2:   { body: -2, head: -6, armF1: 98, armF2: 8, armB1: -38, armB2: 30, legF1: 22, legF2: -8, legB1: -16, legB2: -6 },
  };
})();
