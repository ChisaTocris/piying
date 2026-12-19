// =============================================================
// 影人和景片：《居庸七日》皮影版里出场的七个影人、罗通、马，和龙旂、驾牌、水桶、草束木板、火把、冰、长矛。
// -------------------------------------------------------------
// 画法照《皮影格斗》engine/puppet.js：一个影人由十来块平面部件拼成（头、身、上臂、下臂、手、大腿、小腿、脚），
// 每块用 Pen 画（半透明的颜色 + 刻出来透光的花纹），关节是圆头；拼好以后“正片叠底”贴到幕布上。
// 北京皮影的样子：侧脸、头大（头放大 1.25 倍）、四肢细长、袖长、镂空透光。签子由 engine/puppet.js 画（身上中间那根不画）。
// 这个文件只管“长什么样”。姿势和动作在 content/motion/（poses.js 姿势、moves.js 怎么演，里面的 Motion.step 每帧摆姿势）。
//
// 怎么用（照《接口.md》第 4 节，Actor 是 P1 的 Stage.actor）：
//   PUPPETS 里八个影人：shouzu 守卒（玩家） laojun 老军 luotong 罗通 yizhe 医者 xiansheng 教书先生
//                      junshi 宣府逃来的军士 qima 骑马的人（连马一起画） bubing 持长矛的步兵
//   PROPS 里的景片：longqi 龙旂 jiapai 驾牌 tong 水桶 caoshu 草束和木板 huoba 火把 bing 冰 changmao 长矛
//     景片单放：Stage.actor('huoba', { layer: 'mid', x, y })，画在 (x, y)（地面中点；冰是墙头中点）。
//     拿在手里：const q = Stage.actor('tong', {...}); q.holder = 守卒那个 actor;  每帧自己跟着他的手（q.hand = 'B' 换后手）。
//       拿着什么，影人就自动摆拿它的手势（提桶、举旂、举牌、持矛、举火把）。q.z 比他大一点，画在他前面。
//     水桶 q.water = 0~1 桶里有多少水；冰 q.w 宽、q.h 墙高、q.grow = 0~1 从墙头往下长了多少。
//   近看（前景特写，P3 用）：
//     Puppets.drawHead(ctx, 'qima', x, y, 放大倍数)          只画头（x, y = 脖子根），直接用笔画，放多大都清楚
//     Puppets.closeup(ctx, 'qima', 'hat', x, y, w, h)        在 (x, y, w, h) 框里画这个人的某一处放大：hat 帽子底下、collar 衣领、waist 腰间、shoes 鞋
//     Puppets.hand(actor, 'F')                               这个影人前手在哪（层坐标）；Puppets.mouth(桶) 桶口在哪（泼水的水从这里出来）
// 依据和演绎：守卒照 docs/核对_明军穿戴.md（网巾、红胖袄齐膝窄袖、袴、䩺鞋，不披甲）；罗通照 docs/建模资料_人物兵器建筑.md
//   第一节 A（乌纱帽、帽下网巾、团领衫离地一寸、袖过手复回至肘、胸背獬廌、金鈒花带；不画盔甲佩剑）；
//   医者、教书先生照建模资料第二节（网巾外戴四方平定巾，杂色盘领衣离地五寸）。哪些是“演绎”写在各处旁边。
// =============================================================
const Puppets = (function () {

  // ---------- 颜色：[红, 绿, 蓝, 不透明度]，半透明，正片叠底贴上去像灯透过染色的驴皮 ----------
  const C = {
    face:   [255, 240, 214, 0.8],    // 空脸（刻空了透光，只留一道侧脸线）
    skin:   [236, 196, 146, 0.88],   // 手
    hair:   [22, 18, 18, 0.92],      // 眉眼、头发
    net:    [16, 14, 14, 0.93],      // 网巾：黑丝结的网
    lip:    [188, 40, 30, 0.84],
    white:  [228, 222, 206, 0.9],    // 白须
    grey:   [132, 128, 120, 0.88],   // 花白须
    gold:   [214, 168, 70, 0.88],
    black:  [24, 20, 22, 0.92],
    brown:  [96, 66, 44, 0.86],
  };
  // 守卒这一身（胖袄红色是史料；袴、䩺鞋的颜色没有记载，取深色和皮色：演绎）
  const SOLDIER = { coat: [176, 44, 32, 0.84], coatDk: [118, 28, 22, 0.9], pants: [58, 46, 48, 0.88], leather: [104, 66, 38, 0.9], leatherDk: [70, 44, 26, 0.92], sole: [52, 36, 24, 0.92] };
  // 冒称迎驾的那一骑一卒（夜里代表敌骑、敌步兵）：穿戴史料里查不到，全是演绎；和明军分得开：褐色袍、腰带、帽子底下没有网巾
  const RIDER  = { coat: [132, 92, 50, 0.84], coatDk: [86, 56, 30, 0.9], pants: [52, 44, 40, 0.88], leather: [40, 32, 28, 0.92], leatherDk: [24, 20, 18, 0.94], sole: [30, 24, 20, 0.94], belt: [48, 34, 24, 0.92], hat: [66, 50, 38, 0.92] };
  const FOOT   = { coat: [92, 70, 52, 0.84], coatDk: [58, 42, 30, 0.9], pants: [56, 46, 40, 0.88], leather: [98, 64, 40, 0.9], leatherDk: [66, 42, 26, 0.92], sole: [48, 34, 24, 0.92], belt: [44, 30, 22, 0.92], hat: [54, 44, 36, 0.92] };
  // 长衣（医者、教书先生）：杂色盘领衣，不许黄色（史料）；具体哪个颜色是演绎
  const DOCTOR  = { robe: [60, 84, 102, 0.84], robeDk: [36, 52, 66, 0.9], pants: [50, 46, 46, 0.88], leather: [70, 50, 34, 0.9], leatherDk: [44, 30, 20, 0.92], sole: [40, 30, 22, 0.92], cap: [24, 22, 26, 0.92] };
  const TEACHER = { robe: [92, 98, 64, 0.84], robeDk: [56, 62, 36, 0.9], pants: [50, 46, 46, 0.88], leather: [70, 50, 34, 0.9], leatherDk: [44, 30, 20, 0.92], sole: [40, 30, 22, 0.92], cap: [24, 22, 26, 0.92] };
  // 罗通：袍色绯红是借公服三品的色（常服颜色原文没写：演绎）；补子底色、靴子黑色也是演绎
  const LUO = { robe: [156, 36, 32, 0.84], robeDk: [104, 22, 20, 0.9], lining: [196, 84, 60, 0.8], badge: [38, 40, 64, 0.9], pants: [44, 36, 38, 0.9], leather: [26, 22, 24, 0.94], leatherDk: [16, 14, 16, 0.95], sole: [60, 56, 54, 0.92], hat: [20, 18, 22, 0.93] };

  // ---------- 骨架尺寸：守卒站直从脚底到头顶（发髻顶）= 300（= Stage.H）；scale 0.975 是量出来的（不缩是 308）----------
  const SIZE = { scale: 0.975, bodyLen: 100, neck: [3, 0], shoulder: [0, 90], upperArm: 46, lowerArm: 42, grip: 8, thigh: 54, shin: 52, footH: 8, hipGap: 3 };

  // ---------- 头 ----------
  // 侧脸线（从下巴往上到额头），照《皮影格斗》勾践的空脸；老人的嘴往里收一点
  const PROFILE = [[5, 3], [6.5, -5], [11.5, -8], [15.5, -10.5], [16.2, -13.5], [14.6, -15.6], [17.4, -17.2], [15.4, -18.9], [18, -20.4], [17.2, -23], [23.2, -25.4], [20.6, -30.5], [18.6, -36], [17.2, -42], [16.2, -48], [13, -54.5]];
  const PROFILE_OLD = [[4, 3], [5.5, -5], [10.5, -8.5], [14, -11], [14.4, -13.8], [13.2, -15.8], [15.6, -17.4], [14.2, -19], [17.4, -20.6], [17.2, -23.4], [22.6, -26.6], [20, -31], [18.4, -36], [17.4, -42], [16.4, -48], [13, -54.5]];
  const NAPE = [[2, -57], [-6, -50], [-12, -40], [-15, -24], [-12, -10], [-9, 3]];
  // 网巾：头发全收进网里，网口一道边从额头绕过耳朵上面到后脑下面；顶上露一个发髻
  const NET = [[14.5, -50], [9, -57.5], [-1, -61.5], [-11, -59], [-18.5, -50.5], [-21, -40], [-19.5, -30], [-15.5, -23], [-11, -31], [-6, -37], [0, -41], [7, -45.5]];
  const NET_BAND = [[14.8, -49], [7, -45.5], [0, -41], [-6, -37], [-11, -31], [-15, -23.5]];

  // 在一块地方里刻满菱形的网眼（黑丝之间透光）：网巾、乌纱
  function mesh(p, region, step, r) {
    p.inside(region, () => {
      const o = p.o;
      o.fillStyle = p.rgba(p.HOLE);
      o.beginPath();
      for (let y = -130, row = 0; y < 20; y += step, row++) {
        for (let x = -90 + (row % 2 ? step : 0); x < 60; x += step * 2) {
          o.moveTo(x, y - r); o.lineTo(x + r, y); o.lineTo(x, y + r); o.lineTo(x - r, y); o.closePath();
        }
      }
      o.fill();
    });
  }

  // 画一个头。o：old 老人、solid 实脸（冒称迎驾的两个人）、faceColor、hat（'net' 只戴网巾，'square' 网巾 + 四方平定巾，
  // 'gauze' 网巾 + 乌纱帽，'brim' 宽沿帽、帽下没有网巾，'cap' 圆帽、帽下没有网巾）、hatColor、beard（胡子）、brow（眉色）
  function paintHead(p, o) {
    const prof = o.old ? PROFILE_OLD : PROFILE;
    const noNet = o.hat === 'brim' || o.hat === 'cap';
    // 冒称的人：帽沿下面露出来的头发（散着，一绺一绺；没有网巾）——近看的破绽就在这里
    if (noNet) {
      const loose = [[13, -50], [5, -47], [-2, -43], [-8, -38], [-13, -30], [-17, -16], [-15, -6], [-20, -18], [-22, -32], [-21, -46], [-14, -52]];
      p.shape(loose, C.hair, { line: 1.2 });
      p.inside(loose, () => {
        for (let i = 0; i < 6; i++) p.holeLine([[8 - i * 5, -49 + i * 1.5], [2 - i * 4.4, -40 + i * 3], [-5 - i * 3, -28 + i * 4]], 0.85, true);
      });
      p.shape([[5, -48], [8, -40], [7, -30], [4.6, -31], [5.4, -40], [2.6, -46]], C.hair, { line: 0.8 });   // 鬓角垂下来一绺
    }
    // 脸
    if (o.solid) {
      p.shape([...prof, ...NAPE], o.faceColor, { sharp: true, line: 1.8 });
    } else {
      p.shape([...prof, ...NAPE], C.face, { sharp: true, line: 0 });
      p.line(prof, 1.7);
      p.line(NAPE.slice(2), 1.4, { smooth: true });
    }
    // 耳朵
    p.ellipse(-2.6, -31.5, 3, 4.6, o.solid ? o.faceColor : [250, 236, 208, 0.9], { line: 1.2 });
    p.line([[-3.6, -34], [-1.6, -31.5], [-3.4, -29]], 0.8, { smooth: true });
    // 眉、眼：细长，往鬓角挑上去（空脸的眉眼连在侧脸线上）
    const brow = o.brow || C.hair;
    if (o.solid) {
      p.shape([[18.6, -44.4], [12, -48.6], [5, -50], [2, -48.6], [6, -46.6], [12.5, -45.4]], C.hair, { sharp: true, line: 0 });
      p.shape([[18.7, -36.2], [13.6, -39.6], [7, -41.6], [4.6, -41.2], [7.4, -39.6], [13.4, -37.4]], p.HOLE, { sharp: true, line: 0 });
      p.ellipse(12.4, -38.8, 1.7, 1.4, C.hair, { line: 0 });
      p.holeLine([[19.6, -27], [14, -29.6], [8.5, -27.6], [6, -22]], 1, true);
      p.holeLine([[21.2, -27.5], [19.5, -29.1], [20.5, -30.8]], 0.9, true);
      p.line([[17.6, -18.6], [13.6, -18]], 1.2);
    } else {
      p.shape([[17, -42.6], [12, -46], [5.5, -48], [2.6, -47.6], [5.5, -46.4], [12, -44.2]], brow, { sharp: true, line: 0 });
      p.shape([[18.7, -36.2], [13.6, -39.3], [7, -41.5], [4.6, -41.3], [7.4, -39.8], [13.4, -37.5]], C.hair, { sharp: true, line: 0 });
      p.ellipse(12.6, -38.5, 1.6, 1.4, C.hair, { line: 0 });
      p.line([[19.6, -24.6], [18.3, -25.9], [19.1, -27.4]], 0.9, { smooth: true });   // 鼻翼
      p.ellipse(16, -18.6, 1.6, 1.2, C.lip, { line: 0 });                            // 嘴：一点红
      if (o.old) {                                                                     // 老人：眼角、腮上的纹
        p.line([[5.5, -37.5], [2.5, -35.5]], 0.8); p.line([[5.5, -35.5], [3, -32.5]], 0.8);
        p.line([[18, -22], [14.4, -17], [12.2, -12.5]], 0.9, { smooth: true });
      }
    }
    // 头上戴的
    if (o.hat === 'net') {
      p.shape(NET, C.net, { line: 1.3 });
      mesh(p, NET, 2.8, 1.15);
      p.band(NET_BAND, 3.2, C.net, true);                                              // 网口：一道实边
      p.ellipse(-2, -63, 6.2, 4.4, C.hair, { rot: -0.3, line: 1.2 });                // 顶上露出的发髻
      p.holeLine([[-6, -63.5], [1.6, -64.6]], 0.8);
    } else if (o.hat === 'square' || o.hat === 'gauze') {
      // 帽子底下露出来的那一圈网巾：网口一道边，上面一窄条网眼
      const strip = [[14.6, -50], [6, -49], [-6, -47], [-16, -44], [-21, -41], [-19.5, -30], [-15.5, -23], [-11, -31], [-6, -37], [0, -41], [7, -45.5]];
      p.shape(strip, C.net, { line: 1.1 });
      mesh(p, strip, 2.8, 1.15);
      p.band(NET_BAND, 3.2, C.net, true);
      const hc = o.hatColor || C.black;
      if (o.hat === 'square') {
        // 四方平定巾（形状原文没写：演绎），软的、高高的、顶是平的
        const cap = [[15.6, -48.6], [15.4, -60], [13.8, -74], [10.4, -81], [-12, -82], [-19.5, -77.6], [-22, -60], [-21.4, -42], [-14, -43.5], [-4, -46.5], [6, -48.6]];
        p.shape(cap, hc, { line: 1.6 });
        p.inside(cap, () => {
          p.dots(p.lattice(-20, -80, 14, -50, 5.2, 4.6), 0.9);                         // 纱上细细的眼
          p.holeLine([[-1, -50], [-2, -80]], 1);                                          // 方巾的棱
          p.holeLine([[9, -49], [6, -79]], 0.9);
        });
      } else {
        // 乌纱帽：前面一个矮的圆顶，后面高起一块，后面伸出一只帽翅（展角）
        p.line([[-21, -70], [-50, -73]], 2.4, { color: hc });
        const wing = [[-50, -79.5], [-62, -82.5], [-74, -80], [-77, -74], [-72, -68.5], [-60, -67], [-50, -69.5]];
        p.shape(wing, hc, { line: 1.3 });
        p.inside(wing, () => p.dots(p.lattice(-76, -82, -50, -67, 4.2, 3.8), 0.9));
        const crown = [[16, -49], [16.6, -58], [12.6, -66], [4, -70], [-6, -69.5], [-7, -78], [-12, -83], [-19.5, -81.5], [-22.6, -74], [-23.4, -60], [-22, -45], [-14, -44.5], [-4, -46.6], [6, -48.6]];
        p.shape(crown, hc, { line: 1.7 });
        p.inside(crown, () => {
          mesh(p, crown, 2.6, 0.8);                                                      // 纱：细网眼
          p.band([[16.4, -52], [4, -51.5], [-10, -49], [-23, -47.5]], 3, hc);            // 帽口一道
        });
        p.line([[-6.4, -69.4], [-7, -50]], 1.1, { color: [60, 56, 60, 0.9] });          // 前后两块的接缝
      }
    } else if (noNet) {
      const hc = o.hatColor || C.brown;
      if (o.hat === 'brim') {                                                          // 宽沿帽（演绎）
        const crown = [[12, -50], [13, -64], [8, -76], [-3, -80.5], [-14, -77], [-19, -66], [-20, -52]];
        p.shape(crown, hc, { line: 1.6 });
        p.inside(crown, () => { p.arcs(-20, -78, 14, -56, 6, 5.4, 2.2, 0.9, true); });
        p.band([[12.6, -55], [-4, -56.4], [-19.6, -55]], 3.4, [hc[0] * 0.7, hc[1] * 0.7, hc[2] * 0.7, 0.94]);
        const brim = [[-42, -49.5], [-20, -55], [10, -55.6], [37, -51.6], [12, -48.2], [-20, -47.6]];
        p.shape(brim, hc, { line: 1.4 });
      } else {                                                                         // 圆帽、短沿（演绎）
        const crown = [[13, -50], [12.4, -62], [4, -72], [-8, -73.5], [-18, -64], [-21, -50]];
        p.shape(crown, hc, { line: 1.6 });
        p.inside(crown, () => { p.holeLine([[-4, -51], [-4, -72]], 1); p.dots([[4, -62], [-12, -62], [4, -56], [-12, -56]], 1.1); });
        p.shape([[-27, -48], [-14, -53], [10, -53.4], [24, -49.4], [10, -46.8], [-14, -46.4]], hc, { line: 1.3 });
      }
    }
    // 胡子
    const bc = o.beardColor || C.hair;
    const strands = (pts, n) => { for (let i = 0; i < n; i++) p.holeLine(pts(i), 0.8, true); };
    if (o.beard === 'long') {             // 长须（老军白须、罗通花白须）
      p.shape([[17.6, -21.4], [13, -19.6], [9.6, -15], [8.8, -11.6], [11.6, -13.6], [15, -16.8], [18.6, -19]], bc, { line: 0.9 });   // 上唇
      const b = [[16.6, -15], [18.4, -10], [17.4, 2], [14.6, 18], [11, 34], [7.4, 44], [4.6, 40], [4, 24], [3, 8], [2, -2], [6, -8], [11, -10]];
      p.shape(b, bc, { line: 1 });
      strands(i => [[15 - i * 2.6, -8], [14 - i * 2.4, 10], [11.6 - i * 2, 28], [8.6 - i * 1.4, 40]], 4);
    } else if (o.beard === 'short') {     // 短须（宣府军士）
      p.shape([[17.6, -21.4], [13.6, -19.6], [10.4, -15.4], [12.6, -16.4], [16, -18.8]], bc, { line: 0.8 });
      p.shape([[16.4, -14.2], [17.6, -9], [15, -2], [9.6, 2.4], [5.6, 0], [8, -5], [12.6, -9]], bc, { line: 0.9 });
      p.holeLine([[14, -8], [10, -1]], 0.7);
    } else if (o.beard === 'goatee') {    // 山羊须（医者）
      p.line([[17.8, -21], [14, -19.4], [11.4, -16]], 1.4, { smooth: true });
      p.shape([[15.4, -13], [16.6, -8.6], [15.6, 3], [13.4, 13], [11.4, 9], [12, -1], [13, -9]], bc, { line: 0.9 });
    } else if (o.beard === 'thin') {      // 细长须（教书先生）
      p.line([[17.8, -21], [14, -19.4], [10.8, -15]], 1.4, { smooth: true });
      p.shape([[16, -13], [17.2, -8], [16, 6], [13.4, 24], [10.6, 32], [10, 18], [11.6, 2], [12.6, -8]], bc, { line: 0.9 });
      p.holeLine([[14.6, -6], [13.4, 10], [11.6, 24]], 0.7, true);
    } else if (o.beard === 'thick') {     // 络腮胡（骑马的人，演绎）
      p.shape([[19.4, -21.4], [22, -16], [21, -4], [17, 8], [10, 13], [2, 9], [-4, 0], [-6, -12], [-4, -19], [1.6, -14], [8, -10.6], [14, -14.6]], bc, { line: 1.1 });
      strands(i => [[16 - i * 4, -12 + i], [12 - i * 4, 0 + i], [8 - i * 3, 8]], 4);
    } else if (o.beard === 'mustache') {  // 八字须（步兵，演绎）
      p.shape([[18.2, -21.6], [15, -19.6], [12.4, -15], [12, -9.6], [13.8, -12.6], [16.2, -17.2]], bc, { line: 0.9 });
    }
  }
  function head(o) { return { scale: 1.25, box: [-80, -100, 130, 160], draw(p) { paintHead(p, o); } }; }

  // ---------- 手 ----------
  const FIST = { box: [-9, -4, 19, 20], draw(p) {             // 攥着的拳（守卒这些人）
    p.shape([[-3.9, -2.8], [3.7, -2.8], [6.4, 4.8], [6, 11], [2.1, 14.5], [-3.7, 13.6], [-6, 7.8]], C.skin, { line: 1.2 });
    p.shape([[3.2, 0.2], [7.9, 2], [8.5, 6.2], [5.8, 6.7]], C.skin, { line: 1 });
    for (const y of [4.5, 7.8, 11]) p.line([[-2.1, y + 0.2], [4.1, y]], 0.8, { color: [120, 80, 50, 0.85] });
  } };
  const PALM = { box: [-8, -4, 16, 24], draw(p) {             // 并着的手（长袖的人）
    p.shape([[-3.6, -2], [3.4, -2], [5.4, 5], [5.2, 12.5], [3, 17], [0.2, 16.6], [-2, 11], [-4.4, 4.5]], C.skin, { line: 1.2 });
    p.shape([[3, 0.8], [7, 3.4], [7.2, 7.4], [5, 7]], C.skin, { line: 1 });
    p.line([[0.4, 9], [1.6, 15.5]], 0.7, { color: [120, 80, 50, 0.8] });
  } };

  // ---------- 腿和脚（大家差不多，只换颜色）----------
  function legs(K, boot) {
    return {
      大腿: { box: [-12, -11, 24, 68], draw(p) {
        const l = p.limb(54, 9, 6.8, 0.6);
        p.shape(l, K.pants, { sharp: true, line: 1.5 });
        p.inside(l, () => { p.holeLine([[-0.4, 6], [0.4, 44]], 0.9); p.dots([[0, 50]], 1); }, true);
      } },
      小腿: { box: [-10, -8, 20, 64], draw(p) {
        const l = p.limb(52, 6.8, 5.2, 0.4, true);
        p.shape(l, K.pants, { sharp: true, line: 1.5 });
        const top = boot ? 12 : 26;                                // 䩺鞋：鞋帮往上加长成筒；靴子的筒更高
        const tube = [[-6.6, top], [6.6, top], [5.8, 52], [-5.8, 52]];
        p.shape(tube, K.leather, { sharp: true, line: 1.4 });
        p.band([[-5.8, top + 1], [5.8, top + 1]], 2, K.leatherDk);
        p.inside(tube, () => p.holeLine([[-1.4, top + 6], [0.6, top + 12], [-1, top + 18], [0.4, top + 23]], 0.8, true), true);
      } },
      脚: { box: [-10, -8, 42, 18], draw(p) {
        p.shape([[-7, -4.6], [6, -4.6], [13, -2.4], [21, -1.4], [25.5, -3.6], [27, 0.4], [25, 4.6], [-7, 4.6]], K.leather, { line: 1.4 });
        p.shape([[-7.4, 4.2], [25, 4.2], [27.2, 1.8], [28, 3.6], [25.6, 7.2], [-7.4, 7.4]], K.sole, { sharp: true, line: 1.1 });
      } },
    };
  }

  // ---------- 胖袄（守卒、老军、宣府军士）和冒称的人的短袍：长到膝盖，窄袖 ----------
  function coat(K) {
    return {
      身: { box: [-34, -106, 68, 164], draw(p) {
        const c = [[6, -99], [16, -92], [23, -78], [25, -56], [24, -34], [25, -8], [27, 20], [28, 44], [14, 50], [0, 52], [-14, 50], [-27, 46], [-25, 18], [-23, -8], [-22, -34], [-23, -60], [-21, -80], [-14, -94], [-4, -101]];
        p.shape(c, K.coat, { line: 1.9 });
        p.inside(c, () => {
          p.arcs(-22, -92, 24, -60, 6.4, 5.6, 2.3, 1, true);       // 胸背一排排月牙纹（絮了棉，鼓鼓的）
          for (const x of [-15, -5, 5, 15]) p.holeLine([[x, -14], [x * 1.12, 44]], 1);   // 下摆衣褶
          p.plum(-10, 4, 2.4); p.plum(0, 8, 2.4); p.plum(10, 4, 2.4);
          p.plum(-10, 26, 2.4); p.plum(0, 30, 2.4); p.plum(10, 26, 2.4);
        });
        p.band([[-26, 44], [0, 49.5], [27, 42]], 4.2, K.coatDk, true);    // 下摆一道边
        p.zigzag(-24, 45, -1, 49.6, 9, 2.4, 0.9); p.zigzag(1, 49.6, 25, 43.4, 9, -2.4, 0.9);
        p.band([[-6, -100], [3, -96], [11, -97]], 3.4, K.coatDk, true);  // 领口
        if (K.belt) {                                                     // 冒称的人系一根腰带（演绎）
          p.shape([[-24, -31], [25, -33], [25.6, -25], [-24.4, -23]], K.belt, { sharp: true, line: 1.3 });
          p.shape([[16, -34], [22, -34.4], [22.4, -23.6], [16.4, -23.4]], C.gold, { sharp: true, line: 1 });
        }
      } },
      上臂: { box: [-12, -10, 24, 62], draw(p) {
        const a = p.limb(46, 8.6, 6.6, 0.6);
        p.shape(a, K.coat, { sharp: true, line: 1.5 });
        p.inside(a, () => { p.arcs(-8, 2, 8, 12, 5.2, 4.6, 2, 0.9, true); p.holeLine([[-2.6, 16], [-2, 40]], 0.9); p.holeLine([[2.6, 16], [2, 40]], 0.9); }, true);
      } },
      下臂: { box: [-10, -8, 20, 56], draw(p) {
        const a = p.limb(42, 6.6, 5.2, -0.4, true);               // 窄袖：袖口只够伸出拳头
        p.shape(a, K.coat, { sharp: true, line: 1.5 });
        p.inside(a, () => p.holeLine([[0, 6], [0, 32]], 0.9), true);
        p.shape([[-5.4, 35], [5.4, 35], [5.8, 42], [-5.8, 42]], K.coatDk, { sharp: true, line: 1.3 });
        p.dots([[-2.8, 38.6], [0, 38.8], [2.8, 38.6]], 0.9);
      } },
      手: FIST,
    };
  }

  // ---------- 长衣（医者、教书先生）：盘领（圆领），离地五寸，袖子宽、长过手 ----------
  function robe(K) {
    return {
      身: { box: [-40, -106, 80, 204], draw(p) {
        const r = [[6, -99], [15, -93], [21, -80], [22, -56], [21, -32], [24, 0], [29, 40], [33, 76], [31, 88], [0, 92], [-31, 88], [-33, 74], [-28, 36], [-22, -2], [-20, -34], [-21, -62], [-19, -82], [-13, -95], [-4, -101]];
        p.shape(r, K.robe, { line: 1.9 });
        p.inside(r, () => {
          for (const [x0, x1] of [[-16, -24], [-6, -9], [5, 7], [15, 22]]) p.holeLine([[x0, -20], [x1, 84]], 1);
          p.arcs(-20, -92, 22, -66, 6.8, 6, 2.3, 1, true);
          p.plum(-11, 10, 2.5); p.plum(0, 16, 2.5); p.plum(11, 10, 2.5);
          p.plum(-14, 44, 2.5); p.plum(0, 50, 2.5); p.plum(14, 44, 2.5);
        });
        p.band([[-31, 86], [0, 90.5], [31, 86]], 4, K.robeDk, true);
        p.band([[-7, -101], [0, -96.5], [8, -96.5], [13, -100]], 3.6, K.robeDk, true);   // 盘领
      } },
      上臂: { box: [-12, -12, 24, 64], draw(p) {
        const a = p.limb(46, 9.4, 8.6, 0.4);
        p.shape(a, K.robe, { sharp: true, line: 1.5 });
        p.inside(a, () => { p.holeLine([[-3, 14], [-2.6, 42]], 0.9); p.holeLine([[3, 14], [2.6, 42]], 0.9); }, true);
      } },
      下臂: { box: [-24, -10, 40, 66], draw(p) {
        const s = [[-6.6, -5], [6.6, -5], [8.6, 14], [10.6, 32], [10, 42], [3, 44.5], [-6, 50], [-15, 49], [-18.5, 40], [-15, 20], [-9, 4]];
        p.shape(s, K.robe, { line: 1.5 });                     // 宽袖：袖口在手腕，下面垂着一兜
        p.inside(s, () => { p.holeLine([[0, 4], [-2, 36]], 0.9); p.holeLine([[-8, 14], [-12, 40]], 0.9, true); });
        p.band([[10, 41.5], [3, 44], [-6, 49.5]], 3.2, K.robeDk, true);
      } },
      手: PALM,
    };
  }

  // ---------- 罗通：团领衫（离地一寸）、补子（獬廌）、金鈒花带、大袖（过手复回至肘）----------
  // 补子：方的，深色底、金边；里面一只独角的獬廌（神兽的样子没有图可照：演绎），下面一道云纹
  function badge(p, x, y, s, K) {
    const sq = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
    p.shape(sq, K.badge, { sharp: true, line: 1.3 });
    p.line([[x + 1.6, y + 1.6], [x + s - 1.6, y + 1.6], [x + s - 1.6, y + s - 1.6], [x + 1.6, y + s - 1.6], [x + 1.6, y + 1.6]], 1, { color: C.gold });
    const X = u => x + u * s, Y = v => y + v * s;
    p.ellipse(X(0.48), Y(0.56), s * 0.24, s * 0.12, C.gold, { line: 0.7 });                                  // 身子
    p.ellipse(X(0.76), Y(0.38), s * 0.09, s * 0.08, C.gold, { line: 0.7 });                                   // 头
    p.line([[X(0.74), Y(0.46)], [X(0.68), Y(0.52)]], 1.6, { color: C.gold });                                // 脖子
    p.line([[X(0.78), Y(0.31)], [X(0.86), Y(0.2)], [X(0.92), Y(0.16)]], 1.1, { color: C.gold, smooth: true });   // 一只角
    for (const u of [0.32, 0.42, 0.56, 0.66]) p.line([[X(u), Y(0.62)], [X(u - 0.02), Y(0.8)]], 1.1, { color: C.gold });   // 四条腿
    p.line([[X(0.26), Y(0.54)], [X(0.14), Y(0.42)], [X(0.18), Y(0.3)]], 1, { color: C.gold, smooth: true });   // 尾巴
    p.holeLine([[X(0.12), Y(0.9)], [X(0.3), Y(0.84)], [X(0.5), Y(0.9)], [X(0.7), Y(0.84)], [X(0.88), Y(0.9)]], 0.7, true);   // 云纹
  }
  const luoParts = {
    身: { box: [-44, -106, 88, 220], draw(p) {
      const K = LUO;
      const r = [[7, -99], [17, -93], [24, -80], [26, -56], [25, -30], [28, 4], [33, 50], [37, 94], [34, 105], [0, 108], [-34, 105], [-38, 92], [-32, 44], [-26, 0], [-24, -32], [-25, -62], [-22, -84], [-14, -96], [-4, -101]];
      p.shape(r, K.robe, { line: 2 });
      p.inside(r, () => {
        for (const [x0, x1] of [[-18, -28], [-7, -11], [6, 9], [17, 26]]) p.holeLine([[x0, -10], [x1, 100]], 1.05);   // 衣褶
        p.arcs(-22, -94, 24, -86, 6.8, 6, 2.3, 1, true);                           // 肩头
        p.holeLine([[-26, 4], [-31, 60], [-35, 98]], 0.9, true);                   // 摆（两侧的褶）
        p.plum(-12, 14, 2.6); p.plum(12, 14, 2.6); p.plum(0, 30, 2.6); p.plum(-14, 58, 2.6); p.plum(14, 58, 2.6); p.plum(0, 76, 2.6);
      });
      p.band([[-34, 103], [0, 106.5], [34, 103]], 4.2, K.robeDk, true);           // 下摆
      p.band([[-8, -101], [-1, -95.5], [8, -95], [14, -99]], 4, K.robeDk, true);  // 团领：圆领
      badge(p, 4, -84, 21, K);                                                       // 胸前的补子
      p.shape([[-25.4, -84], [-17, -84], [-17, -63], [-25.8, -63]], K.badge, { sharp: true, line: 1.2 });   // 背后的补子：侧着只看得见一条
      p.line([[-24, -82.4], [-18.6, -82.4], [-18.6, -64.6], [-24.2, -64.6]], 0.9, { color: C.gold });
      // 束带：金鈒花带，前高后低、松松地挂着，比袍子往外支出来一点
      const belt = [[31, -32], [31, -24.6], [-28, -10.4], [-28.4, -17.6]];
      p.shape(belt, C.gold, { sharp: true, line: 1.4 });
      for (let i = 0; i < 6; i++) {
        const t = (i + 0.5) / 6, bx = 31 + (-28 - 31) * t, by = -28.4 + (-14 + 28.4) * t;
        p.shape([[bx - 3.6, by - 3.2], [bx + 3.6, by - 4], [bx + 3.6, by + 3.6], [bx - 3.6, by + 4.2]], [196, 146, 52, 0.92], { sharp: true, line: 0.9 });
        p.plum(bx, by + 0.2, 1.6, 4);                                               // 鈒花：牌子上凿的小花
      }
    } },
    头: head({ old: true, hat: 'gauze', hatColor: LUO.hat, beard: 'long', beardColor: C.grey, brow: [70, 66, 62, 0.92] }),
    上臂: { box: [-13, -12, 26, 64], draw(p) {
      const a = p.limb(46, 10, 9.6, 0.3);
      p.shape(a, LUO.robe, { sharp: true, line: 1.5 });
      p.inside(a, () => { p.holeLine([[-3.4, 14], [-3, 42]], 0.9); p.holeLine([[3.4, 14], [3, 42]], 0.9); p.plum(0, 28, 2.2); }, true);
    } },
    下臂: { box: [-26, -10, 42, 72], draw(p) {
      const s = [[-7.2, -5], [7.2, -5], [10.4, 16], [12.4, 36], [11.6, 46], [3.4, 49], [-8, 56], [-19.5, 52], [-22, 40], [-17, 18], [-10.4, 2]];
      p.shape(s, LUO.robe, { line: 1.6 });                                         // 大袖
      p.inside(s, () => { p.holeLine([[-9, 12], [-15, 44]], 0.9, true); p.plum(-8, 30, 2.2); });
      const fold = [[7.4, 4], [11.2, 12], [12.6, 36], [11.6, 45.6], [4.4, 47.4], [3.6, 30], [4.6, 12]];
      p.shape(fold, LUO.lining, { line: 1.1 });                                    // 袖子过手、折回来一直到肘：手腕到肘那一段是双层
      p.inside(fold, () => p.holeLine([[7.6, 10], [8.4, 42]], 0.8));
      p.band([[11.6, 45.4], [3.4, 48.6], [-8, 55.4]], 3.4, LUO.robeDk, true);
    } },
    手: PALM,
  };
  Object.assign(luoParts, (function () { const l = legs(LUO, true); return { 大腿: l.大腿, 小腿: l.小腿, 脚: l.脚 }; })());

  // ---------- 姿势：从 content/motion/poses.js 来（它在这个文件后面才加载，所以用到时再取）----------
  const FALLBACK = { idle: { body: 2, head: -2, armF1: 8, armF2: 10, armB1: -8, armB2: 8, legF1: 8, legF2: -4, legB1: -6, legB2: -4 } };
  function def(name, family, parts, palette, extra) {
    const d = Object.assign({ name, family, size: Object.assign({}, SIZE), parts, palette }, extra || {});
    Object.defineProperty(d, 'poses', {
      get() { const M = window.Motion; return (M && M.poses && M.poses[family === 'rider' ? 'man' : family]) || FALLBACK; },
      enumerable: true,
    });
    return d;
  }
  const soldierBody = Object.assign(coat(SOLDIER), legs(SOLDIER));

  const defs = {
    // 守卒（玩家）：网巾；红胖袄齐膝窄袖；袴；䩺鞋；不披甲。年轻，空脸
    shouzu: def('shouzu', 'man', Object.assign({}, soldierBody, { 头: head({ hat: 'net' }) }), SOLDIER),
    // 老军：守卒的身子，换一个头（白须，老）——演绎
    laojun: def('laojun', 'man', Object.assign({}, soldierBody, { 头: head({ old: true, hat: 'net', beard: 'long', beardColor: C.white, brow: [200, 194, 180, 0.92] }) }), SOLDIER),
    // 宣府逃来的军士：守卒的身子，换一个头（短须）
    junshi: def('junshi', 'man', Object.assign({}, soldierBody, { 头: head({ hat: 'net', beard: 'short' }) }), SOLDIER),
    // 医者、教书先生：共用一个长衣身子，换头、换色（身份是演绎）
    yizhe: def('yizhe', 'robe', Object.assign(robe(DOCTOR), legs(DOCTOR), { 头: head({ hat: 'square', hatColor: DOCTOR.cap, beard: 'goatee' }) }), DOCTOR),
    xiansheng: def('xiansheng', 'robe', Object.assign(robe(TEACHER), legs(TEACHER), { 头: head({ old: true, hat: 'square', hatColor: TEACHER.cap, beard: 'thin', beardColor: [70, 66, 62, 0.9] }) }), TEACHER),
    // 罗通：约六十岁的文官（脸是演绎）
    luotong: def('luotong', 'official', luoParts, LUO),
    // 持长矛的步兵：白天举龙旂或驾牌，夜里拿长矛（帽子底下没有网巾；穿戴是演绎）
    bubing: def('bubing', 'man', Object.assign(coat(FOOT), legs(FOOT), { 头: head({ solid: true, faceColor: [176, 116, 74, 0.86], hat: 'cap', hatColor: FOOT.hat, beard: 'mustache' }) }), FOOT),
    // 骑马的人：连马一起画（马在下面单独做）。帽子底下没有网巾——近看的破绽（穿戴是演绎）
    qima: def('qima', 'rider', Object.assign(coat(RIDER), legs(RIDER, true), { 头: head({ solid: true, faceColor: [168, 104, 64, 0.86], hat: 'brim', hatColor: RIDER.hat, beard: 'thick' }) }), RIDER),
  };

  // =============================================================
  // 马（骑马的人底下那匹）。人的骨架画不了马，这里另做一副：前身、后身、马头、四条腿（每条两节）。
  // 角度：前身、后身、马头正数 = 往下低；腿正数 = 往前摆（和人的腿一样）。马走的动作在 content/motion/moves.js 的 horseWalk。
  // 马的样子（栗色、鞍鞯、辔头）史料里查不到：演绎。
  // =============================================================
  const HC = { body: [128, 80, 46, 0.82], mane: [30, 22, 20, 0.9], hoof: [36, 28, 24, 0.94], saddle: [126, 52, 34, 0.9], cloth: [52, 64, 96, 0.84], bridle: [170, 50, 36, 0.9], strap: [70, 44, 28, 0.92] };
  const horseParts = {
    前身: { draw(p) {
      const fr = [[-8, -12], [20, -14], [48, -22], [64, -26], [82, -32], [102, -50], [122, -76], [138, -100], [147, -112], [158, -110], [163, -98], [156, -76], [147, -52], [141, -24], [135, 4], [125, 30], [108, 48], [86, 56], [50, 60], [14, 62], [-8, 62]];
      p.shape(fr, HC.body, { line: 2 });
      p.inside(fr, () => {
        p.holeLine([[118, -62], [125, -32], [119, 0]], 1.1, true);
        p.holeLine([[96, 0], [110, 24], [100, 42]], 1.1, true);
        p.arcs(76, -14, 136, 26, 7, 6, 2.4, 1, true);
        p.plum(30, 26, 3); p.plum(58, 34, 3); p.plum(82, 18, 3);
        p.dots(p.lattice(0, 50, 100, 56, 6, 6), 1);
      });
      const mane = [[58, -24], [76, -36], [96, -56], [116, -82], [132, -104], [146, -115], [151, -104], [142, -91], [128, -70], [112, -46], [92, -28], [72, -17]];
      p.shape(mane, HC.mane, { line: 1.2 });
      p.inside(mane, () => { for (let i = 0; i < 8; i++) { const x = 66 + i * 10.5, y = -24 - i * 11.4; p.holeLine([[x, y], [x + 9, y + 14]], 0.9); } });
      const cloth = [[-44, -14], [52, -18], [55, 26], [-46, 28]];               // 鞍鞯
      p.shape(cloth, HC.cloth, { sharp: true, line: 1.5 });
      p.inside(cloth, () => { p.rings(p.lattice(-38, -6, 48, 20, 12, 10), 2.4, 1); });
      p.band([[-46, 26], [55, 24]], 3, C.gold);
      const saddle = [[-36, -32], [-30, -16], [0, -12], [30, -14], [44, -22], [48, -34], [40, -27], [20, -23], [0, -22], [-20, -23], [-30, -27]];
      p.shape(saddle, HC.saddle, { line: 1.5 });
      p.line([[8, -14], [10, 42]], 2.4, { color: HC.strap });                    // 镫带和镫
      p.shape([[2, 42], [18, 42], [16, 50], [4, 50]], C.gold, { line: 1.2 });
      p.band([[118, 10], [96, 30], [70, 44]], 2.4, HC.bridle, true);             // 胸带
    } },
    后身: { draw(p) {
      const tail = [[-146, -12], [-160, -8], [-172, 12], [-178, 44], [-180, 78], [-174, 102], [-166, 104], [-166, 80], [-160, 50], [-154, 24], [-148, 4]];
      p.shape(tail, HC.mane, { line: 1.2 });
      p.inside(tail, () => { for (let i = 0; i < 4; i++) p.holeLine([[-152 - i * 4, -2], [-162 - i * 3, 40], [-166 - i * 2, 96]], 0.9, true); });
      const rr = [[-4, -12], [-30, -12], [-60, -15], [-92, -21], [-118, -23], [-138, -15], [-152, 0], [-156, 18], [-150, 38], [-136, 52], [-112, 60], [-80, 62], [-40, 62], [-4, 62]];
      p.shape(rr, HC.body, { line: 2 });
      p.inside(rr, () => {
        p.holeLine([[-120, -6], [-142, 10], [-138, 34], [-118, 46]], 1.1, true);
        p.arcs(-142, -16, -96, 8, 7, 6, 2.4, 1, true);
        p.plum(-100, 12, 3); p.plum(-74, 32, 3); p.plum(-46, 22, 3);
        p.dots(p.lattice(-100, 50, -6, 56, 6, 6), 1);
      });
    } },
    马头: { draw(p) {
      p.shape([[-4, -10], [-2, -28], [5, -31], [9, -14]], HC.body, { line: 1.3 });        // 耳朵
      const hd = [[-8, -6], [2, -14], [14, -12], [32, -2], [50, 14], [63, 30], [69, 44], [65, 54], [55, 57], [43, 51], [29, 43], [15, 35], [3, 25], [-7, 11]];
      p.shape(hd, HC.body, { line: 1.9 });
      p.inside(hd, () => { p.holeLine([[20, 6], [36, 22], [46, 36]], 1, true); p.holeLine([[4, 6], [12, 22]], 0.9, true); });
      p.ellipse(15, 2, 4.2, 3, p.HOLE, { line: 1.1 });
      p.ellipse(16, 2, 1.6, 1.6, HC.mane, { line: 0 });
      p.line([[60, 38], [63, 42], [60, 46]], 1.1, { smooth: true });                      // 鼻孔
      p.line([[56, 54], [47, 50]], 1.1);
      p.band([[6, -10], [14, 14], [26, 38]], 2.6, HC.bridle, true);                       // 辔头
      p.band([[14, 14], [46, 30]], 2.2, HC.bridle);
      p.band([[44, 26], [52, 46]], 2.4, HC.bridle);
      p.ellipse(48, 47, 3, 3, C.gold, { line: 1 });
      p.shape([[0, -12], [10, -15], [14, -6], [6, -3]], HC.mane, { line: 1 });             // 额前一撮鬃
    } },
    前腿上: { draw(p) { const l = p.limb(64, 13, 7.6, 1.5); p.shape(l, HC.body, { sharp: true, line: 1.6 }); p.inside(l, () => p.holeLine([[0, 10], [1, 50]], 0.9), true); } },
    前腿下: { draw(p) {
      const l = p.limb(50, 7.6, 6, 0, true); p.shape(l, HC.body, { sharp: true, line: 1.5 });
      p.ellipse(0, 50, 7, 6, HC.body, { line: 1.4 });
      p.shape([[-5, 52], [6, 52], [11, 62], [-7, 62]], HC.hoof, { sharp: true, line: 1.3 });
    } },
    后腿上: { draw(p) { const l = p.limb(66, 16, 7.6, -4); p.shape(l, HC.body, { sharp: true, line: 1.6 }); p.inside(l, () => p.holeLine([[-4, 10], [-2, 54]], 0.9, true), true); } },
    后腿下: { draw(p) {
      const l = p.limb(48, 7.6, 6, 0, true); p.shape(l, HC.body, { sharp: true, line: 1.5 });
      p.ellipse(0, 48, 7, 6, HC.body, { line: 1.4 });
      p.shape([[-5, 50], [6, 50], [11, 60], [-7, 60]], HC.hoof, { sharp: true, line: 1.3 });
    } },
  };
  const HORSE = { name: 'horse', parts: horseParts };
  // 关节：挂在谁身上、挂在哪一点；body = 身子那种（角度正数往下转），其余是腿；back = 远的那一侧（画暗）
  const HJ = {
    rear:  { part: '后身', parent: null, at: [0, 0], body: true },
    front: { part: '前身', parent: null, at: [0, 0], body: true },
    head:  { part: '马头', parent: 'front', at: [150, -104], body: true },
    fB1: { part: '前腿上', parent: 'front', at: [100, 44], back: true },
    fB2: { part: '前腿下', parent: 'fB1', at: [0, 64], back: true },
    hB1: { part: '后腿上', parent: 'rear', at: [-114, 44], back: true },
    hB2: { part: '后腿下', parent: 'hB1', at: [0, 66], back: true },
    fF1: { part: '前腿上', parent: 'front', at: [106, 44] },
    fF2: { part: '前腿下', parent: 'fF1', at: [0, 64] },
    hF1: { part: '后腿上', parent: 'rear', at: [-108, 44] },
    hF2: { part: '后腿下', parent: 'hF1', at: [0, 66] },
  };
  const HJ_NAMES = Object.keys(HJ);
  const HORSE_ORDER = ['fB1', 'fB2', 'hB1', 'hB2', 'rear', 'front', 'head', 'fF1', 'fF2', 'hF1', 'hF2'];
  const HORSE_BASE = { hF1: -10, hF2: 10, hB1: -10, hB2: 10, head: 0 };       // 站着时后腿本来就往后斜一点
  const HOOF = { fF2: 62, fB2: 62, hF2: 60, hB2: 60 };
  const HORSE_SCALE = 1.06;                                                    // 马比人：骑上去比券门（1.3H）高，进不去
  const HW = 600, HH = 440, HAX = 300, HAY = 420;                              // 马拼在自己的小画布上：宽、高、地面中点

  function mul(m, n) {
    return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
      m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  }
  // 算马每块的位置；hb = 马背中间（前后身的接头）离地多高（最低的那只蹄子刚好踩地）
  function solveHorse(hp) {
    const M = {};
    for (const j of HJ_NAMES) {
      const J = HJ[j], ang = (HORSE_BASE[j] || 0) + ((hp && hp[j]) || 0);
      const r = U.rad(J.body ? ang : -ang), c = Math.cos(r), s = Math.sin(r);
      const local = [c, s, -s, c, J.at[0], J.at[1]];
      M[j] = J.parent ? mul(M[J.parent], local) : local;
    }
    let hb = 0;
    for (const j in HOOF) { const m = M[j]; hb = Math.max(hb, m[3] * HOOF[j] + m[5]); }
    return { M, hb };
  }
  // 马拼到这个骑马人自己的小画布上（姿势没变就不重拼）
  function composeHorse(a, H, res) {
    const st = a._horseCv || (a._horseCv = { canvas: document.createElement('canvas'), soft: document.createElement('canvas'), sig: '', res: 0 });
    let sig = res.toFixed(2) + '|' + (Puppet.gen || 0);
    for (const j of HJ_NAMES) sig += '|' + H.M[j][4].toFixed(1) + ',' + H.M[j][0].toFixed(3);
    if (sig === st.sig) return st;
    st.sig = sig;
    if (st.res !== res) { st.canvas.width = Math.ceil(HW * res); st.canvas.height = Math.ceil(HH * res); st.soft.width = Math.ceil(HW / 8); st.soft.height = Math.ceil(HH / 8); st.res = res; }
    const o = st.canvas.getContext('2d'), s = st.soft.getContext('2d');
    o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, st.canvas.width, st.canvas.height);
    s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, st.soft.width, st.soft.height);
    const hs = HORSE_SCALE;
    for (const j of HORSE_ORDER) {
      const J = HJ[j];
      const sp = Puppet.sprite(HORSE, J.part, !!J.back, false, res * hs);
      const B = [hs, 0, 0, hs, HAX, HAY - hs * H.hb], T = mul(B, H.M[j]);
      if (!sp) continue;
      o.setTransform(res * T[0], res * T[1], res * T[2], res * T[3], res * T[4], res * T[5]);
      o.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h);
      const q = 1 / 8;
      s.setTransform(q * T[0], q * T[1], q * T[2], q * T[3], q * T[4], q * T[5]);
      s.drawImage(sp.lo, sp.x, sp.y, sp.lw, sp.lh);
    }
    return st;
  }
  // 转身时显示的朝向：皮影的转身是翻个面，翻到一半影子最窄（只骑马的人自己画，所以只管它）
  function shownFacing(a) {
    const want = a.facing < 0 ? -1 : 1, now = performance.now();
    const st = a._flip || (a._flip = { f: want, from: want, t0: 0 });
    if (want !== st.f) { st.from = st.f; st.f = want; st.t0 = now; }
    const u = U.clamp((now - st.t0) / 320, 0, 1);
    if (u >= 1) return want;
    const v = st.from * Math.cos(Math.PI * u);
    return Math.abs(v) < 0.06 ? 0.06 * (u < 0.5 ? st.from : want) : v;
  }

  // 自己画的影人（骑马的人、步兵）：Stage 的 Actor 见到 def.draw 就不建 inst，这里第一次画时补上，
  // 这以后 Actor 照常每帧调 Motion.step、Puppet.update
  function ensureInst(a, d, pose) {
    if (!a.inst) { a.inst = Puppet.create(d); if (pose && d.poses && d.poses[pose]) Puppet.snap(a.inst, pose); }
    return a.inst;
  }

  // 骑马的人：先画马，再把人摆到鞍上（人照常用 Puppet.draw 画，签子也是它画的）
  defs.qima.draw = function (ctx, a, now, light) {
    if (a.visible === false) return;
    ensureInst(a, this, 'ride');
    const sc = (a.scale || 1) * (this.size.scale || 1);
    const fv = shownFacing(a), alpha = a.alpha === undefined ? 1 : a.alpha;
    const hp = (a._mo && a._mo.horse) || null;
    const H = solveHorse(hp);
    const res = Math.min(2.5, Math.max(1, ((typeof Game !== 'undefined' && Game.pixelScale) || 1) * sc));
    const st = composeHorse(a, H, res);
    ctx.save();
    ctx.translate(a.x, a.y); ctx.scale(fv, 1);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.45 * alpha;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(st.soft, -HAX * sc, -HAY * sc, st.soft.width * 8 * sc, st.soft.height * 8 * sc);
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(st.canvas, 0, 0, st.canvas.width, st.canvas.height, -HAX * sc, -HAY * sc, HW * sc, HH * sc);
    ctx.restore();
    // 鞍上那一点 → 人的胯
    const m = H.M.front, sx = 4, sy = -20;
    const qx = m[0] * sx + m[2] * sy + m[4], qy = m[1] * sx + m[3] * sy + m[5];
    const hip = Puppet.hipHeight(a.inst);
    const rx = a.x + fv * sc * HORSE_SCALE * qx, ry = a.y + sc * HORSE_SCALE * (qy - H.hb) + hip * sc;
    a._drawX = rx; a._drawY = ry; a._drawF = fv; a._drawAt = now;
    Puppet.draw(ctx, a.inst, rx, ry, fv, { scale: a.scale || 1, alpha, rodShow: a.rodShow });
    // 缰绳：从人的前手到马嘴
    const hm = H.M.head, bx = hm[0] * 48 + hm[2] * 47 + hm[4], by = hm[1] * 48 + hm[3] * 47 + hm[5];
    const bit = [a.x + fv * sc * HORSE_SCALE * bx, a.y + sc * HORSE_SCALE * (by - H.hb)];
    const hd = hand(a, 'F');
    if (hd) {
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = alpha;
      ctx.strokeStyle = 'rgba(60,34,20,0.85)'; ctx.lineWidth = Math.max(1, 1.6 * sc); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hd.x, hd.y); ctx.quadraticCurveTo((hd.x + bit[0]) / 2, Math.max(hd.y, bit[1]) + 18 * sc, bit[0], bit[1]); ctx.stroke();
      ctx.restore();
    }
  };

  // 持长矛的步兵：照常画，夜里持过矛（act 是 spearWalk、charge）以后手里一直有矛；手里另拿着景片时不画矛
  defs.bubing.draw = function (ctx, a, now, light) {
    if (a.visible === false) return;
    ensureInst(a, this);
    const alpha = a.alpha === undefined ? 1 : a.alpha;
    a._drawX = a.x; a._drawY = a.y; a._drawF = a.facing < 0 ? -1 : 1; a._drawAt = now;
    Puppet.draw(ctx, a.inst, a.x, a.y, a._drawF, { scale: a.scale || 1, alpha, rodShow: a.rodShow });
    const other = a._carryAt && performance.now() - a._carryAt < 400;
    if ((a._spear || a.act === 'spearWalk' || a.act === 'charge') && !other) {
      const pt = hand(a, 'F');
      if (pt) {
        ctx.save();
        ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'multiply';
        ctx.translate(pt.x, pt.y); ctx.scale(pt.f * pt.sc, pt.sc); ctx.rotate(U.rad(a._propAngle || 0));
        drawSpear(ctx);
        ctx.restore();
      }
    }
  };

  // =============================================================
  // 影人身上某一点在层里的位置（P3 用：手在哪、桶口在哪、说话从哪冒）
  // =============================================================
  function pointOf(a, joint, px, py) {
    const inst = a && a.inst;
    if (!inst || !inst.M || !inst.M[joint]) return null;
    const custom = a._drawAt !== undefined && inst.def.draw;
    const x = custom ? a._drawX : a.x, y = custom ? a._drawY : a.y, f = custom ? a._drawF : (a.facing < 0 ? -1 : 1);
    const sc = (a.scale || 1) * (inst.def.size.scale || 1), m = inst.M[joint], hip = Puppet.hipHeight(inst);
    return { x: x + f * sc * (m[0] * px + m[2] * py + m[4]), y: y + sc * (m[1] * px + m[3] * py + m[5] - hip), f, sc, m };
  }
  function hand(a, which) { return pointOf(a, which === 'B' ? 'handB' : 'handF', 0, 8); }

  // =============================================================
  // 景片（道具）。每样 { draw(ctx, actor, now, light) }，单放时画在 actor.x, actor.y；有 actor.holder 就跟着那个人的手
  // =============================================================
  // 拿在手里时，影人摆什么手势（content/motion/moves.js 的 Motion.step 用）
  const HOLD = { tong: 'carry', longqi: 'banner', jiapai: 'placard', changmao: 'spear', huoba: 'torch' };
  const cache = {};
  // 不会变的景片画一次存成小图：box = [左, 上, 宽, 高]（景片自己的坐标）
  function still(name, box, paint) {
    return function (ctx) {
      let c = cache[name];
      if (!c) {
        const res = 2, cv = document.createElement('canvas');
        cv.width = Math.ceil(box[2] * res); cv.height = Math.ceil(box[3] * res);
        const o = cv.getContext('2d');
        o.setTransform(res, 0, 0, res, -box[0] * res, -box[1] * res);
        const keep = Pen.o; Pen.o = o; paint(Pen); Pen.o = keep;
        c = cache[name] = cv;
      }
      ctx.drawImage(c, box[0], box[1], box[2], box[3]);
    };
  }
  const WOOD = [128, 86, 48, 0.92];
  const drawSpear = still('changmao', [-12, -380, 24, 456], p => {             // 长矛：杆、芦叶形的矛头（敌兵的：演绎）
    p.shape([[-2.6, 72], [2.6, 72], [2.6, -330], [-2.6, -330]], WOOD, { sharp: true, line: 1.3 });
    p.shape([[0, -374], [6.4, -352], [5.2, -337], [0, -330], [-5.2, -337], [-6.4, -352]], [206, 202, 192, 0.62], { line: 1.4 });
    p.holeLine([[0, -368], [0, -336]], 0.8);
    p.shape([[-3.6, -333], [3.6, -333], [3.2, -316], [-3.2, -316]], [60, 50, 44, 0.92], { sharp: true, line: 1 });
  });
  const drawBanner = still('longqi', [-112, -436, 128, 500], p => {            // 龙旂（形状、颜色查不到：演绎）
    p.shape([[-2.8, 60], [2.8, 60], [2.8, -400], [-2.8, -400]], WOOD, { sharp: true, line: 1.3 });
    p.shape([[0, -430], [5.6, -410], [0, -398], [-5.6, -410]], C.gold, { line: 1.2 });
    const flag = [[-3, -392], [-98, -388], [-104, -336], [-96, -282], [-3, -256]];
    p.shape(flag, [214, 170, 56, 0.82], { line: 1.6 });
    p.inside(flag, () => {
      p.line([[-22, -300], [-36, -326], [-58, -310], [-74, -340], [-60, -366], [-40, -360]], 3.2, { color: [168, 46, 30, 0.88], smooth: true });   // 龙身
      p.ellipse(-36, -362, 7, 5, [168, 46, 30, 0.88], { line: 1 });                                                                               // 龙头
      p.dots([[-34, -363]], 1.2);
      p.holeLine([[-30, -312], [-52, -322], [-66, -348]], 0.8, true);
      p.plum(-80, -300, 3); p.plum(-20, -370, 3);
    });
    p.band([[-98, -388], [-104, -336], [-96, -282]], 4, [168, 46, 30, 0.88], true);          // 外沿一道红边
    p.zigzag(-100, -384, -104, -340, 7, 3, 0.9); p.zigzag(-104, -332, -97, -286, 7, 3, 0.9);
    for (const y of [-386, -340, -294, -262]) p.ellipse(0, y, 4, 3, C.gold, { line: 0.9 });  // 旂系在杆上的环
  });
  const drawPlacard = still('jiapai', [-36, -264, 72, 310], p => {            // 驾牌（形状查不到：演绎；牌上不写字）
    p.shape([[-2.6, 40], [2.6, 40], [2.6, -150], [-2.6, -150]], WOOD, { sharp: true, line: 1.3 });
    const tab = [[-29, -252], [29, -252], [29, -152], [-29, -152]];
    p.shape(tab, [150, 40, 30, 0.86], { sharp: true, line: 1.6 });
    p.line([[-24, -247], [24, -247], [24, -157], [-24, -157], [-24, -247]], 1.6, { color: C.gold });
    p.inside(tab, () => { p.holeLine([[-14, -232], [-4, -226], [-12, -218], [0, -212]], 0.9, true); p.holeLine([[14, -186], [4, -180], [12, -172], [0, -166]], 0.9, true); });
    p.shape([[-33, -258], [33, -258], [29, -250], [-29, -250]], C.gold, { sharp: true, line: 1.1 });
  });
  const drawStick = still('huoba', [-14, -140, 28, 186], p => {               // 火把的杆和缠头（火苗每帧现画）
    p.shape([[-2.8, 40], [2.8, 40], [3.4, -110], [-3.4, -110]], WOOD, { sharp: true, line: 1.3 });
    const wrap = [[-9, -110], [9, -110], [11, -136], [-11, -136]];
    p.shape(wrap, [70, 46, 30, 0.92], { sharp: true, line: 1.3 });
    p.inside(wrap, () => { for (let y = -132; y < -110; y += 6) p.holeLine([[-11, y], [11, y + 4]], 0.8); }, true);
  });
  const drawBundle = still('caoshu', [-86, -26, 172, 52], p => {              // 草束和木板（敌兵扛来攻关的：实录“運板木草束”）
    const plank = [[-82, -6], [82, -12], [82, 2], [-82, 8]];
    p.shape(plank, [140, 96, 56, 0.88], { sharp: true, line: 1.4 });
    p.inside(plank, () => { p.holeLine([[-70, 0], [-10, -3], [60, -6]], 0.8, true); }, true);
    const straw = [[-62, -10], [60, -18], [66, 0], [60, 16], [-58, 20], [-66, 6]];
    p.shape(straw, [196, 160, 80, 0.82], { line: 1.3 });
    p.inside(straw, () => { for (let i = -4; i <= 4; i++) p.line([[-60, i * 3.6 + 2], [60, i * 3.6 - 3]], 0.7, { color: [140, 104, 40, 0.8] }); });
    p.band([[-30, -14], [-28, 18]], 3, [110, 76, 36, 0.92]); p.band([[28, -16], [30, 16]], 3, [110, 76, 36, 0.92]);
  });
  function flame(ctx, now) {                                                   // 火苗：每帧现画，一跳一跳
    const t = now || 0;
    const fl = i => Math.sin(t * (9 + i * 3.7) + i * 1.7);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, -150, 2, 0, -150, 70);
    g.addColorStop(0, 'rgba(255,190,90,0.45)'); g.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -150, 70, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    const h = 40 + 6 * fl(0), w = 13;
    ctx.fillStyle = 'rgba(236,120,40,0.88)';
    ctx.beginPath(); ctx.moveTo(-w, -134); ctx.quadraticCurveTo(-w * 1.2, -134 - h * 0.5, 3 * fl(1), -134 - h);
    ctx.quadraticCurveTo(w * 1.1, -134 - h * 0.45, w, -134); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,226,150,0.92)';
    ctx.beginPath(); ctx.moveTo(-w * 0.5, -134); ctx.quadraticCurveTo(-w * 0.6, -134 - h * 0.35, 2 * fl(2), -134 - h * 0.66);
    ctx.quadraticCurveTo(w * 0.55, -134 - h * 0.3, w * 0.5, -134); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function bucket(ctx, water) {                                                // 水桶：桶里的水透过皮子看得见，所以每帧现画
    const keep = Pen.o; Pen.o = ctx;
    const p = Pen, body = [[-18, 20], [18, 20], [15, 60], [-15, 60]];
    p.line([[-17, 22], [-14, 7], [0, 0], [14, 7], [17, 22]], 2, { smooth: true, color: [50, 40, 34, 0.92] });   // 提梁
    p.shape(body, [150, 104, 60, 0.86], { sharp: true, line: 1.5 });
    if (water > 0.01) p.inside(body, () => { const top = 60 - 38 * U.clamp(water, 0, 1); p.shape([[-20, top], [20, top], [20, 62], [-20, 62]], [110, 160, 196, 0.6], { sharp: true, line: 0 }); }, true);
    p.inside(body, () => { for (const x of [-9, 0, 9]) p.holeLine([[x, 22], [x * 0.85, 58]], 0.8); }, true);
    p.band([[-17.4, 28], [17.4, 28]], 2.4, [60, 46, 36, 0.92]); p.band([[-15.8, 52], [15.8, 52]], 2.4, [60, 46, 36, 0.92]);
    Pen.o = keep;
  }
  function ice(ctx, a) {                                                       // 冰：从墙头往下长（q.grow 0~1）
    const w = a.w || 340, h = (a.h || 540) * U.clamp(a.grow === undefined ? 1 : a.grow, 0, 1);
    if (h < 2) return;
    const pts = [[-w / 2, 0], [w / 2, 0]];
    const n = Math.max(4, Math.round(w / 34));
    for (let i = n; i >= 0; i--) {                                             // 下沿一根根冰溜子，长短不齐
      const x = -w / 2 + w * i / n, dip = (i % 3 === 0 ? 1 : i % 2 ? 0.86 : 0.93);
      pts.push([x, h * dip], [x - w / n / 2, h * (dip - 0.06)]);
    }
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (const q of pts.slice(1)) ctx.lineTo(q[0], q[1]);
    ctx.closePath();
    ctx.fillStyle = 'rgba(214,234,244,0.55)'; ctx.fill();
    ctx.strokeStyle = 'rgba(90,120,140,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {                                              // 亮的竖纹：水往下流着冻住的
      const x = -w / 2 + w * (i + 0.5) / 5 + 6 * Math.sin(i * 2.3);
      ctx.beginPath(); ctx.moveTo(x, 6); ctx.lineTo(x + 4 * Math.sin(i), h * 0.8); ctx.stroke();
    }
  }

  // butt = 单放时，景片原点往上挪多少（杆子插在地上、桶放在地上）
  const PROP_SPEC = {
    changmao: { butt: 72, paint: (ctx) => drawSpear(ctx) },
    longqi:   { butt: 60, paint: (ctx) => drawBanner(ctx) },
    jiapai:   { butt: 40, paint: (ctx) => drawPlacard(ctx) },
    huoba:    { butt: 40, paint: (ctx, a, now) => { drawStick(ctx); flame(ctx, now); } },
    tong:     { butt: 60, paint: (ctx, a) => bucket(ctx, a.water || 0) },
    caoshu:   { butt: 18, shoulder: true, paint: (ctx) => drawBundle(ctx) },
    bing:     { ice: true },
  };
  function propDef(name) {
    const S = PROP_SPEC[name];
    return {
      name, prop: true, size: Object.assign({}, SIZE), parts: {}, poses: { idle: {} },   // 后面这几样只为了 Puppet.create 不出错
      draw(ctx, a, now, light) {
        if (a.visible === false) return;
        ctx.save();
        ctx.globalAlpha = a.alpha === undefined ? 1 : a.alpha;
        if (S.ice) { ctx.translate(a.x, a.y); ice(ctx, a); ctx.restore(); return; }
        const h = a.holder;
        let x = a.x, y = a.y, f = a.facing < 0 ? -1 : 1, sc = a.scale || 1, ang = a.angle || 0, held = false;
        if (h && h.inst && h.inst.M && h.visible !== false) {
          const pt = S.shoulder ? pointOf(h, 'body', -6, -92) : hand(h, a.hand);
          if (pt) {
            held = true; x = pt.x; y = pt.y; f = pt.f; sc = pt.sc;
            ang = S.shoulder ? -28 + (h.inst.cur.body || 0) : (h._propAngle || 0);
            h._carry = name; h._carryAt = performance.now();
          }
        }
        ctx.translate(x, y); ctx.scale(f * sc, sc); ctx.rotate(U.rad(ang));
        if (!held) ctx.translate(0, -S.butt);
        ctx.globalCompositeOperation = 'multiply';
        S.paint(ctx, a, now, light);
        ctx.restore();
      },
    };
  }
  const props = {};
  for (const n in PROP_SPEC) props[n] = propDef(n);
  // 桶口在哪（泼水时水从这里出来）：{ x, y, ang 桶歪了多少度, f 朝向 }
  function mouth(q) {
    const h = q && q.holder, pt = h ? hand(h, q.hand) : null;
    if (!pt) return { x: q.x, y: q.y - 40, ang: 0, f: 1 };
    const ang = U.rad(h._propAngle || 0), dy = 20;
    return { x: pt.x - pt.f * pt.sc * dy * Math.sin(ang), y: pt.y + pt.sc * dy * Math.cos(ang), ang: h._propAngle || 0, f: pt.f };
  }

  // =============================================================
  // 近看：直接用笔画（不存小图），放多大都清楚
  // =============================================================
  const ORDER = [['armB1', '上臂', 1], ['armB2', '下臂', 1], ['handB', '手', 1], ['legB1', '大腿', 1], ['legB2', '小腿', 1], ['footB', '脚', 1],
    ['legF1', '大腿', 0], ['legF2', '小腿', 0], ['footF', '脚', 0], ['body', '身', 0], ['head', '头', 0], ['armF1', '上臂', 0], ['armF2', '下臂', 0], ['handF', '手', 0]];
  const sharpInst = {};
  function instOf(who) {
    if (who && who.inst) return who.inst;
    if (!sharpInst[who]) sharpInst[who] = Puppet.create(defs[who]);
    return sharpInst[who];
  }
  // 整个影人：x, y = 脚底中间，scale 放大倍数，opt.facing
  function drawSharp(ctx, who, x, y, scale, opt) {
    opt = opt || {};
    const inst = instOf(who), d = inst.def, M = Puppet.solve(inst), hip = Puppet.hipHeight(inst);
    const f = opt.facing || 1, k = scale * (d.size.scale || 1), keep = Pen.o;
    for (const [j, part, back] of ORDER) {
      const m = M[j];
      ctx.save();
      ctx.translate(x, y); ctx.scale(f * k, k); ctx.translate(0, -hip);
      ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
      Pen.o = ctx;
      Puppet.paintPart(d, part, !!back);
      ctx.restore();
    }
    Pen.o = keep;
  }
  // 只画头：x, y = 脖子根
  function drawHead(ctx, who, x, y, scale, opt) {
    opt = opt || {};
    const inst = instOf(who), keep = Pen.o;
    ctx.save(); ctx.translate(x, y); ctx.scale((opt.facing || 1) * scale, scale);
    Pen.o = ctx; Puppet.paintPart(inst.def, '头', false); Pen.o = keep;
    ctx.restore();
  }
  // 某一处放大到一个框里：hat 帽子底下、collar 衣领、waist 腰间、shoes 鞋。opt.bg 先铺一层底色；opt.zoom 放大倍数（默认按框高放）
  const SPOTS = { hat: ['head', 2, -50, 64], collar: ['body', 4, -96, 70], waist: ['body', 4, -30, 80], shoes: ['footF', 10, 0, 64] };
  function closeup(ctx, who, where, x, y, w, h, opt) {
    opt = opt || {};
    const inst = instOf(who), M = Puppet.solve(inst), hip = Puppet.hipHeight(inst), sp = SPOTS[where] || SPOTS.hat;
    const m = M[sp[0]], hk = sp[0] === 'head' ? 1.25 : 1;
    const px = m[0] * sp[1] * hk + m[2] * sp[2] * hk + m[4], py = m[1] * sp[1] * hk + m[3] * sp[2] * hk + m[5] - hip;
    const zoom = opt.zoom || h / sp[3], f = opt.facing || 1;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (opt.bg) { ctx.fillStyle = opt.bg; ctx.fillRect(x, y, w, h); }
    drawSharp(ctx, who, x + w / 2 - f * px * zoom, y + h / 2 - py * zoom, zoom, opt);
    ctx.restore();
  }

  return { defs, props, HOLD, hand, mouth, pointOf, drawSharp, drawHead, closeup, solveHorse, colors: C };
})();

const PUPPETS = Puppets.defs;
const PROPS = Puppets.props;
