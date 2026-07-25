import { state } from '../services/state.js';
import { encryptBuffer } from '../services/crypto.js';
import { uploadFileToHF, fetchFileList } from '../services/hfStorage.js';
import { showToast } from './toast.js';
import { openAuthModal } from './authModal.js';

export function renderUploadModal() {
  const existing = document.getElementById('upload-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'upload-modal';
  modal.className = 'modal-overlay';

  modal.innerHTML = `
    <div class="modal-card">
      <div class="modal-header">
        <h2 class="modal-title">⚡ Upload File to Personal Storage</h2>
        <button class="icon-btn" id="btn-close-upload">✕</button>
      </div>

      <form id="upload-form">
        <div class="form-group" style="flex-direction: row; align-items: center; justify-content: space-between; background: rgba(255,255,255,0.03); padding: 12px; border-radius: var(--radius-md); border: 1px solid var(--border-color);">
          <div>
            <div style="font-size: 0.9rem; font-weight: 600;">🔒 Enable End-to-End Encryption</div>
            <div style="font-size: 0.75rem; color: var(--text-subtle);">Encrypt file with AES-256-GCM before sending to HF</div>
          </div>
          <input type="checkbox" id="chk-encrypt" ${state.isVaultUnlocked ? 'checked' : ''} style="width: 20px; height: 20px; cursor: pointer;" />
        </div>

        <div class="dropzone" id="dropzone" style="margin-top: 16px;">
          <input type="file" id="file-input" multiple style="display: none;" />
          <div style="font-size: 2.5rem; margin-bottom: 8px;">📤</div>
          <div style="font-weight: 600; font-size: 1rem;">Drag & Drop files here</div>
          <div style="font-size: 0.8rem; color: var(--text-subtle); margin-top: 4px;">or click to browse local files</div>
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

    uploadBtn.disabled = true;
    uploadBtn.innerText = 'Uploading...';

    let successCount = 0;

    for (const file of selectedFiles) {
      try {
        let contentBuffer = await file.arrayBuffer();
        let targetFileName = file.name;

        if (shouldEncrypt) {
          contentBuffer = await encryptBuffer(contentBuffer, state.passphrase);
          targetFileName += '.enc';
        }

        const blob = new Blob([contentBuffer]);
        await uploadFileToHF(state.accessToken, state.repoName, targetFileName, blob);
        successCount++;
      } catch (err) {
        showToast(`Failed uploading ${file.name}: ${err.message}`, 'error');
      }
    }

    if (successCount > 0) {
      showToast(`Uploaded ${successCount} file(s) to Hugging Face!`, 'success');
      state.setLoading(true);
      const files = await fetchFileList(state.accessToken, state.repoName);
      state.setFiles(files);
    }

    closeModal();
  });
}

export function openUploadModal() {
  renderUploadModal();
  const modal = document.getElementById('upload-modal');
  if (modal) modal.classList.add('open');
}
