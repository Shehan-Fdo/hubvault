import { state } from '../services/state.js';
import { verifyTokenAndRepo, fetchFileList } from '../services/hfStorage.js';
import { showToast } from './toast.js';

export function renderAuthModal() {
  const existing = document.getElementById('auth-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'auth-modal';
  modal.className = 'modal-overlay';

  modal.innerHTML = `
    <div class="modal-card" style="max-width: 480px;">
      <div class="modal-header">
        <h2 class="modal-title">⚙️ Storage Vault Settings</h2>
        <button class="icon-btn" id="btn-close-auth">✕</button>
      </div>

      <form id="auth-form">
        <div class="form-group">
          <label for="hf-token">Hugging Face Access Token (Write Access)</label>
          <input 
            type="password" 
            id="hf-token" 
            placeholder="hf_..." 
            value="${state.accessToken}" 
            required 
          />
          <div style="font-size: 0.75rem; color: var(--text-subtle); margin-top: 2px;">
            Token needs write permissions to manage dataset repositories.
          </div>
        </div>

        <div class="form-group">
          <label for="hf-private-repo">🔒 Private Vault Dataset Repository</label>
          <input 
            type="text" 
            id="hf-private-repo" 
            placeholder="Username/PrivateStorage" 
            value="${state.privateRepoName}" 
            required 
          />
        </div>

        <div class="form-group">
          <label for="hf-public-repo">🌐 Public Storage Dataset Repository</label>
          <input 
            type="text" 
            id="hf-public-repo" 
            placeholder="Username/PublicStorage" 
            value="${state.publicRepoName}" 
            required 
          />
        </div>

        <div style="height: 1px; background: var(--border-color); margin: 16px 0;"></div>

        <div class="form-group">
          <label for="vault-passphrase">🔑 AES-256 Vault Encryption Passphrase</label>
          <input 
            type="password" 
            id="vault-passphrase" 
            placeholder="Enter passphrase for zero-knowledge E2EE" 
            value="${state.passphrase || ''}" 
          />
          <div style="font-size: 0.75rem; color: var(--text-subtle); margin-top: 2px;">
            Derives 256-bit key via PBKDF2. Optional for public files.
          </div>
        </div>

        <div style="margin-top: 24px; display: flex; gap: 12px; justify-content: flex-end;">
          <button type="button" class="btn btn-secondary" id="btn-cancel-auth">Cancel</button>
          <button type="submit" class="btn btn-primary" id="btn-save-auth">Save & Connect</button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  const closeBtn = modal.querySelector('#btn-close-auth');
  const cancelBtn = modal.querySelector('#btn-cancel-auth');
  const form = modal.querySelector('#auth-form');

  const closeModal = () => modal.classList.remove('open');
  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = modal.querySelector('#hf-token').value.trim();
    const privateRepo = modal.querySelector('#hf-private-repo').value.trim();
    const publicRepo = modal.querySelector('#hf-public-repo').value.trim();
    const passphrase = modal.querySelector('#vault-passphrase').value.trim();

    state.setLoading(true);
    closeModal();

    try {
      state.setCredentials(token, privateRepo, publicRepo);
      state.setPassphrase(passphrase);

      showToast(`Verifying ${state.repoName}...`, 'info');
      await verifyTokenAndRepo(token, state.repoName, state.vaultMode === 'private');

      const files = await fetchFileList(token, state.repoName);
      state.setFiles(files);

      showToast('Storage Vault connected successfully!', 'success');
    } catch (err) {
      state.setLoading(false);
      showToast(`Connection failed: ${err.message}`, 'error');
    }
  });
}

export function openAuthModal() {
  renderAuthModal();
  const modal = document.getElementById('auth-modal');
  if (modal) modal.classList.add('open');
}
