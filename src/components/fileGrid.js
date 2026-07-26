import { state } from '../services/state.js';
import { formatBytes, getFileCategory, isEncryptedFileName, getCleanFileName } from '../services/format.js';
import { parseFolderPath, getFolderContents, calculateProgress, isTrashPath, toTrashPath, fromTrashPath } from '../services/pathUtils.js';
import { decryptBuffer } from '../services/crypto.js';
import { openPreviewModal } from './filePreview.js';
import { openUploadModal } from './uploadModal.js';
import { openAuthModal } from './authModal.js';
import { showContextMenu } from './contextMenu.js';
import { showConfirmModal } from './confirmModal.js';
import { downloadFileWithProgressHF, deleteFileFromHF, moveFileInHF, fetchFileList } from '../services/hfStorage.js';
import { showToast } from './toast.js';


export async function triggerDirectDownload(file) {
  if (!state.accessToken || !state.repoName) {
    openAuthModal();
    return;
  }

  const cleanName = getCleanFileName(file.name);
  const encrypted = isEncryptedFileName(file.name);

  if (encrypted && !state.passphrase) {
    showToast('Vault passphrase required to decrypt file!', 'error');
    openAuthModal();
    return;
  }

  const taskId = `dl_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
  const startTime = Date.now();

  state.addTransferTask({
    id: taskId,
    type: 'download',
    name: cleanName,
    size: file.size,
    loaded: 0,
    total: file.size,
    percent: 0,
    status: 'in_progress',
    speed: 0,
    eta: 0
  });

  try {
    const rawBuffer = await downloadFileWithProgressHF(
      state.accessToken,
      state.repoName,
      file.path,
      file.size,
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

    let finalBuffer = rawBuffer;

    if (encrypted) {
      try {
        finalBuffer = await decryptBuffer(rawBuffer, state.passphrase);
      } catch (err) {
        state.updateTransferTask(taskId, { status: 'error', error: 'Decryption failed' });
        showToast('Decryption failed! Mismatched vault passphrase key.', 'error');
        openAuthModal();
        return;
      }
    }

    state.updateTransferTask(taskId, {
      loaded: file.size,
      total: file.size,
      percent: 100,
      status: 'completed'
    });

    const blob = new Blob([finalBuffer]);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = cleanName;
    a.click();
    URL.revokeObjectURL(url);

    showToast(`Downloaded ${cleanName}`, 'success');
  } catch (err) {
    state.updateTransferTask(taskId, { status: 'error', error: err.message });
    showToast(`Download failed: ${err.message}`, 'error');
  }
}

export function renderFileGrid(container) {
  if (!state.accessToken || !state.repoName) {
    container.innerHTML = `
      <div style="text-align: center; padding: 60px 20px;">
        <div style="font-size: 3.5rem; margin-bottom: 16px;">🔑</div>
        <h2 style="font-family: var(--font-heading); font-size: 1.5rem; margin-bottom: 8px;">Vault Connection Required</h2>
        <p style="color: var(--text-muted); max-width: 420px; margin: 0 auto 24px;">
          Connect your Hugging Face Access Token and private Dataset repository to access your personal storage vault.
        </p>
        <button class="btn btn-primary" id="btn-connect-empty">Connect Hugging Face Storage</button>
      </div>
    `;
    container.querySelector('#btn-connect-empty').addEventListener('click', () => openAuthModal());
    return;
  }

  if (state.loading) {
    container.innerHTML = `
      <div style="text-align: center; padding: 80px 20px;">
        <div style="font-size: 2.5rem; margin-bottom: 16px; animation: spin 1s linear infinite; display: inline-block;">⌛</div>
        <div style="color: var(--text-muted);">Syncing with Hugging Face Vault...</div>
      </div>
    `;
    return;
  }

  const filteredFiles = state.getFilteredFiles();
  const folderContents = getFolderContents(filteredFiles, state.currentPath);
  const breadcrumbs = parseFolderPath(state.currentPath);

  const isMultiSelectActive = state.selectedFilePaths.size > 0;

  const isTrashCategory = state.currentCategory === 'trash';

  container.innerHTML = `
    <!-- Path Breadcrumbs -->
    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; flex-wrap: wrap; gap: 12px;">
      <div style="display: flex; align-items: center; gap: 8px; font-size: 0.95rem; background: #FFFFFF; padding: 6px 14px; border-radius: var(--radius-md); border: 1px solid var(--border-color); box-shadow: var(--shadow-sm);">
        ${breadcrumbs.map((crumb, idx) => `
          ${idx > 0 ? '<span style="color: var(--text-subtle);">/</span>' : ''}
          <button class="crumb-btn" data-path="${crumb.path}" style="background: none; border: none; color: ${idx === breadcrumbs.length - 1 ? 'var(--text-main)' : 'var(--accent-primary)'}; font-weight: ${idx === breadcrumbs.length - 1 ? '700' : '500'}; cursor: pointer; font-size: 0.9rem;">
            ${idx === 0 ? (isTrashCategory ? '🗑️ ' : '🏠 ') : ''}${isTrashCategory && idx === 0 ? 'Recycle Bin' : crumb.name}
          </button>
        `).join('')}
      </div>

      <div style="display: flex; align-items: center; gap: 8px;">
        ${isTrashCategory && filteredFiles.length > 0 ? `
          <button class="btn btn-danger" id="btn-empty-trash" style="padding: 6px 12px; font-size: 0.82rem;">
            🗑️ Empty Trash
          </button>
        ` : ''}
        <div class="view-controls">
          <button class="icon-btn ${state.viewMode === 'grid' ? 'active' : ''}" id="btn-view-grid" title="Grid View">▦</button>
          <button class="icon-btn ${state.viewMode === 'list' ? 'active' : ''}" id="btn-view-list" title="List View">≡</button>
        </div>
      </div>
    </div>

    <!-- Bulk Operations Toolbar -->
    ${isMultiSelectActive ? `
      <div style="display: flex; align-items: center; justify-content: space-between; background: var(--accent-blue-light); border: 1px solid var(--accent-primary); padding: 8px 14px; border-radius: var(--radius-md); margin-bottom: 16px;">
        <div style="font-weight: 600; font-size: 0.88rem; color: var(--accent-primary);">
          ✓ ${state.selectedFilePaths.size} item(s) selected
        </div>
        <div style="display: flex; gap: 8px;">
          ${isTrashCategory ? `
            <button class="btn btn-secondary" id="btn-bulk-restore" style="padding: 4px 10px; font-size: 0.78rem;">♻️ Restore Selected</button>
            <button class="btn btn-danger" id="btn-bulk-delete" style="padding: 4px 10px; font-size: 0.78rem;">🗑️ Delete Permanently</button>
          ` : `
            <button class="btn btn-secondary" id="btn-bulk-star" style="padding: 4px 10px; font-size: 0.78rem;">⭐ Toggle Star</button>
            <button class="btn btn-danger" id="btn-bulk-delete" style="padding: 4px 10px; font-size: 0.78rem;">🗑️ Move to Trash</button>
          `}
          <button class="btn btn-secondary" id="btn-clear-selection" style="padding: 4px 10px; font-size: 0.78rem;">✕ Clear</button>
        </div>
      </div>
    ` : ''}

    ${folderContents.folders.length === 0 && folderContents.files.length === 0 ? `
      <div style="text-align: center; padding: 60px 20px; background: #FFFFFF; border-radius: var(--radius-lg); border: 1px dashed var(--border-color); box-shadow: var(--shadow-sm);">
        <div style="font-size: 3rem; margin-bottom: 12px;">${isTrashCategory ? '🗑️' : '📂'}</div>
        <h3 style="font-size: 1.2rem; margin-bottom: 6px;">${isTrashCategory ? 'Recycle Bin is Empty' : 'Folder is Empty'}</h3>
        <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 20px;">
          ${isTrashCategory ? 'Deleted files will appear here before permanent removal.' : 'Upload personal files/folders or create subfolders.'}
        </p>
        ${!isTrashCategory ? `
          <button class="btn btn-primary" id="btn-upload-empty">⚡ Upload File / Folder Here</button>
        ` : ''}
      </div>
    ` : `

      <div class="${state.viewMode === 'grid' ? 'file-grid' : 'compact-file-list'}" style="${state.viewMode === 'list' ? 'background: #FFFFFF; border: 1px solid var(--border-color); border-radius: var(--radius-md); overflow: hidden; box-shadow: var(--shadow-sm);' : ''}">
        
        <!-- Render Folders -->
        ${folderContents.folders.map(folderName => {
          const folderPath = state.currentPath ? `${state.currentPath}/${folderName}` : folderName;

          if (state.viewMode === 'list') {
            return `
              <div class="file-card-item folder-card-item" data-folder="${folderPath}" style="display: flex; align-items: center; justify-content: space-between; padding: 8px 16px; border-bottom: 1px solid var(--border-color); cursor: pointer; transition: background 0.15s; background: #F8FAFC;">
                <div style="display: flex; align-items: center; gap: 12px;">
                  <div style="font-size: 1.1rem; color: var(--accent-primary);">📁</div>
                  <div style="font-weight: 600; font-size: 0.9rem;">${folderName}</div>
                </div>
                <span style="color: var(--text-subtle); font-size: 0.8rem;">Directory →</span>
              </div>
            `;
          }

          return `
            <div class="file-card folder-card-item" data-folder="${folderPath}" style="background: #F8FAFC; border-color: var(--border-color);">
              <div class="file-card-top">
                <div class="file-icon" style="background: var(--accent-blue-light); color: var(--accent-primary);">📁</div>
              </div>
              <div>
                <div class="file-name" style="font-weight: 700;">${folderName}</div>
                <div style="font-size: 0.75rem; color: var(--text-subtle); margin-top: 2px;">Directory</div>
              </div>
            </div>
          `;
        }).join('')}

        <!-- Render Files -->
        ${folderContents.files.map((file, idx) => {
          const encrypted = isEncryptedFileName(file.name);
          const cleanName = getCleanFileName(file.name);
          const category = getFileCategory(file.name);
          const isStarred = state.starredPaths.has(file.path);
          const isSelected = state.selectedFilePaths.has(file.path);

          const iconSymbol = {
            image: '🖼️',
            document: '📄',
            media: '🎵',
            code: '💻',
            other: '📦'
          }[category] || '📦';

          if (state.viewMode === 'list') {
            return `
              <div class="file-card-item list-row-item ${isSelected ? 'selected' : ''}" data-index="${idx}" style="display: flex; align-items: center; justify-content: space-between; padding: 8px 16px; border-bottom: 1px solid var(--border-color); cursor: pointer; transition: background 0.15s; background: ${isSelected ? 'var(--accent-blue-light)' : '#FFFFFF'};">
                <div style="display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0;">
                  <input type="checkbox" class="file-select-chk" data-path="${file.path}" ${isSelected ? 'checked' : ''} style="width: 15px; height: 15px; cursor: pointer;" />
                  <div style="font-size: 1.1rem; flex-shrink: 0;">${iconSymbol}</div>
                  <div class="file-name" style="font-size: 0.88rem; font-weight: 500; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                    ${cleanName} ${isStarred ? '⭐' : ''}
                  </div>
                </div>
                
                <div style="display: flex; align-items: center; gap: 12px; flex-shrink: 0; margin-left: 16px;">
                  ${encrypted ? '<span class="lock-badge" style="padding: 2px 7px; font-size: 0.72rem;">🔒 AES-256</span>' : ''}
                  <span style="font-size: 0.82rem; color: var(--text-subtle); min-width: 70px; text-align: right;">${formatBytes(file.size)}</span>
                  <button class="icon-btn btn-row-download" data-index="${idx}" title="Download File" style="width: 28px; height: 28px; font-size: 0.85rem;">⬇️</button>
                  <button class="icon-btn btn-ctx-menu" data-index="${idx}" title="More Actions" style="width: 28px; height: 28px; border: none; background: transparent; color: var(--text-subtle);">⋮</button>
                </div>
              </div>
            `;
          }

          return `
            <div class="file-card file-card-item ${isSelected ? 'selected' : ''}" data-index="${idx}" style="${isSelected ? 'border-color: var(--accent-primary); background: var(--accent-blue-light);' : ''}">
              <div class="file-card-top">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <input type="checkbox" class="file-select-chk" data-path="${file.path}" ${isSelected ? 'checked' : ''} style="width: 16px; height: 16px; cursor: pointer;" />
                  <div class="file-icon ${category}">${iconSymbol}</div>
                </div>
                <div style="display: flex; align-items: center; gap: 6px;">
                  ${encrypted ? '<span class="lock-badge">🔒</span>' : ''}
                  <button class="icon-btn btn-row-download" data-index="${idx}" title="Download File" style="width: 28px; height: 28px; font-size: 0.85rem;">⬇️</button>
                  <button class="icon-btn btn-ctx-menu" data-index="${idx}" style="width: 28px; height: 28px;">⋮</button>
                </div>
              </div>

              <div>
                <div class="file-name" title="${cleanName}">${cleanName} ${isStarred ? '⭐' : ''}</div>
              </div>

              <div class="file-meta">
                <span>${formatBytes(file.size)}</span>
                <span style="color: var(--accent-primary); font-weight: 600;">View →</span>
              </div>
            </div>
          `;
        }).join('')}

      </div>
    `}
  `;

  container.querySelectorAll('.crumb-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      state.setPath(e.currentTarget.dataset.path);
    });
  });

  container.querySelector('#btn-view-grid')?.addEventListener('click', () => state.setViewMode('grid'));
  container.querySelector('#btn-view-list')?.addEventListener('click', () => state.setViewMode('list'));

  container.querySelector('#btn-upload-empty')?.addEventListener('click', () => openUploadModal());

  container.querySelectorAll('.folder-card-item').forEach(card => {
    card.addEventListener('click', (e) => {
      state.setPath(e.currentTarget.dataset.folder);
    });
  });

  container.querySelectorAll('.file-select-chk').forEach(chk => {
    chk.addEventListener('click', (e) => {
      e.stopPropagation();
      state.toggleFileSelection(e.currentTarget.dataset.path);
    });
  });

  container.querySelectorAll('.file-card-item, .list-row-item').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.file-select-chk') || e.target.closest('.btn-ctx-menu') || e.target.closest('.btn-row-download')) return;
      const idx = parseInt(card.dataset.index);
      const file = folderContents.files[idx];
      openPreviewModal(file);
    });

    card.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const idx = parseInt(card.dataset.index);
      const file = folderContents.files[idx];
      showContextMenu(e.clientX, e.clientY, file);
    });
  });

  container.querySelectorAll('.btn-row-download').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index);
      const file = folderContents.files[idx];
      triggerDirectDownload(file);
    });
  });

  container.querySelectorAll('.list-row-item').forEach(row => {
    row.addEventListener('mouseenter', () => {
      if (!row.classList.contains('selected')) {
        row.style.background = '#F8FAFC';
      }
    });
    row.addEventListener('mouseleave', () => {
      if (!row.classList.contains('selected')) {
        row.style.background = '#FFFFFF';
      }
    });
  });

  container.querySelectorAll('.btn-ctx-menu').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index);
      const file = folderContents.files[idx];
      showContextMenu(e.clientX, e.clientY, file);
    });
  });

  container.querySelector('#btn-empty-trash')?.addEventListener('click', () => {
    const trashedFiles = state.files.filter(f => f && typeof f.path === 'string' && f.path.startsWith('.trash/'));
    showConfirmModal({
      title: `Empty Recycle Bin (${trashedFiles.length} files)?`,
      message: `Permanently remove all ${trashedFiles.length} file(s) in the Recycle Bin? This action cannot be undone.`,
      confirmText: 'Empty Trash',
      isDanger: true,
      onConfirm: async () => {
        state.setLoading(true);
        for (const file of trashedFiles) {
          try {
            await deleteFileFromHF(state.accessToken, state.repoName, file.path);
          } catch (err) {
            console.error('Failed deleting trashed file:', err);
          }
        }
        showToast('Emptied Recycle Bin', 'success');
        const files = await fetchFileList(state.accessToken, state.repoName);
        state.setFiles(files);
      }
    });
  });

  container.querySelector('#btn-bulk-star')?.addEventListener('click', () => {
    state.selectedFilePaths.forEach(p => state.toggleStar(p));
    showToast('Toggled star for selected items', 'success');
  });

  container.querySelector('#btn-bulk-restore')?.addEventListener('click', async () => {
    const selected = Array.from(state.selectedFilePaths);
    state.setLoading(true);
    for (const filePath of selected) {
      try {
        const originalPath = fromTrashPath(filePath);
        await moveFileInHF(state.accessToken, state.repoName, filePath, originalPath);
      } catch (err) {
        showToast(`Failed restoring ${filePath}: ${err.message}`, 'error');
      }
    }
    showToast('Restored selected files', 'success');
    state.clearSelection();
    const files = await fetchFileList(state.accessToken, state.repoName);
    state.setFiles(files);
  });

  container.querySelector('#btn-bulk-delete')?.addEventListener('click', () => {
    const selected = Array.from(state.selectedFilePaths);
    const inTrashView = state.currentCategory === 'trash';
    showConfirmModal({
      title: inTrashView ? `Delete ${selected.length} Selected File(s) Permanently?` : `Move ${selected.length} Selected File(s) to Trash?`,
      message: inTrashView
        ? `Permanently remove ${selected.length} file(s) from your Hugging Face storage repository?`
        : `Move ${selected.length} selected file(s) to Recycle Bin?`,
      confirmText: inTrashView ? 'Delete Permanently' : 'Move to Trash',
      isDanger: true,
      onConfirm: async () => {
        state.setLoading(true);
        for (const filePath of selected) {
          try {
            if (inTrashView) {
              await deleteFileFromHF(state.accessToken, state.repoName, filePath);
            } else {
              const trashPath = toTrashPath(filePath);
              await moveFileInHF(state.accessToken, state.repoName, filePath, trashPath);
            }
          } catch (err) {
            showToast(`Failed operation on ${filePath}: ${err.message}`, 'error');
          }
        }
        showToast(inTrashView ? 'Permanently deleted selected files' : 'Moved selected files to Trash', 'success');
        state.clearSelection();
        const files = await fetchFileList(state.accessToken, state.repoName);
        state.setFiles(files);
      }
    });
  });

  container.querySelector('#btn-clear-selection')?.addEventListener('click', () => {
    state.clearSelection();
  });
}

