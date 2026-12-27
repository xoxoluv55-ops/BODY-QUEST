/* 검사·추출 도구가 함께 쓰는 부품: 저장소를 여는 작은 서버 + 화면 없는 Chrome/Edge 조종.
   따로 설치할 것 없이 Node 22 이상과 Chrome(또는 Edge)만 있으면 됩니다. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };

export function serve() {
  const srv = http.createServer((q, s) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { s.writeHead(404).end(); return; }
    s.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(s);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ url: `http://127.0.0.1:${srv.address().port}`, close: () => { srv.closeAllConnections(); srv.close(); } })));
}

function findBrowser() {
  const list = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'];
  const f = list.find(x => x && fs.existsSync(x));
  if (!f) throw new Error('Chrome 이나 Edge 를 찾지 못했습니다. CHROME_PATH 로 위치를 알려 주세요.');
  return f;
}

export async function launch() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-test-'));
  const proc = spawn(findBrowser(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-sandbox', '--mute-audio', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: 'ignore' });
  const portFile = path.join(dir, 'DevToolsActivePort');
  for (let i = 0; !fs.existsSync(portFile) || !fs.readFileSync(portFile, 'utf8').includes('\n'); i++) { if (i > 150) { proc.kill(); throw new Error('브라우저가 열리지 않았습니다.'); } await sleep(100); }
  const [port, ws] = fs.readFileSync(portFile, 'utf8').split('\n');
  const sock = new WebSocket(`ws://127.0.0.1:${port}${ws.trim()}`);
  await new Promise((r, j) => { sock.onopen = r; sock.onerror = j; });
  let id = 0; const wait = new Map(), subs = new Map();
  sock.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.j(new Error(m.error.message)) : w.r(m.result); } else subs.get(m.sessionId)?.(m);
  };
  const send = (method, params = {}, sessionId) => new Promise((r, j) => { wait.set(++id, { r, j }); sock.send(JSON.stringify({ id, method, params, sessionId })); });

  /* 새 창(기록이 비어 있는 별도 공간) 하나 */
  async function open(url, { width = 1280, height = 720, mobile = false, storage = {}, offline = false } = {}) {
    const { browserContextId } = await send('Target.createBrowserContext');
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const S = (m, p) => send(m, p, sessionId);
    const page = { errors: [], missing: [], bytes: 0 }; const urls = new Map();
    subs.set(sessionId, m => {
      const p = m.params;
      if (m.method === 'Runtime.exceptionThrown') page.errors.push((p.exceptionDetails.exception?.description || p.exceptionDetails.text).slice(0, 300));
      if (m.method === 'Network.responseReceived') { urls.set(p.requestId, p.response.url); if (p.response.status >= 400 && !p.response.url.endsWith('/favicon.ico')) page.missing.push(p.response.url); }
      if (m.method === 'Network.loadingFinished' && urls.get(p.requestId)?.startsWith('http://127.0.0.1')) page.bytes += p.encodedDataLength;
    });
    await S('Page.enable'); await S('Runtime.enable'); await S('Network.enable');
    if (offline) await S('Network.setBlockedURLs', { urls: ['*://*.jsdelivr.net/*', '*://*.googleapis.com/*', '*://*.gstatic.com/*'] }); // 외부 서버가 막힌 상황
    await S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    if (mobile) await S('Emulation.setTouchEmulationEnabled', { enabled: true });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: `if(!sessionStorage.bqT){sessionStorage.bqT=1;const s=${JSON.stringify(storage)};for(const k in s)localStorage.setItem(k,JSON.stringify(s[k]))}` });
    await S('Page.navigate', { url });
    page.eval = async expression => {
      const r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    page.until = async (expr, ms = 20000) => { const t = Date.now(); for (;;) { try { if (await page.eval(expr)) return; } catch {} if (Date.now() - t > ms) throw new Error('기다려도 되지 않음: ' + expr); await sleep(100); } };
    page.shot = async f => fs.writeFileSync(f, Buffer.from((await S('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    page.close = async () => { subs.delete(sessionId); await send('Target.disposeBrowserContext', { browserContextId }); };
    return page;
  }
  async function close() {
    const gone = new Promise(r => proc.once('exit', r));
    await send('Browser.close').catch(() => {});
    await Promise.race([gone, sleep(3000)]); if (proc.exitCode === null) proc.kill();
    try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  }
  return { open, close };
}
