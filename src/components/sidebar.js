import { state } from '../services/state.js';
import { formatBytes, getFileCategory } from '../services/format.js';
import { openUploadModal } from './uploadModal.js';
import { openAuthModal } from './authModal.js';
import { openCreateFolderModal } from './createFolderModal.js';

export function renderSidebar(container) {
  const categories = [
    { id: 'all', name: 'All Files', icon: '📁' },
    { id: 'starred', name: 'Starred Vault', icon: '⭐' },
    { id: 'image', name: 'Photos & Images', icon: '🖼️' },
    { id: 'document', name: 'Documents', icon: '📄' },
    { id: 'media', name: 'Audio & Video', icon: '🎵' },
    { id: 'code', name: 'Code & Scripts', icon: '💻' },
    { id: 'other', name: 'Other Files', icon: '📦' }
  ];

  // Storage breakdown metrics
  let totalBytes = 0;
  let categoryBytes = { image: 0, document: 0, media: 0, code: 0, other: 0 };

  state.files.forEach(file => {
    const size = file.size || 0;
    totalBytes += size;
    const cat = getFileCategory(file.name);
    categoryBytes[cat] = (categoryBytes[cat] || 0) + size;
  });

  const getPercent = (catSize) => totalBytes > 0 ? Math.round((catSize / totalBytes) * 100) : 0;

  container.innerHTML = `
    <div class="brand-logo">
      <div class="logo-icon">🤗</div>
      <div>
        <div class="logo-text">HF Storage</div>
        <div style="font-size: 0.7rem; color: var(--text-subtle);">Personal Cloud Vault</div>
      </div>
    </div>

    <div style="padding-top: 16px; display: flex; flex-direction: column; gap: 8px;">
      <button class="btn btn-primary" id="btn-sidebar-upload" style="width: 100%; justify-content: center;">
        ⚡ Upload Files
      </button>
      <button class="btn btn-secondary" id="btn-sidebar-new-folder" style="width: 100%; justify-content: center; font-size: 0.85rem;">
        📁 New Folder
      </button>
    </div>

    <nav class="nav-menu">
      ${categories.map(cat => `
        <button class="nav-item ${state.currentCategory === cat.id ? 'active' : ''}" data-category="${cat.id}">
          <span>${cat.icon}</span>
          <span>${cat.name}</span>
          ${cat.id === 'starred' && state.starredPaths.size > 0 ? `
            <span style="margin-left: auto; background: rgba(245, 158, 11, 0.2); color: var(--accent-amber); padding: 2px 8px; border-radius: var(--radius-full); font-size: 0.75rem;">
              ${state.starredPaths.size}
            </span>
          ` : ''}
        </button>
      `).join('')}
    </nav>

    <div class="vault-widget">
      <div class="vault-header">
        <span>Vault Security</span>
        ${state.isVaultUnlocked ? 
          '<span class="badge-unlocked">🔓 E2EE Active</span>' : 
          '<span class="badge-locked">🔒 Vault Locked</span>'
        }
      </div>
      <div style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 8px;">
        ${state.isVaultUnlocked ? 'AES-256-GCM Zero-Knowledge Key Active' : 'Passphrase required'}
      </div>
      <button class="btn btn-secondary" id="btn-toggle-vault" style="width: 100%; padding: 6px 10px; font-size: 0.8rem; margin-bottom: 12px;">
        ${state.isVaultUnlocked ? 'Lock Vault Key' : 'Unlock Vault Key'}
      </button>

      <!-- Storage Breakdown -->
      <div style="border-top: 1px solid var(--border-color); padding-top: 12px; font-size: 0.8rem;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
          <span style="color: var(--text-subtle);">Used Storage:</span>
          <span style="font-weight: 700; color: var(--text-main);">${formatBytes(totalBytes)}</span>
        </div>

        <div style="display: flex; height: 6px; border-radius: var(--radius-full); overflow: hidden; background: rgba(255,255,255,0.08); margin-bottom: 8px;">
          <div style="width: ${getPercent(categoryBytes.image)}%; background: var(--accent-cyan);" title="Photos (${getPercent(categoryBytes.image)}%)"></div>
          <div style="width: ${getPercent(categoryBytes.document)}%; background: var(--accent-primary);" title="Docs (${getPercent(categoryBytes.document)}%)"></div>
          <div style="width: ${getPercent(categoryBytes.media)}%; background: var(--accent-amber);" title="Media (${getPercent(categoryBytes.media)}%)"></div>
          <div style="width: ${getPercent(categoryBytes.code)}%; background: var(--accent-emerald);" title="Code (${getPercent(categoryBytes.code)}%)"></div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px; font-size: 0.7rem; color: var(--text-subtle);">
          <span style="color: var(--accent-cyan);">■ Images (${getPercent(categoryBytes.image)}%)</span>
          <span style="color: var(--accent-primary);">■ Docs (${getPercent(categoryBytes.document)}%)</span>
          <span style="color: var(--accent-amber);">■ Media (${getPercent(categoryBytes.media)}%)</span>
          <span style="color: var(--accent-emerald);">■ Code (${getPercent(categoryBytes.code)}%)</span>
        </div>
      </div>
    </div>
  `;

  // Bind Category Click
  container.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const category = e.currentTarget.dataset.category;
      state.setCategory(category);
    });
  });

  // Upload Trigger
  container.querySelector('#btn-sidebar-upload').addEventListener('click', () => {
    openUploadModal();
  });

  // Folder Trigger
  container.querySelector('#btn-sidebar-new-folder').addEventListener('click', () => {
    openCreateFolderModal();
  });

  // Vault Toggle
  container.querySelector('#btn-toggle-vault').addEventListener('click', () => {
    if (state.isVaultUnlocked) {
      state.setPassphrase('');
    } else {
      openAuthModal();
    }
  });
}
