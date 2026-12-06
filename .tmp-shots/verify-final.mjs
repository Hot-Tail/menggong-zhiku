// CDP 终验：①双页图标垂直位置 ②内页标题/正文左对齐 ③多页回归
import { spawn } from 'node:child_process';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--remote-debugging-port=9339',
  '--window-size=1421,900', '--user-data-dir=D:\\AI档案\\menggong-zhiku\\.tmp-shots\\edge-profile7',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(3000);

const list = await (await fetch('http://127.0.0.1:9339/json')).json();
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
  const out = {};
  const img = document.querySelector('img[src*="beian"]');
  if (img) {
    const ir = img.getBoundingClientRect();
    const sp = img.parentElement.querySelector('span');
    const sr = sp ? sp.getBoundingClientRect() : null;
    out.icon = { top: +ir.top.toFixed(1), h: +ir.height.toFixed(2), textTop: sr ? +sr.top.toFixed(1) : null, offset: sr ? +(ir.top - sr.top).toFixed(1) : null };
  }
  const h1 = document.querySelector('main h1, .card h2');
  const md = document.querySelector('.sl-markdown-content');
  const list = document.querySelector('.card-list');
  if (h1) { const r = h1.getBoundingClientRect(); out.title = { left: +r.left.toFixed(1), w: +r.width.toFixed(1) }; }
  if (md) { const r = md.getBoundingClientRect(); out.body = { left: +r.left.toFixed(1), w: +r.width.toFixed(1) }; }
  if (list) { const r = list.getBoundingClientRect(); out.list = { left: +r.left.toFixed(1) }; }
  return out;
})()`;

const out = {};
for (const path of ['/', '/radar/', '/projects/']) {
  await send('Page.navigate', { url: 'http://localhost:4322' + path });
  await sleep(4000);
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  out[path] = r.result?.result?.value || {};
}
console.log(JSON.stringify(out, null, 1));
ws.close();
proc.kill();
process.exit(0);
