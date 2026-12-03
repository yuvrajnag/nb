import { spawn } from 'node:child_process';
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
  : path.resolve(process.cwd(), 'screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const PORT = 4179;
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

async function run() {
  const server = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    {
      cwd: process.cwd(),
      stdio: 'pipe',
      shell: process.platform === 'win32',
    },
  );

  let serverLogs = '';
  server.stderr?.on('data', (d) => {
    serverLogs += d.toString();
  });

  const browser = await chromium.launch({
    executablePath: findBrowserExecutable(),
    headless: true,
  });

  const errors = [];
  const overflowIssues = [];

  try {
    await waitForServer(BASE_URL);

    const jobs = [
      { name: 'app-home-phone-390x844', route: '/', width: 390, height: 844, scrollShots: true },
      { name: 'app-tournaments-phone-390x844', route: '/tournaments', width: 390, height: 844, scrollShots: true },
      { name: 'app-zeno-phone-390x844', route: '/zeno', width: 390, height: 844, scrollShots: true },
      { name: 'app-about-phone-390x844', route: '/about', width: 390, height: 844, scrollShots: true },
      { name: 'app-leaderboard-phone-390x844', route: '/leaderboard', width: 390, height: 844, scrollShots: true },
      { name: 'app-rules-phone-390x844', route: '/rules', width: 390, height: 844, scrollShots: true },
      { name: 'app-bracket-phone-390x844', route: '/bracket', width: 390, height: 844, scrollShots: false },
      { name: 'app-spin-phone-390x844', route: '/spin', width: 390, height: 844, scrollShots: false },
      { name: 'app-contest-phone-390x844', route: '/contest', width: 390, height: 844, scrollShots: false },
      { name: 'app-home-desktop-1920x1080', route: '/', width: 1920, height: 1080, scrollShots: true },
      { name: 'app-tournaments-desktop-1920x1080', route: '/tournaments', width: 1920, height: 1080, scrollShots: true },
      { name: 'app-zeno-desktop-1920x1080', route: '/zeno', width: 1920, height: 1080, scrollShots: true },
      { name: 'app-about-desktop-1920x1080', route: '/about', width: 1920, height: 1080, scrollShots: true },
      { name: 'app-leaderboard-desktop-1920x1080', route: '/leaderboard', width: 1920, height: 1080, scrollShots: true },
      { name: 'app-rules-desktop-1920x1080', route: '/rules', width: 1920, height: 1080, scrollShots: true },
      { name: 'app-bracket-desktop-1920x1080', route: '/bracket', width: 1920, height: 1080, scrollShots: false },
      { name: 'app-spin-desktop-1920x1080', route: '/spin', width: 1920, height: 1080, scrollShots: false },
      { name: 'app-contest-desktop-1920x1080', route: '/contest', width: 1920, height: 1080, scrollShots: false },
      { name: 'app-home-phone-360x800', route: '/', width: 360, height: 800, scrollShots: false },
      { name: 'app-tournaments-phone-360x800', route: '/tournaments', width: 360, height: 800, scrollShots: false },
      { name: 'app-zeno-phone-360x800', route: '/zeno', width: 360, height: 800, scrollShots: false },
      { name: 'app-about-phone-360x800', route: '/about', width: 360, height: 800, scrollShots: false },
      { name: 'app-leaderboard-phone-360x800', route: '/leaderboard', width: 360, height: 800, scrollShots: false },
      { name: 'app-rules-phone-360x800', route: '/rules', width: 360, height: 800, scrollShots: false },
      { name: 'app-bracket-phone-360x800', route: '/bracket', width: 360, height: 800, scrollShots: false },
      { name: 'app-spin-phone-360x800', route: '/spin', width: 360, height: 800, scrollShots: false },
      { name: 'app-contest-phone-360x800', route: '/contest', width: 360, height: 800, scrollShots: false },
      { name: 'app-home-desktop-1366x768', route: '/', width: 1366, height: 768, scrollShots: false },
      { name: 'app-tournaments-desktop-1366x768', route: '/tournaments', width: 1366, height: 768, scrollShots: false },
      { name: 'app-zeno-desktop-1366x768', route: '/zeno', width: 1366, height: 768, scrollShots: false },
      { name: 'app-about-desktop-1366x768', route: '/about', width: 1366, height: 768, scrollShots: false },
      { name: 'app-leaderboard-desktop-1366x768', route: '/leaderboard', width: 1366, height: 768, scrollShots: false },
      { name: 'app-rules-desktop-1366x768', route: '/rules', width: 1366, height: 768, scrollShots: false },
      { name: 'app-bracket-desktop-1366x768', route: '/bracket', width: 1366, height: 768, scrollShots: false },
      { name: 'app-spin-desktop-1366x768', route: '/spin', width: 1366, height: 768, scrollShots: false },
      { name: 'app-contest-desktop-1366x768', route: '/contest', width: 1366, height: 768, scrollShots: false },
    ];

    for (const job of jobs) {
      const context = await browser.newContext({
        viewport: { width: job.width, height: job.height },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          errors.push(`[${job.name}] console.error: ${msg.text()}`);
        }
      });
      page.on('pageerror', (err) => {
        errors.push(`[${job.name}] pageerror: ${err.message}`);
      });

      await page.goto(`${BASE_URL}${job.route}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(250);

      // Check overflow and font loading
      const metrics = await page.evaluate(() => {
        const sc = document.getElementById('arena-scroll');
        const fonts = Array.from(document.fonts)
          .filter((f) => f.status === 'loaded')
          .map((f) => f.family);
        return {
          docScrollW: document.documentElement.scrollWidth,
          innerW: window.innerWidth,
          scScrollW: sc ? sc.scrollWidth : 0,
          scClientW: sc ? sc.clientWidth : 0,
          scScrollH: sc ? sc.scrollHeight : 0,
          scClientH: sc ? sc.clientHeight : 0,
          layout: document.querySelector('[data-layout]')?.getAttribute('data-layout'),
          fontsLoaded: Array.from(new Set(fonts)),
        };
      });

      if (metrics.docScrollW > metrics.innerW + 1) {
        overflowIssues.push(
          `[${job.name}] document overflow: scrollWidth=${metrics.docScrollW} > innerWidth=${metrics.innerW}`,
        );
      }
      if (metrics.scScrollW > metrics.scClientW + 1) {
        overflowIssues.push(
          `[${job.name}] #arena-scroll overflow: scrollWidth=${metrics.scScrollW} > clientWidth=${metrics.scClientW}`,
        );
      }

      console.log(
        `${job.name}: layout=${metrics.layout} scrollW=${metrics.scScrollW}/${metrics.scClientW} scrollH=${metrics.scScrollH}/${metrics.scClientH} fonts=${metrics.fontsLoaded.join(',')}`,
      );

      await page.screenshot({ path: path.join(OUT_DIR, `${job.name}.png`) });

      if (job.scrollShots && metrics.scScrollH > metrics.scClientH) {
        const maxScroll = metrics.scScrollH - metrics.scClientH;
        await page.evaluate((y) => {
          const sc = document.getElementById('arena-scroll');
          if (sc) sc.scrollTop = y;
        }, Math.round(maxScroll * 0.48));
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(OUT_DIR, `${job.name}-mid.png`) });

        await page.evaluate((y) => {
          const sc = document.getElementById('arena-scroll');
          if (sc) sc.scrollTop = y;
        }, maxScroll);
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(OUT_DIR, `${job.name}-bot.png`) });
      }

      await context.close();
    }

    if (errors.length > 0) {
      console.error('CONSOLE/PAGE ERRORS:\n' + errors.join('\n'));
      process.exitCode = 1;
    }
    if (overflowIssues.length > 0) {
      console.error('OVERFLOW ISSUES:\n' + overflowIssues.join('\n'));
      process.exitCode = 1;
    }
    if (errors.length === 0 && overflowIssues.length === 0) {
      console.log('ALL CHECKS PASSED: 0 console errors, 0 horizontal overflow!');
    }
  } finally {
    await browser.close();
    if (server.pid) {
      if (process.platform === 'win32') {
        spawn('taskkill', ['/pid', String(server.pid), '/t', '/f'], { stdio: 'ignore' });
      } else {
        server.kill('SIGTERM');
      }
    }
    if (serverLogs && process.exitCode) {
      console.error(serverLogs);
    }
  }
}

run()
  .then(() => process.exit(process.exitCode ?? 0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
