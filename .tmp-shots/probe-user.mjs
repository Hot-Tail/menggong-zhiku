// 复现孟工现场：1421 CSS 视口 + 暗色 + /projects/；量 footer/面板线 + 概述锚点匹配规则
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
// 切暗色（模拟孟工截图状态）
await send('Runtime.evaluate', { expression: `localStorage.setItem('starlight-theme','dark'); document.documentElement.setAttribute('data-theme','dark');` });
await sleep(1000);

const expr = `(() => {
  const f = document.querySelector('.beian-footer');
  const fr = f.getBoundingClientRect();
  const cs = getComputedStyle(f);
  const panels = [...document.querySelectorAll('main > .content-panel')];
  const lastPanel = panels[panels.length - 1];
  const pr = lastPanel.getBoundingClientRect();
  const ps = getComputedStyle(lastPanel);
  const tocA = document.querySelector('.right-sidebar a, starlight-toc a, nav[aria-label*="本页"] a');
  const info = { footer: { left: fr.left, right: fr.right, top: fr.top, border: cs.borderTopWidth + ' ' + cs.borderTopColor }, ml: cs.marginLeft, mr: cs.marginRight, vw: innerWidth, dpr: devicePixelRatio };
  info.lastPanel = { top: pr.top, border: ps.borderTopWidth + ' ' + ps.borderTopColor, left: pr.left, right: pr.right };
  info.panelCount = panels.length;
  if (tocA) { const t = getComputedStyle(tocA); info.tocLink = { text: tocA.textContent.trim().slice(0, 10), color: t.color, cls: tocA.className, href: tocA.getAttribute('href'), ariaCurrent: tocA.getAttribute('aria-current') }; }
  else info.tocLink = 'NOT FOUND';
  return JSON.stringify(info);
})()`;
const ev = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
console.log(ev.result.result.value);

// 概述锚点的全部匹配规则（含 :visited）
const doc = await send('DOM.getDocument');
const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '.right-sidebar a, starlight-toc a' });
if (q.result.nodeId) {
  const m = await send('CSS.getMatchedStylesForNode', { nodeId: q.result.nodeId });
  const rules = (m.result.matchedCSSRules || []).map((r) => ({
    sel: r.rule.selectorList.text.slice(0, 80),
    origin: r.rule.origin,
    styles: (r.rule.style.cssText || '').slice(0, 120),
  }));
  console.log('TOC matched rules:', JSON.stringify(rules, null, 1));
} else console.log('no toc node');

const shot = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync('D:\\AI档案\\menggong-zhiku\\.tmp-shots\\user-repro.png', Buffer.from(shot.result.data, 'base64'));
console.log('shot saved');
proc.kill(); ws.close(); process.exit(0);
