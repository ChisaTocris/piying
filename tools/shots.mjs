// =============================================================
// 截几张图：在后台（无头、静音）打开某一段，让自测机器人代替玩家往下演，到指定的秒数各截一张。
//   node tools/shots.mjs <段名> <秒数,秒数,…> <输出前缀> [宽x高]
// 例：node tools/shots.mjs night 20,40,60 截图/当夜 1920x1080   → 截图/当夜_20s.png …
// 段名：opening（从幕布亮起）、day1、night、day7、ending。秒数从打开页面算（游戏里的时间，一帧一帧走，不看电脑快慢）。
// =============================================================
import { launch, gameUrl } from './browser.mjs';

const [scene = 'opening', list = '3', prefix = 'shot', size = '1920x1080'] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const b = await launch({ width, height });
try {
  await b.goto(gameUrl(`scene=${scene}&autotest=1&overlay=0&speed=1&loops=99`));
  await b.eval('Game.frozen = true; 0');
  let done = 0;
  for (const s of list.split(',').map(Number)) {
    const n = Math.max(0, Math.round(s * 60) - done);
    await b.eval(`Game.advance(${n}); 0`);
    done += n;
    const file = `${prefix}_${s}s.png`;
    await b.shot(file);
    const info = await b.eval('JSON.stringify({ scene: Flow.name, t: Math.round(Flow.t * 10) / 10, say: Flow._say && Flow._say.text, choice: Flow._choice && Flow._choice.title, hint: Flow._hint, trans: !!Flow.trans })');
    console.log(file, info);
  }
  const errs = await b.eval('Game.errors');
  console.log('游戏报错:', errs.length ? errs : '没有');
} finally {
  await b.close();
}
