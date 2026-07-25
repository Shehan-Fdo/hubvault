import { state } from '../services/state.js';
import { verifyTokenAndRepo, fetchFileList } from '../services/hfStorage.js';
import { showToast } from './toast.js';

export function renderAuthModal() {
  const existing = document.getElementById('auth-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'auth-modal';
  modal.className = `modal-overlay ${!state.accessToken ? 'open' : ''}`;

  modal.innerHTML = `
    <div class="modal-card">
      <div class="modal-header">
        <h2 class="modal-title">🔐 Storage Vault Setup</h2>
      </div>
      <form id="auth-form">
        <div class="form-group">
          <label for="input-hf-token">Hugging Face Access Token (Write Permission)</label>
          <input type="password" id="input-hf-token" placeholder="hf_xxxxxxxxxxxxxxxxxxxx" value="${state.accessToken}" required />
          <small style="color: var(--text-subtle); font-size: 0.75rem;">Get token from HF Settings -> Access Tokens</small>
        </div>

        <div class="form-group">
          <label for="input-repo-name">HF Dataset Repository Name</label>
          <input type="text" id="input-repo-name" placeholder="username/my-private-storage" value="${state.repoName}" required />
        </div>

        <div class="form-group">
          <label for="input-passphrase">Master Vault Encryption Passphrase</label>
          <input type="password" id="input-passphrase" placeholder="Enter secret encryption key" value="${state.passphrase}" />
          <small style="color: var(--text-subtle); font-size: 0.75rem;">Used locally for Web Crypto AES-256-GCM zero-knowledge encryption</small>
        </div>

        <div style="margin-top: 24px; display: flex; gap: 12px; justify-content: flex-end;">
          ${state.accessToken ? '<button type="button" class="btn btn-secondary" id="btn-cancel-auth">Cancel</button>' : ''}
          <button type="submit" class="btn btn-primary" id="btn-save-auth">Connect & Unlock Storage</button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  const form = modal.querySelector('#auth-form');
  const cancelBtn = modal.querySelector('#btn-cancel-auth');

  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      modal.classList.remove('open');
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = modal.querySelector('#input-hf-token').value.trim();
    const repo = modal.querySelector('#input-repo-name').value.trim();
    const passphrase = modal.querySelector('#input-passphrase').value;

    const saveBtn = modal.querySelector('#btn-save-auth');
    saveBtn.disabled = true;
    saveBtn.innerText = 'Connecting to Hugging Face...';

    try {
      const res = await verifyTokenAndRepo(token, repo);
      state.setCredentials(token, repo);
      state.setPassphrase(passphrase);

      if (res.created) {
        showToast('Private dataset repository created on Hugging Face!', 'success');
      } else {
        showToast('Connected to Hugging Face dataset successfully!', 'success');
      }

      modal.classList.remove('open');

      // Refresh file list
      state.setLoading(true);
      const files = await fetchFileList(token, repo);
      state.setFiles(files);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.innerText = 'Connect & Unlock Storage';
    }
  });
}

export function openAuthModal() {
  renderAuthModal();
  const modal = document.getElementById('auth-modal');
  if (modal) modal.classList.add('open');
}
