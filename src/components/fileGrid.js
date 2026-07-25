import { state } from '../services/state.js';
import { formatBytes, getFileCategory, isEncryptedFileName, getCleanFileName } from '../services/format.js';
import { parseFolderPath, getFolderContents } from '../services/pathUtils.js';
import { openPreviewModal } from './filePreview.js';
import { openUploadModal } from './uploadModal.js';
import { openAuthModal } from './authModal.js';
import { showContextMenu } from './contextMenu.js';
import { deleteFileFromHF, fetchFileList } from '../services/hfStorage.js';
import { showToast } from './toast.js';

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

  container.innerHTML = `
    <!-- Path Breadcrumbs -->
    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; flex-wrap: wrap; gap: 12px;">
      <div style="display: flex; align-items: center; gap: 8px; font-size: 0.95rem; background: rgba(255,255,255,0.03); padding: 8px 16px; border-radius: var(--radius-md); border: 1px solid var(--border-color);">
        ${breadcrumbs.map((crumb, idx) => `
          ${idx > 0 ? '<span style="color: var(--text-subtle);">/</span>' : ''}
          <button class="crumb-btn" data-path="${crumb.path}" style="background: none; border: none; color: ${idx === breadcrumbs.length - 1 ? 'var(--text-main)' : 'var(--accent-primary)'}; font-weight: ${idx === breadcrumbs.length - 1 ? '700' : '500'}; cursor: pointer; font-size: 0.95rem;">
            ${idx === 0 ? '🏠 ' : ''}${crumb.name}
          </button>
        `).join('')}
      </div>

      <div class="view-controls">
        <button class="icon-btn ${state.viewMode === 'grid' ? 'active' : ''}" id="btn-view-grid" title="Grid View">▦</button>
        <button class="icon-btn ${state.viewMode === 'list' ? 'active' : ''}" id="btn-view-list" title="List View">≡</button>
      </div>
    </div>

    <!-- Bulk Operations Toolbar -->
    ${isMultiSelectActive ? `
      <div style="display: flex; align-items: center; justify-content: space-between; background: linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(6, 182, 212, 0.15)); border: 1px solid var(--border-color-glow); padding: 10px 18px; border-radius: var(--radius-md); margin-bottom: 20px;">
        <div style="font-weight: 600; font-size: 0.9rem;">
          ✓ ${state.selectedFilePaths.size} item(s) selected
        </div>
        <div style="display: flex; gap: 10px;">
          <button class="btn btn-secondary" id="btn-bulk-star" style="padding: 6px 12px; font-size: 0.8rem;">⭐ Toggle Star</button>
          <button class="btn btn-danger" id="btn-bulk-delete" style="padding: 6px 12px; font-size: 0.8rem;">🗑️ Delete Selected</button>
          <button class="btn btn-secondary" id="btn-clear-selection" style="padding: 6px 12px; font-size: 0.8rem;">✕ Clear</button>
        </div>
      </div>
    ` : ''}

    ${folderContents.folders.length === 0 && folderContents.files.length === 0 ? `
      <div style="text-align: center; padding: 60px 20px; background: rgba(18,24,38,0.4); border-radius: var(--radius-lg); border: 1px dashed var(--border-color);">
        <div style="font-size: 3rem; margin-bottom: 12px;">📂</div>
        <h3 style="font-size: 1.2rem; margin-bottom: 6px;">Folder is Empty</h3>
        <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 20px;">Upload personal files or create subfolders.</p>
        <button class="btn btn-primary" id="btn-upload-empty">⚡ Upload File Here</button>
      </div>
    ` : `
      <div class="${state.viewMode === 'grid' ? 'file-grid' : 'file-list-container'}" style="${state.viewMode === 'list' ? 'display: flex; flex-direction: column; gap: 8px;' : ''}">
        
        <!-- Render Folders -->
        ${folderContents.folders.map(folderName => {
          const folderPath = state.currentPath ? `${state.currentPath}/${folderName}` : folderName;

          if (state.viewMode === 'list') {
            return `
              <div class="file-card folder-card-item" data-folder="${folderPath}" style="flex-direction: row; align-items: center; justify-content: space-between; padding: 12px 18px; background: rgba(99,102,241,0.06); border-color: rgba(99,102,241,0.2);">
                <div style="display: flex; align-items: center; gap: 14px;">
                  <div class="file-icon" style="width: 36px; height: 36px; background: rgba(99,102,241,0.2); color: var(--accent-primary); font-size: 1.2rem;">📁</div>
                  <div style="font-weight: 600;">${folderName}</div>
                </div>
                <span style="color: var(--text-subtle); font-size: 0.85rem;">Folder →</span>
              </div>
            `;
          }

          return `
            <div class="file-card folder-card-item" data-folder="${folderPath}" style="background: rgba(99,102,241,0.06); border-color: rgba(99,102,241,0.2);">
              <div class="file-card-top">
                <div class="file-icon" style="background: rgba(99,102,241,0.2); color: var(--accent-primary);">📁</div>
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
              <div class="file-card file-card-item ${isSelected ? 'selected' : ''}" data-index="${idx}" style="flex-direction: row; align-items: center; justify-content: space-between; padding: 12px 18px; ${isSelected ? 'border-color: var(--accent-primary); background: rgba(99,102,241,0.12);' : ''}">
                <div style="display: flex; align-items: center; gap: 14px; overflow: hidden;">
                  <input type="checkbox" class="file-select-chk" data-path="${file.path}" ${isSelected ? 'checked' : ''} style="width: 16px; height: 16px; cursor: pointer;" />
                  <div class="file-icon ${category}" style="width: 36px; height: 36px; font-size: 1.1rem;">${iconSymbol}</div>
                  <div>
                    <div class="file-name" style="font-size: 0.95rem;">${cleanName} ${isStarred ? '⭐' : ''}</div>
                    <div style="font-size: 0.75rem; color: var(--text-subtle);">${file.path}</div>
                  </div>
                </div>
                <div style="display: flex; align-items: center; gap: 16px;">
                  ${encrypted ? '<span class="lock-badge">🔒 AES-256</span>' : ''}
                  <span style="font-size: 0.85rem; color: var(--text-subtle); width: 80px; text-align: right;">${formatBytes(file.size)}</span>
                  <button class="icon-btn btn-ctx-menu" data-index="${idx}" style="width: 30px; height: 30px;">⋮</button>
                </div>
              </div>
            `;
          }

          return `
            <div class="file-card file-card-item ${isSelected ? 'selected' : ''}" data-index="${idx}" style="${isSelected ? 'border-color: var(--accent-primary); background: rgba(99,102,241,0.12);' : ''}">
              <div class="file-card-top">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <input type="checkbox" class="file-select-chk" data-path="${file.path}" ${isSelected ? 'checked' : ''} style="width: 16px; height: 16px; cursor: pointer;" />
                  <div class="file-icon ${category}">${iconSymbol}</div>
                </div>
                <div style="display: flex; align-items: center; gap: 6px;">
                  ${encrypted ? '<span class="lock-badge">🔒</span>' : ''}
                  <button class="icon-btn btn-ctx-menu" data-index="${idx}" style="width: 28px; height: 28px;">⋮</button>
                </div>
              </div>

              <div>
                <div class="file-name" title="${cleanName}">${cleanName} ${isStarred ? '⭐' : ''}</div>
                <div style="font-size: 0.75rem; color: var(--text-subtle); margin-top: 2px;">${file.path}</div>
              </div>

              <div class="file-meta">
                <span>${formatBytes(file.size)}</span>
                <span style="color: var(--accent-primary);">View →</span>
              </div>
            </div>
          `;
        }).join('')}

      </div>
    `}
  `;

  // Breadcrumbs click
  container.querySelectorAll('.crumb-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      state.setPath(e.currentTarget.dataset.path);
    });
  });

  // View toggle
  container.querySelector('#btn-view-grid')?.addEventListener('click', () => state.setViewMode('grid'));
  container.querySelector('#btn-view-list')?.addEventListener('click', () => state.setViewMode('list'));

  // Empty upload
  container.querySelector('#btn-upload-empty')?.addEventListener('click', () => openUploadModal());

  // Folder Navigation click
  container.querySelectorAll('.folder-card-item').forEach(card => {
    card.addEventListener('click', (e) => {
      state.setPath(e.currentTarget.dataset.folder);
    });
  });

  // File Checkbox selection
  container.querySelectorAll('.file-select-chk').forEach(chk => {
    chk.addEventListener('click', (e) => {
      e.stopPropagation();
      state.toggleFileSelection(e.currentTarget.dataset.path);
    });
  });

  // File Card click -> Open Preview
  container.querySelectorAll('.file-card-item').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.file-select-chk') || e.target.closest('.btn-ctx-menu')) return;
      const idx = parseInt(card.dataset.index);
      const file = folderContents.files[idx];
      openPreviewModal(file);
    });

    // Right-click context menu
    card.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const idx = parseInt(card.dataset.index);
      const file = folderContents.files[idx];
      showContextMenu(e.clientX, e.clientY, file);
    });
  });

  // 3-dots action menu trigger
  container.querySelectorAll('.btn-ctx-menu').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index);
      const file = folderContents.files[idx];
      showContextMenu(e.clientX, e.clientY, file);
    });
  });

  // Bulk operation handlers
  container.querySelector('#btn-bulk-star')?.addEventListener('click', () => {
    state.selectedFilePaths.forEach(p => state.toggleStar(p));
    showToast('Toggled star for selected items', 'success');
  });

  container.querySelector('#btn-bulk-delete')?.addEventListener('click', async () => {
    const selected = Array.from(state.selectedFilePaths);
    if (!confirm(`Permanently delete ${selected.length} item(s) from Hugging Face?`)) return;

    state.setLoading(true);
    for (const filePath of selected) {
      try {
        await deleteFileFromHF(state.accessToken, state.repoName, filePath);
      } catch (err) {
        showToast(`Failed deleting ${filePath}: ${err.message}`, 'error');
      }
    }
    showToast('Deleted selected files', 'success');
    state.clearSelection();
    const files = await fetchFileList(state.accessToken, state.repoName);
    state.setFiles(files);
  });

  container.querySelector('#btn-clear-selection')?.addEventListener('click', () => {
    state.clearSelection();
  });
}
