import { state } from '../services/state.js';
import { openAuthModal } from './authModal.js';
import { fetchFileList } from '../services/hfStorage.js';
import { showToast } from './toast.js';

export function renderNavbar(container) {
  container.innerHTML = `
    <div class="search-box">
      <span class="search-icon">🔍</span>
      <input type="text" id="global-search" placeholder="Search personal storage..." value="${state.searchQuery}" />
    </div>

    <div class="nav-actions">
      <div id="repo-badge" style="font-size: 0.85rem; font-weight: 500; padding: 6px 12px; background: #F1F5F9; color: var(--text-main); border-radius: var(--radius-full); border: 1px solid var(--border-color);">
        📦 ${state.repoName || 'No Repo Connected'}
      </div>

      <button class="btn btn-secondary" id="btn-refresh" title="Refresh Files">
        🔄 Refresh
      </button>

      <button class="btn btn-secondary" id="btn-open-settings" title="Vault Settings">
        ⚙️ Settings
      </button>
    </div>
  `;

  const searchInput = container.querySelector('#global-search');
  searchInput.addEventListener('input', (e) => {
    state.setSearchQuery(e.target.value);
  });

  const settingsBtn = container.querySelector('#btn-open-settings');
  settingsBtn.addEventListener('click', () => {
    openAuthModal();
  });

  const refreshBtn = container.querySelector('#btn-refresh');
  refreshBtn.addEventListener('click', async () => {
    if (!state.accessToken || !state.repoName) {
      openAuthModal();
      return;
    }
    state.setLoading(true);
    try {
      const files = await fetchFileList(state.accessToken, state.repoName);
      state.setFiles(files);
      showToast('Files refreshed', 'info');
    } catch (err) {
      showToast(`Refresh failed: ${err.message}`, 'error');
      state.setLoading(false);
    }
  });
}
