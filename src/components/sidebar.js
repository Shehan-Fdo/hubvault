import { state } from '../services/state.js';
import { formatBytes, getFileCategory } from '../services/format.js';
import { openUploadModal } from './uploadModal.js';
import { openCreateFolderModal } from './createFolderModal.js';
import { openAuthModal } from './authModal.js';
export function renderSidebar(container) {
  const trashedCount = state.files.filter(f => f && typeof f.path === 'string' && f.path.startsWith('.trash/')).length;


  const categories = [
    { id: 'all', name: 'All Files', icon: '📁' },
    { id: 'starred', name: 'Starred Vault', icon: '⭐' },
    { id: 'image', name: 'Photos & Images', icon: '🖼️' },
    { id: 'document', name: 'Documents', icon: '📄' },
    { id: 'media', name: 'Audio & Video', icon: '🎵' },
    { id: 'code', name: 'Code & Scripts', icon: '💻' },
    { id: 'other', name: 'Other Files', icon: '📦' },
    { id: 'trash', name: 'Recycle Bin', icon: '🗑️' }
  ];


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
        <div class="logo-text">Storage</div>
        <div style="font-size: 0.75rem; color: var(--text-subtle);">Personal Cloud</div>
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
            <span style="margin-left: auto; background: #FEF3C7; color: #D97706; padding: 2px 8px; border-radius: var(--radius-full); font-size: 0.75rem; font-weight: 600;">
              ${state.starredPaths.size}
            </span>
          ` : ''}
          ${cat.id === 'trash' && trashedCount > 0 ? `
            <span style="margin-left: auto; background: #FEE2E2; color: #DC2626; padding: 2px 8px; border-radius: var(--radius-full); font-size: 0.75rem; font-weight: 600;">
              ${trashedCount}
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
        ${state.isVaultUnlocked ? 'AES-256-GCM Key Active' : 'Passphrase required'}
      </div>
      <button class="btn btn-secondary" id="btn-toggle-vault" style="width: 100%; padding: 6px 10px; font-size: 0.8rem; margin-bottom: 12px;">
        ${state.isVaultUnlocked ? 'Lock Vault Key' : 'Unlock Vault Key'}
      </button>

      <!-- Active Vault Storage Breakdown (Single Vault View based on state.vaultMode) -->
      <div style="border-top: 1px solid var(--border-color); padding-top: 12px; font-size: 0.8rem; display: flex; flex-direction: column; gap: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 0.85rem;">
            ${state.vaultMode === 'private' ? '🔒' : '🌐'}
          </span>
          <span style="font-weight: 700; color: var(--text-main); font-size: 0.82rem; white-space: nowrap;">
            ${formatBytes(totalBytes)} / ${state.activeQuotaLabel}
          </span>
        </div>

        <!-- Quota Fill Progress Bar -->
        <div style="height: 6px; border-radius: var(--radius-full); overflow: hidden; background: #E2E8F0;" title="${formatBytes(totalBytes)} of ${state.activeQuotaLabel} used">
          <div style="width: ${Math.min(100, Math.max(0.5, (totalBytes / state.activeQuotaBytes) * 100)).toFixed(2)}%; background: ${state.vaultMode === 'private' ? 'var(--accent-primary)' : '#0EA5E9'}; height: 100%;"></div>
        </div>

        <!-- Active Content Type Distribution -->
        <div style="border-top: 1px dashed var(--border-color); padding-top: 8px; margin-top: 2px;">
          <div style="font-size: 0.72rem; color: var(--text-subtle); margin-bottom: 6px; font-weight: 600;">
            Active File Types
          </div>
          <div style="display: flex; height: 5px; border-radius: var(--radius-full); overflow: hidden; background: #E2E8F0; margin-bottom: 6px;">
            <div style="width: ${getPercent(categoryBytes.image)}%; background: #2563EB;" title="Photos (${getPercent(categoryBytes.image)}%)"></div>
            <div style="width: ${getPercent(categoryBytes.document)}%; background: #3B82F6;" title="Docs (${getPercent(categoryBytes.document)}%)"></div>
            <div style="width: ${getPercent(categoryBytes.media)}%; background: #60A5FA;" title="Media (${getPercent(categoryBytes.media)}%)"></div>
            <div style="width: ${getPercent(categoryBytes.code)}%; background: #93C5FD;" title="Code (${getPercent(categoryBytes.code)}%)"></div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 3px; font-size: 0.7rem; color: var(--text-subtle);">
            <span style="color: #2563EB;">■ Images (${getPercent(categoryBytes.image)}%)</span>
            <span style="color: #3B82F6;">■ Docs (${getPercent(categoryBytes.document)}%)</span>
            <span style="color: #60A5FA;">■ Media (${getPercent(categoryBytes.media)}%)</span>
            <span style="color: #93C5FD;">■ Code (${getPercent(categoryBytes.code)}%)</span>
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      state.setCategory(e.currentTarget.dataset.category);
    });
  });

  container.querySelector('#btn-sidebar-upload').addEventListener('click', () => {
    openUploadModal();
  });

  container.querySelector('#btn-sidebar-new-folder').addEventListener('click', () => {
    openCreateFolderModal();
  });

  container.querySelector('#btn-toggle-vault').addEventListener('click', () => {
    if (state.isVaultUnlocked) {
      state.setPassphrase('');
    } else {
      openAuthModal();
    }
  });
}
