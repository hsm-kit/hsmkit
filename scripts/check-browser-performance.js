import { performance } from 'node:perf_hooks';
import puppeteer from 'puppeteer';

const origin = new URL(process.argv[2] || 'http://127.0.0.1:4173').origin;
const routes = ['/message-parser/', '/ssl-certificates/', '/guides/'];
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });

async function clickText(page, selector, text) {
  const match = await page.waitForFunction((selector, text) => [...document.querySelectorAll(selector)]
    .find(element => element.getClientRects().length > 0 && element.textContent.trim() === text), {}, selector, text);
  try {
    await match.asElement().click();
  } finally {
    await match.dispose();
  }
}

// Packed BCD test messages with five 999-byte variable-length ASCII fields.
const largeFields = [48, 60, 61, 62, 63];
const bitmap = largeFields.reduce((bits, field) => bits | 1n << BigInt(64 - field), 0n).toString(16).padStart(16, '0');
const largeMessage = `0100${bitmap}${`0999${'41'.repeat(999)}`.repeat(largeFields.length)}`;

try {
  for (const route of routes) {
    const page = await browser.newPage();
    try {
      await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
      await page.setCacheEnabled(false);
      await page.setBypassServiceWorker(true);
      await page.emulateCPUThrottling(4);
      await page.evaluateOnNewDocument(() => {
        const metrics = { lcpMs: null, cls: 0, longestTaskMs: 0 };
        window.hsmkitLabMetrics = metrics;
        new PerformanceObserver(list => {
          metrics.lcpMs = list.getEntries().at(-1)?.startTime ?? metrics.lcpMs;
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        let sessionStart = 0;
        let previousShift = 0;
        let sessionScore = 0;
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            if (entry.hadRecentInput) continue;
            if (entry.startTime - previousShift >= 1000 || entry.startTime - sessionStart >= 5000) {
              sessionStart = entry.startTime;
              sessionScore = 0;
            }
            previousShift = entry.startTime;
            sessionScore += entry.value;
            metrics.cls = Math.max(metrics.cls, sessionScore);
          }
        }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) metrics.longestTaskMs = Math.max(metrics.longestTaskMs, entry.duration);
        }).observe({ type: 'longtask', buffered: true });
      });
      const response = await page.goto(`${origin}${route}`, { waitUntil: 'networkidle0' });
      if (!response?.ok()) throw new Error(`${route} returned ${response?.status() ?? 'no HTTP response'}`);
      await page.waitForSelector('main h1, [role="main"] h1');
      const navigation = await page.evaluate(() => ({ ...window.hsmkitLabMetrics }));
      await page.evaluate(() => { window.hsmkitLabMetrics.longestTaskMs = 0; });
      let operation;
      if (route === '/message-parser/') {
        await clickText(page, '.ant-segmented-item-label', 'ISO_8583_1987');
        await clickText(page, '.ant-segmented-item-label', 'Compare');
        await page.locator('textarea[aria-label="Expected message"]').fill(largeMessage);
        await page.locator('textarea[aria-label="Actual message"]').fill(`${largeMessage.slice(0, -2)}42`);
        const start = performance.now();
        await clickText(page, 'button', 'Compare messages');
        await page.waitForFunction(() => [...document.querySelectorAll('td')].some(cell => cell.textContent === 'DE63'));
        operation = { name: '5 KiB ISO 8583 comparison', timeToResultMs: Math.round(performance.now() - start) };
      } else if (route === '/ssl-certificates/') {
        await page.locator('input[type="password"]').fill('browser-test-passphrase');
        const start = performance.now();
        let startedWorker = false;
        page.on('workercreated', worker => { startedWorker ||= worker.url().includes('certificateKeys.worker'); });
        await clickText(page, 'button', 'Generate Keys');
        await page.waitForFunction(() => document.querySelector('[role="tabpanel"]')?.textContent?.includes('BEGIN ENCRYPTED PRIVATE KEY'));
        if (!startedWorker) throw new Error('RSA key generation did not start its worker');
        operation = { name: 'RSA 2048 key pair', timeToResultMs: Math.round(performance.now() - start) };
      } else {
        await page.locator('.guides-search-input input').fill('DE55');
        await page.waitForSelector('[data-guide-card][href*="message-parser-iso8583-guide"]', { visible: true });
      }
      const longestOperationTaskMs = await page.evaluate(() => window.hsmkitLabMetrics.longestTaskMs);
      console.log(JSON.stringify({ route, navigation, operation, longestOperationTaskMs }));
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
