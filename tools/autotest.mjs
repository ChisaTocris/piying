// =============================================================
// 自测：用电脑自带的 Edge 在后台（无头、静音）打开 index.html?autotest=1，
// 机器人从首页一路自动走到结尾页，连走 3 遍；看有没有出错、每段走了多久。
//   node tools/autotest.mjs [遍数] [加速倍数]
// 例：node tools/autotest.mjs 3 12
// 不在游戏文件夹里写任何东西（截图另用 tools/shot.mjs）。
// =============================================================
import { launch, gameUrl, sleep } from './browser.mjs';

const loops = Number(process.argv[2] || 3), speed = Number(process.argv[3] || 12);
const b = await launch({ width: 1280, height: 720 });
let code = 1;
try {
  await b.goto(gameUrl(`autotest=1&loops=${loops}&speed=${speed}`));
  const t0 = Date.now();
  let r = null;
  while (!r && Date.now() - t0 < 8 * 60 * 1000) {
    await sleep(1000);
    r = await b.eval('window.autotestResult || null');
    const errs = await b.eval('Game.errors.length');
    if (errs && !r) { r = { ok: false, errors: await b.eval('Game.errors'), note: '中途出错' }; }
  }
  if (!r) r = { ok: false, note: '8 分钟内没走完', where: await b.eval('Flow.name + " " + Math.round(Flow.t)') };
  console.log(JSON.stringify(r, null, 1));
  const other = b.consoleErrors.filter(e => !/ERR_FILE_NOT_FOUND|net::/.test(e));
  if (other.length) console.log('控制台错误:', other.slice(0, 10));
  console.log(r.ok ? '自测通过' : '自测没通过', '（实际用了', Math.round((Date.now() - t0) / 1000), '秒）');
  code = r.ok ? 0 : 1;
} finally {
  await b.close();
}
process.exit(code);
