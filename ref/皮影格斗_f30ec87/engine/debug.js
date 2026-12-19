// =============================================================
// 开发用的小工具（玩家用不到）：
//   index.html?poses=1         把每个人物的所有姿势排开看，方便调姿势
//   index.html?poses=goujian   只看一个人物
//   index.html?boxes=1         对战时显示判定框
// =============================================================
const Debug = {
  // “新手”：反应慢、爱乱按、很少防、够不着也乱打（用来估电脑对手难不难）
  NEWBIE: { thinkMin: 0.25, thinkMax: 0.45, guardChance: 0.1, attackChance: 0.85, comboChance: 0.7, skillChance: 0.3, ultChance: 0.9, dashChance: 0.05, jumpChance: 0.08, mistakeChance: 0.2, sloppy: true },

  // 不画画面、飞快地打 n 局：1P 由“新手”AI 来打，2P 是正常的电脑对手。返回新手赢了几局
  sim(n, p1Id, p2Id, level) {
    const res = { newbieWins: 0, cpuWins: 0, draws: 0, how: {}, avgSec: 0 };
    let secs = 0;
    for (let k = 0; k < n; k++) {
      const bt = new Battle({ chars: [Roster.get(p1Id), Roster.get(p2Id)], mode: 'single' }, { quick: true });   // 不贴说明、不开幕，直接打
      const newbie = new AI(bt.fighters[0], bt.fighters[1], level || this.NEWBIE);
      let guard = 0;
      while (!bt.result && guard++ < 60 * 200) {
        Input.tick++;
        if (bt.phase === 'fight') newbie.update();
        bt.update();
      }
      const w = bt.result ? bt.result.winner : null;
      if (!w) res.draws++; else if (w.index === 0) res.newbieWins++; else res.cpuWins++;
      const how = bt.result ? bt.result.how : 'stuck';
      res.how[how] = (res.how[how] || 0) + 1;
      secs += CONFIG.roundTime - bt.time / CONFIG.fps;
    }
    res.avgSec = +(secs / n).toFixed(1);
    Input.keyboardPads = [true, true];
    return res;
  },
  // 胶片：按一串步骤“按键 + 走几帧”，每步存一格小画面，最后拼成一张显示出来（截图看动作用）
  // steps: [{ down: ['KeyJ'], up: [], ticks: 4, label: '...' }, ...]
  filmstrip(steps, cols) {
    Game.frozen = true;
    const frames = [];
    for (const s of steps) {
      (s.down || []).forEach(c => Input.simulate(c, true));
      (s.up || []).forEach(c => Input.simulate(c, false));
      Game.advance(s.ticks === undefined ? 1 : s.ticks);
      if (s.skip) continue;
      const f = document.createElement('canvas');
      f.width = 640; f.height = 360;
      f.getContext('2d').drawImage(Game.canvas, 0, 0, 640, 360);
      frames.push({ f, label: s.label || '' });
    }
    cols = cols || 3;
    const rows = Math.ceil(frames.length / cols), w = 1280 / cols, h = w * 9 / 16;
    Game.screen = {
      update() {},
      draw(ctx) {
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1280, 720);
        frames.forEach((fr, i) => {
          const x = (i % cols) * w, y = Math.floor(i / cols) * h;
          ctx.drawImage(fr.f, x, y, w - 2, h - 2);
          U.text(ctx, (i + 1) + ' ' + fr.label, x + 8, y + 16, 16, '#ff0', { align: 'left', stroke: '#000', strokeWidth: 3 });
        });
      },
    };
    Game.render();
    return frames.length + ' frames, rows ' + rows;
  },
};

class PoseGallery {
  constructor(only) {
    this.items = [];
    for (const def of Roster.list) {
      if (only && only !== '1' && def.id !== only) continue;
      for (const name of Object.keys(def.poses)) {
        const p = Puppet.create(def);
        Puppet.snap(p, name);
        this.items.push({ def, name, p });
      }
    }
  }
  update() {}
  draw(ctx) {
    THEME.drawStage(ctx, 0);
    const n = this.items.length;
    const cols = Math.min(8, Math.max(4, Math.ceil(n / 2)));
    const rows = Math.ceil(n / cols);
    const cw = 1240 / cols, rh = 600 / rows;
    const sc = Math.min(0.9, rh / 330, cw / 200);
    this.items.forEach((it, i) => {
      const cx = 20 + cw * (i % cols) + cw / 2;
      const by = 40 + rh * (Math.floor(i / cols) + 1) - 26;
      Puppet.draw(ctx, it.p, cx, by, 1, { scale: sc });
      U.text(ctx, it.def.name + ' ' + it.name, cx, by + 14, 15, '#3a1a0e');
    });
  }
}
