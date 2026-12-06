// 量两页公安图标：渲染 rect / natural 尺寸 / src
import { spawn } from 'node:child_process';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--remote-debugging-port=9333',
  '--window-size=1421,847', '--user-data-dir=D:\\AI档案\\menggong-zhiku\\.tmp-shots\\edge-profile',
  'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(3000);
const list = await (await fetch('http://127.0.0.1:9333/json')).json();
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((res) => { id += 1; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
await new Promise((r) => (ws.onopen = r));
await send('Page.enable');

for (const [url, tag] of [['http://localhost:4322/', 'home'], ['http://localhost:4322/radar/', 'inner']]) {
  await send('Page.navigate', { url });
  await sleep(4000);
  const expr = `(() => {
    const row = document.querySelector('.beian-row') || document.querySelector('.footer-inner');
    const img = row.querySelector('img');
    const r = img.getBoundingClientRect();
    const cs = getComputedStyle(img);
    return JSON.stringify({
      src: img.currentSrc || img.src, natural: img.naturalWidth + 'x' + img.naturalHeight, loaded: img.complete && img.naturalWidth > 0,
      rectW: +r.width.toFixed(1), rectH: +r.height.toFixed(1),
      cssW: cs.width, cssH: cs.height, va: cs.verticalAlign, display: cs.display, alignSelf: cs.alignSelf,
    });
  })()`;
  const ev = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  console.log(tag, ev.result.result.value);
}
proc.kill(); ws.close(); process.exit(0);
