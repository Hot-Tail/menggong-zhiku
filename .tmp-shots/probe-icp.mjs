// ICP 宽差探针：同文本 span 注入两页对比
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
    try {
      const t = '陕ICP备2026029267号-1';
      const mk = (style) => {
        const s = document.createElement('span');
        s.textContent = t;
        s.style.cssText = style;
        document.body.appendChild(s);
        const w = s.getBoundingClientRect().width;
        s.remove();
        return +w.toFixed(2);
      };
      const icp = document.querySelector('a[href*="beian.miit"]');
      const cs = getComputedStyle(icp);
      return JSON.stringify({
        probePlain: mk('font: 13px sans-serif'),
        probeStack: mk("font: 13px 'PingFang SC','Microsoft YaHei',sans-serif"),
        icpW: +icp.getBoundingClientRect().width.toFixed(2),
        autoSpace: cs.textAutospace !== undefined ? cs.textAutospace : cs.getPropertyValue('text-autospace'),
        sizeAdjust: cs.fontSizeAdjust,
      });
    } catch (e) { return 'ERR:' + e.message; }
  })()`;
  const ev = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  console.log(tag, ev.result.result.value);
}
proc.kill(); ws.close(); process.exit(0);
