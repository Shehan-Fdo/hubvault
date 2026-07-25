import { state } from '../services/state.js';
import { formatBytes } from '../services/format.js';
import { openUploadModal } from './uploadModal.js';
import { openAuthModal } from './authModal.js';

export function renderSidebar(container) {
  const categories = [
    { id: 'all', name: 'All Files', icon: '📁' },
    { id: 'image', name: 'Photos & Images', icon: '🖼️' },
    { id: 'document', name: 'Documents', icon: '📄' },
    { id: 'media', name: 'Audio & Video', icon: '🎵' },
    { id: 'code', name: 'Code & Scripts', icon: '💻' },
    { id: 'other', name: 'Other Files', icon: '📦' }
  ];

  const totalBytes = state.files.reduce((acc, file) => acc + (file.size || 0), 0);

  container.innerHTML = `
    <div class="brand-logo">
      <div class="logo-icon">🤗</div>
      <div>
        <div class="logo-text">HF Storage</div>
        <div style="font-size: 0.7rem; color: var(--text-subtle);">Personal Cloud Vault</div>
      </div>
    </div>

    <div style="padding-top: 16px;">
      <button class="btn btn-primary" id="btn-sidebar-upload" style="width: 100%; justify-content: center;">
        ⚡ Upload New File
      </button>
    </div>

    <nav class="nav-menu">
      ${categories.map(cat => `
        <button class="nav-item ${state.currentCategory === cat.id ? 'active' : ''}" data-category="${cat.id}">
          <span>${cat.icon}</span>
          <span>${cat.name}</span>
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
        ${state.isVaultUnlocked ? 'AES-256-GCM Zero-Knowledge Key Loaded' : 'Passphrase required for encrypted files'}
      </div>
      <button class="btn btn-secondary" id="btn-toggle-vault" style="width: 100%; padding: 6px 10px; font-size: 0.8rem;">
        ${state.isVaultUnlocked ? 'Lock Vault Key' : 'Unlock Vault Key'}
      </button>

      <div style="margin-top: 16px; border-top: 1px solid var(--border-color); padding-top: 12px; font-size: 0.8rem; color: var(--text-subtle);">
        <div>Total Used Storage:</div>
        <div style="font-weight: 700; color: var(--text-main); font-size: 0.95rem; margin-top: 2px;">
          ${formatBytes(totalBytes)}
        </div>
      </div>
    </div>
  `;

  // Handle Category Clicks
  container.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const category = e.currentTarget.dataset.category;
      state.setCategory(category);
    });
  });

  // Handle Upload Trigger
  const uploadBtn = container.querySelector('#btn-sidebar-upload');
  uploadBtn.addEventListener('click', () => {
    openUploadModal();
  });

  // Handle Vault Passphrase Toggle
  const vaultToggleBtn = container.querySelector('#btn-toggle-vault');
  vaultToggleBtn.addEventListener('click', () => {
    if (state.isVaultUnlocked) {
      state.setPassphrase('');
    } else {
      openAuthModal();
    }
  });
}
