// 查 html 计算值 + 我方规则是否真在样式表 + 继承链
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
await send('Page.navigate', { url: 'http://localhost:4322/radar/' });
await sleep(5000);

const expr = `(() => {
  const htmlCS = getComputedStyle(document.documentElement);
  const found = [];
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules; } catch { continue; }
    const walk = (list) => {
      for (const r of list) {
        if (r.cssRules) { walk(r.cssRules); continue; }
        if (r.cssText && r.cssText.includes('text-autospace')) found.push(r.cssText.slice(0, 120));
      }
    };
    walk(rules);
  }
  return JSON.stringify({
    htmlAuto: htmlCS.getPropertyValue('text-autospace'),
    htmlLang: document.documentElement.lang,
    htmlLangAttr: document.documentElement.getAttribute('lang'),
    rules: found,
  });
})()`;
const ev = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(ev.result.result.value);
proc.kill(); ws.close(); process.exit(0);
