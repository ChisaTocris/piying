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
  // 罗通：袍色绯红是借公服三品的色（常服颜色原文没写：演绎）；补子底色、带鞓的颜色、袖子折回那一层的深浅、靴子黑色也是演绎
  //   fold = 袖子折回来的那一层（两层皮叠着，透过来的光少，深一点）；strap = 带鞓（带身）；beard = 花白须的底色
  const LUO = { robe: [168, 40, 34, 0.82], robeDk: [112, 24, 20, 0.9], fold: [138, 30, 26, 0.86], badge: [30, 36, 66, 0.9], strap: [58, 22, 20, 0.92],
    beard: [136, 132, 124, 0.86], brow: [96, 90, 84, 0.92], pants: [44, 36, 38, 0.9], leather: [26, 22, 24, 0.94], leatherDk: [16, 14, 16, 0.95], sole: [60, 56, 54, 0.92], hat: [20, 18, 22, 0.93] };

  // ---------- 骨架尺寸：守卒站直从脚底到头顶（发髻顶）= 300（= Stage.H）；scale 0.975 是量出来的（不缩是 308）----------
  const SIZE = { scale: 0.975, bodyLen: 100, neck: [3, 0], shoulder: [0, 90], upperArm: 46, lowerArm: 42, grip: 8, thigh: 54, shin: 52, footH: 8, hipGap: 3 };

  // ---------- 头 ----------
  // 头正向幕布绘制。朝向只翻转身段与道具的动作。
  function frontPortrait(p, o) {
    const hair = o.hair || C.hair, face = o.faceColor || [234,207,165,1];
    const dark = o.hatColor || C.black;
    const profile = [[0,-59],[15,-55],[23,-44],[22,-19],[17,-8],[8,-2],[0,1],[-8,-2],[-17,-8],[-22,-19],[-23,-44],[-15,-55]];
    for (const side of [-1,1]) p.ellipse(23*side,-30,4.8,8,face,{line:1.2});
    p.shape(profile,face,{line:1.7});
    for (const side of [-1,1]) {
      const at = points => points.map(([x,y]) => [side*x,y]);
      p.shape(at([[3,-42],[9,-45],[18,-43],[17,-40],[9,-41]]),o.brow || hair,{line:0});
      p.shape(at([[4,-34],[9,-37],[17,-35],[12,-32],[6,-32]]),[252,233,202,1],{line:0.9});
      p.ellipse(10*side,-34.6,2,2,hair,{line:0});
      if (o.old) p.line(at([[15,-29],[19,-26],[16,-25]]),0.85,{color:[132,93,68,0.85]});
    }
    p.line([[-1,-36],[-4,-26],[-3,-23],[0,-22],[4,-23]],1.15,{smooth:true});
    p.band([[-6,-15],[0,-16],[6,-15]],1.2,[142,63,53,1],true);

    const crown = [[-23,-38],[-23,-50],[-17,-58],[-7,-61],[0,-58],[7,-61],[17,-58],[23,-50],[23,-38],[17,-44],[8,-48],[0,-49],[-8,-48],[-17,-44]];
    if (o.hat === 'net' || o.hat === 'square' || o.hat === 'official') {
      const bun = [[-9,-60],[-8,-68],[-3,-73],[4,-73],[9,-68],[9,-60]];
      p.shape(crown,[94,73,58,1],{line:1.2});
      if (o.hat === 'net') p.shape(bun,[100,79,63,1],{line:1});
      for (const area of o.hat === 'net' ? [crown,bun] : [crown]) p.inside(area, () => {
        for (let x=-70;x<=72;x+=5.4) {
          p.line([[x,-77],[x+43,-34]],1.15,{color:C.net});
          p.line([[x,-77],[x-43,-34]],1.15,{color:C.net});
        }
      });
      p.band([[-22,-42],[-14,-47],[0,-50],[14,-47],[22,-42]],2.7,C.net,true);
      if (o.hat !== 'net') {
        if (o.hat === 'official') {
          for (const side of [-1,1]) {
            p.band([[side*18,-60],[side*39,-60]],3.3,dark);
            p.shape([[side*34,-64],[side*57,-66],[side*76,-64],[side*82,-59],[side*73,-55],[side*49,-55],[side*34,-57]],dark,{line:1.2});
          }
          p.shape([[-25,-53],[-24,-68],[-18,-78],[-9,-80],[9,-80],[18,-78],[24,-68],[25,-53],[14,-56],[-14,-56]],dark,{line:1.5});
          p.band([[-24,-55],[0,-58],[24,-55]],3.3,[58,50,57,1],true);
        } else {
          p.shape([[-24,-54],[-22,-76],[-17,-81],[17,-81],[22,-76],[24,-54]],dark,{line:1.6});
          p.line([[-20,-74],[20,-74]],1.2,{color:[103,89,77,1]});
        }
      }
    } else if (o.hat === 'brim' || o.hat === 'cap') {
      p.shape(crown,hair,{line:1.2});
      const w = o.hat === 'brim' ? 37 : 27;
      p.shape([[-23,-53],[-21,-67],[-14,-76],[14,-76],[21,-67],[23,-53]],dark,{line:1.35});
      p.ellipse(0,-52,w,4.8,dark,{line:1.3});
    } else {
      p.shape(crown,hair,{line:1.35});
      p.ellipse(0,-63,8.5,7.5,hair,{line:1.2});
      for (const dx of [-14,-6,4,12]) p.line([[dx,-56],[dx+2,-45]],0.9,{color:o.old?[129,116,98,1]:[86,66,51,1]});
    }
    if (o.beard) {
      const color=o.beardColor || hair;
      p.shape([[-11,-14],[-2,-18],[0,-16],[2,-18],[11,-14],[7,-13],[0,-14],[-7,-13]],color,{line:0.7});
      if (o.beard !== 'mustache') {
        const length={long:23,short:6,thin:18,goatee:12,thick:11}[o.beard];
        const breadth=o.beard==='thin'?8:o.beard==='goatee'?6:15;
        p.shape([[-breadth,-10],[-breadth+1,1],[-5,length-3],[0,length],[5,length-3],[breadth-1,1],[breadth,-10],[0,-7]],color,{line:1});
        for(const x of [-5,0,5]) p.holeLine([[x,-5],[x*0.6,length-3]],0.75,true);
      }
    }
  }
  function head(o) { return { scale:1.25, box:[-87,-85,174,116], draw(p) { frontPortrait(p,o); } }; }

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

  // =============================================================
  // 罗通（12-19 精修）：十月守关时的样子——右副都御史，正三品，约六十岁的文官。每一处照哪句记载画，见 docs/罗通对照表.md。
  //   照记载（《明史》卷67、卷66）：常服是乌纱帽、团领衫、束带；帽下网巾（“人無貴賤，皆裹網巾”）；
  //     文官衣“自領至裔，去地一寸，袖長過手，復回至肘”；胸背的图案风宪官“獬廌”；带三品“金鈒花”。不画盔甲、佩剑（明代的书没写）。
  //   演绎（史书没写）：脸和神情、花白长须、袍色（借公服三品的绯）、补子底色和大小、带鞓的颜色、袖子折回那一层的深浅、黑靴、袍上的刻花。
  //   乌纱帽的样子这份资料没写，按明代乌纱帽通行的样子画：前屋低、后山高，后山两边各插一只翅（展角）；
  //     皮影是侧身，照皮影的老办法把两只翅摊平，一只朝后、一只朝前。
  // 尺寸（骨架和守卒一样）：站直时胯离地 = 大腿 54 + 小腿 52 + 脚 8 ≈ 114；袍子下摆最低在胯下 ≈ 109.4，离地 ≈ 4.6，约一寸。
  // =============================================================
  function cloud(p, x, y, s) {
    p.rings([[x - 2.3 * s, y], [x + 2.3 * s, y], [x, y - 2.3 * s]], 1.7 * s, 0.8);
    p.holeLine([[x, y + 1.8 * s], [x + 2.8 * s, y + 3.6 * s], [x + 5.6 * s, y + 3.4 * s]], 0.8, true);
  }
  // 獬廌：独角的神兽，抬头往前看，底下一道云、一道山石（样子没有可照的图：演绎）。画在 (0,0)-(s,s) 的方框里
  function xiezhi(p, s) {
    const X = u => u * s, Y = v => v * s, G = C.gold;
    p.shape([[X(0.22), Y(0.56)], [X(0.32), Y(0.46)], [X(0.52), Y(0.44)], [X(0.66), Y(0.48)], [X(0.7), Y(0.6)], [X(0.6), Y(0.68)], [X(0.36), Y(0.68)], [X(0.24), Y(0.64)]], G, { line: 0.6 });
    p.shape([[X(0.6), Y(0.5)], [X(0.67), Y(0.34)], [X(0.76), Y(0.26)], [X(0.86), Y(0.29)], [X(0.89), Y(0.36)], [X(0.8), Y(0.41)], [X(0.72), Y(0.53)]], G, { line: 0.6 });
    p.line([[X(0.78), Y(0.27)], [X(0.84), Y(0.15)], [X(0.95), Y(0.1)]], 1.2, { color: G, smooth: true });          // 一只角，从额上往前弯
    for (const [u, d] of [[0.3, -0.03], [0.38, 0.02], [0.58, -0.02], [0.66, 0.04]]) p.line([[X(u), Y(0.64)], [X(u + d), Y(0.8)]], 1.1, { color: G });
    p.line([[X(0.24), Y(0.55)], [X(0.12), Y(0.45)], [X(0.13), Y(0.31)], [X(0.22), Y(0.28)]], 1, { color: G, smooth: true });   // 尾巴往上卷
    p.dots([[X(0.4), Y(0.56)], [X(0.5), Y(0.54)], [X(0.46), Y(0.62)], [X(0.8), Y(0.33)]], 0.5);
    p.line([[X(0.1), Y(0.86)], [X(0.3), Y(0.8)], [X(0.5), Y(0.86)], [X(0.7), Y(0.8)], [X(0.9), Y(0.86)]], 0.9, { color: G, smooth: true });
    p.holeLine([[X(0.12), Y(0.17)], [X(0.22), Y(0.12)], [X(0.32), Y(0.17)]], 0.7, true);
  }
  // 方补：深色底、金边，里面一只獬廌。kx < 1：侧着看，横里压窄一点（背后那一块）
  function badge(p, x, y, s, kx) {
    const o = p.o;
    o.save(); o.translate(x, y); o.scale(kx, 1);
    p.shape([[0, 0], [s, 0], [s, s], [0, s]], LUO.badge, { sharp: true, line: 1.2 });
    p.line([[1.6, 1.6], [s - 1.6, 1.6], [s - 1.6, s - 1.6], [1.6, s - 1.6], [1.6, 1.6]], 0.9, { color: C.gold });
    xiezhi(p, s);
    o.restore();
  }
  // 金鈒花带：深色的带鞓上一块块金牌子，牌子上凿着小花；松松地圈在袍子外面，前后都比袍子支出来一点，前低后高（怎么系没写：演绎）
  function luoBelt(p) {
    const f0 = [31.8, -28.4], f1 = [31.8, -21], b0 = [-30.6, -38.6], b1 = [-30.6, -31.2];
    p.shape([f0, f1, b1, b0], LUO.strap, { sharp: true, line: 1.3 });
    const at = t => [U.lerp(f0[0], b0[0], t), U.lerp((f0[1] + f1[1]) / 2, (b0[1] + b1[1]) / 2, t)];
    for (const [t, w] of [[0.04, 3.4], [0.22, 6.4], [0.43, 7], [0.64, 7], [0.86, 6]]) {    // 最前那一块侧着，窄
      const [cx, cy] = at(t), h = 4.6, k = 0.57 * w / 7;
      p.shape([[cx - w / 2, cy - h + k], [cx + w / 2, cy - h - k], [cx + w / 2, cy + h - k], [cx - w / 2, cy + h + k]], C.gold, { sharp: true, line: 0.9 });
      if (w > 5) p.plum(cx, cy, 1.6, 4);                                              // 鈒花：凿出来的小花，透光
    }
  }
  // 袍身：团领衫，盘领（圆领）；右衽的衣襟（推）；下摆离地一寸
  const LUO_ROBE = [[7, -99], [17, -93], [24, -80], [26, -58], [25, -32], [27.6, 0], [32, 46], [36, 90], [34.6, 104], [20, 108.8], [0, 109.6], [-20, 108.8], [-34.4, 104], [-37.6, 90], [-32, 44], [-26, 0], [-24, -32], [-25, -62], [-22, -84], [-14, -96], [-4, -101]];
  // 前手、后手：手在袖子里，只露出折边外面的一截手指（袖子“過手”）
  const LUO_HAND = { box: [-6, 6, 14, 14], draw(p) {
    p.shape([[-2.6, 10.6], [4.2, 10.4], [5.4, 13], [4.6, 16], [2.4, 18.2], [0.2, 17.8], [-1.6, 14.6], [-2.8, 12]], C.skin, { line: 1.1 });
    p.line([[0.8, 12.4], [1.6, 16.4]], 0.6, { color: [120, 80, 50, 0.8] });
  } };
  const luoParts = {
    身: { box: [-44, -106, 88, 220], draw(p) {
      const K = LUO, r = LUO_ROBE;
      p.shape(r, [...K.robe.slice(0,3), 1], { line: 2 });
      p.inside(r, () => {
        for (const [x0, x1] of [[-18, -29], [-6, -11], [8, 11], [18, 27]]) p.holeLine([[x0, -4], [x1, 101]], 1.05);   // 衣褶
        p.arcs(-22, -94, 24, -88, 6.8, 6, 2.3, 1, true);                                 // 肩头的月牙纹
        p.holeLine([[13.6, -95], [6.4, -87], [-1.8, -79.6], [-6.6, -66], [-8.6, -42]], 0.9, true);   // 右衽：衣襟从领口斜到腋下（推）
        p.holeLine([[-9.8, -18], [-12.6, 40], [-15.4, 100]], 0.9, true);                 // 再顺着侧缝下去
        cloud(p, -17, 16, 1.4); cloud(p, 13, 34, 1.4); cloud(p, -3, 62, 1.4); cloud(p, 22, 80, 1.2); cloud(p, -25, 86, 1.2);
        badge(p, -18, -82, 36, 1);
      });
      p.band([[-34, 103.6], [0, 108], [34, 103.6]], 4.2, K.robeDk, true);                // 下摆一道边
      p.zigzag(-31, 103.8, -1, 107.6, 10, 2.2, 0.85); p.zigzag(1, 107.6, 31, 103.8, 10, -2.2, 0.85);
      p.ellipse(0,-98,14,6,K.robeDk,{line:1.5});
      p.line([[-11,-98],[-6,-94],[0,-92],[6,-94],[11,-98]],1.3,{color:C.gold,smooth:true});
      luoBelt(p);
    } },
    头: head({hat:'official',hatColor:LUO.hat,old:true,beard:'long',beardColor:LUO.beard,brow:LUO.brow}),
    上臂: { box: [-13, -12, 26, 64], draw(p) {
      const a = p.limb(46, 10.6, 11, 0.3);                                               // 大袖的上半截
      p.shape(a, [...LUO.robe.slice(0,3), 1], { sharp: true, line: 1.5 });
      p.inside(a, () => { p.holeLine([[-3.8, 12], [-3.4, 44]], 0.9); p.holeLine([[3.8, 12], [3.4, 44]], 0.9); cloud(p, -0.4, 28, 1); }, true);
    } },
    下臂: { box: [-26, -10, 42, 72], draw(p) {
      // 大袖：袖身往下垂成一兜。“袖長過手，復回至肘”：袖子长过手，再折回来到肘——前臂外面那一层就是折回来的（双层，深一点），
      // 折边在手指根（照尺寸手该全在袖里，露一截手指是为了看得出手势：演绎），袖口那一头到肘
      const s = [[-7.8, -5], [7.8, -5], [10.8, 12], [12.2, 30], [12.4, 44], [11.2, 51], [4.6, 54.6], [-6, 59.4], [-16.4, 58], [-22.4, 49], [-23.4, 34], [-18.6, 17], [-11.4, 3]];
      p.shape(s, [...LUO.robe.slice(0,3), 1], { line: 1.6 });
      p.inside(s, () => { p.holeLine([[-10, 12], [-16.6, 46]], 0.9, true); p.holeLine([[-4.6, 20], [-8.4, 53]], 0.8, true); cloud(p, -14, 33, 1.1); });
      const fold = [[-2.2, 1.6], [8.6, 1.4], [11, 12], [12.2, 30], [12.4, 44], [11.4, 50.4], [5.4, 52.6], [-1.6, 52], [-3.6, 40], [-3.6, 22], [-3, 8]];
      p.shape(fold, LUO.fold, { line: 1.1 });
      p.inside(fold, () => { p.holeLine([[4, 8], [5.4, 46]], 0.8); p.plum(4.4, 27, 1.9); });
      p.band([[-2.6, 3], [9, 2.6]], 2.4, LUO.robeDk);                                    // 袖口：折回到肘的那一头
      p.band([[-1.8, 51.8], [5.4, 53], [11.4, 50.8]], 2.6, LUO.robeDk, true);             // 折边（在手那一头）
    } },
    手: LUO_HAND,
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
    if (a.riderless) return;
    // 鞍上那一点 → 人的胯
    const m = H.M.front, sx = 4, sy = -20;
    const qx = m[0] * sx + m[2] * sy + m[4], qy = m[1] * sx + m[3] * sy + m[5];
    const hip = Puppet.hipHeight(a.inst);
    const rx = a.x + fv * sc * HORSE_SCALE * qx, ry = a.y + sc * HORSE_SCALE * (qy - H.hb) + hip * sc;
    a._drawX = rx; a._drawY = ry; a._drawF = fv; a._drawAt = now;
    Puppet.draw(ctx, a.inst, rx, ry, fv, { scale: a.scale || 1, alpha, rodShow: a.rodShow, rodsUp: a.rodsUp });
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
    Puppet.draw(ctx, a.inst, a.x, a.y, a._drawF, { scale: a.scale || 1, alpha, rodShow: a.rodShow, rodsUp: a.rodsUp });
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
  const HOLD = { tong: 'carry', longqi: 'banner', jiapai: 'placard', changmao: 'spear', huoba: 'torch', gong: 'bow' };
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
  // 弓：反曲角弓（弓长查不到，估；《会典》弓面宽三指）；全长约 0.78 个影人高。
  // 前手攥在握把上（原点），弓背往前（朝射的方向）鼓，两头弓梢往回、梢尖再往前翻一点；弦在后面。
  // 弓身画一次存小图；弦每帧现画：拉弓时弦被后手拉到脸边成一个尖角，搭着一支箭（甲 12-19 21:56“弓箭为什么是这样的”）
  const BOW_TIP = [-17, 118];
  const drawBowArc = still('gong', [-40, -132, 56, 264], p => {
    p.line([[-11, -126], [-20, -112], [-17, -84], [-8, -44], [0, 0], [-8, 44], [-17, 84], [-20, 112], [-11, 126]], 7, { color: [96, 66, 44, 0.95], smooth: true });
    p.shape([[-6, -12], [6, -12], [6, 12], [-6, 12]], [70, 46, 30, 0.95], { sharp: true, line: 1.3 });   // 握把缠皮
  });
  // pull：0 = 弦直着（没拉），1 = 拉满；nock = 拉满时弦的中点（弓自己的坐标，后手在哪）
  function drawBow(ctx, pull, nock) {
    drawBowArc(ctx);
    const [tx, ty] = BOW_TIP;
    let mx = tx, my = 0;
    if (pull > 0.02 && nock) { mx = tx + (Math.min(nock[0], tx) - tx) * pull; my = U.clamp(nock[1], -60, 60) * pull; }
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(52,34,22,0.95)'; ctx.lineWidth = 1.6;   // 弦（景片是正片叠底画的，浅色会看不见）
    ctx.beginPath(); ctx.moveTo(tx, -ty); ctx.lineTo(mx, my); ctx.lineTo(tx, ty); ctx.stroke();
    if (pull > 0.25) {                                                  // 搭在弦上的箭：从弦的尖角穿过握把往前伸出一截
      const dx = -mx, dy = -my, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
      const ex = ux * 22, ey = uy * 22;                                  // 箭头露在握把前面 22
      ctx.globalAlpha = U.clamp((pull - 0.25) / 0.3, 0, 1);
      ctx.strokeStyle = 'rgba(122,84,48,0.98)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.fillStyle = 'rgba(75,58,44,0.95)';
      ctx.beginPath(); ctx.moveTo(ex + ux * 9, ey + uy * 9); ctx.lineTo(ex - uy * 3.5, ey + ux * 3.5); ctx.lineTo(ex + uy * 3.5, ey - ux * 3.5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(70,48,30,0.95)'; ctx.lineWidth = 1.8;   // 尾羽
      ctx.beginPath();
      ctx.moveTo(mx + ux * 4, my + uy * 4); ctx.lineTo(mx + ux * 12 - uy * 4, my + uy * 12 + ux * 4);
      ctx.moveTo(mx + ux * 4, my + uy * 4); ctx.lineTo(mx + ux * 12 + uy * 4, my + uy * 12 - ux * 4);
      ctx.stroke();
    }
    ctx.restore();
  }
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
    gong:     { butt: 126, paint: (ctx, a) => {
      // 拿在手里拉弓时：后手（弦被拉到的地方）换到弓自己的坐标里
      const h = a.holder, fr = a._frame, pull = h ? (h.solAim || 0) : 0;
      let nock = null;
      if (fr && pull > 0.02) {
        const hb = hand(h, 'B');
        if (hb) {
          const lx = (hb.x - fr.x) / (fr.f * fr.sc), ly = (hb.y - fr.y) / fr.sc, r = U.rad(fr.ang);
          nock = [lx * Math.cos(r) + ly * Math.sin(r), -lx * Math.sin(r) + ly * Math.cos(r)];
        }
      }
      drawBow(ctx, fr ? pull : 0, nock);
    } },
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
        a._frame = held ? { x, y, f, sc, ang } : null;   // 弓要拿它把后手换到弓自己的坐标里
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

  return { defs, props, HOLD, hand, mouth, pointOf, drawSharp, drawHead, closeup, solveHorse, head, colors: C };
})();

const PUPPETS = Puppets.defs;
const PROPS = Puppets.props;
