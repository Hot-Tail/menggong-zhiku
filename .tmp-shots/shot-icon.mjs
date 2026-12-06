// CDP 截两页页脚放大对比图 + 量图标相对文字行的位置
import { spawn } from 'node:child_process';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--remote-debugging-port=9335',
  '--window-size=1421,900', '--user-data-dir=D:\\AI档案\\menggong-zhiku\\.tmp-shots\\edge-profile3',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(3000);

const list = await (await fetch('http://127.0.0.1:9335/json')).json();
const page = list.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
};
const send = (method, params = {}) =>
  new Promise((res) => { id += 1; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });

await new Promise((r) => (ws.onopen = r));
await send('Page.enable');

const expr = `(() => {
  const img = document.querySelector('img[src*="beian"]');
  const span = img ? img.parentElement.querySelector('span') : null;
  const a = img ? img.closest('a') : null;
  const ir = img.getBoundingClientRect();
  const sr = span ? span.getBoundingClientRect() : null;
  const ar = a ? a.getBoundingClientRect() : null;
  const s = getComputedStyle(img.parentElement);
  return {
    img: { top: +ir.top.toFixed(1), bottom: +ir.bottom.toFixed(1), h: +ir.height.toFixed(2) },
    text: sr ? { top: +sr.top.toFixed(1), bottom: +sr.bottom.toFixed(1), h: +sr.height.toFixed(2) } : null,
    link: ar ? { top: +ar.top.toFixed(1), h: +ar.height.toFixed(2) } : null,
    linkDisplay: s.display, linkAlign: getComputedStyle(a).alignItems,
  };
})()`;

const out = [];
for (const path of ['/', '/radar/']) {
  await send('Page.navigate', { url: 'http://localhost:4322' + path });
  await sleep(4000);
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  out.push({ page: path, ...(r.result?.result?.value || {}) });
  // 整页截图（用像素采样裁页脚）
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  if (shot?.result?.data) {
    const fs = await import('node:fs');
    fs.writeFileSync(`D:\\AI档案\\menggong-zhiku\\.tmp-shots\\icon-full-${path === '/' ? 'home' : 'inner'}.png`, Buffer.from(shot.result.data, 'base64'));
  }
}
console.log(JSON.stringify(out, null, 1));
ws.close();
proc.kill();
process.exit(0);
