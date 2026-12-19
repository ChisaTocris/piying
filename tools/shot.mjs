// =============================================================
// 开发用：截一张图看看。
//   node tools/shot.mjs "<网址参数>" <输出.png> [等多少毫秒] [先在页面里执行的 JS]
// 例：node tools/shot.mjs "poses=goujian" poses.png 500
// =============================================================
import { launch, gameUrl, sleep } from './browser.mjs';

const [query = '', out = 'shot.png', wait = '600', js = ''] = process.argv.slice(2);
const b = await launch();
try {
  await b.goto(gameUrl(query));
  if (js) console.log('js →', JSON.stringify(await b.eval(js)));
  await sleep(Number(wait));
  await b.shot(out);
  const errs = await b.eval('Game.errors');
  console.log('游戏报错:', errs.length ? errs : '没有');
  const other = b.consoleErrors.filter(e => !/ERR_FILE_NOT_FOUND|net::/.test(e));
  if (other.length) console.log('控制台错误:', other);
  console.log('截图:', out);
} finally {
  await b.close();
}
