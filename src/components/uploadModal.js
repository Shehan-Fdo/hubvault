import { state } from '../services/state.js';
import { encryptBuffer } from '../services/crypto.js';
import { uploadFileWithProgressHF, fetchFileList } from '../services/hfStorage.js';
import { calculateProgress } from '../services/pathUtils.js';
import { showToast } from './toast.js';
import { openAuthModal } from './authModal.js';

export async function pickFolderWithFileSystemAccess() {
  if (typeof window.showDirectoryPicker === 'function') {
    try {
      const dirHandle = await window.showDirectoryPicker();
      const files = [];

      async function readDir(handle, path = '') {
        const currentPath = path ? `${path}/${handle.name}` : handle.name;
        for await (const entry of handle.values()) {
          if (entry.kind === 'file') {
            const file = await entry.getFile();
            Object.defineProperty(file, 'customRelativePath', {
              value: `${currentPath}/${file.name}`,
              writable: false
            });
            files.push(file);
          } else if (entry.kind === 'directory') {
            await readDir(entry, currentPath);
          }
        }
      }

      await readDir(dirHandle, '');
      return files;
    } catch (err) {
      if (err.name === 'AbortError') return [];
      throw err;
    }
  }
  return null;
}

export async function getFilesFromDataTransfer(dataTransfer) {
  const files = [];

  const traverseEntry = (entry, path = '') => {
    return new Promise((resolve) => {
      if (entry.isFile) {
        entry.file((file) => {
          const relativePath = path ? `${path}/${file.name}` : file.name;
          Object.defineProperty(file, 'customRelativePath', {
            value: relativePath,
            writable: false
          });
          files.push(file);
          resolve();
        });
      } else if (entry.isDirectory) {
        const dirReader = entry.createReader();
        dirReader.readEntries(async (entries) => {
          for (const childEntry of entries) {
            await traverseEntry(childEntry, path ? `${path}/${entry.name}` : entry.name);
          }
          resolve();
        });
      } else {
        resolve();
      }
    });
  };

  if (dataTransfer.items && dataTransfer.items.length > 0) {
    const promises = [];
    for (let i = 0; i < dataTransfer.items.length; i++) {
      const item = dataTransfer.items[i];
      const entry = item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;
      if (entry) {
        promises.push(traverseEntry(entry));
      }
    }
    await Promise.all(promises);
  } else if (dataTransfer.files && dataTransfer.files.length > 0) {
    for (const f of dataTransfer.files) {
      files.push(f);
    }
  }

  return files;
}

export function renderUploadModal(initialFiles = []) {
  const existing = document.getElementById('upload-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'upload-modal';
  modal.className = 'modal-overlay';

  const folderLocation = state.currentPath ? state.currentPath : 'Home (Root)';

  modal.innerHTML = `
    <div class="modal-card">
      <div class="modal-header">
        <h2 class="modal-title">⚡ Upload Files or Folders</h2>
        <button class="icon-btn" id="btn-close-upload">✕</button>
      </div>

      <form id="upload-form">
        <div style="font-size: 0.8rem; color: var(--text-subtle); margin-bottom: 12px; background: #F8FAFC; padding: 8px 12px; border-radius: var(--radius-sm); border: 1px solid var(--border-color);">
          📁 Destination Path: <strong>${folderLocation}</strong>
        </div>

        <div class="form-group" style="flex-direction: row; align-items: center; justify-content: space-between; background: #F8FAFC; padding: 12px; border-radius: var(--radius-md); border: 1px solid var(--border-color);">
          <div>
            <div style="font-size: 0.9rem; font-weight: 600;">🔒 Enable End-to-End Encryption</div>
            <div style="font-size: 0.75rem; color: var(--text-subtle);">AES-256-GCM zero-knowledge client encryption</div>
          </div>
          <input type="checkbox" id="chk-encrypt" ${state.isVaultUnlocked ? 'checked' : ''} style="width: 20px; height: 20px; cursor: pointer;" />
        </div>

        <div class="dropzone" id="dropzone" style="margin-top: 16px;">
          <input type="file" id="file-input" multiple style="display: none;" />
          <input type="file" id="folder-input" webkitdirectory directory multiple style="display: none;" />
          <div style="font-size: 2.5rem; margin-bottom: 8px;">📤</div>
          <div style="font-weight: 600; font-size: 1rem;">Drag & Drop files or folders here</div>
          <div style="display: flex; justify-content: center; gap: 10px; margin-top: 12px;">
            <button type="button" class="btn btn-secondary" id="btn-pick-files" style="padding: 6px 12px; font-size: 0.82rem;">📄 Choose Files</button>
            <button type="button" class="btn btn-secondary" id="btn-pick-folder" style="padding: 6px 12px; font-size: 0.82rem;">📁 Choose Folder</button>
          </div>
        </div>

        <div id="file-queue-list" style="margin-top: 16px; max-height: 160px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px;"></div>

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
  const folderInput = modal.querySelector('#folder-input');
  const queueList = modal.querySelector('#file-queue-list');
  const uploadBtn = modal.querySelector('#btn-start-upload');
  const closeBtn = modal.querySelector('#btn-close-upload');
  const cancelBtn = modal.querySelector('#btn-cancel-upload');

  // FIX #1: Initialize selectedFiles with passed initialFiles for global drag-and-drop support
  let selectedFiles = Array.isArray(initialFiles) ? [...initialFiles] : [];

  const updateQueueUI = () => {
    queueList.innerHTML = selectedFiles.map((f, i) => {
      const displayRelPath = f.customRelativePath || f.webkitRelativePath || f.name;
      return `
        <div style="display: flex; align-items: center; justify-content: space-between; background: #F8FAFC; padding: 8px 12px; border-radius: var(--radius-sm); font-size: 0.85rem; border: 1px solid var(--border-color);">
          <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 320px;" title="${displayRelPath}">
            ${displayRelPath.includes('/') ? '📁 ' : '📄 '}${displayRelPath}
          </span>
          <button type="button" class="icon-btn remove-file" data-index="${i}" style="width: 24px; height: 24px;">✕</button>
        </div>
      `;
    }).join('');

    uploadBtn.disabled = selectedFiles.length === 0;

    queueList.querySelectorAll('.remove-file').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.dataset.index);
        selectedFiles.splice(idx, 1);
        updateQueueUI();
      });
    });
  };

  modal.querySelector('#btn-pick-files').addEventListener('click', () => fileInput.click());

  modal.querySelector('#btn-pick-folder').addEventListener('click', async () => {
    const fsFiles = await pickFolderWithFileSystemAccess();
    if (fsFiles && fsFiles.length > 0) {
      selectedFiles = [...selectedFiles, ...fsFiles];
      updateQueueUI();
    } else if (fsFiles === null) {
      // Fallback for browsers without File System Access API
      folderInput.click();
    }
  });

  fileInput.addEventListener('change', (e) => {
    selectedFiles = [...selectedFiles, ...Array.from(e.target.files)];
    updateQueueUI();
  });

  folderInput.addEventListener('change', (e) => {
    selectedFiles = [...selectedFiles, ...Array.from(e.target.files)];
    updateQueueUI();
  });

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });

  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));

  dropzone.addEventListener('drop', async (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    const droppedFiles = await getFilesFromDataTransfer(e.dataTransfer);
    if (droppedFiles.length) {
      selectedFiles = [...selectedFiles, ...droppedFiles];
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

    for (const file of filesToUpload) {
      const taskId = `ul_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
      const controller = new AbortController();
      
      const relPath = file.customRelativePath || file.webkitRelativePath || file.name;
      let targetPath = relPath;
      if (shouldEncrypt) {
        targetPath += '.enc';
      }

      const fullPath = state.currentPath ? `${state.currentPath}/${targetPath}` : targetPath;

      state.addTransferTask({
        id: taskId,
        type: 'upload',
        name: relPath.split('/').pop(),
        size: file.size,
        loaded: 0,
        total: file.size,
        percent: 0,
        status: 'in_progress',
        speed: 0,
        eta: 0,
        abortController: controller
      });

      try {
        let contentBuffer = await file.arrayBuffer();

        if (controller.signal.aborted) {
          state.updateTransferTask(taskId, { status: 'cancelled' });
          continue;
        }

        if (shouldEncrypt) {
          contentBuffer = await encryptBuffer(contentBuffer, state.passphrase);
        }

        if (controller.signal.aborted) {
          state.updateTransferTask(taskId, { status: 'cancelled' });
          continue;
        }

        const blob = new Blob([contentBuffer]);
        const startTime = Date.now();

        await uploadFileWithProgressHF(
          state.accessToken,
          state.repoName,
          fullPath,
          blob,
          (progressEvent) => {
            if (controller.signal.aborted) return;
            const total = (progressEvent && typeof progressEvent.total === 'number') ? progressEvent.total : blob.size;
            let loaded = (progressEvent && typeof progressEvent.loaded === 'number') ? progressEvent.loaded : blob.size;
            if (progressEvent && typeof progressEvent.progress === 'number') {
              loaded = Math.round(progressEvent.progress * total);
            }

            const elapsed = Math.max(1, Date.now() - startTime);
            const metrics = calculateProgress(loaded, total, elapsed);

            state.updateTransferTask(taskId, {
              loaded,
              total,
              percent: metrics.percent,
              speed: metrics.speedBytesPerSec,
              eta: metrics.etaSeconds
            });
          },
          controller.signal
        );

        if (!controller.signal.aborted) {
          state.updateTransferTask(taskId, {
            loaded: blob.size,
            total: blob.size,
            percent: 100,
            status: 'completed'
          });
        }

      } catch (err) {
        if (controller.signal.aborted || err.name === 'AbortError' || err.message?.includes('cancelled') || err.message?.includes('aborted')) {
          state.updateTransferTask(taskId, { status: 'cancelled' });
          showToast(`Cancelled upload of ${file.name}`, 'info');
        } else {
          state.updateTransferTask(taskId, {
            status: 'error',
            error: err.message
          });
          showToast(`Failed uploading ${file.name}: ${err.message}`, 'error');
        }
      }
    }

    const files = await fetchFileList(state.accessToken, state.repoName);
    state.setFiles(files);
    showToast('Batch upload finished!', 'success');
  });

  if (selectedFiles.length > 0) {
    updateQueueUI();
  }
}

export function openUploadModal(initialFiles = []) {
  renderUploadModal(initialFiles);
  const modal = document.getElementById('upload-modal');
  if (modal) modal.classList.add('open');
}

export function initGlobalDragAndDrop() {
  let dragCounter = 0;

  let overlay = document.getElementById('global-drag-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'global-drag-overlay';
    overlay.style.position = 'fixed';
    overlay.style.inset = '0';
    overlay.style.background = '#FFFFFF';
    overlay.style.zIndex = '500';
    overlay.style.display = 'none';
    overlay.style.flexDirection = 'column';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.border = '4px dashed var(--accent-primary)';
    overlay.style.color = 'var(--text-main)';
    overlay.innerHTML = `
      <div style="font-size: 5rem; margin-bottom: 16px;">📥</div>
      <h1 style="font-family: var(--font-heading); font-size: 2rem; color: var(--text-main);">Drop files or folders to upload</h1>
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

  window.addEventListener('drop', async (e) => {
    e.preventDefault();
    dragCounter = 0;
    overlay.style.display = 'none';

    const droppedFiles = await getFilesFromDataTransfer(e.dataTransfer);
    if (droppedFiles.length) {
      // FIX #1: Pass droppedFiles directly to openUploadModal so selectedFiles state is retained
      openUploadModal(droppedFiles);
    }
  });
}
