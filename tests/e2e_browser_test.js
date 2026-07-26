import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
];

async function runBrowserE2ETest() {
  const executablePath = CHROME_PATHS.find(p => existsSync(p));

  if (!executablePath) {
    console.error('Error: No Google Chrome or Edge browser executable found on system.');
    process.exit(1);
  }

  console.log(`Launching real browser: ${executablePath}`);
  const browser = await puppeteer.launch({
    executablePath,
    headless: true, // set to false if visual window desired
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    console.log('Navigating to http://localhost:5173...');
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle0' });

    // 1. Title verification
    const title = await page.title();
    console.log(`Page Title: "${title}"`);

    // 2. Sidebar Navigation verification
    const sidebar = await page.$('.sidebar');
    if (sidebar) {
      console.log('✔ Sidebar container found');
    } else {
      throw new Error('Sidebar container missing');
    }

    // 3. Test Recycle Bin button click
    const recycleBinBtn = await page.$('button[data-category="trash"]');
    if (recycleBinBtn) {
      await recycleBinBtn.click();
      console.log('✔ Clicked Recycle Bin category button');
      await page.waitForSelector('.content-body');
      console.log('✔ Recycle Bin view rendered');
    }

    // 4. Test Lock/Unlock Vault security modal trigger
    const lockBtn = await page.$('#btn-toggle-vault');
    if (lockBtn) {
      await lockBtn.click();
      console.log('✔ Clicked Lock/Unlock Vault button');
      await page.waitForSelector('#auth-modal');
      console.log('✔ Vault settings modal opened');

      const closeAuthBtn = await page.$('#btn-close-auth');
      if (closeAuthBtn) {
        await closeAuthBtn.click();
        console.log('✔ Vault modal closed');
      }
    }

    // 5. Test View Mode switcher
    const listViewBtn = await page.$('#btn-view-list');
    if (listViewBtn) {
      await listViewBtn.click();
      console.log('✔ Switched to List view mode');
    }

    const gridViewBtn = await page.$('#btn-view-grid');
    if (gridViewBtn) {
      await gridViewBtn.click();
      console.log('✔ Switched back to Grid view mode');
    }

    console.log('🎉 Real Chrome Browser E2E Test completed successfully!');
  } finally {
    await browser.close();
  }
}

runBrowserE2ETest().catch(err => {
  console.error('Browser E2E test failed:', err);
  process.exit(1);
});
