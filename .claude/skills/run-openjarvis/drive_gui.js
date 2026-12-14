const { chromium } = require('playwright');
(async () => {
  const S = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: 'Continue without sharing' }).click();
  await p.waitForTimeout(800);
  const box = p.locator('textarea').last();
  await box.click(); await box.fill('Hello Jarvis, are you running?');
  await box.press('Enter');
  await p.getByText('[stub model] You said: Hello Jarvis, are you running?').first().waitFor({ timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: S + '/gui-2-chat.png' });
  console.log('reply seen; errors:', errs.join(' ;; ') || 'none');
  await b.close();
})();
