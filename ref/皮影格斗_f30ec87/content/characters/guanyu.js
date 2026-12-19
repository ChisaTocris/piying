// =============================================================
// 人物：关羽
// 这个文件里是关羽的全部内容：数值、介绍文字、部件、姿势、招式、大招。
// =============================================================
(function () {

  // ======== 数值（开工说明第五节的表；手感不对就改这里）========
  const S = {
    hp: 100,                   // 血量
    walkSpeed: 240,            // 移动速度（像素/秒）：稍慢
    combo: [6, 6, 9],          // 普攻三连伤害
    reach: 285,                // 普攻距离（像素）：长，约为勾践的 1.5 倍
    startup: 0.14,             // 普攻出手前要多久（秒）：慢（第二、三下接得快一些，见下面的招式）
    skillDamage: 14,           // 技能伤害
    skillCooldown: 5,          // 技能冷却（秒）
    ultDamage: 35,             // 大招伤害
    lowHpBonus: 0,             // 特点：无
  };

  // ======== 颜色：半透明的红、绿、黄、黑、白 ========
  const C = {
    robe:   [34, 126, 66, 0.84],    // 绿袍
    gold:   [226, 176, 62, 0.86],   // 黄色饰边、铠甲
    armor:  [214, 168, 70, 0.6],    // 铠甲的底色（更透一点）
    face:   [196, 34, 26, 0.86],    // 红脸
    pants:  [34, 32, 34, 0.88],     // 黑裤
    boot:   [24, 22, 22, 0.92],     // 黑靴
    sole:   [250, 240, 214, 0.92],  // 靴底：白色的厚底
    skin:   [236, 194, 144, 0.88],  // 手
    beard:  [14, 12, 12, 0.88],     // 长胡子
    scarf:  [32, 112, 60, 0.9],     // 绿头巾
    red:    [196, 36, 28, 0.88],    // 红缨
    pole:   [96, 34, 22, 0.94],     // 刀杆
    blade:  [240, 238, 226, 0.5],   // 刀身（白，透光多）
    dragon: [36, 118, 72, 0.92],    // 青龙
  };


  // ---- 大招动画“温酒斩华雄”里的东西：酒杯、案子、酒壶、从壶里斟出来的酒 ----
  // 一只酒杯。(x, y) = 杯底正中。o 里可以写：a 透明度；fill 斟了几成（0 空，1 满）；steam 热气多浓（0 = 不冒）；t 用来让热气飘；
  // shake 这一刻杯子往上颠多少；rings = [[震了多久, 多强], …] 鼓声震出来的一圈圈波纹；drops = 最响那一通鼓以后过了多久（溅起来的酒点）
  function cup(ctx, x, y, o) {
    const a = o.a === undefined ? 1 : o.a;
    if (a <= 0) return;
    const fill = o.fill === undefined ? 1 : o.fill, steam = o.steam || 0, t = o.t || 0;
    ctx.save();
    ctx.translate(x, y - (o.shake || 0));
    ctx.globalAlpha = a;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.fillStyle = 'rgba(34,16,8,0.95)'; ctx.strokeStyle = 'rgba(214,168,90,0.95)'; ctx.lineWidth = 3;
    ctx.beginPath();                                                       // 杯身：上宽下窄，带圈足
    ctx.moveTo(-48, -74); ctx.lineTo(48, -74);
    ctx.quadraticCurveTo(42, -22, 14, -16);
    ctx.lineTo(20, 0); ctx.lineTo(-20, 0); ctx.lineTo(-14, -16);
    ctx.quadraticCurveTo(-42, -22, -48, -74);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -74, 48, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();     // 杯口
    const k = 0.58 + 0.38 * fill, sy = -74 + 5 * (1 - fill), rx = 48 * k, ry = 8 * k;              // 酒面：斟得越满越大、越靠近杯口
    if (fill > 0.03) {
      ctx.fillStyle = 'rgba(214,120,40,0.95)';
      ctx.beginPath(); ctx.ellipse(0, sy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,214,150,0.55)'; ctx.lineWidth = 1.5;                             // 酒面上的一道亮
      ctx.beginPath(); ctx.ellipse(-rx * 0.2, sy - ry * 0.15, rx * 0.5, ry * 0.4, 0, Math.PI * 1.05, Math.PI * 1.7); ctx.stroke();
      (o.rings || []).forEach(([age, power]) => {                                                  // 波纹：从正中一圈圈荡到杯沿
        for (let j = 0; j < 3; j++) {
          const r = age / 0.42 - j * 0.2;
          if (r <= 0.04 || r >= 1) continue;
          ctx.strokeStyle = 'rgba(255,240,205,' + (0.95 * power * (1 - r)).toFixed(2) + ')'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.ellipse(0, sy, rx * r, ry * r, 0, 0, Math.PI * 2); ctx.stroke();
        }
      });
      if (o.drops > 0 && o.drops < 0.4) {                                                          // 震得最厉害的那一下：几点酒跳起来，又落回去
        const u = o.drops / 0.4;
        ctx.fillStyle = 'rgba(232,150,60,0.95)';
        for (let i = 0; i < 5; i++) {
          const up = (22 + 7 * (i % 3)) * Math.sin(u * Math.PI);
          ctx.beginPath(); ctx.arc((i - 2) * 13 * (1 + 0.3 * u), sy - up, 2.3 - 0.3 * (i % 2), 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.strokeStyle = 'rgba(214,168,90,0.8)'; ctx.lineWidth = 2;           // 杯上的花纹
    ctx.beginPath(); ctx.moveTo(-38, -52); ctx.quadraticCurveTo(0, -40, 38, -52); ctx.stroke();
    if (steam > 0) {
      const g = ctx.createLinearGradient(0, -84, 0, -240);                 // 热气：越往上越淡
      g.addColorStop(0, 'rgba(255,248,230,' + (0.9 * steam).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,248,230,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        for (let n = 0; n <= 22; n++) {
          const yy = -84 - n * 7;
          const xx = -22 + i * 22 + Math.sin(n * 0.42 - t * 5 + i * 2.1) * (3 + n * 0.7);
          if (n) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  // 放酒杯的小案子。(x, y) = 案面正中
  function table(ctx, x, y, a) {
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(34,16,8,0.95)'; ctx.strokeStyle = 'rgba(214,168,90,0.9)'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.rect(x - 120, y, 240, 14); ctx.fill(); ctx.stroke();                                 // 案面
    [-1, 1].forEach(sd => {                                                                                   // 两条腿，往外撇
      ctx.beginPath(); ctx.moveTo(x + sd * 96, y + 14); ctx.lineTo(x + sd * 110, y + 46); ctx.lineTo(x + sd * 92, y + 46); ctx.lineTo(x + sd * 80, y + 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(214,168,90,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 78, y + 24); ctx.lineTo(x + 78, y + 24); ctx.stroke();                    // 一道横枨
    ctx.restore();
  }
  // 斟酒的壶：大肚子、细脖子、带盖，一边是弯上去的壶嘴，另一边是把手。
  // (x, y) = 壶肚子正中；rot 歪多少（弧度，越大壶嘴越往下，酒就斟出来了）；side 壶嘴朝哪边（1 右，-1 左）；a 透明度
  function ewer(ctx, x, y, rot, side, a) {
    if (a <= 0) return;
    ctx.save();
    ctx.translate(x, y); ctx.scale(side, 1); ctx.rotate(rot);
    ctx.globalAlpha = a;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(214,168,90,0.95)'; ctx.lineWidth = 9;                                             // 把手
    ctx.beginPath(); ctx.moveTo(-30, -40); ctx.bezierCurveTo(-88, -52, -92, 26, -38, 34); ctx.stroke();
    ctx.strokeStyle = 'rgba(34,16,8,0.95)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-30, -40); ctx.bezierCurveTo(-88, -52, -92, 26, -38, 34); ctx.stroke();
    ctx.fillStyle = 'rgba(34,16,8,0.95)'; ctx.strokeStyle = 'rgba(214,168,90,0.95)'; ctx.lineWidth = 3;
    ctx.beginPath();                                                                                          // 壶嘴：从肚子上弯上去，越往上越细
    ctx.moveTo(30, 12); ctx.quadraticCurveTo(70, 4, 91, -51); ctx.lineTo(101, -45); ctx.quadraticCurveTo(84, 26, 38, 38);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();                                                                                          // 壶身
    ctx.moveTo(-17, -92); ctx.lineTo(17, -92);
    ctx.quadraticCurveTo(9, -72, 14, -60);
    ctx.bezierCurveTo(52, -50, 58, 30, 26, 56);
    ctx.lineTo(31, 67); ctx.lineTo(-31, 67); ctx.lineTo(-26, 56);
    ctx.bezierCurveTo(-58, 30, -52, -50, -14, -60);
    ctx.quadraticCurveTo(-9, -72, -17, -92);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-19, -92); ctx.quadraticCurveTo(0, -110, 19, -92); ctx.closePath(); ctx.fill(); ctx.stroke();   // 盖子
    ctx.beginPath(); ctx.arc(0, -107, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();                                              // 盖钮
    ctx.strokeStyle = 'rgba(214,168,90,0.8)'; ctx.lineWidth = 2;                                              // 肚子上的两道弦纹
    ctx.beginPath(); ctx.moveTo(-41, -22); ctx.quadraticCurveTo(0, -11, 41, -22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-45, 8); ctx.quadraticCurveTo(0, 21, 45, 8); ctx.stroke();
    ctx.restore();
  }
  // 壶嘴的尖在画面上的哪里（酒从这里流出来）。参数和 ewer 的一样
  function spout(x, y, rot, side) {
    const px = 97, py = -48;
    return [x + side * (px * Math.cos(rot) - py * Math.sin(rot)), y + px * Math.sin(rot) + py * Math.cos(rot)];
  }
  // 一股酒：从壶嘴 (x0, y0) 落进杯里 (x1, y1)，先往前冲一点、再往下掉。只画 u0~u1 这一截（0 = 壶嘴那头，1 = 杯里那头）
  function stream(ctx, x0, y0, x1, y1, u0, u1) {
    if (u1 <= u0) return;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    [[5, 'rgba(214,120,40,0.95)'], [1.6, 'rgba(255,224,160,0.9)']].forEach(([w, color]) => {
      ctx.strokeStyle = color; ctx.lineWidth = w;
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) {
        const u = u0 + (u1 - u0) * i / 14, xx = x0 + (x1 - x0) * u, yy = y0 + (y1 - y0) * u * u;
        if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy);
      }
      ctx.stroke();
    });
    ctx.restore();
  }
  // 一道刀光，横着划过整个画面。k = 划到哪了（0~1）
  function bladeLight(ctx, dir, k) {
    const a = U.bump(k, 0, 1);
    if (a <= 0) return;
    ctx.save();
    ctx.translate(640, 380); ctx.scale(dir, 1);
    ctx.globalCompositeOperation = 'lighter';
    const sweep = U.easeOut(k);
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = a * (0.9 - i * 0.25);
      ctx.strokeStyle = i === 0 ? '#ffffff' : '#ffd98a';
      ctx.lineWidth = 30 - i * 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-120, 260, 560 + i * 18, -Math.PI * 0.95, -Math.PI * (0.95 - 0.7 * sweep), false);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 铠甲上的一排排鳞片：刻出来的透光小弧，只刻在这块甲里面
  function scales(p, plate, x0, y0, x1, y1) {
    p.inside(plate, () => p.arcs(x0, y0, x1, y1, 6.4, 5.4, 2.6, 1.05, true));
  }

  Roster.add({
    id: 'guanyu',
    name: '关羽',
    stats: S,

    // ======== 介绍文字（只用开工说明第六节的原文）========
    info: {
      身份: '东汉末年名将。游戏里用的是《三国演义》里的形象。',
      武器: '青龙偃月刀。出自《三国演义》，书里写它重八十二斤，又名"冷艳锯"。正史里没有记载关羽用这种刀。',
      典故: '《三国志》记载关羽在万军之中策马直取颜良。又记载襄樊之战大水淹没于禁七军，关羽"威震华夏"。',
      特点: '打得远，单下重，出手慢。',
      技能: '万军取首。向前冲出一刀。出处：《三国志》"策马刺良于万众之中"。',
      大招: '温酒斩华雄。出处：《三国演义》第五回。正史里斩华雄的是孙坚。',
    },
    skillName: '万军取首',
    ultName: '温酒斩华雄',

    // ======== 颜色 ========
    palette: C,
    // 两边都选了关羽时，右边那个换这几种颜色（只换衣服；脸还是红的，手、胡子、刀都不变）
    alt: {
      robe:  [38, 62, 120, 0.88],     // 袍子：绿 → 藏青
      scarf: [34, 56, 110, 0.92],     // 头巾：绿 → 藏青
    },

    // ======== 骨架尺寸（像素）：比勾践高大一些 ========
    // 声音：兵器是哪一种（'glaive' 长柄大刀：挥起来是又沉又长的一声“呼”）。各种声音怎么做的在 engine/sound.js
    sound: { weapon: 'glaive' },
    size: {
      scale: 1,
      bodyLen: 96,
      neck: [4, 0],
      shoulder: [2, 86],
      upperArm: 40, lowerArm: 37, grip: 8,
      thigh: 50, shin: 48, footH: 9, hipGap: 3,
      hurt: [72, 300],
    },

    // ======== 部件 ========
    parts: {
      身: {
        box: [-30, -100, 62, 150],
        draw(p) {
          const robe = [[12, -94], [22, -78], [22, -50], [18, -30], [24, 6], [30, 42], [0, 48], [-28, 44], [-24, 6], [-18, -30], [-21, -62], [-16, -86], [-4, -97]];
          p.shape(robe, C.robe, { line: 1.9 });
          p.inside(robe, () => {
            for (const [x0, x1] of [[-14, -19.5], [-5, -7], [4.5, 5.5], [13.5, 18]]) p.holeLine([[x0, -20], [x1, 38]], 1);   // 袍子下摆的衣褶
            p.plum(-10.5, -8, 2.7); p.plum(0, -4, 2.7); p.plum(9.5, -8, 2.7);                                             // 衣褶之间的梅花点
            p.plum(-13.5, 10, 2.7); p.plum(-1, 13, 2.7); p.plum(11.5, 10, 2.7);
            p.plum(-16, 27, 2.7); p.plum(-1.5, 30, 2.7); p.plum(14.5, 26.5, 2.7);
            p.arcs(-22, -90, 24, -74, 7, 6, 2.4, 1, true);                                                               // 肩头
          });
          // 胸前的铠甲：刻出来的鳞片 + 护心镜
          const plate = [[-14, -82], [14, -84], [19, -60], [16, -38], [-15, -38], [-18, -60]];
          p.shape(plate, C.armor, { line: 1.5 });
          scales(p, plate, -18, -79, 20, -40);
          p.ellipse(9, -62, 7.5, 7.5, C.gold, { line: 1.6 });
          p.ellipse(9, -62, 3.6, 3.6, p.HOLE, { line: 1.1 });
          p.band([[-4, -95], [8, -86], [16, -80]], 4, C.gold, true);          // 领口
          p.shape([[-19, -36], [19, -36], [20, -25], [-19, -25]], C.gold, { sharp: true, line: 1.5 });   // 腰带
          p.rings([[-12, -30.5], [-5, -30.5], [2, -30.5], [9, -30.5]], 2.1, 1);
          p.ellipse(19, -30.5, 4, 5, C.red, { line: 1.3 });
          p.line([[19.4, -25.6], [20.4, -12]], 2.2, { color: C.red });           // 腰带上垂下来的红穗
          p.band([[-26.5, 39.5], [0, 44.5], [28.5, 37.5]], 4.6, C.gold, true);   // 下摆黄边，上面刻锯齿
          p.zigzag(-24.5, 40.6, -1, 45, 10, 2.6, 0.9); p.zigzag(1, 45, 26.5, 38.8, 10, -2.6, 0.9);
        },
      },
      头: {
        scale: 1.2,
        box: [-44, -70, 74, 136],
        draw(p) {
          // 两条飘带（在头巾后面）
          const tail1 = [[-16, -46], [-30, -34], [-42, -12], [-40, -2], [-30, -22], [-14, -36]];
          const tail2 = [[-14, -40], [-24, -20], [-30, 4], [-26, 8], [-18, -14], [-8, -34]];
          p.shape(tail1, C.scarf, { line: 1.5 }); p.shape(tail2, C.scarf, { line: 1.5 });
          p.dots([[-24, -36], [-31, -26], [-36, -15], [-20, -24], [-24, -12], [-27, -1]], 1.2);
          // 皮影里的武将是“实脸”：整张脸留着不刻，染成红色，眉眼是刻出来的透光细线
          const profile = [[5, 3], [6.5, -5], [12, -8.5], [17.5, -12], [18.6, -17], [19.4, -20.5], [18.6, -23.2], [24.6, -25.8], [22, -31], [20, -36.5], [18.6, -43], [17.6, -49.5], [14.5, -56]];
          p.shape([...profile, [3, -59.5], [-8, -56], [-12, -40], [-10, -20], [-9, -6], [-8, 3]], C.face, { sharp: true, line: 1.8 });
          p.ellipse(-3.5, -33, 3.4, 5.2, C.face, { line: 1.3 });                     // 耳朵
          p.holeLine([[-4.6, -36], [-2.6, -33], [-4.4, -30]], 0.9, true);
          // 卧蚕眉：粗，眉梢往上挑。先刻一圈透光的，里面留一道黑
          p.shape([[19.6, -45], [13.5, -49.8], [6, -51.8], [1.4, -50.4], [2, -47.4], [7, -46.8], [13.5, -45.2], [19.2, -42.6]], p.HOLE, { line: 0 });
          p.shape([[18.4, -44.6], [13.3, -48.1], [6.4, -49.9], [3.2, -49.3], [6.6, -48], [13, -46.3]], C.beard, { sharp: true, line: 0 });
          // 丹凤眼：细长，眼梢往上挑
          p.shape([[18.9, -39.1], [14, -41.7], [8, -43.7], [4.3, -43.5], [7.5, -41.3], [13.5, -39.3]], p.HOLE, { sharp: true, line: 0 });
          p.line([[18.3, -39.7], [13.8, -41.5], [8.2, -43.3], [5, -43.3]], 1.3, { smooth: true });
          p.ellipse(13.3, -40.6, 1.6, 1.25, C.beard, { line: 0 });
          p.holeLine([[19.6, -27], [14, -29.6], [8.5, -27.6], [6, -22]], 1, true);     // 颧骨下面一道
          p.holeLine([[21.2, -27.5], [19.5, -29.1], [20.5, -30.8]], 0.9, true);       // 鼻翼
          // 绿头巾：前面一道金箍，顶上一个红绒球
          const cap = [[18.5, -48.5], [15, -59.5], [2, -67], [-13, -63.5], [-22, -49], [-22.5, -32], [-16, -27], [-9, -38], [3, -48.5]];
          p.shape(cap, C.scarf, { line: 1.8 });
          p.inside(cap, () => {
            p.arcs(-22, -60, 14, -40, 7, 6, 2.4, 1, true);
          });
          p.band([[18.6, -49.6], [10, -52.4], [2, -50.4], [-6, -41.5], [-12.5, -31.5]], 3.4, C.gold, true);
          p.dots([[14, -51.2], [8, -52.2], [2.4, -50.6], [-2.4, -46.4], [-6.4, -41.6], [-9.6, -36.4]], 1);
          p.ellipse(15, -61.5, 5.4, 5.4, C.red, { line: 1.3 });
          p.plum(15, -61.5, 2.5, 5);
          // 长胡子：从上唇、两腮垂到胸前，一绺一绺刻出来
          p.shape([[4, -12], [-2, -20], [-6.5, -27.5], [-7.5, -18], [-5.5, -6], [-1.5, 7], [2.5, 3]], C.beard, { line: 1 });
          p.shape([[19, -21.5], [23, -18], [22.5, -4], [20, 16], [15, 42], [9.5, 64], [4.5, 66], [2.5, 44], [0, 18], [-2, -2], [3, -10], [10, -12], [15, -17]], C.beard, { line: 1.2 });
          p.holeLine([[19, -13], [19, 10], [14.6, 40], [9.2, 60]], 0.9, true);
          p.holeLine([[15.2, -11.5], [14.6, 12], [11, 40], [7.2, 58]], 0.9, true);
          p.holeLine([[11.2, -9.5], [10.2, 14], [7.6, 38], [5.6, 54]], 0.9, true);
          p.holeLine([[7, -7.5], [5.8, 14], [4.4, 36]], 0.9, true);
          p.holeLine([[3, -5.5], [1.8, 10], [1.6, 26]], 0.9, true);
          p.holeLine([[-3.4, -19], [-4.2, -8], [-1.6, 3]], 0.8, true);
          p.shape([[17, -21], [23.6, -22.6], [25.6, -17.4], [18.6, -17.2]], C.beard, { line: 1 });   // 上唇胡子
        },
      },
      // ---- 四肢（2026-12-03 重画）----
      // 皮影的胳膊、腿是细长的片子：关节那头是圆的（用线缀在一起，绕着它转），往另一头收窄；袖口、靴口有一道饰边，上面凿一排小圆点。
      // 每一片的长度要和上面 size 里的一样（上臂 upperArm、下臂 lowerArm、大腿 thigh、小腿 shin），改了那边这里也要改。
      上臂: {
        box: [-13, -12, 26, 54],
        draw(p) {
          const arm = p.limb(40, 7.8, 5.4, 0.5);                                    // 肩头圆，往肘收窄
          p.shape(arm, C.robe, { sharp: true, line: 1.5 });
          p.inside(arm, () => { p.holeLine([[-2.5, 13], [-1.8, 37]], 0.9); p.holeLine([[2.5, 13], [1.8, 37]], 0.9); p.plum(0, 24, 2); }, true);
          const pad = [[-10.5, -7.6], [0, -11], [10.5, -7.6], [11.4, 5.4], [0, 8.4], [-11.4, 5.4]];
          p.shape(pad, C.armor, { line: 1.4 });                                     // 披膊（肩上的甲）
          scales(p, pad, -11, -6, 11, 5.6);
          p.dots([[-7, 8.8], [-2.4, 10.2], [2.4, 10.2], [7, 8.8]], 1);              // 甲边垂下来的一排小穗
        },
      },
      下臂: {
        box: [-19, -4, 40, 66],
        draw(p) {
          const arm = p.limb(27.5, 5.4, 4.4, -0.4, true);                           // 肘头圆，往腕子收窄
          p.shape(arm, C.robe, { sharp: true, line: 1.5 });
          p.inside(arm, () => { p.holeLine([[0, 6], [0, 24]], 0.9); }, true);       // 一道衣纹
          p.shape([[-4.8, 25.4], [4.8, 25.4], [6.8, 35.8], [-6.8, 35.8]], C.gold, { sharp: true, line: 1.3 });   // 袖口：一道黄边，往外张一点
          p.dots([[-3.6, 30.6], [0, 30.9], [3.6, 30.6]], 1);                        // 上面凿一排小圆点
        },
      },
      手: {
        box: [-8, -1, 16, 16],
        draw(p) {
          p.shape([[-3.7, -2.6], [3.5, -2.6], [6.1, 4.6], [5.7, 10.4], [2, 13.6], [-3.5, 12.8], [-5.7, 7.4]], C.skin, { line: 1.2 });   // 握着的拳，上头连一小截腕子（塞在袖口里）
          p.shape([[3.1, 0.2], [7.5, 2], [8, 5.9], [5.5, 6.3]], C.skin, { line: 1 });                                            // 拇指
          for (const y of [4.3, 7.4, 10.5]) p.line([[-2, y + 0.2], [4, y]], 0.8, { color: [120, 80, 50, 0.85] });               // 指缝
        },
      },
      大腿: {
        box: [-14, -9, 28, 62],
        draw(p) {
          const leg = p.limb(50, 8.2, 6.2, 0.6);                                    // 胯头圆，往膝盖收窄
          p.shape(leg, C.pants, { sharp: true, line: 1.5 });
          p.inside(leg, () => { p.dots([[0, 30], [0, 37], [0, 44]], 1.1); }, true);
          const skirt = [[-9.8, -3], [9.8, -3], [8.8, 21], [-9, 21]];
          p.shape(skirt, C.armor, { sharp: true, line: 1.3 });                      // 甲裙
          scales(p, skirt, -10, 0, 10, 19);
          p.dots([[-6, 23.6], [-2, 24.2], [2, 24.2], [6, 23.6]], 1);
        },
      },
      小腿: {
        box: [-11, -5, 22, 56],
        draw(p) {
          const leg = p.limb(45, 6.2, 4.8, 0.4, true);                              // 膝头圆，往脚腕收窄
          p.shape(leg, C.pants, { sharp: true, line: 1.5 });
          const boot = [[-6.8, 13], [6.8, 13], [5.3, 45.6], [-5.3, 45.6]];          // 靴筒：靴口宽一点
          p.shape(boot, C.boot, { sharp: true, line: 1.4 });
          p.band([[-5.6, 14.2], [5.6, 14.2]], 2.2, C.gold);                         // 靴口一道黄边
          p.inside(boot, () => { p.holeLine([[-2.8, 21], [1, 25.5], [-2.2, 30.5], [1.4, 35.5], [-1.6, 41]], 0.9, true); }, true);   // 靴筒上的云纹
        },
      },
      脚: {
        box: [-11, -5, 44, 16],
        draw(p) {
          p.shape([[-6.6, -4.6], [5.4, -4.6], [12.5, -1.6], [20.5, -0.2], [25.4, -5.4], [27.4, -3.6], [26.4, 3.6], [21.6, 5.2], [-6.6, 5.2]], C.boot, { line: 1.4 });   // 靴面，靴尖往上翘
          p.shape([[-7, 4.8], [21.6, 4.8], [26.6, 2.8], [28, -3.2], [29.4, -2.6], [28.6, 5.2], [23.6, 8.9], [-7, 9.1]], C.sole, { sharp: true, line: 1.2 });   // 白色的厚底：贴着靴面，跟着靴尖翘上去
        },
      },
      武器: {   // 青龙偃月刀：长杆，弯月形的大刀头（刀刃朝 -x 那边）
        box: [-34, -104, 50, 304],
        draw(p) {
          p.shape([[-3, -88], [3, -88], [0, -102]], [60, 60, 60, 0.9], { sharp: true, line: 1.4 });     // 杆尾的尖（鐏）
          p.shape([[-3.5, -88], [3.5, -88], [3.5, 104], [-3.5, 104]], C.pole, { sharp: true, line: 1.6 });   // 刀杆
          for (let y = -74; y < 96; y += 24) p.line([[-3.5, y], [3.5, y + 3]], 1.1, { color: C.gold });
          // 刀头：外面的大弧是刀刃，尖往回勾
          p.shape([[6, 110], [-6, 110], [-22, 124], [-31, 146], [-29, 168], [-18, 186], [-4, 197], [5, 199], [6, 187], [10, 169], [5, 157], [13, 149], [10, 128]], [236, 234, 222, 0.82], { line: 2.2 });
          p.line([[-4, 118], [-16, 136], [-19, 160], [-12, 182]], 1.2, { color: [120, 120, 110, 0.6], smooth: true });   // 血槽
          // 青龙（刀头上的龙纹）
          p.line([[2, 120], [-8, 128], [-13, 142], [-6, 152], [0, 144], [-5, 138]], 3, { color: C.dragon, smooth: true });
          p.line([[-6, 156], [-14, 166], [-10, 178]], 2.2, { color: C.dragon, smooth: true });
          p.dots([[-22, 150], [-21, 160], [-17, 172]], 1.6);
          p.shape([[-7, 98], [7, 98], [9, 112], [-9, 112]], C.dragon, { line: 1.6 });   // 吞口（龙头）
          p.dots([[-3, 104], [3, 104]], 1.3);
          p.line([[7, 102], [16, 112], [14, 126]], 2.4, { color: C.red, smooth: true });  // 红缨
          p.shape([[10, 120], [18, 120], [17, 134], [11, 134]], C.red, { line: 1 });
        },
      },
    },

    // ======== 姿势 ========
    poses: {
      idle:      { body: 2, head: -2, armF1: 22, armF2: 50, weapon: 100, armB1: -10, armB2: 70, legF1: 18, legF2: -10, legB1: -18, legB2: -8 },
      // 普攻 1：刀往前横扫
      atk1_wind: { body: -6, armF1: -16, armF2: 70, weapon: 140, armB1: -20, armB2: 50 },
      atk1_hit:  { body: 12, head: -6, armF1: 87, armF2: 10, weapon: 10, armB1: -50, armB2: 20, legF1: 40, legF2: -32, legB1: -34, legB2: -4 },
      // 普攻 2：从下往上撩
      atk2_wind: { body: -4, armF1: -20, armF2: 30, weapon: -44, legF1: 24, legF2: -20, legB1: -22, legB2: -6 },
      atk2_hit:  { body: 10, head: -8, armF1: 120, armF2: 20, weapon: 10, armB1: -40, armB2: 30, legF1: 34, legF2: -28, legB1: -30, legB2: -4 },
      // 普攻 3：举过头顶往下劈
      atk3_wind: { body: -12, head: -10, armF1: 160, armF2: 30, weapon: 8, armB1: 40, armB2: 70, legF1: 12, legF2: -10, legB1: -14, legB2: -10 },
      atk3_hit:  { body: 22, head: -2, armF1: 84, armF2: 10, weapon: 33, armB1: -70, armB2: 10, legF1: 48, legF2: -44, legB1: -40, legB2: -4 },
      // 空中：往下劈
      air_wind:  { armF1: 150, armF2: 30, weapon: 20, legF1: 50, legF2: -80, legB1: 10, legB2: -60 },
      air_hit:   { body: 10, armF1: 60, armF2: 0, weapon: 10, legF1: 30, legF2: -60, legB1: -10, legB2: -50 },
      jump:      { armF1: 30, armF2: 50, weapon: 110, armB1: -40, armB2: 60 },
      fall:      { armF1: 26, armF2: 46, weapon: 108, armB1: -30, armB2: 50 },
      guard:     { body: -4, head: -4, armF1: 36, armF2: 60, weapon: 50, armB1: 30, armB2: 80, legF1: 22, legF2: -26, legB1: -24, legB2: -14 },
      hurt:      { armF1: 0, armF2: 40, weapon: 120 },
      dash:      { armF1: 30, armF2: 40, weapon: 30 },
      win:       { body: -6, head: -10, armF1: 150, armF2: 20, weapon: 15, armB1: -30, armB2: 90, legF1: 14, legF2: -6, legB1: -14, legB2: -6 },
      // 技能“万军取首”：压低身子，拖着刀冲出去，一刀横扫
      skill_wind: { body: 10, armF1: -30, armF2: 60, weapon: -80, armB1: -30, armB2: 40, legF1: 34, legF2: -40, legB1: -30, legB2: -12 },
      skill_run:  { body: 24, head: 6, armF1: -40, armF2: 40, weapon: -40, armB1: -60, armB2: 20, legF1: 50, legF2: -50, legB1: -50, legB2: -20 },
      skill_hit:  { body: 18, head: -6, armF1: 95, armF2: 8, weapon: 15, armB1: -60, armB2: 20, legF1: 48, legF2: -44, legB1: -40, legB2: -4 },
      // 大招动画
      ult_hold:   { body: 6, head: -4, armF1: 40, armF2: 60, weapon: 70, armB1: -20, armB2: 60, legF1: 22, legF2: -14, legB1: -20, legB2: -8 },
    },

    // ======== 招式 ========
    moves: {
      // 关羽的刀杆长，贴身也打得到；打中把人推开一些（模拟时发现不这样关羽太吃亏）
      // 2026-11-30 调过：原来三下的出手是 0.15 / 0.15 / 0.21 秒、收招 0.22 / 0.25 / 0.40 秒，两下之间等得太久；
      // 现在出手 0.14 / 0.11 / 0.15、收招 0.20 / 0.22 / 0.36。同一天还把大招改成了固定伤害（不再吃勾践“血越少越重”的加成）。
      // 两处一起改完，同水平的电脑互打各 1000 局，关羽对勾践：原来赢 36%；现在默认 57%、简单 59%、困难 50%、险恶 43%。
      atk1: Move.basic({ next: 'atk2', startup: S.startup, active: 0.1, recovery: 0.2, poses: ['atk1_wind', 'atk1_hit'], step: 80,
        hit: { damage: S.combo[0], box: [40, -205, S.reach - 40, 64], push: 300, stun: 0.45 } }),
      atk2: Move.basic({ next: 'atk3', startup: S.startup - 0.03, active: 0.1, recovery: 0.22, poses: ['atk2_wind', 'atk2_hit'], step: 70,
        hit: { damage: S.combo[1], box: [S.reach - 210, -300, 210, 160], push: 300, stun: 0.45 } }),
      atk3: Move.basic({ startup: S.startup + 0.01, active: 0.12, recovery: 0.36, poses: ['atk3_wind', 'atk3_hit'], step: 120,
        hit: { damage: S.combo[2], box: [S.reach - 220, -280, 220, 240], push: 460, stun: 0.34, shake: 1.6 } }),
      air: Move.basic({ air: true, startup: 0.12, active: 0.14, recovery: 0.12, poses: ['air_wind', 'air_hit', 'fall'],
        hit: { damage: S.combo[0], box: [30, -130, 200, 150], push: 160, stun: 0.4 } }),
      // 技能“万军取首”：向前冲出一刀
      skill: {
        cooldown: S.skillCooldown,
        segs: [
          { phase: 'startup', t: 0.16, pose: 'skill_wind' },
          { phase: 'startup', t: 0.22, pose: 'skill_run', step: 900, speed: 0.5 },
          { phase: 'active', t: 0.12, pose: 'skill_hit', step: 300, speed: 0.7, hit: { damage: S.skillDamage, box: [40, -270, 260, 230], push: 560, stun: 0.5, shake: 1.8 } },
          { phase: 'recovery', t: 0.4, pose: 'idle' },
        ],
      },
    },

    // ======== 大招“温酒斩华雄” ========
    ult: {
      damage: S.ultDamage,
      duration: 2.8,            // 动画多长（秒，要在 2 到 3 秒之间）
      textAt: 1.9,              // 第几秒出大字
      bigText: '其酒尚温',
      // 第几秒响哪个声音（声音在 engine/sound.js），要按时间先后排。时间和下面占位动画里的 T 是一一对上的：改了一边，另一边也要改
      cues: [
        { at: 0.14, sound: 'pour', args: [0.4] },              // 热酒斟进杯里
        { at: 0.95, sound: 'warDrum', args: [0.6] },           // 帐外三通鼓，一通比一通响、一通比一通急
        { at: 1.13, sound: 'warDrum', args: [0.8] },
        { at: 1.22, sound: 'swing', args: ['glaive', true] },  // 关羽出刀（大刀抡起来要 0.3 秒才到最快，所以比砍中早这么多）
        { at: 1.27, sound: 'warDrum', args: [1] },
        { at: 1.52, sound: 'hit', args: ['glaive', 1.4] },     // 砍中
      ],
      // 占位动画（没有 assets/ult/关羽.mp4 时播）。照《三国演义》第五回这一段的画面排的，只用画面和声音，不加字：
      // 一壶热酒斟进杯里 → 关羽不喝，提刀出帐 → 镜头推近那杯酒：帐外鼓声一通比一通响，震得杯里的酒起波纹、帐外火光一闪一闪
      // → 一道刀光 → 镜头拉回，关羽已经站回案边，酒还在冒热气 → “其酒尚温”。
      placeholder(A) {
        const ctx = A.ctx, t = A.t, dir = A.dir;
        // 各在第几秒：开始斟、斟满、关羽出帐、镜头推近（从~到）、三通鼓、刀光亮起、砍中、镜头拉回（从~到）、关羽回来
        const T = { pour: 0.14, full: 0.5, go: 0.5, in0: 0.62, in1: 0.9, drums: [0.95, 1.13, 1.27], light: 1.4, hit: 1.52, out0: 1.54, out1: 1.8, back: 1.58 };
        const X = x => (dir > 0 ? x : 1280 - x);                          // 出招的人在右边时，整个画面左右对调
        const tx = X(250), ty = 566;                                      // 案面正中
        const home = dir > 0 ? 520 : 760, far = home + dir * 1000;
        const inK = U.clamp(t / 0.25, 0, 1);
        // 镜头：关羽出帐以后推近那杯酒（这场戏里，它就是“钟”），他回来时再拉回去。zk = 推近了几成
        const zk = U.ease((t - T.in0) / (T.in1 - T.in0)) * (1 - U.ease((t - T.out0) / (T.out1 - T.out0)));
        const z = 1 + 1.2 * zk, gx = U.lerp(tx, 640, zk), gy = U.lerp(ty, 552, zk);
        // 鼓：每一通震一下。杯子一颠、酒面起波纹、帐外火光一闪
        const power = [0.6, 0.8, 1], rings = [];
        let shake = 0, glare = 0;
        T.drums.forEach((d, i) => {
          const age = t - d;
          if (age < 0 || age > 0.5) return;
          rings.push([age, power[i]]);
          shake += 3.2 * power[i] * Math.sin(age * 58) * Math.exp(-age * 11);
          glare = Math.max(glare, power[i] * Math.exp(-age * 7));
        });
        A.glow(gx, gy - 126 * z, 300 * (1 + 0.45 * zk), inK * (t < T.go ? 1 : 0.8));
        A.glow(home, 450, 280, inK * (t > T.go + 0.1 && t < T.back + 0.1 ? 0.3 : 0.9) * (1 - 0.6 * zk));
        if (glare > 0) A.glow(X(1230), 420, 460, 0.55 * glare);
        // 关羽：站在案边 → 不喝，提刀冲出去 → （帐外）→ 一晃，人已经站回原位
        let x = home;
        if (t < T.go) A.pose('ult_hold', 0.3);
        else if (t < T.go + 0.35) { x = U.lerp(home, far, U.ease((t - T.go) / 0.35)); A.pose('dash', 0.5); }
        else if (t < T.back) { x = far; A.pose('skill_hit', 0.6); }
        else A.pose('idle', 0.5);
        const back = U.clamp((t - T.back) / 0.3, 0, 1);
        if (t > T.go && t < T.go + 0.35) {               // 冲出去时的残影
          A.drawCaster(x - dir * 90, 600, dir, { scale: 1.15, alpha: 0.2 });
          A.drawCaster(x - dir * 45, 600, dir, { scale: 1.15, alpha: 0.4 });
        }
        if (t >= T.back && back < 1) {                   // 回来时的几道残影：从冲出去的那一边收回来
          for (let i = 1; i <= 3; i++) A.drawCaster(home + dir * (60 * i + 200 * (1 - back)), 600, dir, { scale: 1.15, alpha: 0.13 * (4 - i) * (1 - back) });
        }
        A.drawCaster(x, 600, dir, { scale: 1.15, alpha: t >= T.back ? U.ease(back) : 1 });
        // 案子、酒杯、酒壶：跟着镜头一起放大
        ctx.save();
        ctx.translate(gx, gy); ctx.scale(z, z); ctx.translate(-tx, -ty);
        table(ctx, tx, ty - shake * 0.35, inK);
        cup(ctx, tx, ty, { a: inK, fill: U.clamp((t - T.pour - 0.06) / (T.full - T.pour), 0, 1), steam: U.clamp((t - 0.32) / 0.3, 0, 1), t, shake, rings, drops: t - T.drums[2] });
        const tilt = U.ease((t - 0.05) / 0.11) * (1 - U.ease((t - T.full) / 0.09));          // 壶：递进来 → 一歪，斟 → 扶正 → 收回去
        const come = U.easeOut(t / 0.13), leave = U.ease((t - T.full - 0.04) / 0.22);
        const ex = tx - dir * (127 + 190 * (1 - come) + 240 * leave), ey = ty - 187 - 90 * (1 - come) - 110 * leave, rot = -0.12 + 0.92 * tilt;
        ewer(ctx, ex, ey, rot, dir, inK * (1 - leave));
        const sp = spout(ex, ey, rot, dir);
        stream(ctx, sp[0], sp[1], tx, ty - 72, U.clamp((t - T.full) / 0.07, 0, 1), U.clamp((t - T.pour) / 0.07, 0, 1));
        ctx.restore();
        bladeLight(ctx, dir, (t - T.light) / 0.45);      // 一道刀光
        if (t > T.hit - 0.02 && t < T.hit + 0.1) { ctx.fillStyle = 'rgba(255,250,235,' + (1 - (t - T.hit + 0.02) / 0.12) * 0.5 + ')'; ctx.fillRect(0, 0, 1280, 720); }
      },
    },
  });
})();
