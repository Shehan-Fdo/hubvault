import { state } from '../services/state.js';
import { isEncryptedFileName, getCleanFileName, getFileCategory, formatBytes } from '../services/format.js';
import { decryptBuffer } from '../services/crypto.js';
import { downloadFileWithProgressHF, deleteFileFromHF, fetchFileList } from '../services/hfStorage.js';
import { calculateProgress } from '../services/pathUtils.js';
import { showToast } from './toast.js';
import { openAuthModal } from './authModal.js';

export async function openPreviewModal(file) {
  const existing = document.getElementById('preview-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'preview-modal';
  modal.className = 'modal-overlay open';

  const cleanName = getCleanFileName(file.name);
  const encrypted = isEncryptedFileName(file.name);
  const category = getFileCategory(file.name);

  modal.innerHTML = `
    <div class="modal-card" style="max-width: 720px; width: 90%;">
      <div class="modal-header">
        <div style="display: flex; align-items: center; gap: 10px;">
          <h2 class="modal-title" style="font-size: 1.2rem;">${cleanName}</h2>
          ${encrypted ? '<span class="lock-badge">🔒 Encrypted (AES-256)</span>' : ''}
        </div>
        <button class="icon-btn" id="btn-close-preview">✕</button>
      </div>

      <div id="preview-body" style="min-height: 220px; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #F8FAFC; border-radius: var(--radius-md); border: 1px solid var(--border-color); padding: 20px; overflow: hidden; margin-bottom: 20px;">
        <div style="animation: spin 1s linear infinite; font-size: 2rem;">⌛</div>
        <div style="color: var(--text-muted); margin-top: 8px;">Fetching file from Hugging Face...</div>
      </div>

      <div style="display: flex; align-items: center; justify-content: space-between;">
        <div style="font-size: 0.85rem; color: var(--text-subtle);">
          Size: ${formatBytes(file.size)} | Path: ${file.path}
        </div>
        <div style="display: flex; gap: 10px;">
          <button class="btn btn-danger" id="btn-delete-file">🗑️ Delete</button>
          <button class="btn btn-primary" id="btn-download-file" disabled>💾 Download</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const previewBody = modal.querySelector('#preview-body');
  const downloadBtn = modal.querySelector('#btn-download-file');
  const deleteBtn = modal.querySelector('#btn-delete-file');
  const closeBtn = modal.querySelector('#btn-close-preview');

  closeBtn.addEventListener('click', () => modal.remove());

  let rawBuffer = null;
  let decryptedBuffer = null;

  const taskId = `dl_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
  const startTime = Date.now();

  try {
    rawBuffer = await downloadFileWithProgressHF(
      state.accessToken,
      state.repoName,
      file.path,
      (progress) => {
        const loaded = progress.loaded;
        const total = progress.total || file.size;
        const elapsed = Math.max(1, Date.now() - startTime);
        const metrics = calculateProgress(loaded, total, elapsed);

        state.updateTransferTask(taskId, {
          loaded,
          total,
          percent: metrics.percent,
          speed: metrics.speedBytesPerSec,
          eta: metrics.etaSeconds
        });
      }
    );

    if (encrypted) {
      if (!state.passphrase) {
        previewBody.innerHTML = `
          <div style="text-align: center;">
            <div style="font-size: 2.5rem; margin-bottom: 8px;">🔒</div>
            <h3 style="margin-bottom: 6px;">Encrypted File</h3>
            <p style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 16px;">Passphrase required to decrypt contents.</p>
            <button class="btn btn-primary" id="btn-unlock-pass">Unlock Vault Passphrase</button>
          </div>
        `;
        previewBody.querySelector('#btn-unlock-pass').addEventListener('click', () => {
          modal.remove();
          openAuthModal();
        });
        return;
      }

      try {
        decryptedBuffer = await decryptBuffer(rawBuffer, state.passphrase);
      } catch (decErr) {
        previewBody.innerHTML = `
          <div style="text-align: center; color: #DC2626;">
            <div style="font-size: 2.5rem; margin-bottom: 8px;">🔒</div>
            <h3 style="margin-bottom: 6px; color: var(--text-main);">Decryption Failed</h3>
            <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 14px;">
              This file was encrypted using a different passphrase key.
            </p>
            <button class="btn btn-primary" id="btn-reenter-pass" style="font-size: 0.85rem;">🔑 Enter Matching Passphrase</button>
          </div>
        `;
        previewBody.querySelector('#btn-reenter-pass')?.addEventListener('click', () => {
          modal.remove();
          openAuthModal();
        });
        return;
      }
    } else {
      decryptedBuffer = rawBuffer;
    }

    renderContent(previewBody, decryptedBuffer, category, cleanName);
    downloadBtn.disabled = false;

    downloadBtn.addEventListener('click', () => {
      const blob = new Blob([decryptedBuffer]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = cleanName;
      a.click();
      URL.revokeObjectURL(url);
    });

  } catch (err) {
    previewBody.innerHTML = `
      <div style="text-align: center; color: #DC2626;">
        <div style="font-size: 2.5rem; margin-bottom: 8px;">⚠️</div>
        <h3>Error Loading File</h3>
        <p style="font-size: 0.85rem; margin-top: 4px;">${err.message}</p>
      </div>
    `;
  }

  deleteBtn.addEventListener('click', async () => {
    if (!confirm(`Are you sure you want to permanently delete "${file.name}" from Hugging Face?`)) {
      return;
    }
    deleteBtn.disabled = true;
    deleteBtn.innerText = 'Deleting...';
    try {
      await deleteFileFromHF(state.accessToken, state.repoName, file.path);
      showToast(`Deleted ${cleanName}`, 'success');
      modal.remove();
      state.setLoading(true);
      const files = await fetchFileList(state.accessToken, state.repoName);
      state.setFiles(files);
    } catch (err) {
      showToast(`Delete failed: ${err.message}`, 'error');
      deleteBtn.disabled = false;
      deleteBtn.innerText = '🗑️ Delete';
    }
  });
}

function renderContent(container, buffer, category, filename) {
  const mimeTypes = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml',
    mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm'
  };

  const ext = filename.split('.').pop().toLowerCase();
  const mime = mimeTypes[ext] || 'application/octet-stream';

  if (category === 'image') {
    const blob = new Blob([buffer], { type: mime });
    const url = URL.createObjectURL(blob);
    container.innerHTML = `<img src="${url}" alt="${filename}" style="max-width: 100%; max-height: 380px; border-radius: var(--radius-sm); object-fit: contain;" />`;
  } else if (category === 'media') {
    const blob = new Blob([buffer], { type: mime });
    const url = URL.createObjectURL(blob);
    if (['mp4', 'webm', 'mov'].includes(ext)) {
      container.innerHTML = `<video controls src="${url}" style="max-width: 100%; max-height: 380px; border-radius: var(--radius-sm);"></video>`;
    } else {
      container.innerHTML = `<audio controls src="${url}" style="width: 100%; max-width: 450px;"></audio>`;
    }
  } else {
    // Only Images, Audios, and Videos have previews. All other file types show clean download ready UI.
    container.innerHTML = `
      <div style="text-align: center; padding: 20px;">
        <div style="font-size: 3.5rem; margin-bottom: 12px;">📦</div>
        <div style="font-weight: 700; font-size: 1.1rem; color: var(--text-main); margin-bottom: 4px;">${filename}</div>
        <div style="color: var(--text-muted); font-size: 0.85rem;">File ready for direct download.</div>
      </div>
    `;
  }
}
