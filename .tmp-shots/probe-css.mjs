// 查 custom.css 规则是否下发 + md-content margin 的命中规则来源
import { spawn } from 'node:child_process';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--remote-debugging-port=9340',
  '--window-size=1421,900', '--user-data-dir=D:\\AI档案\\menggong-zhiku\\.tmp-shots\\edge-profile8',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(3000);

const list = await (await fetch('http://127.0.0.1:9340/json')).json();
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
await send('Emulation.setDeviceMetricsOverride', { width: 1919, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://localhost:4322/radar/' });
await sleep(5000);

const expr = `(() => {
  const found = [];
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch (e) { continue; }
    const walk = (rs, layer) => {
      for (const r of rs) {
        if (r.cssRules && r.cssRules.length && (r instanceof CSSLayerBlockRule || r instanceof CSSMediaRule || r instanceof CSSSupportsRule)) { walk(r.cssRules, r.name || layer); continue; }
        if (r.selectorText && /sl-markdown-content|mkz-progress|beian-footer|main-pane/.test(r.selectorText)) {
          found.push({ sel: r.selectorText, css: r.style?.cssText?.slice(0, 80), layer, href: (sheet.href || 'inline').slice(-40) });
        }
      }
    };
    walk(rules, null);
  }
  const md = document.querySelector('.sl-markdown-content');
  const h1 = document.querySelector('main h1');
  const wrap = h1 ? h1.closest('.sl-container') : null;
  const pEl = document.querySelector('main p');
  const pWrap = pEl ? pEl.closest('.sl-container') : null;
  return {
    found,
    h1: h1 ? { margin: getComputedStyle(h1).marginInline, left: h1.getBoundingClientRect().left } : null,
    md: md ? { margin: getComputedStyle(md).marginInline, left: md.getBoundingClientRect().left } : null,
    h1Wrap: wrap ? { margin: getComputedStyle(wrap).marginInline, left: wrap.getBoundingClientRect().left, cls: wrap.className } : null,
    pWrap: pWrap ? { margin: getComputedStyle(pWrap).marginInline, left: pWrap.getBoundingClientRect().left, cls: pWrap.className } : null,
    sameWrap: wrap === pWrap,
  };
})()`;

const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(JSON.stringify(r.result?.result?.value, null, 1));
ws.close();
proc.kill();
process.exit(0);
