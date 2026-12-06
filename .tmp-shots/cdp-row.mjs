// 量 beian-row 各子项自然宽度，算单行所需最小容器宽
import { spawn } from 'node:child_process';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const proc = spawn(EDGE, ['--headless=new','--disable-gpu','--remote-debugging-port=9334','--window-size=1370,900','--user-data-dir=D:\\AI档案\\menggong-zhiku\\.tmp-shots\\edge-profile','about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(3000);
const list = await (await fetch('http://127.0.0.1:9334/json')).json();
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((res) => { id += 1; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
await new Promise((r) => (ws.onopen = r));
await send('Page.navigate', { url: 'http://localhost:4322/radar/' });
await sleep(5000);
const expr = `(() => {
  const row = document.querySelector('.beian-row');
  const kids = [...row.children].map((k) => ({ t: (k.textContent || '').trim().slice(0, 20), w: k.getBoundingClientRect().width }));
  const style = getComputedStyle(row);
  const gap = parseFloat(style.columnGap || style.gap) || 0;
  const total = kids.reduce((s, k) => s + k.w, 0) + gap * (kids.length - 1);
  const footer = document.querySelector('.beian-footer');
  return JSON.stringify({ kids, gap, naturalTotal: total, containerW: footer.clientWidth, fontSize: style.fontSize, rows: row.getClientRects().length });
})()`;
const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(r.result?.result?.value ?? JSON.stringify(r));
proc.kill(); process.exit(0);
