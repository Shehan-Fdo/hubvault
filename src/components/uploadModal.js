import { state } from '../services/state.js';
import { encryptBuffer } from '../services/crypto.js';
import { uploadFileWithProgressHF, fetchFileList } from '../services/hfStorage.js';
import { calculateProgress } from '../services/pathUtils.js';
import { showToast } from './toast.js';
import { openAuthModal } from './authModal.js';

export function renderUploadModal() {
  const existing = document.getElementById('upload-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'upload-modal';
  modal.className = 'modal-overlay';

  const folderLocation = state.currentPath ? state.currentPath : 'Home (Root)';

  modal.innerHTML = `
    <div class="modal-card">
      <div class="modal-header">
        <h2 class="modal-title">⚡ Upload File to Personal Storage</h2>
        <button class="icon-btn" id="btn-close-upload">✕</button>
      </div>

      <form id="upload-form">
        <div style="font-size: 0.8rem; color: var(--text-subtle); margin-bottom: 12px; background: rgba(255,255,255,0.03); padding: 8px 12px; border-radius: var(--radius-sm); border: 1px solid var(--border-color);">
          📁 Destination Path: <strong>${folderLocation}</strong>
        </div>

        <div class="form-group" style="flex-direction: row; align-items: center; justify-content: space-between; background: rgba(255,255,255,0.03); padding: 12px; border-radius: var(--radius-md); border: 1px solid var(--border-color);">
          <div>
            <div style="font-size: 0.9rem; font-weight: 600;">🔒 Enable End-to-End Encryption</div>
            <div style="font-size: 0.75rem; color: var(--text-subtle);">AES-256-GCM zero-knowledge client encryption</div>
          </div>
          <input type="checkbox" id="chk-encrypt" ${state.isVaultUnlocked ? 'checked' : ''} style="width: 20px; height: 20px; cursor: pointer;" />
        </div>

        <div class="dropzone" id="dropzone" style="margin-top: 16px;">
          <input type="file" id="file-input" multiple style="display: none;" />
          <div style="font-size: 2.5rem; margin-bottom: 8px;">📤</div>
          <div style="font-weight: 600; font-size: 1rem;">Drag & Drop files here</div>
          <div style="font-size: 0.8rem; color: var(--text-subtle); margin-top: 4px;">or click to select local files</div>
        </div>

        <div id="file-queue-list" style="margin-top: 16px; max-height: 150px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px;"></div>

        <div style="margin-top: 24px; display: flex; gap: 12px; justify-content: flex-end;">
          <button type="button" class="btn btn-secondary" id="btn-cancel-upload">Cancel</button>
          <button type="submit" class="btn btn-primary" id="btn-start-upload" disabled>Upload to HF Vault</button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  const dropzone = modal.querySelector('#dropzone');
  const fileInput = modal.querySelector('#file-input');
  const queueList = modal.querySelector('#file-queue-list');
  const uploadBtn = modal.querySelector('#btn-start-upload');
  const closeBtn = modal.querySelector('#btn-close-upload');
  const cancelBtn = modal.querySelector('#btn-cancel-upload');

  let selectedFiles = [];

  const updateQueueUI = () => {
    queueList.innerHTML = selectedFiles.map((f, i) => `
      <div style="display: flex; align-items: center; justify-content: space-between; background: rgba(15,23,42,0.8); padding: 8px 12px; border-radius: var(--radius-sm); font-size: 0.85rem;">
        <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 300px;">${f.name}</span>
        <button type="button" class="icon-btn remove-file" data-index="${i}" style="width: 24px; height: 24px;">✕</button>
      </div>
    `).join('');

    uploadBtn.disabled = selectedFiles.length === 0;

    queueList.querySelectorAll('.remove-file').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.dataset.index);
        selectedFiles.splice(idx, 1);
        updateQueueUI();
      });
    });
  };

  dropzone.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', (e) => {
    selectedFiles = [...selectedFiles, ...Array.from(e.target.files)];
    updateQueueUI();
  });

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });

  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
      selectedFiles = [...selectedFiles, ...Array.from(e.dataTransfer.files)];
      updateQueueUI();
    }
  });

  const closeModal = () => modal.classList.remove('open');
  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);

  modal.querySelector('#upload-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.accessToken || !state.repoName) {
      closeModal();
      openAuthModal();
      return;
    }

    const shouldEncrypt = modal.querySelector('#chk-encrypt').checked;

    if (shouldEncrypt && !state.passphrase) {
      showToast('Vault is locked! Set a passphrase to encrypt files.', 'error');
      closeModal();
      openAuthModal();
      return;
    }

    const filesToUpload = [...selectedFiles];
    closeModal();

    // Process batch upload in background tray
    for (const file of filesToUpload) {
      const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
      
      let targetFileName = file.name;
      if (shouldEncrypt) {
        targetFileName += '.enc';
      }

      const fullPath = state.currentPath ? `${state.currentPath}/${targetFileName}` : targetFileName;

      state.addUploadTask({
        id: taskId,
        name: file.name,
        size: file.size,
        loaded: 0,
        total: file.size,
        percent: 0,
        status: 'uploading',
        speed: 0,
        eta: 0
      });

      try {
        let contentBuffer = await file.arrayBuffer();

        if (shouldEncrypt) {
          contentBuffer = await encryptBuffer(contentBuffer, state.passphrase);
        }

        const blob = new Blob([contentBuffer]);
        const startTime = Date.now();

        await uploadFileWithProgressHF(
          state.accessToken,
          state.repoName,
          fullPath,
          blob,
          (progressEvent) => {
            const total = (progressEvent && typeof progressEvent.total === 'number') ? progressEvent.total : blob.size;
            let loaded = (progressEvent && typeof progressEvent.loaded === 'number') ? progressEvent.loaded : blob.size;
            if (progressEvent && typeof progressEvent.progress === 'number') {
              loaded = Math.round(progressEvent.progress * total);
            }

            const elapsed = Math.max(1, Date.now() - startTime);
            const metrics = calculateProgress(loaded, total, elapsed);

            state.updateUploadTask(taskId, {
              loaded,
              total,
              percent: metrics.percent,
              speed: metrics.speedBytesPerSec,
              eta: metrics.etaSeconds
            });
          }
        );

        state.updateUploadTask(taskId, {
          loaded: blob.size,
          total: blob.size,
          percent: 100,
          status: 'completed'
        });

      } catch (err) {
        state.updateUploadTask(taskId, {
          status: 'error',
          error: err.message
        });
        showToast(`Failed uploading ${file.name}: ${err.message}`, 'error');
      }
    }

    // Refresh files
    const files = await fetchFileList(state.accessToken, state.repoName);
    state.setFiles(files);
    showToast('Batch upload finished!', 'success');
  });
}

export function openUploadModal() {
  renderUploadModal();
  const modal = document.getElementById('upload-modal');
  if (modal) modal.classList.add('open');
}

// Global Viewport Drag-and-Drop Handler
export function initGlobalDragAndDrop() {
  let dragCounter = 0;

  let overlay = document.getElementById('global-drag-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'global-drag-overlay';
    overlay.style.position = 'fixed';
    overlay.style.inset = '0';
    overlay.style.background = 'rgba(255, 255, 255, 0.95)';
    overlay.style.backdropFilter = 'blur(16px)';
    overlay.style.zIndex = '500';
    overlay.style.display = 'none';
    overlay.style.flexDirection = 'column';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.border = '4px dashed var(--accent-primary)';
    overlay.style.color = 'var(--text-main)';
    overlay.innerHTML = `
      <div style="font-size: 5rem; margin-bottom: 16px;">📥</div>
      <h1 style="font-family: var(--font-heading); font-size: 2rem; color: var(--text-main);">Drop files to upload to Personal Vault</h1>
      <p style="color: var(--text-muted); margin-top: 8px;">Upload to ${state.currentPath ? state.currentPath : 'Home (Root)'}</p>
    `;
    document.body.appendChild(overlay);
  }

  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragCounter++;
    overlay.style.display = 'flex';
  });

  window.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dragCounter--;
    if (dragCounter <= 0) {
      dragCounter = 0;
      overlay.style.display = 'none';
    }
  });

  window.addEventListener('dragover', (e) => {
    e.preventDefault();
  });

  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragCounter = 0;
    overlay.style.display = 'none';

    if (e.dataTransfer.files.length) {
      openUploadModal();
      const modalFileInput = document.getElementById('file-input');
      if (modalFileInput) {
        const dt = new DataTransfer();
        for (const file of e.dataTransfer.files) {
          dt.items.add(file);
        }
        modalFileInput.files = dt.files;
        modalFileInput.dispatchEvent(new Event('change'));
      }
    }
  });
}
