// =============================================================
// 开发用：用电脑自带的 Edge（或 Chrome）在后台打开游戏（不弹窗口），
// 用来截图和跑自测。玩游戏不需要它。需要 Node.js 22 以上（自带 WebSocket）。
// =============================================================
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const sleep = ms => new Promise(r => setTimeout(r, ms));

const BROWSERS = [
  process.env.EDGE_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
].filter(Boolean);

// 游戏的地址（file:///.../index.html?参数）
export function gameUrl(query) {
  return pathToFileURL(join(ROOT, 'index.html')).href + (query ? '?' + query : '');
}

export async function launch({ width = 1280, height = 720 } = {}) {
  const exe = BROWSERS.find(p => existsSync(p));
  if (!exe) throw new Error('没找到 Edge 或 Chrome');
  const userDir = mkdtempSync(join(process.env.PIYING_TMP || tmpdir(), 'piying-browser-'));
  const port = 9400 + Math.floor(Math.random() * 500);
  const proc = spawn(exe, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${userDir}`,
    `--window-size=${width},${height}`, '--no-first-run', '--no-default-browser-check',
    '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank',
  ], { stdio: 'ignore' });

  let page;
  for (let i = 0; i < 150 && !page; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      page = list.find(t => t.type === 'page');
    } catch { /* 还没开好 */ }
    if (!page) await sleep(100);
  }
  if (!page) { proc.kill(); throw new Error('浏览器没开起来'); }

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad; });
  let nextId = 0;
  const waiting = new Map();
  const listeners = [];
  const consoleErrors = [];
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && waiting.has(msg.id)) {
      const { ok, bad } = waiting.get(msg.id);
      waiting.delete(msg.id);
      msg.error ? bad(new Error(msg.error.message)) : ok(msg.result);
    } else if (msg.method) {
      if (msg.method === 'Runtime.exceptionThrown') consoleErrors.push('异常: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') consoleErrors.push('console.error: ' + msg.params.args.map(a => a.value ?? a.description).join(' '));
      if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') consoleErrors.push('log: ' + msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
      listeners.forEach(fn => fn(msg.method, msg.params));
    }
  };
  const send = (method, params = {}) => new Promise((ok, bad) => {
    const id = ++nextId;
    waiting.set(id, { ok, bad });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  return {
    send,
    consoleErrors,
    // 打开一个网址，等页面加载完
    async goto(url) {
      const loaded = new Promise(r => listeners.push(m => { if (m === 'Page.loadEventFired') r(); }));
      await send('Page.navigate', { url });
      await loaded;
      await sleep(150);
    },
    // 在页面里执行一段 JS，返回结果
    async eval(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    // 截图存成 png
    async shot(file) {
      const r = await send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(file, Buffer.from(r.data, 'base64'));
    },
    async close() {
      try { ws.close(); } catch { /* 已经关了 */ }
      proc.kill();
      await sleep(400);
      try { rmSync(userDir, { recursive: true, force: true }); } catch { /* 文件还被占着，算了 */ }
    },
  };
}
