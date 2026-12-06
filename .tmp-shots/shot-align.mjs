// CDP 截首页+内页整页图，量标题/正文左边缘
import { spawn } from 'node:child_process';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--remote-debugging-port=9336',
  '--window-size=1421,900', '--user-data-dir=D:\\AI档案\\menggong-zhiku\\.tmp-shots\\edge-profile4',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(3000);

const list = await (await fetch('http://127.0.0.1:9336/json')).json();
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

// 量所有 h1/h2/h3 与 p/li 的左边缘
const expr = `(() => {
  const heads = [...document.querySelectorAll('main h1, main h2, main h3, .card h2, .card-list li, main p')].slice(0, 30);
  return heads.map((el) => {
    const r = el.getBoundingClientRect();
    return { tag: el.tagName, cls: (el.className || '').toString().slice(0, 30), left: +r.left.toFixed(1), top: +r.top.toFixed(0), text: (el.textContent || '').trim().slice(0, 18) };
  }).filter((x) => x.top >= 0 && x.top < 900);
})()`;

const out = [];
for (const path of ['/', '/radar/']) {
  await send('Page.navigate', { url: 'http://localhost:4322' + path });
  await sleep(4000);
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  out.push({ page: path, items: r.result?.result?.value || [] });
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  if (shot?.result?.data) {
    const fs = await import('node:fs');
    fs.writeFileSync(`D:\\AI档案\\menggong-zhiku\\.tmp-shots\\align-full-${path === '/' ? 'home' : 'inner'}.png`, Buffer.from(shot.result.data, 'base64'));
  }
}
console.log(JSON.stringify(out, null, 1));
ws.close();
proc.kill();
process.exit(0);
