// CDP 双页量公安图标渲染盒：首页 vs 内页（浅色+暗色各测）
import { spawn } from 'node:child_process';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--remote-debugging-port=9334',
  '--window-size=1421,900', '--user-data-dir=D:\\AI档案\\menggong-zhiku\\.tmp-shots\\edge-profile2',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(3000);

const list = await (await fetch('http://127.0.0.1:9334/json')).json();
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
  const imgs = [...document.querySelectorAll('img[src*="beian"]')];
  return imgs.map((img) => {
    const r = img.getBoundingClientRect();
    const s = getComputedStyle(img);
    return {
      page: location.pathname,
      theme: document.documentElement.dataset.theme,
      rect: { w: +r.width.toFixed(2), h: +r.height.toFixed(2), top: +r.top.toFixed(1) },
      natural: { w: img.naturalWidth, h: img.naturalHeight },
      attr: { w: img.getAttribute('width'), h: img.getAttribute('height') },
      css: { width: s.width, height: s.height, maxW: s.maxWidth, maxH: s.maxHeight, va: s.verticalAlign, display: s.display },
    };
  });
})()`;

const out = [];
for (const theme of ['light', 'dark']) {
  for (const path of ['/', '/radar/']) {
    await send('Page.navigate', { url: 'http://localhost:4322' + path });
    await sleep(4000);
    await send('Runtime.evaluate', { expression: `localStorage.setItem('starlight-theme','${theme}'); document.documentElement.dataset.theme='${theme}';` });
    await sleep(500);
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    out.push(...(r.result?.result?.value || []));
  }
}
console.log(JSON.stringify(out, null, 1));
ws.close();
proc.kill();
process.exit(0);
