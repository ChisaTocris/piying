// =============================================================
// 人物：勾践
// 这个文件里是勾践的全部内容：数值、介绍文字、部件、姿势、招式、大招。
// =============================================================
(function () {

  // ======== 数值（开工说明第五节的表；手感不对就改这里）========
  const S = {
    hp: 100,                   // 血量
    walkSpeed: 300,            // 移动速度（像素/秒）：快
    combo: [4, 4, 6],          // 普攻三连伤害
    reach: 190,                // 普攻距离（像素，从身子中间往前算）：短
    startup: 0.07,             // 普攻出手前要多久（秒）：快
    skillDamage: 12,           // 技能伤害
    skillCooldown: 4,          // 技能冷却（秒）
    ultDamage: 35,             // 大招伤害
    lowHpBonus: 0.5,           // 特点：血越少伤害越高，最多加 50%
  };

  // ======== 颜色：半透明的红、绿、黄、黑、白 ========
  const C = {
    robe:   [26, 60, 70, 0.86],     // 青黑色袍子
    red:    [188, 40, 30, 0.84],    // 红边
    gold:   [222, 170, 60, 0.86],   // 黄（金）
    pants:  [140, 36, 28, 0.82],    // 深红裤子
    boot:   [26, 22, 24, 0.92],     // 黑靴
    sole:   [250, 240, 214, 0.92],  // 靴底：白色的厚底
    skin:   [240, 204, 152, 0.88],  // 手
    face:   [255, 240, 214, 0.8],   // 空脸（刻空了透光，只留一道侧脸线）。这层底色在亮的幕布上几乎看不出来；大招动画里幕布暗下来时，靠它不让后面的东西从脸上透过来
    hair:   [22, 18, 18, 0.92],     // 头发、冠
    bronze: [186, 154, 74, 0.92],   // 青铜色的剑
    bronzeDark: [96, 70, 28, 0.75],
    jade:   [60, 122, 108, 0.88],
  };


  // 大招动画里的一个士兵剪影（往右跑；dir = -1 时往左跑）
  function soldier(ctx, x, y, s, dir, phase, col) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s * dir, s);
    ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const k = Math.sin(phase);
    ctx.lineWidth = 15;                                                    // 两条腿，跑起来前后摆
    ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(32 * k + 6, -56); ctx.lineTo(44 * k + 12, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(-32 * k + 6, -56); ctx.lineTo(-44 * k + 12, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, -104); ctx.lineTo(20, -108); ctx.lineTo(40, -196); ctx.lineTo(2, -206); ctx.closePath(); ctx.fill();   // 身子往前倾
    ctx.beginPath(); ctx.arc(32, -226, 21, 0, Math.PI * 2); ctx.fill();   // 头盔
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(24, -244); ctx.quadraticCurveTo(4, -282, -30, -270); ctx.stroke();   // 盔缨
    ctx.beginPath(); ctx.ellipse(58, -160, 18, 42, 0.25, 0, Math.PI * 2); ctx.fill();               // 盾
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-50, -112); ctx.lineTo(160, -236); ctx.stroke();                   // 长戈
    ctx.beginPath(); ctx.moveTo(160, -236); ctx.lineTo(138, -240); ctx.lineTo(172, -246); ctx.lineTo(152, -224); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  Roster.add({
    id: 'goujian',
    name: '勾践',
    stats: S,

    // ======== 介绍文字（只用开工说明第六节的原文）========
    info: {
      身份: '春秋末年越国国君。',
      武器: '越王勾践剑。青铜剑，1965 年出土于湖北江陵望山一号楚墓，剑身有菱形暗纹，刻着"越王鸠浅自作用剑"八个字，现藏湖北省博物馆。',
      典故: '越国败给吴国之后，《史记》记载勾践把苦胆放在座位旁边，坐着、躺着都要看一看，吃饭喝水也要尝一尝，提醒自己不忘耻辱。公元前 473 年，越国灭吴。',
      特点: '卧薪尝胆。血越少，出手越重。',
      技能: '越女剑术。向前快速连刺。出处：《吴越春秋》记载勾践请越女教军士剑术。',
      大招: '三千越甲。出处：后世流传的对联"卧薪尝胆，三千越甲可吞吴"。',
    },
    skillName: '越女剑术',
    ultName: '三千越甲',

    // ======== 颜色 ========
    palette: C,
    // 两边都选了勾践时，右边那个换这几种颜色（只换衣服；脸、手、剑都不变）
    alt: {
      robe:  [124, 36, 28, 0.9],      // 袍子：青黑 → 深红
      pants: [30, 56, 62, 0.86],      // 裤子：深红 → 青黑
      red:   [206, 162, 64, 0.9],     // 领口、袖口的边：红 → 黄
    },

    // ======== 骨架尺寸（像素）========
    // 声音：兵器是哪一种（'sword' 单手剑：挥起来是又快又尖的一声“咻”）。各种声音怎么做的在 engine/sound.js
    sound: { weapon: 'sword' },
    size: {
      scale: 1,
      bodyLen: 88,             // 胯到脖子
      neck: [4, 0],            // 头挂在身子顶上的位置
      shoulder: [2, 78],       // 肩膀：往前 2，比胯高 78
      upperArm: 36, lowerArm: 34, grip: 7,
      thigh: 46, shin: 44, footH: 8, hipGap: 3,
      hurt: [64, 272],         // 受击框：宽、高
    },

    // ======== 部件：每块怎么画。box = 换成图片时图片放的框 [x, y, 宽, 高] ========
    parts: {
      身: {
        box: [-27, -92, 55, 130],
        draw(p) {
          const robe = [[12, -86], [20, -70], [19, -44], [16, -26], [22, 4], [26, 30], [0, 36], [-25, 32], [-21, 2], [-16, -26], [-19, -56], [-14, -80], [-4, -89]];
          p.shape(robe, C.robe, { line: 1.9 });
          p.inside(robe, () => {
            p.arcs(-18, -80, 18, -37, 7, 6.2, 2.5, 1.1, true);                    // 上身：一排排月牙纹
            for (const [x0, x1] of [[-13, -17.5], [-5, -6.5], [3.5, 4.5], [11.5, 15.5]]) p.holeLine([[x0, -16], [x1, 27]], 1);   // 下摆：几道衣褶
            p.plum(-10, -6, 2.5); p.plum(-0.5, -2, 2.5); p.plum(8.5, -6, 2.5);      // 衣褶之间的梅花点
            p.plum(-12.5, 12, 2.5); p.plum(-1.5, 15, 2.5); p.plum(10.5, 12, 2.5);
          });
          p.band([[-24, 27.5], [0, 32], [25.5, 26]], 4.6, C.red, true);            // 下摆红边，上面刻锯齿
          p.zigzag(-22, 28.6, -1, 32.6, 9, 2.6, 0.9); p.zigzag(1, 32.6, 23.5, 27.4, 9, -2.6, 0.9);
          p.band([[-3, -87], [6, -72], [16, -56]], 4, C.red, true);                // 交领红边
          p.dots([[-0.5, -82.6], [3, -77], [6.4, -71.4], [10.4, -65.4], [14, -59.6]], 0.95);
          p.shape([[-17, -31], [17, -31], [18, -20], [-17, -20]], C.gold, { sharp: true, line: 1.5 });   // 腰带
          p.rings([[-11, -25.5], [-4.5, -25.5], [2, -25.5], [8.5, -25.5]], 2, 1);
          p.ellipse(17, -25.5, 3.4, 4.4, C.jade, { line: 1.3 });                   // 带钩
          p.line([[5, -20], [5.6, -12]], 1.1, { color: C.gold });                  // 腰上挂的玉佩和穗子
          p.ellipse(5.8, -8.4, 3.5, 3.5, C.jade, { line: 1.1 });
          p.ellipse(5.8, -8.4, 1.2, 1.2, p.HOLE, { line: 0 });
          p.line([[5.9, -4.8], [6.4, 6.5]], 2.1, { color: C.red });
        },
      },
      头: {
        scale: 1.2,            // 皮影的头偏大
        box: [-32, -97, 58, 104],
        draw(p) {
          // 皮影里的生角是“空脸”：脸刻空了透光，只留一道细细的侧脸线，额头到鼻尖几乎是一条直线，鼻尖尖，嘴很小
          const profile = [[5, 3], [6.5, -5], [11.5, -8], [15.5, -10.5], [16.2, -13.5], [14.6, -15.6], [17.4, -17.2], [15.4, -18.9], [18, -20.4], [17.2, -23], [23.2, -25.4], [20.6, -30.5], [18.6, -36], [17.2, -42], [16.2, -48], [13, -54.5]];
          p.shape([...profile, [2, -57], [-6, -50], [-8, -30], [-9, -10], [-8, 3]], C.face, { sharp: true, line: 0 });   // 脸的底色（见上面 C.face 的说明）
          p.line(profile, 1.7);
          // 头发：后脑勺到鬓角，一整块黑，里面刻几道发丝
          p.shape([[13.5, -55], [7, -59.5], [-3, -61], [-13, -57.5], [-20, -47], [-21.5, -35], [-18, -24], [-13, -15], [-10, -5], [-9, 3], [-5, 3], [-5, -8], [-7, -18], [-8, -26], [-4, -24.5], [1, -26], [3.2, -25], [3.6, -33], [3, -41], [6, -47], [10, -51.5]], C.hair, { line: 1.3 });
          p.holeLine([[9, -55.5], [-2, -57.5], [-13, -52], [-17.5, -40], [-15.5, -28]], 0.9, true);
          p.holeLine([[5.5, -50.5], [-4, -53], [-12, -46], [-14, -34], [-11.5, -22]], 0.9, true);
          p.holeLine([[1.5, -44.5], [-6, -45.5], [-10, -38], [-10.5, -28]], 0.9, true);
          p.ellipse(-2.6, -33, 3, 4.6, [250, 236, 208, 0.9], { line: 1.2 });       // 耳朵
          p.line([[-3.6, -35.6], [-1.6, -33], [-3.4, -30.6]], 0.8, { smooth: true });
          // 眉和眼：细长，往鬓角挑上去
          p.shape([[17, -42.6], [12, -46], [5.5, -48], [2.6, -47.6], [5.5, -46.4], [12, -44.2]], C.hair, { sharp: true, line: 0 });
          p.shape([[18.7, -36.2], [13.6, -39.3], [7, -41.5], [4.6, -41.3], [7.4, -39.8], [13.4, -37.5]], C.hair, { sharp: true, line: 0 });   // 眼梢连着鼻梁那道线（空脸上的眉眼都得连在皮子上）
          p.ellipse(12.6, -38.5, 1.6, 1.4, C.hair, { line: 0 });
          p.line([[19.6, -24.6], [18.3, -25.9], [19.1, -27.4]], 0.9, { smooth: true });   // 鼻翼
          p.ellipse(16.3, -18.8, 1.7, 1.3, C.red, { line: 0 });                     // 嘴：一点红
          p.line([[18, -21.4], [14, -19.6], [10.5, -16.2]], 1.4, { smooth: true }); // 上唇的胡子
          p.shape([[11.5, -8.2], [15.2, -10.2], [14.2, -3], [11.4, 5.5], [10.4, -2]], C.hair, { sharp: true, line: 0 });   // 下巴的胡子
          p.holeLine([[13, -7], [12, 1.5]], 0.8);
          // 冠：金箍 + 黑色高冠，横插一根簪子，后面垂红缨
          p.shape([[-13, -57], [-11, -64], [1, -67.5], [13, -62], [13, -56], [1, -60.5]], C.gold, { line: 1.4 });
          p.dots([[-8, -60.6], [-3, -62.6], [2, -63.6], [7, -62], [11, -59.6]], 1.1);
          const crown = [[-9, -63], [-12.5, -88], [-4.5, -97.5], [7, -95.5], [11.5, -66]];
          p.shape(crown, [24, 20, 26, 0.94]);
          p.inside(crown, () => {
            p.holeLine([[-0.5, -66], [-0.5, -95]], 1);
            p.rings([[-5.5, -72], [4.5, -72.5], [-6, -80.5], [4.5, -81], [-5, -89], [4, -89.5]], 2.1, 1.1);
            p.zigzag(-10, -67.5, 11, -68.5, 10, 2.2, 0.9);
          });
          p.line([[-10.5, -64], [-12.5, -87], [-4.5, -95.5], [6, -93.5], [10, -66]], 1.5, { color: C.gold, smooth: true });
          p.line([[-27, -70], [24, -73]], 2.6);                                      // 簪子
          p.ellipse(24.5, -73, 2.7, 2.7, C.gold, { line: 1 });
          p.ellipse(-27, -70, 2.7, 2.7, C.gold, { line: 1 });
          p.line([[-27, -70], [-31, -56], [-29, -44]], 2, { color: C.red, smooth: true });   // 红缨
          p.shape([[-32.5, -48], [-25, -48], [-27, -36], [-31.5, -36]], C.red, { line: 1 });
          p.holeLine([[-29.6, -46], [-29.4, -38]], 0.8);
        },
      },
      // ---- 四肢（2026-12-03 重画）----
      // 皮影的胳膊、腿是细长的片子：关节那头是圆的（用线缀在一起，绕着它转），往另一头收窄；袖口、靴口有一道饰边，上面凿一排小圆点。
      // 每一片的长度要和上面 size 里的一样（上臂 upperArm、下臂 lowerArm、大腿 thigh、小腿 shin），改了那边这里也要改。
      上臂: {
        box: [-12, -7, 24, 46],
        draw(p) {
          const arm = p.limb(36, 7.2, 5, 0.5);                                      // 肩头圆，往肘收窄
          p.shape(arm, C.robe, { sharp: true, line: 1.5 });
          p.inside(arm, () => {
            p.arcs(-8, 1, 8, 10, 5.2, 4.6, 2, 0.9, true);                           // 肩头两排月牙纹，和身上的接上
            p.holeLine([[-2.4, 15], [-1.7, 33]], 0.9); p.holeLine([[2.4, 15], [1.7, 33]], 0.9);   // 往下两道衣纹
          }, true);
        },
      },
      下臂: {
        box: [-17, -4, 36, 60],
        draw(p) {
          const arm = p.limb(25, 5, 4.2, -0.4, true);                               // 肘头圆，往腕子收窄
          p.shape(arm, C.robe, { sharp: true, line: 1.5 });
          p.inside(arm, () => { p.holeLine([[0, 6], [0, 21]], 0.9); }, true);       // 一道衣纹
          p.shape([[-4.6, 23], [4.6, 23], [6.4, 32.8], [-6.4, 32.8]], C.red, { sharp: true, line: 1.3 });   // 袖口：一道红边，往外张一点
          p.dots([[-3.4, 28], [0, 28.3], [3.4, 28]], 0.95);                         // 上面凿一排小圆点
        },
      },
      手: {
        box: [-7, -1, 14, 15],
        draw(p) {
          p.shape([[-3.4, -2.4], [3.2, -2.4], [5.6, 4.2], [5.2, 9.6], [1.8, 12.6], [-3.2, 11.8], [-5.2, 6.8]], C.skin, { line: 1.2 });   // 握着的拳，上头连一小截腕子（塞在袖口里）
          p.shape([[2.8, 0.2], [6.9, 1.8], [7.4, 5.4], [5, 5.8]], C.skin, { line: 1 });                                          // 拇指
          for (const y of [3.9, 6.8, 9.6]) p.line([[-1.8, y + 0.2], [3.6, y]], 0.8, { color: [120, 80, 50, 0.85] });            // 指缝
        },
      },
      大腿: {
        box: [-13, -9, 26, 58],
        draw(p) {
          const leg = p.limb(46, 7.6, 5.8, 0.6);                                    // 胯头圆，往膝盖收窄
          p.shape(leg, C.pants, { sharp: true, line: 1.5 });
          p.inside(leg, () => {
            p.holeLine([[-0.4, 3], [0.4, 33]], 0.95);                               // 裤腿中间一道衣纹
            p.arcs(-8.4, 9, 8.4, 31, 5.6, 6.6, 1.9, 0.85);                          // 两边月牙纹
            p.band([[-9, 38.6], [9, 38.6]], 2.4, C.gold);                           // 膝盖上一道黄边
          }, true);
        },
      },
      小腿: {
        box: [-10, -5, 20, 53],
        draw(p) {
          const leg = p.limb(41, 5.8, 4.6, 0.4, true);                              // 膝头圆，往脚腕收窄
          p.shape(leg, C.pants, { sharp: true, line: 1.5 });
          const boot = [[-6.3, 15], [6.3, 15], [5, 41.6], [-5, 41.6]];              // 靴筒：靴口宽一点
          p.shape(boot, C.boot, { sharp: true, line: 1.4 });
          p.band([[-5.2, 16.2], [5.2, 16.2]], 2.2, C.gold);                         // 靴口一道黄边
          p.inside(boot, () => { p.holeLine([[-2.6, 22], [1, 26], [-2, 30.5], [1.4, 35], [-1.4, 39.5]], 0.9, true); }, true);   // 靴筒上的云纹
        },
      },
      脚: {
        box: [-10, -5, 41, 15],
        draw(p) {
          p.shape([[-6, -4.4], [5, -4.4], [11.5, -1.6], [19, -0.2], [23.6, -4.8], [25.4, -3.2], [24.6, 3.2], [20, 4.6], [-6, 4.6]], C.boot, { line: 1.4 });   // 靴面，靴尖往上翘
          p.shape([[-6.4, 4.2], [20, 4.2], [24.8, 2.4], [26, -2.8], [27.4, -2.2], [26.6, 4.6], [22, 7.9], [-6.4, 8.1]], C.sole, { sharp: true, line: 1.2 });   // 白色的厚底：贴着靴面，跟着靴尖翘上去
        },
      },
      武器: {   // 越王勾践剑：短，青铜色，剑身有菱形暗纹
        box: [-10, -19, 20, 121],
        draw(p) {
          p.ellipse(0, -13, 5.5, 4.5, C.bronze, { line: 1.5 });                     // 剑首
          p.ellipse(0, -13, 2.5, 2, null, { line: 1 });
          p.shape([[-3, -9], [3, -9], [3, 6], [-3, 6]], [70, 50, 30, 0.92], { sharp: true, line: 1.5 });   // 剑茎
          p.line([[-3, -4], [3, -2]], 1, { color: C.gold });
          p.line([[-3, 1], [3, 3]], 1, { color: C.gold });
          p.shape([[-9, 6], [9, 6], [7, 11.5], [-7, 11.5]], [44, 84, 100, 0.92], { sharp: true, line: 1.6 });   // 剑格
          p.dots([[-4, 8.7], [0, 8.7], [4, 8.7]], 1.2);
          p.shape([[-4.6, 11], [4.6, 11], [5.2, 42], [4.2, 82], [0, 101], [-4.2, 82], [-5.2, 42]], C.bronze, { sharp: true, line: 1.6 });   // 剑身
          p.line([[0, 13], [0, 94]], 0.9, { color: C.bronzeDark });
          for (let y = 20; y <= 84; y += 9) p.line([[0, y - 4], [2.6, y], [0, y + 4], [-2.6, y], [0, y - 4]], 0.8, { color: C.bronzeDark });
        },
      },
    },

    // ======== 姿势：一组关节角度（规则见 engine/puppet.js 开头）========
    poses: {
      idle:      { body: 4, head: -3, armF1: 29, armF2: 55, handF: 0, weapon: 55, armB1: -21, armB2: 35, legF1: 16, legF2: -10, legB1: -15, legB2: -8 },
      // 普攻 1：往前直刺
      atk1_wind: { body: 0, head: -2, armF1: -30, armF2: 115, weapon: 5, armB1: -10, armB2: 40, legF1: 20, legF2: -14, legB1: -18, legB2: -8 },
      atk1_hit:  { body: 14, head: -8, armF1: 98, armF2: 4, weapon: 2, armB1: -46, armB2: 20, legF1: 42, legF2: -34, legB1: -36, legB2: -4 },
      // 普攻 2：从下往上撩
      atk2_wind: { body: -4, armF1: -24, armF2: 40, weapon: -60, legF1: 24, legF2: -20, legB1: -20, legB2: -6 },
      atk2_hit:  { body: 8, head: -10, armF1: 128, armF2: 20, weapon: 10, armB1: -40, armB2: 30, legF1: 34, legF2: -28, legB1: -30, legB2: -4 },
      // 普攻 3：举过头顶往下劈
      atk3_wind: { body: -10, head: -10, armF1: 155, armF2: 35, weapon: 20, armB1: 40, armB2: 70, legF1: 14, legF2: -12, legB1: -14, legB2: -10 },
      atk3_hit:  { body: 20, head: -2, armF1: 90, armF2: 10, weapon: 20, armB1: -70, armB2: 10, legF1: 48, legF2: -44, legB1: -40, legB2: -4 },
      // 空中：往下斜刺
      air_wind:  { body: 0, armF1: 150, armF2: 20, weapon: 30, legF1: 50, legF2: -80, legB1: 10, legB2: -60 },
      air_hit:   { body: 12, armF1: 72, armF2: -10, weapon: -5, legF1: 30, legF2: -60, legB1: -10, legB2: -50 },
      jump:      { armF1: 40, armF2: 60, weapon: 40, armB1: -50, armB2: 60 },
      fall:      { armF1: 30, armF2: 50, weapon: 50, armB1: -40, armB2: 50 },
      guard:     { body: -4, head: -5, armF1: 26, armF2: 70, weapon: 75, armB1: 36, armB2: 80, legF1: 20, legF2: -24, legB1: -22, legB2: -14 },
      hurt:      { armF1: -10, armF2: 40, weapon: 60 },
      dash:      { armF1: 40, armF2: 40, weapon: 40 },
      win:       { body: -6, head: -10, armF1: 154, armF2: 10, weapon: 5, armB1: -30, armB2: 60, legF1: 14, legF2: -6, legB1: -14, legB2: -6 },
      // 技能“越女剑术”：一下下往前快刺
      skill_wind:  { body: 8, armF1: -36, armF2: 120, weapon: 8, legF1: 34, legF2: -40, legB1: -30, legB2: -10 },
      skill_hit:   { body: 16, head: -8, armF1: 100, armF2: 2, weapon: 2, armB1: -50, armB2: 20, legF1: 44, legF2: -38, legB1: -38, legB2: -4 },
      skill_wind2: { body: 12, armF1: 30, armF2: 70, weapon: 4, armB1: -40, armB2: 30, legF1: 40, legF2: -36, legB1: -34, legB2: -6 },
      skill_hit2:  { body: 16, head: -10, armF1: 121, armF2: 0, weapon: 0, armB1: -50, armB2: 20, legF1: 46, legF2: -40, legB1: -40, legB2: -4 },
      // 大招动画：举剑，再收剑
      ult_raise:   { body: -4, head: -12, armF1: 136, armF2: 10, weapon: 10, armB1: -40, armB2: 30, legF1: 22, legF2: -12, legB1: -20, legB2: -8 },
      ult_sheath:  { body: 2, head: 2, armF1: -8, armF2: 40, weapon: -45, armB1: -6, armB2: 50, legF1: 6, legF2: -4, legB1: -6, legB2: -2 },
    },

    // ======== 招式 ========
    moves: {
      atk1: Move.basic({ next: 'atk2', startup: S.startup, active: 0.07, recovery: 0.16, poses: ['atk1_wind', 'atk1_hit'], step: 120,
        hit: { damage: S.combo[0], box: [S.reach - 120, -178, 120, 44], push: 120, stun: 0.34 } }),
      atk2: Move.basic({ next: 'atk3', startup: S.startup, active: 0.08, recovery: 0.18, poses: ['atk2_wind', 'atk2_hit'], step: 100,
        hit: { damage: S.combo[1], box: [S.reach - 150, -250, 150, 110], push: 120, stun: 0.34 } }),
      atk3: Move.basic({ startup: S.startup + 0.04, active: 0.09, recovery: 0.3, poses: ['atk3_wind', 'atk3_hit'], step: 160,
        hit: { damage: S.combo[2], box: [S.reach - 150, -240, 150, 180], push: 420, stun: 0.3 } }),
      air: Move.basic({ air: true, startup: 0.08, active: 0.12, recovery: 0.12, poses: ['air_wind', 'air_hit', 'fall'],
        hit: { damage: S.combo[0], box: [20, -110, 120, 110], push: 140, stun: 0.34 } }),
      // 技能“越女剑术”：向前快速连刺三下，一边刺一边往前冲（三下加起来 = 技能伤害）
      skill: {
        cooldown: S.skillCooldown,
        segs: [
          { phase: 'startup', t: 0.12, pose: 'skill_wind' },
          { phase: 'active', t: 0.07, pose: 'skill_hit', step: 420, hit: { damage: S.skillDamage / 3, box: [70, -190, 140, 60], push: 60, stun: 0.4 } },
          { phase: 'active', t: 0.06, pose: 'skill_wind2', step: 420 },
          { phase: 'active', t: 0.07, pose: 'skill_hit2', step: 420, hit: { damage: S.skillDamage / 3, box: [70, -205, 140, 60], push: 60, stun: 0.4 } },
          { phase: 'active', t: 0.06, pose: 'skill_wind2', step: 420 },
          { phase: 'active', t: 0.08, pose: 'skill_hit', step: 300, hit: { damage: S.skillDamage / 3, box: [70, -190, 150, 60], push: 380, stun: 0.35, shake: 1.4 } },
          { phase: 'recovery', t: 0.28, pose: 'idle' },
        ],
      },
    },

    // ======== 大招“三千越甲” ========
    ult: {
      damage: S.ultDamage,
      duration: 2.6,            // 动画多长（秒，要在 2 到 3 秒之间）
      textAt: 1.55,             // 第几秒出大字
      bigText: '三千越甲',
      // 第几秒响哪个声音（声音在 engine/sound.js）。大军每一脚踩下去的时间 = 下面占位动画里的 BEAT0 + 第几脚 × BEAT；
      // 改了一边，另一边也要改。后面的数是这一脚多响：越走越近、越来越响，出大字那一脚最响，然后走远
      cues: [
        { at: 0.25, sound: 'stomp', args: [0.6] }, { at: 0.57, sound: 'stomp', args: [0.75] }, { at: 0.89, sound: 'stomp', args: [0.9] },
        { at: 1.21, sound: 'stomp', args: [1.05] }, { at: 1.53, sound: 'stomp', args: [1.35] },
        { at: 1.85, sound: 'stomp', args: [0.85] }, { at: 2.17, sound: 'stomp', args: [0.6] }, { at: 2.49, sound: 'stomp', args: [0.4] },
      ],
      // 占位动画（没有 assets/ult/勾践.mp4 时播）：
      // 幕布暗下来，一排排士兵的剪影齐步走过去（大军过境）：所有人同时落脚，每落一脚，地面一震、脚下扬起尘土。勾践举剑，后收剑。
      placeholder(A) {
        const ctx = A.ctx, t = A.t, dir = A.dir;
        const BEAT0 = 0.25, BEAT = 0.32;                                   // 第一脚在第几秒落地，之后每隔几秒一脚
        const n = Math.floor((t - BEAT0) / BEAT), since = t - BEAT0 - n * BEAT;      // 落了几脚了（从 0 数），离上一脚过了多久
        const power = n < 0 ? 0 : [0.6, 0.75, 0.9, 1.05, 1.35, 0.85, 0.6, 0.4][Math.min(n, 7)];
        // 每一脚，整个画面往下一沉再弹回来
        const jolt = n < 0 ? 0 : Math.exp(-since * 16) * Math.cos(since * 40) * 9 * power;
        ctx.translate(0, jolt);
        // 一道红光，像天边的火光；大军在光里走过去
        const band = U.clamp(t / 0.4, 0, 1);
        const g = ctx.createLinearGradient(0, 300, 0, 646);
        g.addColorStop(0, 'rgba(230,120,50,0)');
        g.addColorStop(0.5, 'rgba(240,140,60,' + 0.75 * band + ')');
        g.addColorStop(1, 'rgba(170,60,20,' + 0.55 * band + ')');
        ctx.fillStyle = g; ctx.fillRect(22, 300, 1236, 346);
        ctx.fillStyle = 'rgba(30,11,4,' + 0.5 * band + ')';               // 脚下的土地
        ctx.fillRect(22, 612, 1236, 34);
        // 三排士兵：远的小、淡、慢；近的大、深、快。一上来就已经排满了，一直从一边走到另一边
        const step = Math.PI * (t - BEAT0) / BEAT + Math.PI / 2;           // 所有人同一个步子：每到落脚的时刻，两条腿正好迈到最开
        const rows = [
          { y: 470, s: 0.34, n: 26, gap: 62, v: 150, lead: 760, col: 'rgba(60,24,8,0.6)', delay: 0.05 },
          { y: 535, s: 0.5, n: 20, gap: 90, v: 210, lead: 640, col: 'rgba(40,14,4,0.8)', delay: 0.1 },
          { y: 606, s: 0.72, n: 14, gap: 132, v: 290, lead: 520, col: 'rgba(18,7,2,0.95)', delay: 0.15 },
        ];
        rows.forEach((r, ri) => {
          const a = U.clamp((t - r.delay) / 0.25, 0, 1);
          if (a <= 0) return;
          ctx.save(); ctx.globalAlpha = a;
          const lift = -5 * r.s * Math.abs(Math.cos(step));                // 两脚之间身子往上一提，落脚时沉下去
          for (let i = 0; i < r.n; i++) {
            const x = r.lead - i * r.gap + t * r.v;
            if (x < -150 || x > 1450) continue;
            soldier(ctx, dir > 0 ? x : 1280 - x, r.y + lift, r.s, dir, step + (ri % 2 ? Math.PI : 0), r.col);
          }
          // 落脚扬起的尘土：这一排每个人脚下一小团，往上、往后散开
          if (n >= 0 && since < 0.3) {
            const k = since / 0.3;
            ctx.fillStyle = 'rgba(255,214,160,' + Math.min(0.7, 0.5 * power * (1 - k) * (0.5 + 0.5 * r.s)).toFixed(3) + ')';
            for (let i = 0; i < r.n; i++) {
              const x = r.lead - i * r.gap + t * r.v + 30 * r.s;
              if (x < -100 || x > 1380) continue;
              const px = (dir > 0 ? x : 1280 - x) - dir * 26 * k * r.s;
              ctx.beginPath(); ctx.ellipse(px, r.y - 4 - 18 * k * r.s, (20 + 46 * k) * r.s, (8 + 16 * k) * r.s, 0, 0, Math.PI * 2); ctx.fill();
            }
          }
          ctx.restore();
        });
        // 勾践：一束光照着，先举剑，后收剑
        const gx = dir > 0 ? 330 : 950;
        A.glow(gx, 440, 300, U.clamp(t / 0.3, 0, 1));
        A.pose(t < 1.5 ? 'ult_raise' : 'ult_sheath', t < 1.5 ? 0.25 : 0.12);
        A.drawCaster(gx, 600, dir, { scale: 1.3 });
      },
    },
  });
})();
