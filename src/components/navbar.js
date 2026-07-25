import { state } from '../services/state.js';
import { openAuthModal } from './authModal.js';
import { fetchFileList, verifyTokenAndRepo } from '../services/hfStorage.js';
import { showToast } from './toast.js';

export function renderNavbar(container) {
  const isPrivate = state.vaultMode === 'private';
  const activeRepo = state.repoName;

  container.innerHTML = `
    <div class="navbar" style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
      <div class="search-box" style="width: 340px;">
        <span class="search-icon">🔍</span>
        <input 
          type="text" 
          id="global-search" 
          placeholder="Search ${isPrivate ? 'Private Vault' : 'Public Storage'}..." 
          value="${state.searchQuery}" 
        />
      </div>

      <div class="nav-actions" style="margin-left: auto; display: flex; align-items: center; gap: 12px;">
        <!-- Clean Segmented Vault Mode Switcher Pill -->
        <div style="display: flex; align-items: center; background: #F1F5F9; border: 1px solid var(--border-color); border-radius: var(--radius-full); padding: 3px; font-size: 0.82rem; font-weight: 600;" title="Active Repo: ${activeRepo}">
          <button id="btn-vault-private" style="border: none; padding: 6px 14px; border-radius: var(--radius-full); cursor: pointer; transition: all 0.15s; font-size: 0.82rem; font-weight: 600; background: ${isPrivate ? 'var(--accent-primary)' : 'transparent'}; color: ${isPrivate ? '#FFFFFF' : 'var(--text-muted)'};">
            🔒 Private
          </button>
          <button id="btn-vault-public" style="border: none; padding: 6px 14px; border-radius: var(--radius-full); cursor: pointer; transition: all 0.15s; font-size: 0.82rem; font-weight: 600; background: ${!isPrivate ? 'var(--accent-primary)' : 'transparent'}; color: ${!isPrivate ? '#FFFFFF' : 'var(--text-muted)'};">
            🌐 Public
          </button>
        </div>

        <button class="btn btn-secondary" id="btn-refresh-files" title="Refresh files from Hugging Face" style="padding: 7px 14px; font-size: 0.85rem;">
          🔄 Refresh
        </button>

        <button class="btn btn-secondary" id="btn-open-settings" title="Settings" style="padding: 7px 14px; font-size: 0.85rem;">
          ⚙️ Settings
        </button>
      </div>
    </div>
  `;

  // Search input listener
  const searchInput = container.querySelector('#global-search');
  searchInput.addEventListener('input', (e) => {
    state.setSearchQuery(e.target.value);
  });

  const handleSwitchMode = async (targetMode) => {
    if (state.vaultMode === targetMode) return;

    state.setVaultMode(targetMode);
    showToast(`Switching to ${targetMode === 'private' ? 'Private Vault' : 'Public Storage'}...`, 'info');

    if (state.accessToken) {
      state.setLoading(true);
      try {
        await verifyTokenAndRepo(state.accessToken, state.repoName, targetMode === 'private');
        const files = await fetchFileList(state.accessToken, state.repoName);
        state.setFiles(files);
        showToast(`Connected to ${state.repoName}`, 'success');
      } catch (err) {
        showToast(`Bucket connect error: ${err.message}`, 'error');
        state.setLoading(false);
      }
    }
  };

  container.querySelector('#btn-vault-private').addEventListener('click', () => handleSwitchMode('private'));
  container.querySelector('#btn-vault-public').addEventListener('click', () => handleSwitchMode('public'));

  // Refresh listener
  container.querySelector('#btn-refresh-files').addEventListener('click', async () => {
    if (!state.accessToken || !state.repoName) {
      openAuthModal();
      return;
    }

    state.setLoading(true);
    try {
      const files = await fetchFileList(state.accessToken, state.repoName);
      state.setFiles(files);
      showToast('Vault synced with Hugging Face', 'success');
    } catch (err) {
      showToast(`Sync failed: ${err.message}`, 'error');
      state.setLoading(false);
    }
  });

  // Settings listener
  container.querySelector('#btn-open-settings').addEventListener('click', () => {
    openAuthModal();
  });
}
