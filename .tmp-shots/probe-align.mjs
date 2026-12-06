// CDP 深挖内页标题/正文左边缘的盒模型来源
import { spawn } from 'node:child_process';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--remote-debugging-port=9337',
  '--window-size=1421,900', '--user-data-dir=D:\\AI档案\\menggong-zhiku\\.tmp-shots\\edge-profile5',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(3000);

const list = await (await fetch('http://127.0.0.1:9337/json')).json();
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
  const h1 = document.querySelector('main h1');
  const p = document.querySelector('main p');
  const chain = (el) => {
    const arr = [];
    let cur = el;
    while (cur && cur !== document.body) {
      const r = cur.getBoundingClientRect();
      const s = getComputedStyle(cur);
      arr.push({
        sel: cur.tagName + '.' + (cur.className || '').toString().split(' ').slice(0, 2).join('.'),
        left: +r.left.toFixed(1), w: +r.width.toFixed(1),
        pl: s.paddingLeft, pr: s.paddingRight, ml: s.marginLeft, mr: s.marginRight,
        maxW: s.maxWidth, mw: s.marginInline,
      });
      cur = cur.parentElement;
    }
    return arr;
  };
  return { h1: chain(h1), p: chain(p) };
})()`;

const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(JSON.stringify(r.result?.result?.value, null, 1));
ws.close();
proc.kill();
process.exit(0);
