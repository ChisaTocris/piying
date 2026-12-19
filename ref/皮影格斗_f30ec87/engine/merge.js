// =============================================================
// 合并朋友第二版（2026-12-04 收到）时补的几处接口，放在最后加载。
// 用户 12-04 08:25 说的：十二人、他的长大招、他的选人页、他的人物画法、他的 AI 山水图照他的来；
// 锣按我们的（不要）；签子保留；“斩”的定格还是我们的（2026-12-05 起是赵孟頫的行书“斩” + 月牙刀痕）。
// =============================================================
(function () {
  // 1. 兵器的声音：新来的十个人是从勾践、关羽复制出来的，声音也跟着复制成了剑或大刀。
  //    改成按手里的兵器分：重兵器（大刀、戟、锤、斧）用大刀那一套，其余用剑那一套；黄忠射箭，用剑那一套（轻）
  for (const d of Roster.list) {
    if (d.id === 'goujian' || d.id === 'guanyu') continue;
    const prof = typeof ShadowArt !== 'undefined' && ShadowArt.profiles[d.id];
    if (!prof) continue;
    d.sound = Object.assign({}, d.sound, { weapon: !d.ranged && prof[2] >= 1.1 ? 'glaive' : 'sword' });
  }

  // 2. 签子：打起来是隐去的，放大招也是打到一半，所以大招动画里的影人不画签子
  const ultDraw = UltScene.prototype.draw;
  UltScene.prototype.draw = function (c) {
    Puppet.noRods = true;
    try { ultDraw.call(this, c); } finally { Puppet.noRods = false; }
  };

  // 3. 选人页（朋友的“点将”页）：朋友给新来的十人写了史料卡；勾践、关羽没有，
  //    这里用《开工说明.md》第六节的原文给他们补一张同样的卡（身份、典故、武器），不加别的字
  const selDraw = SelectScreen.prototype.draw;
  SelectScreen.prototype.draw = function (c) {
    selDraw.call(this, c);
    const d = Roster.list[this.cur[this.focus || 0]];
    if (!d || d.history || !d.info || !d.info.典故) return;
    c.save();
    c.fillStyle = 'rgba(238,219,174,.96)';
    c.fillRect(415, 542, 448, 116);
    U.text(c, d.name + ' · ' + d.info.身份, 430, 558, 16, '#5c2b18', { align: 'left', bold: true });
    c.font = U.font(14);
    const story = U.wrap(c, d.info.典故, 418);
    let arms = d.info.武器 ? U.wrap(c, '兵器：' + d.info.武器, 418) : [];
    if (story.length + arms.length > 4) arms = d.info.武器 ? U.wrap(c, '兵器：' + d.info.武器.split('。')[0], 418) : [];
    let y = 580;
    for (const line of story.concat(arms).slice(0, 4)) { U.text(c, line, 430, y, 14, '#533b25', { align: 'left' }); y += 18; }
    c.restore();
  };
})();
