// =============================================================
// 题材：游戏名、界面文字、场景（幕布）怎么画。
// 换题材时，换掉 content 文件夹里的东西就行，engine 里的核心代码不用动。
// =============================================================
const THEME = {
  title: '皮影格斗',                 // 游戏名：用户 2026-12-05 定的

  // 界面上的字
  text: {
    ready: '准备',
    fight: '开打！',
    ko: '胜负已分',
    zhan: '斩',
    timeUp: '时间到',
    win: '胜',
    draw: '平局',
    cpu: '电脑',
    choose: '选人',
    chooseLevel: '选难度',
    back: '返回',
    confirmed: '已选定',
    go: '开战',
    again: '再来一局',
    home: '回首页',
    pick: '选定',
    start: '开打',
    reselect: '重新选人',
    paused: '暂停',
    resume: '继续',
    howKo: '打倒', howTime: '时间到', howZhan: '大招斩',
    played: '这次已经打完 {n} 局',
    qi: '气',
    qiFull: '气满！',
    qiFullKey: '气满！按 {key} 放大招',
    combo: '{n} 连击',
    pauseKey: 'Esc 暂停',
    vs: '对',
    ultCaption: '大招 · ',
  },

  // 首页左边的选项；点“单人对战”后再选难度。
  // 第三个选项“这出戏”（两段介绍）不写在这里：它在 content/about.js 里，index.html 引入了那个文件才有。
  modes: [
    { id: 'single', name: '单人对战', desc: '1P 对 电脑' },
    { id: 'versus', name: '双人对战', desc: '1P 对 2P，同一个键盘' },
  ],

  // 开场动画：打开游戏先演一小段（灯亮 → 两个影人上场 → 亮相 → 过一招 → 出游戏名 → 拉幕、镜头拉远到首页）。
  // cast = 上场的两个人物（人物文件里的 id）；show = 亮相时各摆哪个姿势（人物文件里 poses 的名字，不写就用 win）；
  // seal = 游戏名旁边那个红印上的字；scale = 影人画多大；times = 每一段多长（秒）。怎么演在 engine/opening.js
  opening: {
    cast: ['goujian', 'guanyu'],
    show: { goujian: 'ult_raise', guanyu: 'ult_hold' },
    seal: '皮影',
    scale: 1.4,
    times: { dark: 0.35, lamp: 1.0, enter: 1.5, show: 0.55, clash: 0.6, title: 1.5, leave: 1.6 },
  },

  // 单人对战的三档难度（每一档电脑有多厉害，数值在 config.js 的 levels 里）
  levels: [
    { id: 'easy', name: '简单' },
    { id: 'hard', name: '困难' },
    { id: 'deadly', name: '险恶' },
  ],
  // 菜单画面不写“按哪个键确认”这类提示：都能用鼠标点，键盘也照旧能用（方向键或 A D 选，J 或回车确认，Esc 返回）。

  // 操作说明：开打前贴在大幕上，暂停时也能看到（对战时屏幕下面不再一直写着按键）。
  // 一行一个动作：name 动作，btns 手柄上的哪几个键（具体是键盘上哪个键，读 config.js），note 补一句
  controls: {
    title: '操作说明',
    or: '或',
    rows: [
      { name: '移动', btns: ['left', 'right'] },
      { name: '跳', btns: ['jump'] },
      { name: '防御', btns: ['guard'], note: '按住' },
      { name: '普攻', btns: ['attack'], note: '连按三下三连击' },
      { name: '技能', btns: ['skill'] },
      { name: '大招', btns: ['ult'], note: '气满才能放' },
      { name: '冲刺', btns: ['dash'] },
    ],
    foot: { single: '右边是电脑　　打的时候按 Esc 暂停，能再看这张说明', versus: '两个人用同一个键盘　　打的时候按 Esc 暂停，能再看这张说明' },
  },
  // 键盘上的键叫什么（这里没写的字母键，就显示那个字母）
  keyLabels: {
    Space: '空格', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
    Numpad0: '小键盘 0', Numpad1: '小键盘 1', Numpad2: '小键盘 2', Numpad3: '小键盘 3',
    Comma: ',', Period: '.', Slash: '/', ShiftRight: '右 Shift', Enter: '回车', NumpadEnter: '回车', Escape: 'Esc',
  },
  // 血条下面提示用的键名（改了 config.js 里的按键，这里也跟着改）
  keyNames: { p1: { skill: 'K', ult: 'L' }, p2: { skill: '2', ult: '3' } },


  // “斩”的定格里的字和刀痕（大招把对手打死时用）。都画在 1000 × 1000 的格子里，不用字体文件，也不用图片。
  // 字：元代书法家赵孟頫的行书“斩”（书法字典网 shufazidian.com 上标的出处是《梅花诗》）。照古帖的照片把这个字的轮廓描下来，用代码画。
  //   左边“车”、右边“斤”，一眼能认出是“斩”。用户 2026-12-05 说：“我要的是行书或者草书……完全无法让人知道这是个‘zhan’字”，所以不用怀素的草书了。
  //   outline = 轮廓，一圈一圈的点 [横, 竖, 横, 竖, …]；pen = 笔走的路线，一笔一串 [横, 竖, 笔尖多大, …]，写字的动画照它走。
  //   出处和描法记在《素材和工具清单.md》。换了 text.zhan 的字，这里要跟着重描；删掉 zhanGlyph 就退回用楷体写一个大字。
  zhanGlyph: {
    outline: [
      [204, 91, 212, 111, 214, 121, 213, 134, 210, 139, 207, 142, 197, 147, 180, 151, 169, 152, 150, 152, 130, 155, 123, 157, 117, 162, 143, 198, 150, 204, 180, 225, 188, 229, 203, 234, 209, 239, 211, 244, 212, 251, 207, 296, 205, 301, 199, 305, 171, 316, 151, 322, 140, 324, 103, 325, 80, 330, 67, 334, 74, 344, 85, 353, 96, 360, 113, 367, 131, 377, 158, 388, 158, 393, 157, 401, 153, 409, 118, 467, 93, 513, 80, 531, 55, 561, 51, 571, 50, 581, 54, 597, 65, 597, 66, 598, 68, 600, 69, 605, 68, 615, 76, 616, 84, 615, 94, 610, 118, 588, 140, 572, 154, 560, 166, 552, 174, 544, 182, 543, 191, 543, 194, 554, 196, 572, 199, 581, 196, 591, 195, 599, 197, 613, 200, 628, 208, 646, 213, 654, 220, 661, 232, 668, 240, 661, 246, 655, 250, 649, 251, 642, 249, 603, 248, 581, 242, 537, 243, 528, 246, 518, 250, 508, 256, 501, 264, 496, 282, 489, 291, 485, 297, 480, 300, 474, 299, 468, 295, 460, 286, 459, 280, 456, 274, 452, 267, 445, 269, 436, 269, 431, 262, 435, 255, 435, 250, 424, 246, 416, 251, 380, 251, 362, 253, 356, 257, 349, 271, 338, 284, 324, 288, 320, 290, 314, 289, 304, 287, 299, 284, 295, 276, 289, 262, 283, 262, 261, 261, 243, 263, 222, 265, 214, 270, 207, 284, 192, 289, 184, 293, 176, 293, 165, 292, 152, 279, 145, 262, 130, 261, 125, 258, 120, 248, 109, 237, 101, 220, 92, 213, 90],   // 左边的“车”（一整块，几笔连着写的）
      [346, 387, 344, 398, 344, 431, 346, 454, 345, 472, 340, 502, 335, 524, 334, 539, 338, 553, 349, 575, 356, 585, 366, 592, 376, 585, 382, 577, 388, 550, 392, 525, 392, 501, 394, 492, 397, 484, 402, 476, 409, 466, 417, 457, 428, 448, 456, 431, 467, 426, 478, 423, 485, 431, 490, 440, 499, 466, 501, 475, 506, 512, 513, 586, 514, 593, 518, 601, 514, 610, 513, 618, 512, 654, 514, 676, 513, 696, 513, 761, 511, 796, 505, 862, 504, 880, 501, 907, 501, 918, 502, 928, 519, 896, 528, 876, 539, 855, 540, 848, 543, 826, 550, 799, 551, 780, 550, 774, 547, 767, 553, 758, 554, 749, 552, 738, 547, 729, 553, 724, 555, 718, 559, 684, 558, 659, 558, 602, 553, 543, 547, 515, 540, 493, 531, 472, 525, 462, 516, 451, 501, 437, 493, 429, 488, 422, 484, 411, 498, 408, 522, 398, 541, 393, 592, 375, 602, 370, 612, 363, 610, 358, 606, 347, 597, 337, 577, 339, 547, 335, 537, 337, 524, 343, 494, 363, 469, 375, 458, 383, 439, 400, 397, 427, 387, 431, 380, 430, 374, 427, 371, 423, 356, 394, 352, 389],   // 右边“斤”的左竖、一横和长竖（连在一起）
      [420, 186, 424, 208, 422, 215, 419, 223, 402, 255, 384, 274, 369, 295, 353, 312, 350, 319, 349, 327, 361, 326, 377, 321, 424, 298, 451, 282, 465, 271, 482, 259, 486, 262, 490, 262, 493, 251, 495, 247, 499, 244, 507, 241, 503, 235, 503, 227, 494, 221, 480, 218, 475, 215, 470, 210, 463, 200, 459, 196, 452, 193, 440, 191],   // “斤”头上那一撇
      [125, 526, 137, 525, 147, 522, 182, 504, 188, 500, 192, 495, 195, 486, 200, 455, 202, 422, 204, 407, 204, 399, 197, 402, 192, 408, 142, 478, 129, 503, 126, 513],   // “车”下半截里的那个空
    ],
    pen: [
      [204, 91, 9, 207, 97, 11, 210, 103, 14, 213, 109, 14, 216, 115, 15, 219, 121, 18, 222, 127, 21, 225, 133, 26, 227, 139, 32, 230, 145, 38, 233, 150, 44, 235, 156, 51, 238, 162, 56],   // “车”：头上一点
      [117, 161, 8, 123, 162, 14, 130, 164, 18, 136, 166, 23, 143, 167, 28, 149, 169, 32, 155, 171, 35, 162, 172, 36, 168, 174, 38, 175, 176, 42, 182, 177, 44, 189, 179, 48, 196, 180, 51, 203, 182, 55, 210, 183, 59, 217, 185, 64, 224, 186, 65, 229, 183, 64, 235, 180, 62, 240, 177, 60, 246, 175, 60, 251, 172, 55, 257, 170, 50, 263, 169, 45, 269, 168, 40, 275, 166, 32],   // “车”：上面一横
      [224, 186, 65, 227, 192, 65, 230, 198, 60, 233, 204, 54, 236, 210, 47, 237, 217, 45, 237, 223, 42, 237, 230, 39, 237, 237, 37, 237, 244, 35, 238, 250, 35, 238, 257, 36, 238, 264, 36, 238, 271, 37, 237, 278, 37, 237, 285, 38, 237, 292, 40, 237, 299, 43, 237, 306, 48, 236, 313, 51, 233, 318, 50, 230, 324, 49, 226, 329, 50, 223, 335, 52, 220, 340, 54, 216, 346, 57, 213, 351, 60, 209, 357, 62],   // “车”：中间一竖的上半截
      [70, 335, 11, 76, 336, 15, 83, 337, 19, 89, 338, 22, 96, 339, 25, 102, 340, 28, 109, 341, 29, 116, 342, 31, 122, 343, 33, 129, 344, 35, 136, 345, 37, 142, 347, 39, 149, 348, 42, 156, 349, 45, 162, 350, 47, 169, 351, 50, 176, 352, 54, 183, 354, 58, 189, 355, 60, 196, 356, 61, 201, 351, 62, 205, 347, 61, 210, 342, 58, 215, 337, 54, 220, 332, 51, 224, 328, 50, 228, 323, 49, 232, 319, 50, 236, 314, 51, 243, 313, 51, 250, 312, 47, 256, 311, 43, 263, 310, 38, 270, 309, 33],   // “车”：中间一横
      [209, 358, 60, 213, 363, 55, 217, 368, 50, 220, 373, 46, 224, 377, 42, 224, 384, 37, 225, 391, 34, 226, 398, 32, 226, 405, 31, 227, 412, 31, 228, 419, 33, 228, 425, 34, 228, 432, 36, 229, 438, 38, 229, 444, 40, 229, 450, 43, 230, 457, 47, 230, 463, 49, 229, 469, 49, 228, 476, 48, 227, 482, 46, 226, 489, 44, 225, 496, 41, 224, 502, 40, 223, 509, 40, 222, 515, 40, 221, 522, 40, 221, 528, 37, 221, 535, 36, 222, 541, 36, 222, 548, 35, 222, 554, 35, 223, 561, 36, 223, 567, 36, 224, 573, 35, 224, 580, 35, 225, 587, 36, 225, 594, 38, 226, 601, 38, 227, 608, 37, 227, 614, 37, 228, 621, 36, 228, 628, 35, 229, 635, 33, 229, 642, 32, 230, 648, 28],   // “车”：一竖到底
      [208, 358, 60, 202, 362, 56, 197, 366, 53, 191, 370, 50, 186, 374, 46, 180, 377, 43, 177, 383, 35, 173, 389, 30, 170, 394, 26, 167, 400, 23, 163, 406, 21, 160, 411, 21, 156, 417, 21, 153, 423, 21, 150, 430, 22, 147, 436, 22, 144, 442, 21, 141, 448, 21, 138, 455, 20, 134, 461, 20, 131, 467, 20, 128, 474, 20, 125, 480, 20, 123, 487, 20, 121, 493, 20, 119, 500, 20, 117, 506, 22, 115, 513, 23, 113, 519, 24, 111, 526, 27, 109, 533, 32, 107, 539, 38, 105, 546, 43, 101, 552, 46, 97, 557, 46, 93, 563, 45, 89, 569, 44, 85, 575, 44, 83, 581, 40, 80, 587, 34, 77, 593, 27, 75, 599, 20, 72, 605, 15, 70, 611, 11, 66, 607, 7, 62, 602, 5, 58, 597, 10],   // “车”：往左下的一撇
      [70, 605, 12, 73, 599, 18, 76, 593, 26, 79, 587, 34, 83, 581, 40, 86, 575, 44, 89, 569, 44, 94, 564, 45, 98, 560, 46, 102, 555, 46, 107, 550, 46, 113, 548, 42, 120, 546, 37, 126, 544, 33, 132, 543, 31, 139, 541, 29, 145, 539, 28, 152, 537, 27, 158, 536, 26, 164, 534, 25, 171, 532, 24, 177, 531, 26, 184, 529, 27, 190, 527, 30, 197, 525, 35, 203, 524, 40, 209, 522, 43, 216, 520, 43, 218, 514, 42, 220, 507, 41, 222, 500, 40, 224, 494, 42, 227, 487, 44, 229, 480, 47, 231, 473, 51, 233, 467, 51, 238, 462, 50, 243, 457, 43, 248, 451, 35, 253, 446, 26, 257, 441, 19, 262, 436, 12, 267, 431, 8],   // “车”：底下往右上挑的一笔
      [230, 467, 50, 236, 467, 51, 242, 468, 51, 248, 469, 46, 253, 470, 42, 259, 471, 37, 265, 471, 33, 272, 471, 30, 278, 471, 26, 284, 471, 24],   // “车”：右边一点
      [421, 188, 10, 424, 193, 13, 428, 199, 16, 431, 205, 20, 434, 210, 24, 437, 216, 29, 442, 220, 37, 446, 225, 40, 450, 229, 43, 455, 233, 46, 459, 237, 43, 466, 238, 39, 473, 238, 34, 480, 239, 31, 487, 239, 26, 494, 239, 21, 500, 240, 13, 494, 240, 19, 488, 241, 24, 481, 242, 29, 475, 242, 33, 469, 243, 37, 463, 246, 39, 457, 249, 40, 451, 252, 41, 445, 255, 43, 439, 258, 42, 433, 261, 41, 427, 264, 39, 421, 267, 37, 416, 271, 35, 411, 275, 33, 406, 279, 32, 402, 282, 31, 397, 286, 30, 392, 290, 28, 387, 294, 26, 382, 298, 25, 377, 303, 22, 371, 307, 21, 366, 312, 19, 361, 316, 17, 355, 321, 15, 350, 325, 11],   // “斤”：头上一撇
      [346, 385, 7, 349, 392, 12, 351, 398, 14, 354, 404, 16, 357, 411, 18, 359, 417, 20, 362, 423, 21, 364, 430, 24, 365, 436, 27, 366, 443, 31, 366, 450, 36, 367, 457, 37, 368, 464, 38, 368, 471, 39, 368, 478, 38, 368, 484, 36, 368, 491, 36, 368, 498, 36, 367, 505, 37, 367, 512, 38, 367, 519, 39, 367, 526, 39, 367, 533, 39, 367, 539, 39, 367, 546, 37, 366, 552, 35, 366, 559, 32, 366, 565, 29, 366, 572, 26, 366, 579, 22, 366, 585, 15],   // “斤”：左边一竖
      [368, 455, 38, 374, 453, 39, 380, 451, 37, 386, 449, 33, 392, 447, 31, 398, 445, 30, 404, 442, 28, 409, 438, 27, 415, 435, 26, 421, 432, 26, 427, 428, 26, 433, 425, 26, 439, 422, 26, 444, 419, 26, 449, 416, 27, 455, 413, 28, 460, 410, 29, 466, 407, 30, 472, 404, 29, 478, 401, 28, 484, 397, 28, 490, 394, 30, 496, 390, 31, 502, 387, 31, 508, 384, 31, 514, 380, 32, 520, 377, 34, 526, 374, 35, 532, 371, 37, 538, 368, 37, 544, 365, 37, 549, 362, 37, 556, 361, 36, 562, 361, 34, 569, 361, 32, 575, 361, 31, 581, 361, 29, 588, 360, 28, 594, 360, 26, 601, 360, 20, 607, 360, 14],   // “斤”：一横
      [466, 407, 30, 470, 411, 27, 474, 414, 22, 479, 418, 17, 483, 422, 12, 487, 427, 9, 490, 433, 10, 494, 438, 12, 497, 444, 14, 501, 449, 16, 504, 455, 18, 506, 461, 19, 508, 467, 20, 510, 474, 22, 512, 480, 23, 513, 486, 24, 515, 493, 26, 517, 499, 27, 519, 505, 27, 521, 512, 28, 523, 518, 30, 523, 525, 30, 524, 532, 31, 525, 538, 32, 526, 545, 32, 527, 552, 32, 528, 559, 32, 529, 565, 32, 530, 572, 32, 531, 579, 32, 532, 586, 31, 532, 593, 31, 533, 599, 30, 534, 606, 31, 535, 613, 32, 535, 620, 32, 535, 626, 32, 534, 633, 32, 534, 639, 32, 534, 646, 33, 534, 652, 33, 533, 659, 32, 533, 666, 32, 533, 672, 32, 533, 679, 32, 532, 685, 32, 532, 692, 32, 532, 699, 32, 531, 706, 32, 531, 713, 31, 530, 720, 29, 530, 727, 27, 529, 734, 27, 529, 741, 29, 528, 748, 29, 528, 755, 29, 527, 762, 27, 526, 769, 27, 525, 775, 27, 525, 782, 27, 524, 789, 26, 523, 795, 26, 522, 802, 26, 521, 809, 25, 520, 815, 26, 520, 822, 25, 519, 829, 25, 518, 835, 24, 517, 842, 24, 516, 849, 23, 515, 856, 22, 514, 863, 21, 512, 870, 21, 511, 877, 19, 510, 884, 17, 509, 891, 16, 508, 898, 15, 507, 904, 13, 506, 911, 11, 505, 918, 9, 504, 925, 7],   // “斤”：长竖（从刀痕上穿过去）
    ],
  },
  // 刀痕：一弯月牙，照用户手画的草图（照片是横着拍的，转正以后）摆：在字的右上落刀（from 度，最粗，圆头），
  //   顺着字的右边往下兜，从字底下穿过，在左下收成一个尖（to 度）；“斤”的长竖从月牙上穿过去。角度从正右起算、顺时针。
  //   cx, cy = 这道弧绕着哪一点转；r0 → r1 = 弧离那一点多远（越收越紧）；wide = 最宽处多宽；peak = 走到全程的几成时最宽；
  //   blunt = 一落刀就有最宽的几成；round = 落刀那头圆头占全程的几成；heel / ease / taper = 鼓起来多快 / 往尖上收细的样子；
  //   out = 宽度有几成是往外鼓的；gleam = 刀口上那一线亮有多亮。删掉 zhanMoon 就没有刀痕。
  zhanMoon: { cx: 196, cy: 151, from: -7, to: 99, r0: 650, r1: 625, wide: 140, peak: 0.2, blunt: 0.8, round: 0.05, heel: 1, ease: 2.6, taper: 1.2, out: 0.35, gleam: 0.5 },
  // 幕布在画面上的位置
  curtain: { x: 22, y: 14, w: 1236, h: 632 },

  // ---- 场景：一块从背后打亮的皮影幕布，暖白色，四周暗下去 ----
  // 幕布画一次存起来，每帧贴上去，再加一点灯火的晃动
  drawStage(ctx, tick) {
    const k = Game.pixelScale;
    if (!this._bg || this._bgK !== k) { this._bg = this.paintStage(k); this._bgK = k; }
    ctx.drawImage(this._bg, 0, 0, CONFIG.width, CONFIG.height);
    const c = this.curtain;
    const f = 0.5 + 0.5 * Math.sin(tick * 0.11) * Math.sin(tick * 0.037 + 2);
    ctx.fillStyle = 'rgba(70,35,10,' + (0.015 + 0.03 * f).toFixed(3) + ')';
    ctx.fillRect(c.x, c.y, c.w, c.h);
  },

  paintStage(k) {
    const W = CONFIG.width, H = CONFIG.height, c = this.curtain;
    const cv = document.createElement('canvas');
    cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const g = cv.getContext('2d');
    g.scale(k, k);

    // 1. 四周是黑的
    g.fillStyle = '#0c0705'; g.fillRect(0, 0, W, H);

    // 2. 幕布：灯在后面，中间最亮，往四周暗下去
    const rad = g.createRadialGradient(640, 300, 30, 640, 340, 780);
    rad.addColorStop(0, '#fff7e4');
    rad.addColorStop(0.32, '#fde9c4');
    rad.addColorStop(0.62, '#e8bd84');
    rad.addColorStop(1, '#8c5c34');
    g.fillStyle = rad; g.fillRect(c.x, c.y, c.w, c.h);

    g.save();
    g.beginPath(); g.rect(c.x, c.y, c.w, c.h); g.clip();

    // 3. 布纹：很淡的横竖细线
    g.globalAlpha = 0.05; g.strokeStyle = '#6b4020'; g.lineWidth = 1;
    for (let x = c.x; x < c.x + c.w; x += 3) { g.beginPath(); g.moveTo(x, c.y); g.lineTo(x + 2, c.y + c.h); g.stroke(); }
    g.globalAlpha = 0.035;
    for (let y = c.y; y < c.y + c.h; y += 3) { g.beginPath(); g.moveTo(c.x, y); g.lineTo(c.x + c.w, y + 1); g.stroke(); }
    g.globalAlpha = 1;

    // 4. 景片：远山、云、亭子、树（像皮影戏里的布景，一整块半透明）
    this.paintMountains(g);
    [[100, 52, 1.1], [300, 34, 0.8], [960, 40, 0.9], [1080, 80, 1.15]].forEach(([x, y, s]) => this.prop(g, k, x, y, 150 * s, 80 * s, 0.42, p => { p.scale(s, s); this.cloud(p); }));
    this.prop(g, k, 30, 330, 300, 270, 0.42, p => this.pavilion(p));
    this.prop(g, k, 990, 290, 280, 310, 0.42, p => this.tree(p));

    // 5. 地面：人物踩在这条线上
    const gy = CONFIG.stage.ground;
    const grd = g.createLinearGradient(0, gy, 0, c.y + c.h);
    grd.addColorStop(0, 'rgba(110,60,30,0.30)'); grd.addColorStop(1, 'rgba(80,40,20,0.45)');
    g.fillStyle = grd; g.fillRect(c.x, gy, c.w, c.y + c.h - gy);
    g.strokeStyle = 'rgba(70,35,15,0.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(c.x, gy + 1); g.lineTo(c.x + c.w, gy + 1); g.stroke();
    // 地面上的回纹（镂空的浅色小方块）
    g.strokeStyle = 'rgba(255,236,200,0.35)'; g.lineWidth = 1.5;
    for (let x = c.x + 10; x < c.x + c.w; x += 36) {
      g.beginPath();
      g.moveTo(x, gy + 26); g.lineTo(x, gy + 12); g.lineTo(x + 16, gy + 12); g.lineTo(x + 16, gy + 22); g.lineTo(x + 8, gy + 22); g.lineTo(x + 8, gy + 17);
      g.stroke();
    }

    // 6. 四周再暗一圈
    const vig = g.createRadialGradient(640, 330, 380, 640, 330, 820);
    vig.addColorStop(0, 'rgba(30,12,4,0)'); vig.addColorStop(1, 'rgba(30,12,4,0.45)');
    g.fillStyle = vig; g.fillRect(c.x, c.y, c.w, c.h);
    g.restore();

    // 7. 木框
    g.strokeStyle = '#3b1b0e'; g.lineWidth = 14;
    g.strokeRect(c.x - 7, c.y - 7, c.w + 14, c.h + 14);
    g.strokeStyle = '#8f2d1c'; g.lineWidth = 2.5;
    g.strokeRect(c.x - 1, c.y - 1, c.w + 2, c.h + 2);
    g.strokeStyle = 'rgba(214,168,90,0.55)'; g.lineWidth = 1;
    g.strokeRect(c.x - 12, c.y - 12, c.w + 24, c.h + 24);

    // 8. 下面的木台（戏台的台口。菜单画面在上面写一行提示；对战时不写字，只在右下角有个暂停按钮）
    const by = c.y + c.h + 8;
    const wood = g.createLinearGradient(0, by, 0, H);
    wood.addColorStop(0, '#3a1c0f'); wood.addColorStop(1, '#1a0b05');
    g.fillStyle = wood; g.fillRect(0, by, W, H - by);
    g.strokeStyle = '#6a3018'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, by + 1); g.lineTo(W, by + 1); g.stroke();
    // 台口上沿刻一道很淡的回纹
    g.strokeStyle = 'rgba(214,168,90,0.16)'; g.lineWidth = 1.2;
    for (let x = 14; x < W - 20; x += 26) {
      g.beginPath();
      g.moveTo(x, by + 15); g.lineTo(x, by + 6); g.lineTo(x + 14, by + 6); g.lineTo(x + 14, by + 12); g.lineTo(x + 6, by + 12); g.lineTo(x + 6, by + 9);
      g.stroke();
    }
    g.strokeStyle = 'rgba(214,168,90,0.22)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, by + 19.5); g.lineTo(W, by + 19.5); g.stroke();
    return cv;
  },

  // =============================================================
  // 戏台：镜头拉远以后看到的样子（一场打完时拉远、拉上大幕；开打前大幕拉开、镜头推近）。
  // 镜头怎么推拉在 engine/theater.js 里，这里只管长什么样。
  // =============================================================
  theater: {
    screen: { x: 224, y: 104, w: 832, h: 468 },    // 平时的整个画面，拉远以后缩在这一块里（宽高比要和 1280×720 一样）
    opening: { x: 184, y: 72, w: 912, h: 500 },    // 台口：两根柱子之间、横梁下面的空当，大幕挂在这里
    lanterns: [[78, 150], [1202, 150]],            // 两盏灯笼挂在哪
  },

  // 戏台不会动的部分画一次存起来，每帧贴上去；再加上灯笼晃动的光
  drawTheater(ctx, tick) {
    const k = Math.min((Game.pixelScale || 1) * 1.25, 3200 / CONFIG.width);
    if (!this._th || this._thK !== k) { this._th = this.paintTheater(k); this._thK = k; }
    ctx.drawImage(this._th, 0, 0, CONFIG.width, CONFIG.height);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [lx, ly] of this.theater.lanterns) {
      const f = 0.82 + 0.18 * Math.sin(tick * 0.09 + lx) * Math.sin(tick * 0.031 + 1);
      const glow = ctx.createRadialGradient(lx, ly, 6, lx, ly, 150);
      glow.addColorStop(0, 'rgba(255,150,60,' + (0.34 * f).toFixed(3) + ')');
      glow.addColorStop(0.4, 'rgba(230,100,40,' + (0.13 * f).toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(200,80,30,0)');
      ctx.fillStyle = glow; ctx.fillRect(lx - 150, ly - 150, 300, 300);
    }
    ctx.restore();
  },

  paintTheater(k) {
    const W = CONFIG.width, H = CONFIG.height, O = this.theater.opening;
    const cv = document.createElement('canvas');
    cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const g = cv.getContext('2d');
    g.scale(k, k);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const L = O.x, R = O.x + O.w, T = O.y, B = O.y + O.h;      // 台口的左、右、上、下
    const gold = a => 'rgba(214,168,90,' + a + ')';
    const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };   // 固定的“随机”数，每次画出来都一样

    // 1. 夜里的院子：四周很暗，戏台后面透出一圈暖光
    g.fillStyle = '#070403'; g.fillRect(0, 0, W, H);
    const halo = g.createRadialGradient(640, 330, 240, 640, 330, 800);
    halo.addColorStop(0, 'rgba(160,82,32,0.55)'); halo.addColorStop(0.5, 'rgba(74,32,12,0.3)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);

    // 2. 屋檐：瓦顶，两头往上翘
    const eave = T - 30;
    const roof = () => { g.beginPath(); g.moveTo(22, 0); g.quadraticCurveTo(84, eave - 6, 176, eave); g.lineTo(W - 176, eave); g.quadraticCurveTo(W - 84, eave - 6, W - 22, 0); g.closePath(); };
    const tiles = g.createLinearGradient(0, 0, 0, eave);
    tiles.addColorStop(0, '#140a06'); tiles.addColorStop(1, '#32180d');
    roof(); g.fillStyle = tiles; g.fill();
    g.save(); roof(); g.clip();
    g.strokeStyle = 'rgba(10,4,2,0.7)'; g.lineWidth = 2;                 // 瓦垄
    for (let x = 30; x < W; x += 20) { g.beginPath(); g.moveTo(640 + (x - 640) * 0.94, 0); g.lineTo(x, eave); g.stroke(); }
    g.restore();
    g.strokeStyle = '#4a2413'; g.lineWidth = 5;                           // 檐口
    g.beginPath(); g.moveTo(26, 2); g.quadraticCurveTo(86, eave - 6, 176, eave - 2); g.lineTo(W - 176, eave - 2); g.quadraticCurveTo(W - 86, eave - 6, W - 26, 2); g.stroke();
    g.fillStyle = '#2a1209'; g.strokeStyle = gold(0.45); g.lineWidth = 1;   // 一排瓦当
    for (let x = 190; x <= W - 190; x += 20) { g.beginPath(); g.arc(x, eave - 2, 4.2, 0, Math.PI * 2); g.fill(); g.stroke(); }

    // 3. 横梁：上面一排回纹
    const beam = g.createLinearGradient(0, eave, 0, T);
    beam.addColorStop(0, '#54281a'); beam.addColorStop(1, '#2a1109');
    g.fillStyle = beam; g.fillRect(L - 60, eave, O.w + 120, T - eave);
    g.strokeStyle = gold(0.55); g.lineWidth = 1;
    g.beginPath(); g.moveTo(L - 60, eave + 3.5); g.lineTo(R + 60, eave + 3.5); g.moveTo(L - 60, T - 3.5); g.lineTo(R + 60, T - 3.5); g.stroke();
    g.strokeStyle = gold(0.42); g.lineWidth = 1.4;
    for (let x = L - 50; x < R + 40; x += 30) {
      g.beginPath();
      g.moveTo(x, T - 8); g.lineTo(x, eave + 8); g.lineTo(x + 18, eave + 8); g.lineTo(x + 18, T - 12); g.lineTo(x + 7, T - 12); g.lineTo(x + 7, eave + 14); g.lineTo(x + 12, eave + 14);
      g.stroke();
    }

    // 4. 两根红柱子：朝着幕布的那一侧被照亮
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? L - 48 : R, lit = side < 0 ? x0 + 48 : x0, dark = side < 0 ? x0 : x0 + 48;
      const col = g.createLinearGradient(dark, 0, lit, 0);
      col.addColorStop(0, '#2a0c08'); col.addColorStop(0.55, '#5e1a12'); col.addColorStop(1, '#8a2a1c');
      g.fillStyle = col; g.fillRect(x0, T, 48, O.h);
      g.fillStyle = 'rgba(255,220,170,0.10)'; g.fillRect(side < 0 ? x0 + 36 : x0 + 6, T, 6, O.h);     // 一道高光
      g.fillStyle = gold(0.7);                                                                          // 柱子上下的金箍
      g.fillRect(x0, T + 10, 48, 5); g.fillRect(x0, T + 22, 48, 2); g.fillRect(x0, B - 30, 48, 5); g.fillRect(x0, B - 20, 48, 2);
      g.fillStyle = '#3a2a22'; g.fillRect(x0 - 6, B - 12, 60, 12);                                      // 柱础
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1; g.strokeRect(x0 - 6, B - 12, 60, 12);
    }

    // 5. 台基：木头搭的台子
    const lip = g.createLinearGradient(0, B, 0, B + 14);
    lip.addColorStop(0, '#6a3319'); lip.addColorStop(1, '#3d1c0e');
    g.fillStyle = lip; g.fillRect(L - 96, B, O.w + 192, 14);
    const face = g.createLinearGradient(0, B + 14, 0, B + 66);
    face.addColorStop(0, '#34180c'); face.addColorStop(1, '#160a05');
    g.fillStyle = face; g.fillRect(L - 84, B + 14, O.w + 168, 52);
    g.strokeStyle = gold(0.5); g.lineWidth = 1;
    g.beginPath(); g.moveTo(L - 96, B + 0.5); g.lineTo(R + 96, B + 0.5); g.stroke();
    g.strokeStyle = gold(0.22); g.lineWidth = 1.2;
    for (let x = L - 72; x < R + 60; x += 132) g.strokeRect(x, B + 22, 120, 34);                       // 台子正面的一格格木板
    // 地面：靠近戏台的地方被台上的光照亮一点
    const floor = g.createLinearGradient(0, B + 66, 0, H);
    floor.addColorStop(0, '#4f2713'); floor.addColorStop(0.6, '#341a0d'); floor.addColorStop(1, '#27130a');
    g.fillStyle = floor; g.fillRect(0, B + 66, W, H - B - 66);
    const dim = g.createLinearGradient(0, 0, W, 0);                 // 两头离戏台远，暗一些
    dim.addColorStop(0, 'rgba(4,2,1,0.5)'); dim.addColorStop(0.28, 'rgba(4,2,1,0)'); dim.addColorStop(0.72, 'rgba(4,2,1,0)'); dim.addColorStop(1, 'rgba(4,2,1,0.5)');
    g.fillStyle = dim; g.fillRect(0, B + 66, W, H - B - 66);

    // 6. 台口挖空（里面是幕布上的戏和大幕，每帧另画）
    g.clearRect(L, T, O.w, O.h);

    // 7. 横梁下面的一条檐幔：红布，下边是一个个弧，挂着穗子
    const n = 12, sw = O.w / n, dip = this.theater.screen.y - T;
    g.beginPath(); g.moveTo(L, T); g.lineTo(R, T); g.lineTo(R, T + dip * 0.45);
    for (let i = n - 1; i >= 0; i--) g.quadraticCurveTo(L + (i + 0.5) * sw, T + dip * 1.55, L + i * sw, T + dip * 0.45);
    g.closePath();
    const val = g.createLinearGradient(0, T, 0, T + dip);
    val.addColorStop(0, '#5a0f0b'); val.addColorStop(1, '#a3221a');
    g.fillStyle = val; g.fill();
    g.strokeStyle = gold(0.85); g.lineWidth = 2;
    g.beginPath(); g.moveTo(R, T + dip * 0.45);
    for (let i = n - 1; i >= 0; i--) g.quadraticCurveTo(L + (i + 0.5) * sw, T + dip * 1.55, L + i * sw, T + dip * 0.45);
    g.stroke();
    for (let i = 1; i < n; i++) {                                                                       // 穗子
      const x = L + i * sw, y = T + dip * 0.45;
      g.strokeStyle = gold(0.9); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 6); g.stroke();
      g.fillStyle = '#c9a04c'; g.beginPath(); g.arc(x, y + 7, 2.6, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#b3261c'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y + 9); g.lineTo(x, y + 16); g.stroke();
    }

    // 8. 两盏红灯笼
    for (const [lx, ly] of this.theater.lanterns) {
      g.strokeStyle = '#1a0c06'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(lx, 22); g.lineTo(lx, ly - 40); g.stroke();
      const body = g.createRadialGradient(lx - 6, ly - 6, 4, lx, ly, 40);
      body.addColorStop(0, '#ff9a4a'); body.addColorStop(0.45, '#d8381e'); body.addColorStop(1, '#7a140c');
      g.fillStyle = body; g.beginPath(); g.ellipse(lx, ly, 31, 36, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(90,10,6,0.55)'; g.lineWidth = 1.2;                                            // 灯笼的骨
      for (const rx of [10, 21]) { g.beginPath(); g.ellipse(lx, ly, rx, 36, 0, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = '#c9a04c'; g.fillRect(lx - 14, ly - 42, 28, 7); g.fillRect(lx - 14, ly + 35, 28, 7);
      g.strokeStyle = '#c9a04c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(lx, ly + 42); g.lineTo(lx, ly + 54); g.stroke();
      g.strokeStyle = '#b3261c'; g.lineWidth = 5; g.beginPath(); g.moveTo(lx, ly + 54); g.lineTo(lx, ly + 76); g.stroke();
    }

    // 9. 台下看戏的人：留白，不画满、不排队。左下角一小堆（两个大人带一个孩子），右下角两三个，
    //    远处零星两三个，正中整片空着，让人看见戏台。都是背影的剪影，平涂，不描亮边。
    //    x, y = 头的中心；r = 头的半径；lean = 头往哪边歪（弧度）；hat = 戴斗笠；wide = 肩宽是头的几倍
    const figure = (x, y, r, shade, o = {}) => {
      const sh = r * (o.wide || 2.55);                                        // 肩宽的一半
      const ny = y + r * 0.7, sy = y + r * 1.5, ty = y + r * 2.05;            // 脖子、肩窝、肩头各在多高
      g.fillStyle = shade;
      g.beginPath();                                                          // 肩和背，一直画出画面
      g.moveTo(x - sh - r * 0.3, H + 4);
      g.lineTo(x - sh - r * 0.12, ty + r * 0.9);
      g.quadraticCurveTo(x - sh, ty - r * 0.05, x - sh * 0.62, ty - r * 0.3);
      g.quadraticCurveTo(x - r * 0.8, sy + r * 0.02, x - r * 0.5, sy - r * 0.22);
      g.lineTo(x - r * 0.46, ny); g.lineTo(x + r * 0.46, ny); g.lineTo(x + r * 0.5, sy - r * 0.22);
      g.quadraticCurveTo(x + r * 0.8, sy + r * 0.02, x + sh * 0.62, ty - r * 0.3);
      g.quadraticCurveTo(x + sh, ty - r * 0.05, x + sh + r * 0.12, ty + r * 0.9);
      g.lineTo(x + sh + r * 0.3, H + 4);
      g.closePath(); g.fill();
      g.save(); g.translate(x, y + r * 0.9); g.rotate(o.lean || 0); g.translate(0, -r * 0.9);           // 头绕着脖子歪一点
      g.beginPath(); g.ellipse(0, 0, r * 0.92, r, 0, 0, Math.PI * 2); g.fill();                         // 头
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * 0.9, r * 0.14, r * 0.1, r * 0.2, 0, 0, Math.PI * 2); g.fill(); }     // 耳朵
      if (o.hat) {                                                                                      // 斗笠：宽宽的一个尖顶
        g.beginPath(); g.moveTo(-r * 2.0, -r * 0.1);
        g.quadraticCurveTo(-r * 0.9, -r * 0.72, 0, -r * 1.34); g.quadraticCurveTo(r * 0.9, -r * 0.72, r * 2.0, -r * 0.1);
        g.quadraticCurveTo(0, r * 0.2, -r * 2.0, -r * 0.1); g.fill();
      }
      g.restore();
    };
    const far = '#1c0e08', mid = '#110805', near = '#080403';
    figure(350, 664, 15, far, { lean: 0.06 }); figure(388, 669, 13, far, { lean: -0.1 });              // 远处：左边挨着的两个
    figure(890, 666, 14, far, { lean: -0.04 });                                                        // 远处：右边一个
    figure(1008, 668, 22, mid, { lean: 0.03 });
    figure(238, 688, 16, mid, { wide: 2.0, lean: 0.12 });                                               // 孩子，矮一头
    figure(64, 632, 40, near, { lean: 0.05 }); figure(168, 654, 31, near, { lean: -0.1 });              // 左下角两个大人，头凑在一起
    figure(1222, 634, 38, near, { lean: -0.05 }); figure(1114, 652, 31, near, { hat: true });           // 右下角两个，一个戴斗笠
    const sink = g.createLinearGradient(0, 696, 0, H);                                                 // 最下面一条暗下去
    sink.addColorStop(0, 'rgba(4,2,1,0)'); sink.addColorStop(1, 'rgba(4,2,1,0.55)');
    g.fillStyle = sink; g.fillRect(0, 696, W, H - 696);
    return cv;
  },

  // 大幕：closed 0 = 全拉开（收在两根柱子后面的两边），1 = 全拉上
  drawCurtain(ctx, closed) {
    const O = this.theater.opening, S = this.theater.screen;
    const L = O.x, R = O.x + O.w, T = O.y, B = O.y + O.h;
    const e = U.clamp(closed, 0, 1);
    const open = S.x - L;                                   // 拉开时每一半收成多宽（正好在平时的画面之外）
    const folds = 10;
    ctx.save();
    ctx.beginPath(); ctx.rect(L, T, O.w, O.h); ctx.clip();
    for (const dir of [1, -1]) {                            // 左半、右半（右半后画，拉上时压在左半上面，正中是它的那条黄边）
      const wHalf = U.lerp(open, O.w / 2 + (dir > 0 ? 10 : 2.5), e);   // 现在这一半多宽（拉上时中间叠一点）
      const fw = wHalf / folds;
      const hang = dir > 0 ? L : R, edge = hang + dir * wHalf;
      // 幕布在后面幕上投的影子
      if (e > 0 && e < 1) {
        const sh = ctx.createLinearGradient(edge, 0, edge + dir * 26, 0);
        sh.addColorStop(0, 'rgba(0,0,0,0.42)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sh; ctx.fillRect(Math.min(edge, edge + dir * 26), T, 26, O.h);
      }
      for (let i = 0; i < folds; i++) {                     // 一道道褶
        const a = hang + dir * fw * i, b = hang + dir * fw * (i + 1);
        const x0 = Math.min(a, b), x1 = Math.max(a, b);
        const fold = ctx.createLinearGradient(x0, 0, x1, 0);
        fold.addColorStop(0, '#4a0a07'); fold.addColorStop(0.42, '#9c2018'); fold.addColorStop(0.62, '#b62a1e'); fold.addColorStop(1, '#560d09');
        ctx.fillStyle = fold; ctx.fillRect(x0 - 0.5, T, x1 - x0 + 1, O.h);
      }
      // 下摆的黄边和流苏
      const x0 = Math.min(hang, edge), w = Math.abs(edge - hang);
      ctx.fillStyle = 'rgba(40,6,4,0.55)'; ctx.fillRect(x0, B - 30, w, 30);
      ctx.fillStyle = '#c9a04c'; ctx.fillRect(x0, B - 26, w, 5);
      ctx.strokeStyle = 'rgba(201,160,76,0.85)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = x0 + 4; x < x0 + w; x += 7) { ctx.moveTo(x, B - 20); ctx.lineTo(x, B - 6); }
      ctx.stroke();
      // 拉着走的那条边：镶一道黄
      ctx.fillStyle = '#c9a04c'; ctx.fillRect(dir > 0 ? edge - 5 : edge, T, 5, O.h - 26);
      ctx.fillStyle = 'rgba(30,4,2,0.5)'; ctx.fillRect(dir > 0 ? edge - 7 : edge + 5, T, 2, O.h);
    }
    // 上面被檐幔挡着光，暗一点；拉上以后正中有一团灯光
    const top = ctx.createLinearGradient(0, T, 0, T + 120);
    top.addColorStop(0, 'rgba(10,2,1,0.6)'); top.addColorStop(1, 'rgba(10,2,1,0)');
    const wHalf = U.lerp(open, O.w / 2 + 4, e);
    ctx.fillStyle = top; ctx.fillRect(L, T, wHalf, 120); ctx.fillRect(R - wHalf, T, wHalf, 120);
    if (e > 0.5) {
      const spot = ctx.createRadialGradient(640, 300, 40, 640, 320, 520);
      const a = (e - 0.5) * 2;
      spot.addColorStop(0, 'rgba(255,214,150,' + (0.20 * a).toFixed(3) + ')'); spot.addColorStop(0.6, 'rgba(255,190,120,' + (0.05 * a).toFixed(3) + ')'); spot.addColorStop(1, 'rgba(0,0,0,' + (0.38 * a).toFixed(3) + ')');
      ctx.fillStyle = spot; ctx.fillRect(L, T, wHalf, O.h); ctx.fillRect(R - wHalf, T, wHalf, O.h);
    }
    ctx.restore();
  },

  paintMountains(g) {
    const layers = [
      { y: 430, amp: 70, col: 'rgba(120,80,45,0.10)', seed: 1 },
      { y: 490, amp: 50, col: 'rgba(110,70,40,0.12)', seed: 2 },
    ];
    for (const L of layers) {
      g.beginPath(); g.moveTo(22, 610);
      for (let x = 22; x <= 1258; x += 20) {
        const y = L.y - L.amp * (0.5 + 0.5 * Math.sin(x * 0.006 + L.seed * 2)) * (0.6 + 0.4 * Math.sin(x * 0.017 + L.seed));
        g.lineTo(x, y);
      }
      g.lineTo(1258, 610); g.closePath();
      g.fillStyle = L.col; g.fill();
    }
  },

  // 景片：先在小画布上用实色画好，再整块半透明地贴到幕布上
  prop(g, k, x, y, w, h, alpha, draw) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
    const p = c.getContext('2d');
    p.scale(k, k);
    p.lineJoin = 'round'; p.lineCap = 'round';
    draw(p);
    g.save();
    g.globalAlpha = alpha; g.globalCompositeOperation = 'multiply';
    g.drawImage(c, x, y, w, h);
    g.restore();
  },

  // 一组圆拼成的一团（云、树叶）：外面一圈深色边，里面填色
  blob(p, circles, fill, ink) {
    p.beginPath(); for (const [x, y, r] of circles) { p.moveTo(x + r + 2.5, y); p.arc(x, y, r + 2.5, 0, Math.PI * 2); }
    p.fillStyle = ink; p.fill();
    p.beginPath(); for (const [x, y, r] of circles) { p.moveTo(x + r, y); p.arc(x, y, r, 0, Math.PI * 2); }
    p.fillStyle = fill; p.fill();
  },

  // 祥云（150 × 80 的格子里）
  cloud(p) {
    this.blob(p, [[30, 50, 20], [58, 36, 26], [92, 40, 22], [118, 52, 16], [70, 56, 18]], '#efcf9c', '#8a5a30');
    p.strokeStyle = '#8a5a30'; p.lineWidth = 2.5;
    p.beginPath(); p.arc(58, 40, 13, Math.PI * 0.1, Math.PI * 1.7); p.stroke();      // 云头的卷
    p.beginPath(); p.arc(58, 40, 6, Math.PI * 0.6, Math.PI * 2.0); p.stroke();
    p.beginPath(); p.arc(96, 44, 9, Math.PI * 1.1, Math.PI * 2.4); p.stroke();
  },

  // 亭子（300 × 270 的格子里，底边是地面）
  pavilion(p) {
    const fill = '#a44e30', ink = '#3d170b', hole = '#f6e4c4';
    p.translate(50, 270);
    p.fillStyle = fill; p.strokeStyle = ink; p.lineWidth = 2.5;
    p.fillRect(-10, -26, 210, 26); p.strokeRect(-10, -26, 210, 26);                     // 台基
    for (const px of [18, 70, 122, 172]) { p.fillRect(px, -150, 9, 124); p.strokeRect(px, -150, 9, 124); }   // 柱子
    p.fillRect(10, -64, 180, 16); p.strokeRect(10, -64, 180, 16);                       // 栏杆
    p.fillStyle = hole;
    for (let i = 0; i < 17; i++) { p.beginPath(); p.arc(16 + i * 10.5, -56, 2.6, 0, Math.PI * 2); p.fill(); }
    for (let i = 0; i < 7; i++) p.fillRect(-2 + i * 30, -18, 14, 8);                   // 台基上的镂空
    p.fillStyle = fill;
    p.beginPath();                                                                      // 屋顶（飞檐往上翘）
    p.moveTo(-30, -150); p.quadraticCurveTo(-28, -166, -44, -178);
    p.quadraticCurveTo(10, -170, 40, -196); p.lineTo(100, -232); p.lineTo(160, -196);
    p.quadraticCurveTo(190, -170, 244, -178); p.quadraticCurveTo(228, -166, 230, -150);
    p.closePath(); p.fill(); p.stroke();
    p.beginPath(); p.moveTo(100, -232); p.lineTo(100, -250); p.stroke();                // 宝顶
    p.beginPath(); p.arc(100, -255, 6, 0, Math.PI * 2); p.fill(); p.stroke();
    p.strokeStyle = hole; p.lineWidth = 2;                                              // 瓦垄（镂空线）
    for (let i = 0; i < 9; i++) { p.beginPath(); p.moveTo(6 + i * 22, -158); p.lineTo(46 + i * 14, -194); p.stroke(); }
  },

  // 树（280 × 310 的格子里，底边是地面）
  tree(p) {
    p.translate(170, 310);
    p.fillStyle = '#7a5030'; p.strokeStyle = '#3a2412'; p.lineWidth = 2.5;
    p.beginPath();                                                                      // 树干
    p.moveTo(-15, 0); p.quadraticCurveTo(-4, -120, -26, -230); p.lineTo(-12, -236);
    p.quadraticCurveTo(14, -130, 13, 0); p.closePath(); p.fill(); p.stroke();
    p.lineWidth = 6; p.strokeStyle = '#3a2412';
    p.beginPath(); p.moveTo(-10, -150); p.quadraticCurveTo(-60, -170, -92, -205); p.stroke();   // 树枝
    p.beginPath(); p.moveTo(-4, -120); p.quadraticCurveTo(40, -150, 70, -186); p.stroke();
    const leaves = (cx, cy, r) => {
      const cs = [];
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; cs.push([cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.36, r * 0.42]); }
      cs.push([cx, cy, r * 0.5]);
      this.blob(p, cs, '#6e8f4c', '#2f4422');
      p.fillStyle = '#f3e3c2';
      for (let i = 0; i < 6; i++) { p.beginPath(); p.arc(cx - r * 0.45 + i * r * 0.18, cy + ((i % 2) ? 5 : -5), 2.2, 0, Math.PI * 2); p.fill(); }
    };
    leaves(-92, -214, 58); leaves(-18, -262, 66); leaves(62, -200, 56); leaves(-30, -196, 46);
  },
};
