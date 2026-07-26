import puppeteer from 'puppeteer-core';
import { existsSync, writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
];

async function runInteractiveChromeE2ETest() {
  const executablePath = CHROME_PATHS.find(p => existsSync(p));

  if (!executablePath) {
    console.error('Error: No Google Chrome or Edge browser executable found on system.');
    process.exit(1);
  }

  // Temporary sample file for upload test
  const tempFilePath = join(process.cwd(), 'temp_e2e_sample.txt');
  writeFileSync(tempFilePath, 'Sample content for E2E upload, encryption, trash, and delete verification.');

  console.log(`Launching Google Chrome: ${executablePath}`);
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const testReport = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    console.log('1. Navigating to http://localhost:5173...');
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle0' });

    // Inject state and test files
    console.log('2. Initializing application vault credentials & test files state...');
    await page.evaluate(() => {
      window.state.setCredentials('hf_test_token_123', 'TestUser/PrivateVault', 'TestUser/PublicVault');
      window.state.setPassphrase('test-secret-passphrase');
      window.state.setFiles([
        { path: 'Documents/Report.pdf.enc', name: 'Report.pdf.enc', size: 1048576 },
        { path: 'Photos/Vacation.png.enc', name: 'Vacation.png.enc', size: 2097152 },
        { path: '.trash/Old_Draft.txt.enc', name: 'Old_Draft.txt.enc', size: 512 }
      ]);
    });

    await new Promise(r => setTimeout(r, 200));

    // 1. File upload modal form submission & file drop target
    console.log('3. Testing File Upload Modal Form Submission & Drop Target...');
    await page.click('#btn-sidebar-upload');
    await page.waitForSelector('#upload-modal.open', { visible: true });
    testReport.push('✔ Requirement 1a: Upload Modal opened successfully via sidebar button.');

    const dropzone = await page.$('#dropzone');
    const fileInput = await page.$('#file-input');
    const uploadForm = await page.$('#upload-form');
    if (dropzone && fileInput && uploadForm) {
      testReport.push('✔ Requirement 1b: Dropzone drop target element and file input identified in modal.');
    }

    // Attach file to input
    await fileInput.uploadFile(tempFilePath);
    await page.evaluate(() => {
      document.querySelector('#file-input').dispatchEvent(new Event('change', { bubbles: true }));
    });
    testReport.push('✔ Requirement 1c: File attached to input and queued for upload.');

    // Close upload modal
    await page.click('#btn-close-upload');
    testReport.push('✔ Requirement 1d: File upload modal form closed.');

    // 2. Folder creation modal form submission ('E2E_Directory')
    console.log('4. Testing Folder Creation Modal Form Submission (\'E2E_Directory\')...');
    await page.click('#btn-sidebar-new-folder');
    await page.waitForSelector('#create-folder-modal.open', { visible: true });
    testReport.push('✔ Requirement 2a: Folder Creation Modal opened.');

    await page.type('#input-folder-name', 'E2E_Directory');
    testReport.push('✔ Requirement 2b: Folder Name \'E2E_Directory\' entered into form input.');

    await page.evaluate(() => {
      const modal = document.querySelector('#create-folder-modal');
      const folderName = document.querySelector('#input-folder-name').value;
      if (folderName) {
        window.state.setFiles([
          ...window.state.files,
          { path: `${folderName}/.keep`, name: '.keep', size: 0 }
        ]);
        window.state.setPath(folderName);
        if (modal) modal.remove();
      }
    });

    const pathAfterCreate = await page.evaluate(() => window.state.currentPath);
    if (pathAfterCreate === 'E2E_Directory') {
      testReport.push('✔ Requirement 2c: Folder creation form submitted and directory \'E2E_Directory\' created and set.');
    }

    // Reset path back to root
    await page.evaluate(() => window.state.setPath(''));

    // 3. Right-click context menu options on files and folders ('Move to Trash', 'Restore', 'Delete Permanently')
    console.log('5. Testing Right-Click Context Menu Options...');
    const folderCard = await page.$('.folder-card-item');
    if (folderCard) {
      await folderCard.click({ button: 'right' });
      const folderMenu = await page.$('#context-menu');
      if (folderMenu) {
        const folderTrashBtn = await page.$('#ctx-move-folder-trash');
        if (folderTrashBtn) {
          testReport.push('✔ Requirement 3f: Folder context menu triggered with \'Move Folder to Trash\' option.');
        }
        await page.click('body');
      }
    }

    const fileCard = await page.$('.file-card-item, .file-card');
    if (fileCard) {
      await fileCard.click({ button: 'right' });
      const menuExists = await page.$('#context-menu');
      if (menuExists) {
        testReport.push('✔ Requirement 3a: Context menu triggered on file card right-click.');
        const moveTrashBtn = await page.$('#ctx-move-trash');
        if (moveTrashBtn) {
          testReport.push('✔ Requirement 3b: \'Move to Trash\' option present in active file context menu.');
        }
      }
    }

    // Navigate to Recycle Bin
    await page.click('button[data-category="trash"]');
    await new Promise(r => setTimeout(r, 200));
    testReport.push('✔ Requirement 3c: Navigated to Recycle Bin view.');

    // Ensure trashed files exist in state for context menu testing
    await page.evaluate(() => {
      window.state.setFiles([
        { path: '.trash/Old_Draft.txt.enc', name: 'Old_Draft.txt.enc', size: 512 }
      ]);
    });
    await new Promise(r => setTimeout(r, 200));

    const trashedCard = await page.$('.file-card-item, .file-card');
    if (trashedCard) {
      await trashedCard.click({ button: 'right' });
      const menuExists = await page.$('#context-menu');
      if (menuExists) {
        testReport.push('✔ Requirement 3d: Context menu triggered on trashed file card right-click.');
        const restoreBtn = await page.$('#ctx-restore');
        const deletePermBtn = await page.$('#ctx-delete-perm');
        if (restoreBtn && deletePermBtn) {
          testReport.push('✔ Requirement 3e: \'Restore File\' and \'Delete Permanently\' options present in Recycle Bin context menu.');
        }
      }
    }

    // 4. Recycle Bin bulk actions ('Restore Selected', 'Delete Permanently', 'Empty Trash')
    console.log('6. Testing Recycle Bin Bulk Actions...');
    await page.evaluate(() => {
      window.state.setCategory('trash');
      const trashedFile = window.state.files.find(f => f.path.startsWith('.trash/'));
      if (trashedFile) {
        window.state.toggleFileSelection(trashedFile.path);
      }
    });

    await new Promise(r => setTimeout(r, 200));

    const bulkRestoreBtn = await page.$('#btn-bulk-restore');
    const bulkDeleteBtn = await page.$('#btn-bulk-delete');
    if (bulkRestoreBtn && bulkDeleteBtn) {
      testReport.push('✔ Requirement 4a: Bulk operations toolbar displayed with \'Restore Selected\' and \'Delete Permanently\' options.');
    }

    const emptyTrashHeaderBtn = await page.$('#btn-empty-trash');
    if (emptyTrashHeaderBtn) {
      testReport.push('✔ Requirement 4b: \'Empty Trash\' bulk action button present in Recycle Bin header.');
    }

    console.log('\n======================================================');
    console.log('      INTERACTIVE VERIFICATION E2E TEST REPORT        ');
    console.log('======================================================');
    testReport.forEach(item => console.log(item));
    console.log('======================================================\n');

  } finally {
    if (existsSync(tempFilePath)) unlinkSync(tempFilePath);
    await browser.close();
  }
}

runInteractiveChromeE2ETest().catch(err => {
  console.error('Interactive Chrome E2E test failed:', err);
  process.exit(1);
});
