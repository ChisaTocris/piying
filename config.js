// =============================================================
// 《居庸七日》皮影版：共用的数值和按键。要调手感、调签子，先改这里。
// 画面按 1920×1080 算（逻辑像素）；时间单位是秒。
// 一把尺：影人站直的高 H = 300（Stage.H）；城墙从地面到城头 = 1.8H（甲定的）。
// =============================================================
const CONFIG = {
  width: 1920,
  height: 1080,
  fps: 60,                 // 逻辑每秒更新 60 次（固定步长），和画图分开
  maxCanvasWidth: 1920,    // 画布里面最多画多宽：屏幕再大也不多画，省显卡（《皮影格斗》在甲电脑上掉到过每秒 11 帧）

  // ---- 皮影的样子（engine/puppet.js 读这几个）----
  // rods：手臂上的两根签子画不画。bodyRod：身上中间那根画不画——不画（甲 12-04、12-19 都说过：观众看不到它）。
  // 签子全程都在（这里不是格斗，不用“打起来隐去”）；rodStart = 签子多深（1 = 《皮影格斗》选人画面的深浅），
  // 甲 12-19 要“稍微淡化”，所以比《皮影格斗》的 1.3 淡。签子本身细，越往下越淡（drawRods）。
  // rodDrop：签子从脚底往下再画多长（乘 H），画到那儿就淡没了。
  // knots 关节线结；rivets 关节铜钉；flutter 袖口冠带飘；sprites 部件先存成小图（快）
  puppet: { rods: true, bodyRod: false, knots: false, rivets: true, flutter: false, sprites: true, rodStart: 0.75, rodDrop: 0.55 },

  // ---- 守卒（玩家）走多快（像素/秒）----
  walkSpeed: 330,

  // ---- 按键（键盘上的键位名）。A D 左右走，W S 上下（选项），F 交互，Tab 看盘问条，Esc 暂停 ----
  keys: {
    left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
    act: ['KeyF'], look: ['Tab'], ok: ['Enter', 'NumpadEnter', 'Space'],
    '1': ['Digit1', 'Numpad1'], '2': ['Digit2', 'Numpad2'], '3': ['Digit3', 'Numpad3'],
    pause: ['Escape'],
  },
};
