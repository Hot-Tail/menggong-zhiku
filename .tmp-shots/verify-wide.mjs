// 宽屏档（1919 CSS 宽）验证标题正文对齐 + 页脚破格回归
import { spawn } from 'node:child_process';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--remote-debugging-port=9341',
  '--window-size=1919,900', '--user-data-dir=D:\\AI档案\\menggong-zhiku\\.tmp-shots\\edge-profile9',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(3000);

const list = await (await fetch('http://127.0.0.1:9341/json')).json();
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
await send('Page.navigate', { url: 'http://localhost:4322/radar/' });
await sleep(5000);

const expr = `(() => {
  const out = {};
  const m = (el) => { const r = el.getBoundingClientRect(); return { left: +r.left.toFixed(1), w: +r.width.toFixed(1), right: +r.right.toFixed(1) }; };
  out.title = m(document.querySelector('main h1'));
  out.body = m(document.querySelector('.sl-markdown-content'));
  const f = document.querySelector('.beian-footer');
  if (f) out.footer = m(f);
  out.winW = innerWidth;
  return out;
})()`;

const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(JSON.stringify(r.result?.result?.value, null, 1));
ws.close();
proc.kill();
process.exit(0);
