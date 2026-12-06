// 验证①页脚全宽贯穿 ②页眉底色：1280 与 1919 双档，量 rect + computed bg + 截图
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const WIDTH = process.argv[2] || '1280';
const OUT = process.argv[3] || `v${WIDTH}.png`;
const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--remote-debugging-port=9333',
  `--window-size=${WIDTH},900`, '--user-data-dir=D:\\AI档案\\menggong-zhiku\\.tmp-shots\\edge-profile',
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
  const f = document.querySelector('.beian-footer');
  const h = document.querySelector('header.header');
  const fr = f.getBoundingClientRect();
  const hs = getComputedStyle(h);
  const r = {
    vw: window.innerWidth, dpr: window.devicePixelRatio,
    footer: { left: fr.left, right: fr.right, top: fr.top, bottom: fr.bottom, width: fr.width },
    headerBg: hs.backgroundColor,
    overflowX: getComputedStyle(document.body).overflowX,
    docScrollW: document.documentElement.scrollWidth,
  };
  return JSON.stringify(r);
})()`;
const ev = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(`== ${WIDTH} ==`, ev.result.result.value);

const shot = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(`D:\\AI档案\\menggong-zhiku\\.tmp-shots\\${OUT}`, Buffer.from(shot.result.data, 'base64'));
console.log('shot saved', OUT);

proc.kill();
ws.close();
process.exit(0);
