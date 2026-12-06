// 审计两页暗色实渲：body computed bg + 页脚高 + 截图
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

const audit = async (url, tag) => {
  await send('Page.navigate', { url });
  await sleep(4000);
  await send('Runtime.evaluate', { expression: `try{localStorage.setItem('starlight-theme','dark')}catch(e){}; document.documentElement.setAttribute('data-theme','dark');` });
  await sleep(1200);
  const expr = `(() => {
    const bg = getComputedStyle(document.body).backgroundColor;
    const rootBg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    const slBg = getComputedStyle(document.documentElement).getPropertyValue('--sl-color-bg').trim();
    const f = document.querySelector('.beian-footer') || document.querySelector('.footer');
    const fr = f ? f.getBoundingClientRect() : null;
    const fp = f ? getComputedStyle(f).padding : null;
    return JSON.stringify({ bg, rootBg, slBg, footerH: fr ? +fr.height.toFixed(1) : null, footerPad: fp });
  })()`;
  const ev = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  console.log(tag, ev.result.result.value);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`D:\\AI档案\\menggong-zhiku\\.tmp-shots\\bg-${tag}.png`, Buffer.from(shot.result.data, 'base64'));
};

await audit('http://localhost:4322/', 'home');
await audit('http://localhost:4322/radar/', 'inner');
proc.kill(); ws.close(); process.exit(0);
