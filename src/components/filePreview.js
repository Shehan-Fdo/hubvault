import { state } from '../services/state.js';
import { isEncryptedFileName, getCleanFileName, getFileCategory, formatBytes } from '../services/format.js';
import { decryptBuffer } from '../services/crypto.js';
import { downloadFileFromHF, deleteFileFromHF, fetchFileList } from '../services/hfStorage.js';
import { triggerDirectDownload } from './fileGrid.js';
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
  const ext = cleanName.split('.').pop().toLowerCase();

  const nonPreviewableExts = ['zip', 'rar', '7z', 'tar', 'gz', 'xz', 'iso', 'img', 'exe', 'dmg', 'bin', 'deb', 'rpm', 'apk'];
  const isNonPreviewable = nonPreviewableExts.includes(ext) || (file.size > 20 * 1024 * 1024 && category !== 'image' && category !== 'media');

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
        ${isNonPreviewable ? `
          <div style="text-align: center; padding: 20px 10px;">
            <div style="font-size: 3.5rem; margin-bottom: 12px;">📦</div>
            <h3 style="font-size: 1.1rem; font-weight: 700; color: var(--text-main); margin-bottom: 6px;">${cleanName}</h3>
            <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 16px;">
              Binary Payload / Archive (${formatBytes(file.size)})
            </div>
            <p style="font-size: 0.8rem; color: var(--text-subtle); margin-bottom: 20px;">
              Direct download available with automatic AES-256 decryption.
            </p>
            <button class="btn btn-primary" id="btn-direct-modal-dl">⬇️ Start File Download</button>
          </div>
        ` : `
          <div style="animation: spin 1s linear infinite; font-size: 2rem;">⌛</div>
          <div style="color: var(--text-muted); margin-top: 8px;">Fetching file from Hugging Face...</div>
        `}
      </div>

      <div style="display: flex; align-items: center; justify-content: space-between;">
        <div style="font-size: 0.85rem; color: var(--text-subtle);">
          Size: ${formatBytes(file.size)} | Path: ${file.path}
        </div>
        <div style="display: flex; gap: 10px;">
          <button class="btn btn-danger" id="btn-delete-file">🗑️ Delete</button>
          <button class="btn btn-primary" id="btn-download-file" ${isNonPreviewable ? '' : 'disabled'}>💾 Download</button>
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

  // Handle direct download button inside modal
  const directDlBtn = modal.querySelector('#btn-direct-modal-dl');
  if (directDlBtn) {
    directDlBtn.addEventListener('click', () => {
      modal.remove();
      triggerDirectDownload(file);
    });
  }

  downloadBtn.addEventListener('click', () => {
    modal.remove();
    triggerDirectDownload(file);
  });

  // If binary archive or large file, skip downloading preview payload
  if (isNonPreviewable) {
    deleteBtn.addEventListener('click', async () => {
      if (!confirm(`Permanently delete "${file.name}" from Hugging Face?`)) return;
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
    return;
  }

  // Fetch payload for previewable files (images, text, code, media)
  try {
    const rawBuffer = await downloadFileFromHF(state.accessToken, state.repoName, file.path);
    let decryptedBuffer = null;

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
        previewBody.querySelector('#btn-unlock-pass')?.addEventListener('click', () => {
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
    if (!confirm(`Permanently delete "${file.name}" from Hugging Face?`)) return;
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
    mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm',
    pdf: 'application/pdf'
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
  } else if (category === 'document' || category === 'code') {
    const decoder = new TextDecoder('utf-8');
    try {
      const text = decoder.decode(buffer);
      container.innerHTML = `
        <pre style="width: 100%; max-height: 380px; overflow: auto; background: #FFFFFF; border: 1px solid var(--border-color); padding: 14px; border-radius: var(--radius-sm); font-family: monospace; font-size: 0.85rem; color: #0F172A; text-align: left; white-space: pre-wrap;">${escapeHtml(text)}</pre>
      `;
    } catch {
      container.innerHTML = `<div style="color: var(--text-muted);">Binary file preview unavailable. Click Download to save file.</div>`;
    }
  } else {
    container.innerHTML = `
      <div style="text-align: center;">
        <div style="font-size: 3rem; margin-bottom: 8px;">📦</div>
        <div style="font-weight: 600; font-size: 1rem;">${filename}</div>
        <div style="color: var(--text-muted); font-size: 0.85rem; margin-top: 4px;">Binary payload ready for download.</div>
      </div>
    `;
  }
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, function(m) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
  });
}
