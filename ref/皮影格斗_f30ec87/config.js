// =============================================================
// 共用的数值和按键：要调手感，先改这里。
// 每个人物自己的数值（血量、速度、伤害、冷却、出手快慢）写在
// content/characters/ 里那个人物文件的最上面（这样加人物只用加一个文件）。
// 时间单位都是“秒”，距离单位都是“像素”（画面按 1280×720 来算）。
// =============================================================
const CONFIG = {
  width: 1280,
  height: 720,
  fps: 60,                 // 逻辑每秒更新 60 次（固定步长），和画图分开

  // ---- 幕布（场地）----
  stage: {
    left: 95,              // 人物最左能站到哪（再往外就出幕布了）
    right: 1185,           // 人物最右能站到哪
    ground: 600,           // 人物脚底的高度
  },

  // ---- 对战时人物多大 ----
  // 1 = 最早那一版的大小；现在是它的三分之二（缩小了三分之一）。
  // 判定框、出招往前迈的距离、被打退的距离都按这个比例跟着缩；走、冲刺、跳的速度不变。
  // 只管对战时的人物，首页、选人画面、大招动画里的人物不受它影响。
  fighterScale: 2 / 3,

  // ---- 皮影的样子 ----
  // rods：签子，举着影人的细杆（身上一根，两只手各一根）。不想要就改成 false
  // bodyRod：身上那一根画不画。现在不画（false）。用户 2026-12-04 说的：按台下观众看到的样子来，
  //   控制身体的那一根观众看不到，控制手的那两根看得到。所以只画两只手上的
  // knots：关节上的线结（真的皮影各块是用线缀起来的）。不想要就改成 false
  // sprites：每块部件先画好存成一张小图，每帧只摆图（快）。改成 false 就每帧现画（慢，只在查画法问题时用）
  // 签子什么时候看得见：平时（开场动画、选人、每局开打前、分出胜负后）看得见；打起来慢慢隐去，不挡着看。
  //   rodStart：开场动画、每局开打前、分出胜负后，签子有多深（1 = 选人画面里的深浅，数越大越深）
  //   rodFight：打的时候留多少（0 = 完全隐去；不能比 rodStart 大）
  //   rodHold：开打后先留几秒；rodOut：再用几秒隐去；rodIn：分出胜负后用几秒显出来
  // 签子本身画得细、淡，越往下越淡；哪一根动得快，哪一根就自动淡掉，停稳了再显出来（画法在 engine/puppet.js 的 drawRods）
  puppet: { rods: true, bodyRod: false, knots: false, rivets: true, flutter: true, sprites: true, rodStart: 1.3, rodFight: 0, rodHold: 0.6, rodOut: 1.4, rodIn: 0.5 },

  // ---- 画面 ----
  // 画布里面最多画多宽（像素）。屏幕很大、系统缩放比例很高时，画得再细显卡就跟不上了；显示出来的大小不受影响
  maxCanvasWidth: 1920,

  // ---- 动作 ----
  gravity: 2600,           // 重力（越大落得越快）
  jumpSpeed: 960,          // 起跳速度（越大跳得越高）
  airControl: 0.6,         // 空中还能左右调整多少（0 = 不能，1 = 和地上一样）
  inputBuffer: 0.1,        // 预输入：按早了 0.1 秒以内也算
  dashTime: 0.2,           // 冲刺持续多久（冲刺时打不中）
  dashCooldown: 1.0,       // 冲刺冷却
  dashSpeed: 950,          // 冲刺速度（像素/秒）

  // ---- 打斗 ----
  roundTime: 60,           // 一局 60 秒，到时血多的赢
  guardRatio: 0.2,         // 防御时只受 20% 的伤害，而且不后退
  hitStop: 0.08,           // 打中时双方停顿
  blockStop: 0.05,         // 防住时双方停顿
  blockStun: 0.16,         // 防住后多久不能动
  flashTime: 0.12,         // 挨打闪白多久
  shake: 7,                // 打中时画面震动多大（像素）
  friction: 0.86,          // 被打后退时，速度每帧剩下多少（越小停得越快）

  // ---- 气（攒满了才能放大招）----
  qiMax: 100,              // 气的上限
  qiOnHit: 8,              // 打中对方加的气
  qiOnHurt: 5,             // 挨打加的气
  qiBlockedRatio: 0.5,     // 被防住的那一下，双方涨的气打对折

  // ---- 电脑对手的难度（目标：新手三局里能赢一局）----
  ai: {
    thinkMin: 0.18,        // 多久想一次下一步（秒）：越大反应越慢
    thinkMax: 0.32,
    guardChance: 0.35,     // 看到对手出招时，去防御的机会（0~1）
    attackChance: 0.6,     // 够得着时进攻的机会
    comboChance: 0.55,     // 进攻时打满三连的机会
    skillChance: 0.25,     // 放技能的机会
    ultChance: 0.5,        // 气满了放大招的机会
    dashChance: 0.12,      // 冲刺的机会
    jumpChance: 0.04,      // 跳的机会
    mistakeChance: 0.15,   // 发呆、乱走的机会
  },

  // ---- 单人对战的三档难度 ----
  // 每一档只写和上面 ai 那组数不一样的地方。用自带的“新手模拟”量过（各 1000 局，新手的胜率）：
  // 简单约八成，困难约三成，险恶不到一成。数字记在《进度.md》里。
  levels: {
    easy:   { thinkMin: 0.22, thinkMax: 0.39, guardChance: 0.29, attackChance: 0.55, comboChance: 0.48, skillChance: 0.22, ultChance: 0.44, mistakeChance: 0.2 },
    hard:   { thinkMin: 0.16, thinkMax: 0.29, guardChance: 0.43, attackChance: 0.65, comboChance: 0.63, skillChance: 0.28, ultChance: 0.6, dashChance: 0.14, mistakeChance: 0.11 },
    deadly: { thinkMin: 0.12, thinkMax: 0.22, guardChance: 0.6, attackChance: 0.75, comboChance: 0.8, skillChance: 0.35, ultChance: 0.8, dashChance: 0.15, mistakeChance: 0.05 },
  },

  // ---- 按键（写的是键盘上的键位名）----
  keys: {
    p1: {
      left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], guard: ['KeyS'],
      attack: ['KeyJ'], skill: ['KeyK'], ult: ['KeyL'], dash: ['Space'],
    },
    p2: {
      left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], guard: ['ArrowDown'],
      // 小键盘 1 2 3 0；没有小键盘时用 , . / 和右 Shift
      attack: ['Numpad1', 'Comma'], skill: ['Numpad2', 'Period'], ult: ['Numpad3', 'Slash'], dash: ['Numpad0', 'ShiftRight'],
    },
    // 菜单：方向键或 A D 选择，回车或 J 确认，Esc 返回
    menu: {
      p1: { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], ok: ['KeyJ'] },
      p2: { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], ok: ['Enter', 'NumpadEnter', 'Numpad1', 'Comma'] },
      back: ['Escape'],
    },
  },
};
