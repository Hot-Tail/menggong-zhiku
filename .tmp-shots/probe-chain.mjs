// 探 footer 父链 rect/margin/vars，定位左破格失效层
import { spawn } from 'node:child_process';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--remote-debugging-port=9333',
  '--window-size=1919,900', '--user-data-dir=D:\\AI档案\\menggong-zhiku\\.tmp-shots\\edge-profile',
  'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(3000);
const list = await (await fetch('http://127.0.0.1:9333/json')).json();
const page = list.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((res) => { id += 1; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
await new Promise((r) => (ws.onopen = r));
await send('Page.enable');
await send('Page.navigate', { url: 'http://localhost:4322/radar/' });
await sleep(5000);

const expr = `(() => {
  const f = document.querySelector('.beian-footer');
  const chain = [];
  let el = f;
  while (el && el !== document.body) {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    chain.push({ tag: el.tagName, cls: (el.className + '').slice(0, 60), left: +r.left.toFixed(1), right: +r.right.toFixed(1), width: +r.width.toFixed(1), ml: s.marginLeft, mr: s.marginRight, maxW: s.maxWidth, disp: s.display });
    el = el.parentElement;
  }
  const cs = getComputedStyle(f);
  return JSON.stringify({
    chain,
    footerCS: { ml: cs.marginLeft, mr: cs.marginRight, alignSelf: cs.alignSelf, width: cs.width },
    vInlineStart: getComputedStyle(document.querySelector('main')).getPropertyValue('--sl-content-inline-start'),
    vSidebar: getComputedStyle(document.querySelector('main')).getPropertyValue('--sl-sidebar-width'),
    vPad: getComputedStyle(document.querySelector('main')).getPropertyValue('--sl-content-pad-x'),
  });
})()`;
const ev = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(ev.result.result.value);
proc.kill(); ws.close(); process.exit(0);
