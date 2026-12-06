// 复测孟工环境：1421css/dpr1.35 暗色 /projects/ — 单线+全宽+概述同色
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const proc = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--remote-debugging-port=9333',
  '--window-size=1421,847', '--force-device-scale-factor=1.35',
  '--user-data-dir=D:\\AI档案\\menggong-zhiku\\.tmp-shots\\edge-profile',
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
await send('Page.navigate', { url: 'http://localhost:4322/projects/' });
await sleep(5000);
await send('Runtime.evaluate', { expression: `localStorage.setItem('starlight-theme','dark'); document.documentElement.setAttribute('data-theme','dark');` });
await sleep(1000);

const expr = `(() => {
  const f = document.querySelector('.beian-footer');
  const fr = f.getBoundingClientRect();
  const p = f.closest('.content-panel');
  const a = document.querySelector('.right-sidebar a[aria-current]');
  return JSON.stringify({
    footer: { left: fr.left, right: +fr.right.toFixed(1), top: +fr.top.toFixed(1) },
    panelBorderTop: getComputedStyle(p).borderTopWidth,
    gaishuColor: a ? getComputedStyle(a).color : 'n/a',
    gaishuWeight: a ? getComputedStyle(a).fontWeight : 'n/a',
  });
})()`;
const ev = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(ev.result.result.value);
const shot = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync('D:\\AI档案\\menggong-zhiku\\.tmp-shots\\user-fixed.png', Buffer.from(shot.result.data, 'base64'));
console.log('shot saved');
proc.kill(); ws.close(); process.exit(0);
