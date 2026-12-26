// e2e 공용: 정적 서버, 브라우저, 마우스/터치 입력, 게임 상태 읽기.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
export const { chromium, devices } = require(process.env.PLAYWRIGHT_PATH ?? findPlaywright());

function findPlaywright() {
  for (const name of ['playwright', '/opt/node-tools/node_modules/playwright', '/opt/node22/lib/node_modules/playwright']) {
    try { return require.resolve(name); } catch { /* 다음 후보 */ }
  }
  throw new Error('playwright 를 찾을 수 없습니다. PLAYWRIGHT_PATH 를 지정하세요.');
}

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };

export async function serve() {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^\/+/, '') || 'index.html';
    try {
      const body = await readFile(join(ROOT, path));
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

export const PROFILES = {
  pc: { viewport: { width: 1280, height: 720 } },
  phone: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

/**
 * 게임을 연다. 시계는 Playwright 가 잡고 있으므로 advance() 로만 시간이 흐른다.
 * main.js 에 window.__game 한 줄을 끼워 넣어 상태를 읽는다(제품 코드는 그대로).
 */
export async function open(browser, base, profile, { save, tutorial = false, seed = 1 } = {}) {
  const context = await browser.newContext(PROFILES[profile]);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.route('**/js/main.js', async (route) => {
    const res = await route.fetch();
    const body = (await res.text()).replace(/(const game = createGame\(.*\);)/, '$1 window.__game = game; window.__events = []; game.on((e) => window.__events.push(e));');
    await route.fulfill({ response: res, body });
  });
  await page.addInitScript(({ save, tutorial, seed }) => {
    let n = seed;
    Math.random = () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
    if (sessionStorage.getItem('e2e:init')) return; // 새로고침 때는 저장을 건드리지 않는다
    sessionStorage.setItem('e2e:init', '1');
    if (!tutorial) localStorage.setItem('hamburger:tutorial', '1');
    if (save) localStorage.setItem('hamburger:save', JSON.stringify(save));
  }, { save, tutorial, seed });
  await page.clock.install();
  await page.goto(base);
  await boot(page);
  const cdp = profile === 'phone' ? await context.newCDPSession(page) : null;
  return new Player(page, context, cdp, errors);
}

async function boot(page) {
  for (let i = 0; i < 50; i++) {
    if (await page.evaluate(() => Boolean(window.__game && document.querySelector('.screen')))) break;
    await page.clock.runFor(100);
  }
  await page.waitForLoadState('load');
  await page.clock.runFor(300);
}

export class Player {
  constructor(page, context, cdp, errors) {
    Object.assign(this, { page, context, cdp, errors });
  }
  state() { return this.page.evaluate(() => window.__game.getState()); }
  events(type) { return this.page.evaluate((t) => window.__events.filter((e) => !t || e.type === t), type); }
  advance(ms) { return this.page.clock.runFor(ms); }
  async reload() { await this.page.reload(); await boot(this.page); }

  async center(selector) {
    const box = await this.page.locator(selector).first().boundingBox({ timeout: 2000 });
    if (!box) throw new Error(`화면에 없음: ${selector}`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }
  async touch(type, p) {
    await this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
  }
  async tap(selector) {
    const p = await this.center(selector);
    if (this.cdp) await this.page.touchscreen.tap(p.x, p.y);
    else await this.page.mouse.click(p.x, p.y);
    await this.advance(50);
  }
  async drag(from, to) {
    const a = await this.center(from);
    const b = await this.center(to);
    const at = (t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    if (this.cdp) {
      await this.touch('touchStart', a);
      for (let i = 1; i <= 5; i++) await this.touch('touchMove', at(i / 5));
      await this.touch('touchEnd');
    } else {
      await this.page.mouse.move(a.x, a.y);
      await this.page.mouse.down();
      await this.page.mouse.move(b.x, b.y, { steps: 5 });
      await this.page.mouse.up();
    }
    await this.advance(50);
  }
  async shot(path) { await this.page.screenshot({ path }); }
  close() { return this.context.close(); }
}
