// CDP 量页脚盒模型：main/footer 的 rect + 相关 computed padding/margin
import { spawn } from 'node:child_process';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--remote-debugging-port=9333',
  '--window-size=1370,900', '--user-data-dir=D:\\AI档案\\menggong-zhiku\\.tmp-shots\\edge-profile',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(3000);

const list = await (await fetch('http://127.0.0.1:9333/json')).json();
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
  const q = (sel) => document.querySelector(sel);
  const rect = (el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, height: r.height }; };
  const main = q('main'); const footer = q('.beian-footer');
  const panel = footer ? footer.closest('.content-panel') : null;
  const slc = footer ? footer.closest('.sl-container') : null;
  const two = q('main').parentElement;
  const cs = (el) => { const s = getComputedStyle(el); return { pt: s.paddingTop, pb: s.paddingBottom, mt: s.marginTop, mb: s.marginBottom, mh: s.minHeight, h: s.height }; };
  out.html = { h: document.documentElement.clientHeight, scrollH: document.documentElement.scrollHeight };
  out.main = { ...rect(main), cs: cs(main) };
  out.twoCol = { tag: two.tagName + '.' + two.className, ...rect(two), cs: cs(two) };
  if (panel) out.panel = { ...rect(panel), cs: cs(panel) };
  if (slc) out.slc = { ...rect(slc), cs: cs(slc) };
  if (footer) out.footer = { ...rect(footer), cs: cs(footer) };
  out.mainChildren = [...main.children].map((c) => c.className || c.tagName);
  out.vars = {
    navH: getComputedStyle(document.documentElement).getPropertyValue('--sl-nav-height'),
    tocH: getComputedStyle(document.documentElement).getPropertyValue('--sl-mobile-toc-height'),
    mainPad: getComputedStyle(document.documentElement).getPropertyValue('--sl-main-pad'),
  };
  return JSON.stringify(out);
})()`;

const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(r.result?.result?.value ?? JSON.stringify(r));
proc.kill();
process.exit(0);
