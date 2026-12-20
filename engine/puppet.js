// =============================================================
// 皮影人：所有人物共用的骨架和画法。
// 从《皮影格斗》engine/puppet.js 复制后调整。三根签子到戏台下沿，深浅由 config.js 控制。
// 胯上（legF1、legB1）不画铜钉，避免长袍胯部看起来有两颗扣子。
// 影人怎么上台、走、换动作，见 content/game/stage.js 的 Actor 和《接口.md》第 4 节。
// -------------------------------------------------------------
// 一个人物由十来块平面部件拼成：头、身、上臂、下臂、手、大腿、小腿、脚、武器。
// 部件之间用关节连接。一个“姿势”是一组关节角度；动作 = 在几个姿势之间过渡。
//
// 关节角度（单位：度，按人物朝右来想）：
//   0 = 胳膊腿自然下垂、身子和头竖直；
//   数值越大越往“前”转（往人物面朝的方向抬），负数往后。
//   脚（footB、footF）按“脚底和地面的夹角”算，0 = 脚放平。
//
// 部件图片：assets/parts/人物名/部件名.png 存在就用图片，不存在就用人物文件里的代码画。
//   前后两只胳膊、两条腿用同一张图，后面的那只自动画暗一点。
//   图片会被拉伸到该部件的 box 框里（框的位置写在人物文件里，见 assets/parts/说明.md）。
//
// 画得快不快（2026-12-03 改的，原因：集成显卡的电脑上对战只有每秒十来帧）：
//   1. 每块部件第一次用到时画一遍，存成一张小图（下面叫“部件图”）；以后每一帧只是把这些小图按关节摆好。
//      不这样的话，每一帧都要把每块部件上的每一道花纹重新画一遍。
//   2. 影人身后那层虚的影子，不用画布的“模糊滤镜”（集成显卡上非常慢），
//      改成把影人画成很小的一张再放大贴回去——放大了自然就是虚的。
//   3. 姿势没变就不重拼（比如冲刺时同一个姿势要贴三遍）。
//   想回到“每帧现画”查问题：config.js 里 puppet.sprites 改成 false。
// =============================================================

// 关节表：用哪块部件、挂在哪个关节上、挂在父部件的哪一点（s = 人物文件里的 size）
// up = 这块部件从关节往上长（身、头）；其他的都往下长。back = 后面那一侧（画暗一点）。
const JOINTS = {
  body:  { part: '身',   parent: null,    up: true, at: s => [0, 0] },
  head:  { part: '头',   parent: 'body',  up: true, at: s => [s.neck[0], -s.bodyLen + s.neck[1]] },
  armB1: { part: '上臂', parent: 'body',  back: true, at: s => [s.shoulder[0] - 7, -s.shoulder[1] + 2] },
  armB2: { part: '下臂', parent: 'armB1', back: true, at: s => [0, s.upperArm] },
  handB: { part: '手',   parent: 'armB2', back: true, at: s => [0, s.lowerArm] },
  legB1: { part: '大腿', parent: null,    back: true, at: s => [-s.hipGap, 0] },
  legB2: { part: '小腿', parent: 'legB1', back: true, at: s => [0, s.thigh] },
  footB: { part: '脚',   parent: 'legB2', back: true, flat: true, at: s => [0, s.shin] },
  legF1: { part: '大腿', parent: null,    at: s => [s.hipGap, 0] },
  legF2: { part: '小腿', parent: 'legF1', at: s => [0, s.thigh] },
  footF: { part: '脚',   parent: 'legF2', flat: true, at: s => [0, s.shin] },
  armF1: { part: '上臂', parent: 'body',  at: s => [s.shoulder[0], -s.shoulder[1]] },
  armF2: { part: '下臂', parent: 'armF1', at: s => [0, s.upperArm] },
  handF: { part: '手',   parent: 'armF2', at: s => [0, s.lowerArm] },
  weapon:{ part: '武器', parent: 'handF', at: s => [0, s.grip] },
};
const JOINT_NAMES = Object.keys(JOINTS);   // 父关节都排在子关节前面
// 皮影的样子：签子（举着影人的三根细杆）、关节上的线结。开关在 config.js 的 puppet 里
const LOOK = Object.assign({ rods: true, bodyRod: false, knots: false, rivets: true, flutter: false, sprites: true, rodStart: 0.75, rodDrop: 0.55 },
  (typeof CONFIG !== 'undefined' && CONFIG.puppet) || {});
const RULER_H = 300;        // 一把尺：影人站直的高（和 game/stage.js 的 Stage.H 一样）
// 每个影人先拼在自己的一张小画布上：宽 PW、高 PH（单位和人物文件里的一样），脚底中间在 (PAX, PAY)
const PW = 640, PH = 600, PAX = 320, PAY = 540;
const SPRITE_MAX = 2.5;     // 部件图最清楚存到几倍（1 个单位存几个像素）
const SOFT = 8;             // 影子那一层：每 8 个单位才存 1 个像素
const SOFT_PART = 4;        // 拼影子用的部件小图：每 4 个单位存 1 个像素
// 哪些关节画线结（后面那只胳膊的肩、后面那条腿的胯被身子挡着，不画）
const RIVETS = ['armF1', 'armF2', 'handF', 'legF2', 'legB2'];   // 画铜钉的关节（胯上的 legF1、legB1 不画：长袍胯上露出两颗钉像扣子，P2 12-19 查出来的）
const KNOTS = ['armB2', 'handB', 'legB2', 'legF1', 'legF2', 'armF1', 'armF2', 'handF'];
// 画的先后：先画的在后面（后胳膊 → 后腿 → 前腿 → 身子 → 头 → 武器 → 前胳膊）
const DRAW_ORDER = ['armB1', 'armB2', 'handB', 'legB1', 'legB2', 'footB', 'legF1', 'legF2', 'footF', 'body', 'head', 'weapon', 'armF1', 'armF2', 'handF'];

// 所有人物都能用的通用姿势（只管腿和身子，拿武器的手由人物自己定）。人物文件里写了同名姿势就用人物的。
const DEFAULT_POSES = {
  jump:  { body: 8, legF1: 60, legF2: -85, legB1: 12, legB2: -60, footF: 10, footB: -10 },
  fall:  { body: 4, legF1: 28, legF2: -36, legB1: -12, legB2: -28 },
  hurt:  { body: -16, head: -14, armB1: -40, armB2: 20, legF1: 18, legF2: -8, legB1: -26, legB2: -10 },
  dash:  { body: 22, head: 6, armB1: -60, armB2: 20, legF1: 46, legF2: -40, legB1: -46, legB2: -14 },
};

// 2D 变换矩阵 [a, b, c, d, e, f]（和 canvas 的 transform 参数一样）
function matMul(m, n) {
  return [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

// 沿着一串点画路径。smooth = 圆滑（衣服、身子），否则是直线折角（武器）
function tracePath(o, pts, smooth, closed) {
  o.beginPath();
  const n = pts.length;
  if (!smooth || n < 3) {
    o.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n; i++) o.lineTo(pts[i][0], pts[i][1]);
    if (closed) o.closePath();
    return;
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (closed) {
    const m0 = mid(pts[n - 1], pts[0]);
    o.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const p = pts[i], m = mid(p, pts[(i + 1) % n]);
      o.quadraticCurveTo(p[0], p[1], m[0], m[1]);
    }
    o.closePath();
  } else {
    o.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const m = mid(pts[i], pts[i + 1]);
      o.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
    }
    o.lineTo(pts[n - 1][0], pts[n - 1][1]);
  }
}

// -------------------------------------------------------------
// 画部件用的“笔”。人物文件里每个部件的 draw(p) 就用它画。
// 颜色写成 [红, 绿, 蓝, 不透明度]；画后面那只胳膊腿时自动调暗。
// -------------------------------------------------------------
const Pen = {
  o: null,                          // 正在画的画布
  back: false,                      // 是不是后面那只
  swap: null,                       // 换色表（画“换了衣服颜色”的那一个时才有，见 Puppet.swapOf）
  INK: [32, 16, 10, 0.95],          // 深色描边
  HOLE: [255, 246, 222, 0.8],       // 镂空透光的浅色
  rgba(c) {
    const hole = c === this.HOLE;
    if (this.swap) c = this.swap.get(c) || c;
    const d = this.back ? 0.68 : 1;
    // 甲 12-19 22:22：“透视装”——衣服底下的身子、后面的匾都透出来。部件一律画成不透明，只有镂空透光的浅色照旧半透（Claude 23:15）
    const a = c[3] === undefined ? 1 : c[3];
    return 'rgba(' + Math.round(c[0] * d) + ',' + Math.round(c[1] * d) + ',' + Math.round(c[2] * d) + ',' + (hole ? a : Math.max(a, 0.97)) + ')';
  },
  // 闭合的形状：填色 + 深色描边。opt.sharp = 不圆滑，opt.line = 描边粗细（0 = 不描边）
  shape(pts, fill, opt) {
    opt = opt || {};
    const o = this.o;
    tracePath(o, pts, !opt.sharp, true);
    if (fill) { o.fillStyle = this.rgba(fill); o.fill(); }
    if (opt.line !== 0) {
      o.lineWidth = opt.line || 2.2; o.lineJoin = 'round';
      o.strokeStyle = this.rgba(opt.ink || this.INK); o.stroke();
    }
  },
  ellipse(x, y, rx, ry, fill, opt) {
    opt = opt || {};
    const o = this.o;
    o.beginPath(); o.ellipse(x, y, rx, ry, opt.rot || 0, 0, Math.PI * 2);
    if (fill) { o.fillStyle = this.rgba(fill); o.fill(); }
    if (opt.line !== 0) { o.lineWidth = opt.line || 2; o.strokeStyle = this.rgba(opt.ink || this.INK); o.stroke(); }
  },
  // 线。opt.smooth = 圆滑；opt.color 不写就是深色
  line(pts, w, opt) {
    opt = opt || {};
    const o = this.o;
    tracePath(o, pts, !!opt.smooth, false);
    o.lineWidth = w; o.lineCap = 'round'; o.lineJoin = 'round';
    o.strokeStyle = this.rgba(opt.color || this.INK); o.stroke();
  },
  // 带描边的彩色宽条（领口、袖口、腰带上的饰边）
  band(pts, w, color, smooth) {
    const o = this.o;
    tracePath(o, pts, !!smooth, false);
    o.lineCap = 'round'; o.lineJoin = 'round';
    o.lineWidth = w + 2.4; o.strokeStyle = this.rgba(this.INK); o.stroke();
    o.lineWidth = w; o.strokeStyle = this.rgba(color); o.stroke();
  },
  // 镂空花纹：一串透光的小点
  dots(pts, r) {
    const o = this.o;
    r = r || 1.7;
    o.fillStyle = this.rgba(this.HOLE);
    o.beginPath();
    for (const [x, y] of pts) { o.moveTo(x + r, y); o.arc(x, y, r, 0, Math.PI * 2); }
    o.fill();
  },
  // 镂空花纹：透光的细线
  holeLine(pts, w, smooth) { this.line(pts, w || 1.4, { color: this.HOLE, smooth }); },
  // 在一个范围里排一片交错的小点（镂空的“米字格”花纹）
  lattice(x0, y0, x1, y1, dx, dy) {
    const pts = [];
    let row = 0;
    for (let y = y0; y <= y1; y += dy, row++) {
      for (let x = x0 + (row % 2 ? dx / 2 : 0); x <= x1; x += dx) pts.push([x, y]);
    }
    return pts;
  },
  // 只在一个形状里面画：fn 里画的东西，超出这个形状的部分不显示（花纹不会刻到衣服外面去）
  inside(pts, fn, sharp) {
    const o = this.o;
    o.save();
    tracePath(o, pts, !sharp, true);
    o.clip();
    fn();
    o.restore();
  },
  // 镂空花纹：月牙纹。一排排透光的小弧，隔一排错开半格。cup = true 弧口朝上（像鱼鳞），不写就是弧口朝下
  arcs(x0, y0, x1, y1, dx, dy, r, w, cup) {
    const o = this.o;
    o.lineWidth = w || 1.2; o.lineCap = 'round';
    o.strokeStyle = this.rgba(this.HOLE);
    o.beginPath();
    let row = 0;
    for (let y = y0; y <= y1; y += dy, row++) {
      for (let x = x0 + (row % 2 ? dx / 2 : 0); x <= x1; x += dx) { o.moveTo(x - r, y); o.arc(x, y, r, Math.PI, 0, !!cup); }
    }
    o.stroke();
  },
  // 镂空花纹：梅花点（中间一点，周围一圈小点）
  plum(x, y, r, n) {
    const pts = [[x, y]];
    n = n || 5;
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / n; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
    this.dots(pts, Math.max(0.9, r * 0.32));
  },
  // 镂空花纹：一串透光的小圆圈
  rings(pts, r, w) {
    const o = this.o;
    o.lineWidth = w || 1.1; o.strokeStyle = this.rgba(this.HOLE);
    o.beginPath();
    for (const [x, y] of pts) { o.moveTo(x + r, y); o.arc(x, y, r, 0, Math.PI * 2); }
    o.stroke();
  },
  // 皮影的胳膊、腿是一片片细长的皮子：关节那头是圆的（圆心就是关节，用线缀在一起，绕着它转），往另一头收窄。
  // 这里算出这样一片的轮廓：上头圆心在 (0, 0)、半径 r0；下头在 (0, len)、半径 r1。
  // bow = 中段整体往前（正数）或往后（负数）弓多少，免得是一根直筒；flat = true：下头不要圆头，齐着切平（接袖口、靴筒时用）。
  // 返回一圈点，交给 shape(点, 颜色, { sharp: true }) 和 inside(点, 画什么, true)
  limb(len, r0, r1, bow, flat) {
    const pts = [], N = 10, S = 7;
    bow = bow || 0;
    const half = t => r0 + (r1 - r0) * t, off = t => bow * Math.sin(Math.PI * t);
    for (let i = 0; i <= N; i++) { const a = Math.PI + Math.PI * i / N; pts.push([r0 * Math.cos(a), r0 * Math.sin(a)]); }   // 上头的圆：从后绕过顶到前
    for (let i = 1; i < S; i++) { const t = i / S; pts.push([half(t) + off(t), len * t]); }                                 // 前边往下
    if (flat) pts.push([r1, len], [-r1, len]);
    else for (let i = 0; i <= N; i++) { const a = Math.PI * i / N; pts.push([r1 * Math.cos(a), len + r1 * Math.sin(a)]); }  // 下头的圆：从前绕过底到后
    for (let i = S - 1; i >= 1; i--) { const t = i / S; pts.push([-half(t) + off(t), len * t]); }                           // 后边往上
    return pts;
  },
  // 镂空花纹：锯齿纹。从 (x0, y0) 到 (x1, y1) 来回折 n 下，amp = 齿有多高
  zigzag(x0, y0, x1, y1, n, amp, w) {
    const pts = [], dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    for (let i = 0; i <= n; i++) {
      const t = i / n, k = i % 2 ? amp : 0;
      pts.push([x0 + dx * t + nx * k, y0 + dy * t + ny * k]);
    }
    this.line(pts, w || 1.2, { color: this.HOLE });
  },
};

// -------------------------------------------------------------
// 皮影人本身
// -------------------------------------------------------------
const Puppet = {
  look: LOOK,              // 皮影的样子那几个开关和数（来自 config.js 的 puppet），别的文件要用就从这里拿

  // 新建一个皮影人（每个格斗者一个；选人画面也各用一个）
  create(def) {
    const canvas = document.createElement('canvas');
    const soft = document.createElement('canvas');          // 影子那一层（很小的一张）
    soft.width = Math.ceil(PW / SOFT); soft.height = Math.ceil(PH / SOFT);
    const inst = { def, cur: {}, target: {}, speed: 0.2, canvas, octx: canvas.getContext('2d'), res: 0,
      soft, sctx: soft.getContext('2d'), sig: '', box: null, M: null };
    this.snap(inst, 'idle');
    return inst;
  },

  // 查一个姿势：没写到的关节沿用 idle（站姿）
  pose(def, name) {
    def._poses = def._poses || {};
    if (!def._poses[name]) {
      const p = {};
      for (const j of JOINT_NAMES) p[j] = 0;
      Object.assign(p, def.poses.idle, DEFAULT_POSES[name] || {}, def.poses[name] || {});
      def._poses[name] = p;
    }
    return def._poses[name];
  },

  // 定下要过渡到的姿势。speed：每帧往目标靠多少（0~1，越大越快）。add：在姿势上再加的角度
  to(inst, name, speed, add) {
    const p = this.pose(inst.def, name);
    for (const j of JOINT_NAMES) inst.target[j] = p[j] + ((add && add[j]) || 0);
    inst.speed = speed;
  },
  // 直接摆成这个姿势（不过渡）
  snap(inst, name, add) {
    this.to(inst, name, 1, add);
    Object.assign(inst.cur, inst.target);
  },
  // 每个逻辑帧调用一次：当前角度往目标角度靠
  update(inst) {
    const k = inst.speed;
    for (const j of JOINT_NAMES) inst.cur[j] += (inst.target[j] - inst.cur[j]) * k;
  },

  // 算出每块部件的位置和角度（以胯部为原点，人物朝右）
  solve(inst) {
    const s = inst.def.size, a = inst.cur, M = {}, abs = {};
    for (const j of JOINT_NAMES) {
      const J = JOINTS[j];
      let ang = a[j];
      if (J.flat) ang -= abs[J.parent];          // 脚：把“离地角度”换成相对小腿的角度
      abs[j] = (J.parent ? abs[J.parent] : 0) + ang;
      const [ax, ay] = J.at(s);
      const r = U.rad(J.up ? ang : -ang);
      const c = Math.cos(r), sn = Math.sin(r);
      const local = [c, sn, -sn, c, ax, ay];
      M[j] = J.parent ? matMul(M[J.parent], local) : local;
    }
    return M;
  },

  // 胯部离地多高：让最低的那只脚刚好踩在地上
  hipHeight(inst) {
    const s = inst.def.size, a = inst.cur;
    const leg = (t, k) => s.thigh * Math.cos(U.rad(t)) + s.shin * Math.cos(U.rad(t + k));
    return Math.max(leg(a.legB1, a.legB2), leg(a.legF1, a.legF2)) + s.footH;
  },

  // 某个关节上的一点，在画面上的位置（x, y 是脚底中间）。给特效用，比如刀光
  pointOf(inst, joint, px, py, x, y, facing) {
    const m = this.solve(inst)[joint];
    const sc = inst.def.size.scale || 1;
    const lx = m[0] * px + m[2] * py + m[4];
    const ly = m[1] * px + m[3] * py + m[5] - this.hipHeight(inst);
    return [x + lx * sc * facing, y + ly * sc];
  },

  // 换色表：两边选了同一个人物时，右边那个只把衣服换个颜色，脸、手、武器都不变。
  // 人物文件里 palette = 这个人物用到的颜色，alt = 要换的那几种（名字和 palette 里的一样）。
  // 注意：部件换成图片以后，图片不会跟着换色（要换就得另备一套图）。
  swapOf(def) {
    if (def._swap === undefined) {
      def._swap = null;
      if (def.palette && def.alt) {
        def._swap = new Map();
        for (const name in def.alt) if (def.palette[name]) def._swap.set(def.palette[name], def.alt[name]);
      }
    }
    return def._swap;
  },

  // 试着加载部件图片：assets/parts/人物名/部件名.png（没有就算了，用代码画）
  preload(def) {
    def._img = {};
    for (const name in def.parts) {
      const img = new Image();
      img.onload = () => {
        def._img[name] = img;
        def._sprites = null; def._rev = (def._rev || 0) + 1;      // 以前按“代码画的”存下的部件图作废，重新存
      };
      img.src = 'assets/parts/' + def.name + '/' + name + '.png';
    }
  },

  // 把一块部件画到 Pen.o 上（用代码现画；有图片就贴图片）。back = 后面那只（画暗一点）
  paintPart(def, name, back) {
    const part = def.parts[name];
    if (!part) return;
    const img = def._img && def._img[name];
    if (part.scale) Pen.o.scale(part.scale, part.scale);   // 比如头画大一点
    if (img) {
      const b = part.box, o = Pen.o;
      if (back) o.filter = 'brightness(0.68)';
      o.drawImage(img, b[0], b[1], b[2], b[3]);
      if (back) o.filter = 'none';
    } else {
      Pen.back = back;
      part.draw(Pen);
      Pen.back = false;
    }
  },

  // 存着的部件图、拼好的影人整批作废，下次用到时重画。
  // 什么时候用：显卡偶尔会“重置”（电脑睡了一觉醒来、显卡驱动出了岔子），那以后存着的图可能变成空白。
  gen: 0,
  forget() { this.gen++; },

  // 部件图：把一块部件画好存起来。一张图认五样：哪个人物、哪块部件、是不是后面那只（要画暗）、
  // 是不是换了衣服颜色的那一个、存多清楚（res：1 个单位存几个像素，按 0.25 一档）。
  // 返回 { img 大图, lo 小图（拼影子用）, x, y 左上角, w, h 大图占多大, lw, lh 小图占多大 }，都在部件自己的坐标里；
  // 返回 null = 这块不存图，照旧每帧现画（见 partBounds）。
  sprite(def, name, back, alt, res) {
    if (def._gen !== this.gen) { def._sprites = null; def._gen = this.gen; }      // 存着的图整批作废过（见 forget）
    const cache = def._sprites || (def._sprites = {});
    const need = Math.min(SPRITE_MAX, Math.ceil(res * 4 - 0.001) / 4);
    const key = name + (back ? '|后' : '') + (alt ? '|换色' : '') + '|' + need;
    if (key in cache) return cache[key];
    const box = this.partBounds(def, name);
    if (!box) return (cache[key] = null);
    const paint = (scale) => {
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.ceil(box[2] * scale)); cv.height = Math.max(1, Math.ceil(box[3] * scale));
      const o = cv.getContext('2d');
      o.setTransform(scale, 0, 0, scale, -box[0] * scale, -box[1] * scale);
      const keep = [Pen.o, Pen.swap, Pen.back];
      Pen.o = o; Pen.swap = alt ? this.swapOf(def) : null;
      this.paintPart(def, name, back);
      Pen.o = keep[0]; Pen.swap = keep[1]; Pen.back = keep[2];
      return cv;
    };
    const img = paint(need), lo = paint(1 / SOFT_PART);
    return (cache[key] = {
      img, lo, x: box[0], y: box[1],
      w: img.width / need, h: img.height / need,
      lw: lo.width * SOFT_PART, lh: lo.height * SOFT_PART,
    });
  },

  // 一块部件实际画到了哪儿：[左, 上, 宽, 高]，在它自己的坐标里（原点 = 它挂的那个关节）。每块部件只量一次。
  // 用图片的部件：就是人物文件里写的 box。用代码画的部件：先在一张大草稿纸上画一遍，再看哪些地方有颜色。
  // 量不出来（什么都没画，或者画到草稿纸边上去了）：返回 null，这块就不存图，照旧每帧现画。
  partBounds(def, name) {
    const part = def.parts[name];
    if (!part) return null;
    if (def._img && def._img[name]) {
      const k = part.scale || 1, b = part.box;
      return [b[0] * k - 2, b[1] * k - 2, b[2] * k + 4, b[3] * k + 4];
    }
    const all = def._bounds || (def._bounds = {});
    if (name in all) return all[name];
    let box = null;
    try {
      const R = 520, K = 0.5, N = Math.ceil(R * 2 * K);            // 草稿纸：关节四面各留 520 个单位，按一半大小画
      const probe = this._probe || (this._probe = document.createElement('canvas'));
      if (probe.width !== N) { probe.width = N; probe.height = N; }
      const o = this._probeCtx || (this._probeCtx = probe.getContext('2d', { willReadFrequently: true }));
      o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, N, N);
      o.save();
      o.setTransform(K, 0, 0, K, R * K, R * K);
      const keep = [Pen.o, Pen.swap, Pen.back];
      Pen.o = o; Pen.swap = null;
      try { this.paintPart(def, name, false); } finally { Pen.o = keep[0]; Pen.swap = keep[1]; Pen.back = keep[2]; o.restore(); }
      const d = o.getImageData(0, 0, N, N).data;
      let x0 = N, y0 = N, x1 = -1, y1 = -1;
      for (let y = 0, i = 3; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
        if (d[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (x1 >= 0 && x0 > 0 && y0 > 0 && x1 < N - 1 && y1 < N - 1) {
        const pad = 4;                                             // 四边再放宽一点，免得把描边的边缘切掉
        const bx = Math.floor(x0 / K - R) - pad, by = Math.floor(y0 / K - R) - pad;
        box = [bx, by, Math.ceil((x1 + 1) / K - R) + pad - bx, Math.ceil((y1 + 1) / K - R) + pad - by];
      }
    } catch (e) { box = null; }
    return (all[name] = box);
  },

  // 把影人按现在的姿势拼到它自己的小画布上（inst.canvas 是清楚的本体，inst.soft 是很小的一张、拼影子用）。
  // 拼完记下它占了哪一块（inst.box，单位和人物文件里的一样），贴到幕布上时只贴这一块。姿势、颜色都没变就不重拼。
  compose(inst, res, opt) {
    const def = inst.def, cur = inst.cur;
    const fall = opt.fall || 0, flash = opt.flash > 0 ? Math.min(1, opt.flash) : 0, alt = !!opt.alt;
    let sig = res + '|' + (alt ? 1 : 0) + '|' + flash.toFixed(3) + '|' + fall.toFixed(4) + '|' + (def._rev || 0) + '|' + this.gen;
    for (const j of JOINT_NAMES) sig += '|' + cur[j].toFixed(2);
    if (sig === inst.sig) return;
    inst.sig = sig;

    if (inst.res !== res) {
      inst.canvas.width = Math.ceil(PW * res); inst.canvas.height = Math.ceil(PH * res); inst.res = res;
    }
    const o = inst.octx, s = inst.sctx, q = 1 / SOFT;
    o.setTransform(1, 0, 0, 1, 0, 0);
    o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.filter = 'none';
    o.clearRect(0, 0, inst.canvas.width, inst.canvas.height);
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.globalCompositeOperation = 'source-over'; s.globalAlpha = 1;
    s.clearRect(0, 0, inst.soft.width, inst.soft.height);

    // 整个影人摆在小画布的哪儿：脚底中间在 (PAX, PAY)；倒地 = 绕后脚跟往后倒
    let B = [1, 0, 0, 1, PAX, PAY];
    if (fall) {
      const r = -U.rad(84) * fall, c = Math.cos(r), sn = Math.sin(r);
      B = matMul(matMul(matMul(B, [1, 0, 0, 1, -24, 0]), [c, sn, -sn, c, 0, 0]), [1, 0, 0, 1, 24, 0]);
    }
    B = matMul(B, [1, 0, 0, 1, 0, -this.hipHeight(inst)]);
    const M = inst.M = this.solve(inst);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, whole = false;
    const grow = (T, x, y) => {
      const X = T[0] * x + T[2] * y + T[4], Y = T[1] * x + T[3] * y + T[5];
      if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
    };
    for (const j of DRAW_ORDER) {
      const J = JOINTS[j], T = matMul(B, M[j]);
      const sp = LOOK.sprites ? this.sprite(def, J.part, !!J.back, alt, res) : null;
      o.setTransform(res * T[0], res * T[1], res * T[2], res * T[3], res * T[4], res * T[5]);
      s.setTransform(q * T[0], q * T[1], q * T[2], q * T[3], q * T[4], q * T[5]);
      if (sp) {                                           // 平时：贴存好的部件图
        o.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h);
        s.drawImage(sp.lo, sp.x, sp.y, sp.lw, sp.lh);
        grow(T, sp.x, sp.y); grow(T, sp.x + sp.w, sp.y); grow(T, sp.x, sp.y + sp.h); grow(T, sp.x + sp.w, sp.y + sp.h);
      } else if (def.parts[J.part]) {                     // 没存图的：现画（本体画一遍，影子那层再画一遍）
        Pen.swap = alt ? this.swapOf(def) : null;
        for (const c of [o, s]) { c.save(); Pen.o = c; this.paintPart(def, J.part, !!J.back); c.restore(); }
        Pen.swap = null;
        whole = true;
      }
      if (LOOK.flutter && (j === 'armF2' || j === 'head')) this.drawFlutter(o, inst, j);
    }
    o.setTransform(res * B[0], res * B[1], res * B[2], res * B[3], res * B[4], res * B[5]);
    if (LOOK.knots) {
      this.drawKnots(o, M);
      for (const j of KNOTS) { const m = M[j]; grow(B, m[4] - 4, m[5] - 4); grow(B, m[4] + 4, m[5] + 4); }
    }
    if (LOOK.rivets) {
      this.drawRivets(o, M, def);
      for (const j of RIVETS) { const m = M[j]; grow(B, m[4] - 8, m[5] - 8); grow(B, m[4] + 8, m[5] + 8); }
    }
    // 占了哪一块：四边放宽一点，对齐到影子那一层的格子上，不超出小画布
    if (whole || x1 < x0) inst.box = whole ? [0, 0, PW, PH] : null;
    else {
      const f = (v, max) => Math.max(0, Math.min(max, v));
      inst.box = [f(Math.floor((x0 - 2) / SOFT) * SOFT, PW), f(Math.floor((y0 - 2) / SOFT) * SOFT, PH),
        f(Math.ceil((x1 + 2) / SOFT) * SOFT, PW), f(Math.ceil((y1 + 2) / SOFT) * SOFT, PH)];
      if (inst.box[2] <= inst.box[0] || inst.box[3] <= inst.box[1]) inst.box = null;
    }
    if (flash > 0) {                                      // 挨打闪白
      for (const c of [o, s]) {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalCompositeOperation = 'source-atop';
        c.fillStyle = 'rgba(255,255,255,' + flash + ')';
        c.fillRect(0, 0, c.canvas.width, c.canvas.height);
        c.globalCompositeOperation = 'source-over';
      }
    }
  },

  // 把皮影人画到幕布上。x, y = 脚底中间；facing = 1 朝右，-1 朝左
  // opt: scale 放大倍数, alpha 透明度, flash 闪白(0~1), fall 倒地(0~1), mode 叠加方式,
  //      alt 换一套衣服颜色（见 swapOf）, rods: false 不画签子,
  //      rodShow 签子画多深（0 不画，1 平常，更大更深；不写就是 1）
  draw(ctx, inst, x, y, facing, opt) {
    opt = opt || {};
    const def = inst.def;
    const sc = (def.size.scale || 1) * (opt.scale || 1);
    const res = Math.min(2.5, Math.max(1, (Game.pixelScale || 1) * sc));
    this.compose(inst, res, opt);
    const b = inst.box, M = inst.M;
    const alpha = opt.alpha === undefined ? 1 : opt.alpha;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    ctx.filter = 'none';
    if (b) {
      // 正片叠底：颜色像灯光透过彩色驴皮；闪白时改成直接盖上去
      ctx.globalCompositeOperation = opt.mode || (opt.flash > 0.3 ? 'source-over' : 'multiply');
      // 先贴一层虚的影子（把那张很小的图放大贴上去），四边比本体多贴出两格，虚边才不会被切掉
      const e = [Math.max(0, b[0] - 2 * SOFT), Math.max(0, b[1] - 2 * SOFT),
        Math.min(inst.soft.width * SOFT, b[2] + 2 * SOFT), Math.min(inst.soft.height * SOFT, b[3] + 2 * SOFT)];
      ctx.globalAlpha = 0.45 * alpha;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(inst.soft, e[0] / SOFT, e[1] / SOFT, (e[2] - e[0]) / SOFT, (e[3] - e[1]) / SOFT,
        (e[0] - PAX) * sc, (e[1] - PAY) * sc, (e[2] - e[0]) * sc, (e[3] - e[1]) * sc);
      // 再贴本体：直接盖上去，后面的匾、墙不从人身上透出来（甲 12-19 22:22；Claude 23:15）
      if (!opt.mode) ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = alpha;
      ctx.imageSmoothingQuality = 'low';
      ctx.drawImage(inst.canvas, b[0] * res, b[1] * res, (b[2] - b[0]) * res, (b[3] - b[1]) * res,
        (b[0] - PAX) * sc, (b[1] - PAY) * sc, (b[2] - b[0]) * sc, (b[3] - b[1]) * sc);
    }
    const show = (opt.rodShow === undefined ? 1 : opt.rodShow) * LOOK.rodStart;
    if (LOOK.rods && !this.noRods && opt.rods !== false && show > 0.01 && alpha >= 0.6 && !(opt.fall >= 1)) {
      // 签子画到脚底往下 rodDrop × H 为止（跟着这个影人放大缩小）
      // 甲 12-19：城墙上的官兵签子从上往下牵，城下的人才从下往上。脚在城头那一层（比地面高出大半个人）就从上面牵
      const onWall = opt.rodsUp ?? (typeof Stage !== 'undefined' && Stage.GROUND && Stage.H && y < Stage.GROUND - Stage.H * 0.9);
      const to = opt.rodsTo ?? (onWall ? -600 : (LOOK.rodFloor ?? y + LOOK.rodDrop * RULER_H * (opt.scale || 1)));
      this.drawRods(ctx, inst, M, sc, x, y, facing, alpha * (1 - (opt.fall || 0)) * show, to);
    }
    ctx.restore();
  },

  // 袖口、冠带：挂在部件接头的地方，跟着关节转得快慢往后飘一点，不改骨架和判定（朋友 12-04 的画法）。
  // 只在影人重拼的时候画（姿势变了才重拼），所以站着不动时它也不动
  drawFlutter(o, inst, j) {
    const tick = inst.motionTick || 0, vel = inst.velocity || {}, v = vel[j] || 0;
    const f = Math.sin(tick * 0.13) * 2 - v * 1.8, head = j === 'head';
    o.save();
    o.strokeStyle = 'rgba(216,178,99,.8)'; o.lineWidth = 1;
    o.fillStyle = head ? 'rgba(120,42,28,.72)' : 'rgba(172,116,59,.48)';
    o.beginPath(); o.moveTo(-9, head ? -45 : 10);
    o.quadraticCurveTo(-25 - f, head ? -18 : 35, -35 - f * 0.7, head ? 3 : 60);
    o.lineTo(-25 - f * 0.7, head ? 8 : 63);
    o.quadraticCurveTo(-16 - f, head ? -12 : 40, -4, head ? -42 : 16);
    o.closePath(); o.fill(); o.stroke();
    o.restore();
  },
  // 关节上的铜钉：前面那只胳膊和两条腿的关节（朋友 12-04 的画法；以前这里画的是线结，见 drawKnots）
  drawRivets(o, M, def) {
    // 穿长衣的（robe 医者、先生；official 罗通）腿在衣服里：膝盖上不画铜钉，不然像衣服上的两颗扣子（Q1 12-19 查出来的）
    const longRobe = !!def && (def.family === 'robe' || def.family === 'official');
    o.save();
    for (const j of RIVETS) {
      if (longRobe && j.startsWith('leg')) continue;
      const m = M[j];
      o.fillStyle = '#d3a453'; o.strokeStyle = '#432712'; o.lineWidth = 1.8;
      o.beginPath(); o.arc(m[4], m[5], j.includes('1') ? 6.5 : 4.5, 0, Math.PI * 2); o.fill(); o.stroke();
      o.fillStyle = '#402315'; o.beginPath(); o.arc(m[4], m[5], 1.8, 0, Math.PI * 2); o.fill();
    }
    o.restore();
  },

  // 关节上的线结：真的皮影，各块是用线在关节的地方缀起来的，幕布上看得见一个个小结
  drawKnots(o, M) {
    for (const j of KNOTS) {
      const m = M[j];
      o.beginPath(); o.arc(m[4], m[5], 2.3, 0, Math.PI * 2);
      o.fillStyle = 'rgba(255,244,216,0.85)'; o.fill();
      o.beginPath(); o.arc(m[4], m[5], 1.15, 0, Math.PI * 2);
      o.fillStyle = 'rgba(30,14,8,0.95)'; o.fill();
    }
  },

  // 签子：真的皮影靠三根细杆举着演，身上一根（主杆），两只手各一根（手杆），杆子的影子也落在幕布上。
  // 三根杆往下收拢到演的人手里；画到幕布的下边为止。
  // 主签接在胸口，两根手签接在手腕。
  // 画法（2026-12-03 改的。原来是三根实线一直拉到台底，太占地方；影人一出招，线跟着甩，太硬）：
  //   · 细、淡，而且越往下越淡——杆子越往下离幕布越远，影子本来就越虚；
  //   · 动得快的那一根自动淡掉，停稳了再慢慢显出来——真的细杆子一晃就看不清；
  //   · 演的人的手跟得慢半拍：影人往前一冲，杆子下头会在后面拖一下。
  // 画在人物的坐标里（原点 = 脚底中间，已经按朝向翻好）；x, y, facing = 这个影人在幕布上的位置和朝向，用来算它动得多快
  drawRods(ctx, inst, M, sc, x, y, facing, alpha, floor) {
    if (alpha <= 0) return;
    if (floor === undefined) floor = y + LOOK.rodDrop * RULER_H;
    const hip = this.hipHeight(inst);
    const at = (j, px, py) => { const m = M[j]; return [(m[0] * px + m[2] * py + m[4]) * sc, (m[1] * px + m[3] * py + m[5] - hip) * sc]; };
    const bottom = floor - y;                                   // 幕布下边离脚底多远（跳起来时更远）
    const RODS = [['body', -4, -82, 2.5], ['handF', 0, 6, 1.9], ['handB', 0, 6, 1.9]];
    const tops = RODS.map(([j, px, py]) => at(j, px, py));
    // 每根杆子的上头在幕布上的位置，和上一帧比，就知道它动得多快
    const tick = (typeof Input !== 'undefined' && Input.tick) || 0;
    const homeX = x - facing * 10 * sc;                         // 演的人的手该在的地方（幕布上的横坐标）：脚底下面偏后一点
    let R = inst.rod;
    if (!R || tick < R.tick || tick - R.tick > 8) R = inst.rod = { tick, handX: homeX, tops: null, vis: [1, 1, 1] };   // 头一回画，或者隔了一阵没画：从头记
    if (!R.tops || tick !== R.tick) {
      const dt = Math.max(1, tick - R.tick);
      // 这个项目里签子全程都在：不再“动得快就淡掉”（R.vis 一直是 1），只按“越往下越淡”画（甲 12-19：手臂上的签子要在、要淡）
      R.tops = tops.map(a => [x + facing * a[0], y + a[1]]);
      R.handX += (homeX - R.handX) * (1 - Math.pow(0.84, dt));                           // 手慢半拍跟上去
      R.tick = tick;
    }
    const up = bottom < 0;                                      // 从上面牵（城头上的人）
    const hand = [(R.handX - x) * facing, up ? Math.min(-300 * sc, bottom - 150) : Math.max(300 * sc, bottom + 150)];   // 三根杆收拢的地方：演的人手里（城下的人在脚底下面，城头上的人在头顶上面）
    ctx.globalCompositeOperation = 'multiply';
    ctx.filter = 'none';
    ctx.lineCap = 'round';
    RODS.forEach((rod, i) => {
      if (i === 0) return;   // 甲 12-19 23:21：身上中间那根，V1、V2 都永远不画（不看 bodyRod 设置）
      const a = tops[i], k = alpha * R.vis[i], w = rod[3];
      if ((up ? a[1] <= bottom : a[1] >= bottom) || k < 0.02) return;
      const t = (bottom - a[1]) / (hand[1] - a[1]);             // 只画到幕布下边
      const bx = a[0] + (hand[0] - a[0]) * t + (i - 1) * 19 * sc;
      const top = Math.min(1, 0.80 * k);
      const g = ctx.createLinearGradient(a[0], a[1], bx, bottom);                        // 上头深，越往下越淡
      g.addColorStop(0, 'rgba(46,24,12,' + top.toFixed(3) + ')');
      g.addColorStop(0.45, 'rgba(46,24,12,' + (top * 0.84).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(46,24,12,' + (top * 0.66).toFixed(3) + ')');
      ctx.strokeStyle = g;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(bx, bottom);
      ctx.globalAlpha = 1; ctx.lineWidth = Math.max(0.9, w * sc); ctx.stroke();
      ctx.globalAlpha = 0.3; ctx.lineWidth = Math.max(2, w * sc * 2.4); ctx.stroke();    // 再叠一笔又宽又淡的，当虚边（不用模糊滤镜，太费电脑）
    });
  },
};

