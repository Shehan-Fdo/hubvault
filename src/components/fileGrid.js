import { state } from '../services/state.js';
import { formatBytes, getFileCategory, isEncryptedFileName, getCleanFileName } from '../services/format.js';
import { openPreviewModal } from './filePreview.js';
import { openUploadModal } from './uploadModal.js';
import { openAuthModal } from './authModal.js';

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

  container.innerHTML = `
    <div class="dashboard-header">
      <div>
        <h1 class="view-title">
          ${state.currentCategory === 'all' ? 'All Storage Files' : state.currentCategory.toUpperCase() + ' Files'}
        </h1>
        <div style="font-size: 0.85rem; color: var(--text-subtle); margin-top: 4px;">
          ${filteredFiles.length} item(s) found
        </div>
      </div>

      <div class="view-controls">
        <button class="icon-btn ${state.viewMode === 'grid' ? 'active' : ''}" id="btn-view-grid" title="Grid View">▦</button>
        <button class="icon-btn ${state.viewMode === 'list' ? 'active' : ''}" id="btn-view-list" title="List View">≡</button>
      </div>
    </div>

    ${filteredFiles.length === 0 ? `
      <div style="text-align: center; padding: 60px 20px; background: rgba(18,24,38,0.4); border-radius: var(--radius-lg); border: 1px dashed var(--border-color);">
        <div style="font-size: 3rem; margin-bottom: 12px;">📂</div>
        <h3 style="font-size: 1.2rem; margin-bottom: 6px;">No Files Found</h3>
        <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 20px;">Upload personal files to store them securely on Hugging Face.</p>
        <button class="btn btn-primary" id="btn-upload-empty">⚡ Upload First File</button>
      </div>
    ` : `
      <div class="${state.viewMode === 'grid' ? 'file-grid' : 'file-list-container'}" style="${state.viewMode === 'list' ? 'display: flex; flex-direction: column; gap: 8px;' : ''}">
        ${filteredFiles.map((file, idx) => {
          const encrypted = isEncryptedFileName(file.name);
          const cleanName = getCleanFileName(file.name);
          const category = getFileCategory(file.name);

          const iconSymbol = {
            image: '🖼️',
            document: '📄',
            media: '🎵',
            code: '💻',
            other: '📦'
          }[category] || '📦';

          if (state.viewMode === 'list') {
            return `
              <div class="file-card file-card-item" data-index="${idx}" style="flex-direction: row; align-items: center; justify-content: space-between; padding: 12px 18px;">
                <div style="display: flex; align-items: center; gap: 14px; overflow: hidden;">
                  <div class="file-icon ${category}" style="width: 36px; height: 36px; font-size: 1.1rem;">${iconSymbol}</div>
                  <div>
                    <div class="file-name" style="font-size: 0.95rem;">${cleanName}</div>
                    <div style="font-size: 0.75rem; color: var(--text-subtle);">${file.path}</div>
                  </div>
                </div>
                <div style="display: flex; align-items: center; gap: 16px;">
                  ${encrypted ? '<span class="lock-badge">🔒 AES-256</span>' : ''}
                  <span style="font-size: 0.85rem; color: var(--text-subtle); width: 80px; text-align: right;">${formatBytes(file.size)}</span>
                </div>
              </div>
            `;
          }

          return `
            <div class="file-card file-card-item" data-index="${idx}">
              <div class="file-card-top">
                <div class="file-icon ${category}">${iconSymbol}</div>
                ${encrypted ? '<span class="lock-badge">🔒 AES-256</span>' : ''}
              </div>

              <div>
                <div class="file-name" title="${cleanName}">${cleanName}</div>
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

  // Bind Grid / List Toggle
  const gridBtn = container.querySelector('#btn-view-grid');
  const listBtn = container.querySelector('#btn-view-list');
  if (gridBtn && listBtn) {
    gridBtn.addEventListener('click', () => state.setViewMode('grid'));
    listBtn.addEventListener('click', () => state.setViewMode('list'));
  }

  // Bind Empty Upload button
  const uploadEmptyBtn = container.querySelector('#btn-upload-empty');
  if (uploadEmptyBtn) {
    uploadEmptyBtn.addEventListener('click', () => openUploadModal());
  }

  // Bind Card Click -> Open Preview
  container.querySelectorAll('.file-card-item').forEach(card => {
    card.addEventListener('click', () => {
      const idx = parseInt(card.dataset.index);
      const file = filteredFiles[idx];
      openPreviewModal(file);
    });
  });
}
