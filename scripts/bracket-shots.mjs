import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];

function findBrowserExecutable() {
  for (const candidate of CHROME_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('Could not find Chrome or Edge executable.');
}

const OUT_DIR = process.env.SHOTS_DIR
  ? path.resolve(process.env.SHOTS_DIR)
  : path.resolve(process.cwd(), 'screenshots/bracket');
fs.mkdirSync(OUT_DIR, { recursive: true });

const PORT = 4181;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Preview server did not start within ${timeoutMs}ms`);
}

function make100Names() {
  return Array.from({ length: 100 }, (_, i) => `@Player${String(i + 1).padStart(3, '0')}`).join('\n');
}

async function checkOverflow(page, label) {
  const res = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  if (res.scrollWidth > res.clientWidth + 2) {
    return `${label}: scrollWidth=${res.scrollWidth} > clientWidth=${res.clientWidth}`;
  }
  return null;
}

async function run() {
  const server = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    { cwd: process.cwd(), stdio: 'pipe', shell: process.platform === 'win32' },
  );

  const browser = await chromium.launch({
    executablePath: findBrowserExecutable(),
    headless: true,
  });

  const consoleErrors = [];
  const overflowIssues = [];
  const saved = [];

  async function shot(page, filename) {
    const full = path.join(OUT_DIR, filename);
    await page.screenshot({ path: full, fullPage: false });
    saved.push(full);
    console.log('Saved:', full);
  }

  try {
    await waitForServer(BASE_URL);

    // 1. Desktop 1440x900 full flow
    const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const dPage = await dCtx.newPage();
    dPage.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(`desktop: ${m.text()}`);
    });
    dPage.on('pageerror', (e) => consoleErrors.push(`desktop pageerror: ${e.message}`));

    await dPage.goto(`${BASE_URL}/bracket`, { waitUntil: 'networkidle' });
    await dPage.evaluate(() => {
      localStorage.removeItem('nova.bracket.v1');
      localStorage.setItem('nova.bracket.tour.v1', '1');
    });
    await dPage.reload({ waitUntil: 'networkidle' });
    await dPage.waitForTimeout(300);

    // Shot 1: Setup (paste) 1440px
    const ov1 = await checkOverflow(dPage, '1440 setup');
    if (ov1) overflowIssues.push(ov1);
    await shot(dPage, 'desktop-1440-01-setup.png');

    // Generate & start 8-player bracket, score 2 matches so green connectors shine
    await dPage.getByRole('button', { name: /GENERATE & START TOURNAMENT/i }).click();
    await dPage.waitForTimeout(350);

    // Dismiss post-generate prompt bar so canvas is super clean or keep? Let's score M1 & M2!
    const dCards = dPage.getByRole('treeitem');
    await dCards.nth(0).click();
    await dPage.waitForTimeout(180);
    // Shot 5a: Desktop ScoreSheet
    await shot(dPage, 'desktop-1440-05-scoresheet.png');
    await dPage.getByRole('button', { name: /WINS →/i }).first().click();
    await dPage.waitForTimeout(180);
    await dCards.nth(1).click();
    await dPage.waitForTimeout(150);
    await dPage.getByRole('button', { name: /WINS →/i }).first().click();
    await dPage.waitForTimeout(250);

    // Dismiss prompt if visible so 8-player bracket shot is crystal clear
    const dismissBtn = dPage.getByRole('button', { name: /Dismiss notice/i }).first();
    if (await dismissBtn.isVisible().catch(() => false)) {
      await dismissBtn.click();
      await dPage.waitForTimeout(120);
    }

    // Shot 2: 8-player bracket 1440px
    const ov2 = await checkOverflow(dPage, '1440 8-player');
    if (ov2) overflowIssues.push(ov2);
    await shot(dPage, 'desktop-1440-02-bracket-8p.png');

    // Shot 4: Fullscreen view 1440px (also hover Exit button to verify crisp hover contrast!)
    await dPage.getByRole('button', { name: /Full screen/i }).click();
    await dPage.waitForTimeout(300);
    await dPage.getByRole('button', { name: /Exit/i }).hover();
    await dPage.waitForTimeout(120);
    await shot(dPage, 'desktop-1440-04-fullscreen.png');
    await dPage.getByRole('button', { name: /Exit/i }).click();
    await dPage.waitForTimeout(250);

    // Shot 6: Manage drawer 1440px
    await dPage.getByRole('button', { name: /Manage/i }).click();
    await dPage.waitForTimeout(250);
    await shot(dPage, 'desktop-1440-06-manage.png');
    await dPage.getByRole('button', { name: /Close manage drawer/i }).click();
    await dPage.waitForTimeout(200);

    // Shot 3: 100-player bracket fit view 1440px
    await dPage.evaluate(() => localStorage.removeItem('nova.bracket.v1'));
    await dPage.reload({ waitUntil: 'networkidle' });
    await dPage.waitForTimeout(200);
    const textarea = dPage.locator('textarea').first();
    await textarea.fill(make100Names());
    await dPage.waitForTimeout(350);
    await dPage.getByRole('button', { name: /GENERATE & START TOURNAMENT/i }).click();
    await dPage.waitForTimeout(450);
    const dDismiss = dPage.getByRole('button', { name: /Dismiss notice/i }).first();
    if (await dDismiss.isVisible().catch(() => false)) {
      await dDismiss.click();
      await dPage.waitForTimeout(120);
    }
    await shot(dPage, 'desktop-1440-03-bracket-100p.png');
    await dCtx.close();

    // 2. Phone 390x844 full flow
    const pCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pPage = await pCtx.newPage();
    pPage.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(`phone: ${m.text()}`);
    });
    pPage.on('pageerror', (e) => consoleErrors.push(`phone pageerror: ${e.message}`));

    await pPage.goto(`${BASE_URL}/bracket`, { waitUntil: 'networkidle' });
    await pPage.evaluate(() => {
      localStorage.removeItem('nova.bracket.v1');
      localStorage.setItem('nova.bracket.tour.v1', '1');
    });
    await pPage.reload({ waitUntil: 'networkidle' });
    await pPage.waitForTimeout(300);

    // Phone Shot 1: Setup (paste)
    const pov1 = await checkOverflow(pPage, '390 setup');
    if (pov1) overflowIssues.push(pov1);
    await shot(pPage, 'phone-390-01-setup.png');

    // Generate 8-player bracket on phone -> lands directly on Challonge-style interactive Bracket tree!
    await pPage.getByRole('button', { name: /Generate \(8\)/i }).click();
    await pPage.waitForTimeout(380);
    const pDismiss = pPage.getByRole('button', { name: /Dismiss notice/i }).first();
    if (await pDismiss.isVisible().catch(() => false)) {
      await pDismiss.click();
      await pPage.waitForTimeout(120);
    }

    // Score Match 1 via NextUp bar so winner path lights up cleanly
    await pPage.getByRole('button', { name: /Tap to score/i }).first().click();
    await pPage.waitForTimeout(250);
    // Phone Shot 5: ScoreSheet bottom sheet
    await shot(pPage, 'phone-390-05-scoresheet.png');
    await pPage.getByRole('button', { name: /WINS →/i }).first().click();
    await pPage.waitForTimeout(260);

    // Phone Shot 2: Challonge-style 8-player Bracket Tree on phone!
    const pov2 = await checkOverflow(pPage, '390 bracket');
    if (pov2) overflowIssues.push(pov2);
    await shot(pPage, 'phone-390-02-rounds-8p.png');

    // Phone Shot 4: Fullscreen bracket canvas (and verify Exit hover contrast!)
    await pPage.getByRole('button', { name: /Full screen/i }).click();
    await pPage.waitForTimeout(350);
    const exitFs = pPage.getByRole('button', { name: /Exit/i });
    await exitFs.hover();
    await pPage.waitForTimeout(120);
    await shot(pPage, 'phone-390-04-fullscreen.png');
    if (await exitFs.isVisible().catch(() => false)) {
      await exitFs.click();
      await pPage.waitForTimeout(220);
    }

    // Phone Shot 6: Manage drawer
    await pPage.getByRole('button', { name: 'Manage' }).click();
    await pPage.waitForTimeout(250);
    await shot(pPage, 'phone-390-06-manage.png');
    await pPage.getByRole('button', { name: /Close manage drawer/i }).click();
    await pPage.waitForTimeout(200);

    // Phone Shot 3: 100-player fit view
    await pPage.evaluate(() => localStorage.removeItem('nova.bracket.v1'));
    await pPage.reload({ waitUntil: 'networkidle' });
    await pPage.waitForTimeout(200);
    await pPage.locator('textarea').first().fill(make100Names());
    await pPage.waitForTimeout(350);
    await pPage.getByRole('button', { name: /Generate \(100\)/i }).click();
    await pPage.waitForTimeout(350);
    const pDismiss2 = pPage.getByRole('button', { name: /Dismiss notice/i }).first();
    if (await pDismiss2.isVisible().catch(() => false)) {
      await pDismiss2.click();
      await pPage.waitForTimeout(120);
    }
    await pPage.getByRole('button', { name: /Full screen/i }).click();
    await pPage.waitForTimeout(420);
    await shot(pPage, 'phone-390-03-bracket-100p.png');
    await pCtx.close();

    // 3. Overflow check at 360px, 430px, 768px
    for (const [w, h] of [
      [360, 800],
      [430, 932],
      [768, 1024],
    ]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const pg = await ctx.newPage();
      await pg.goto(`${BASE_URL}/bracket`, { waitUntil: 'networkidle' });
      await pg.waitForTimeout(250);
      const ov = await checkOverflow(pg, `${w}x${h}`);
      if (ov) overflowIssues.push(ov);
      await ctx.close();
    }

    console.log('\n--- VERIFICATION SUMMARY ---');
    console.log('Screenshots captured:', saved.length);
    console.log('Console errors:', consoleErrors.length);
    if (consoleErrors.length) console.log(consoleErrors.join('\n'));
    console.log('Overflow issues:', overflowIssues.length);
    if (overflowIssues.length) console.log(overflowIssues.join('\n'));

    if (consoleErrors.length > 0 || overflowIssues.length > 0) {
      process.exitCode = 1;
    }
  } catch (err) {
    console.error('SCRIPT ERROR:', err);
    process.exitCode = 1;
  } finally {
    await browser.close();
    if (server.pid) {
      try {
        if (process.platform === 'win32') {
          execSync(`taskkill /pid ${server.pid} /t /f`, { stdio: 'ignore' });
        } else {
          server.kill('SIGTERM');
        }
      } catch {
        // ignore
      }
    }
    process.exit(process.exitCode ?? 0);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
