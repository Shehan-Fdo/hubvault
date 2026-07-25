import { state } from '../services/state.js';
import { uploadFileToHF, fetchFileList } from '../services/hfStorage.js';
import { showToast } from './toast.js';

export function openCreateFolderModal() {
  const existing = document.getElementById('create-folder-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'create-folder-modal';
  modal.className = 'modal-overlay open';

  modal.innerHTML = `
    <div class="modal-card" style="max-width: 420px;">
      <div class="modal-header">
        <h2 class="modal-title">📁 New Folder</h2>
        <button class="icon-btn" id="btn-close-folder-modal">✕</button>
      </div>

      <form id="create-folder-form">
        <div class="form-group">
          <label for="input-folder-name">Folder Name</label>
          <input type="text" id="input-folder-name" placeholder="e.g. Work, Photos, Documents" required />
          <small style="color: var(--text-subtle); font-size: 0.75rem;">
            Location: ${state.currentPath ? state.currentPath : 'Home (Root)'}
          </small>
        </div>

        <div style="margin-top: 24px; display: flex; gap: 12px; justify-content: flex-end;">
          <button type="button" class="btn btn-secondary" id="btn-cancel-folder">Cancel</button>
          <button type="submit" class="btn btn-primary" id="btn-submit-folder">Create Folder</button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  const close = () => modal.remove();
  modal.querySelector('#btn-close-folder-modal').addEventListener('click', close);
  modal.querySelector('#btn-cancel-folder').addEventListener('click', close);

  modal.querySelector('#create-folder-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const folderName = modal.querySelector('#input-folder-name').value.trim();
    if (!folderName) return;

    const submitBtn = modal.querySelector('#btn-submit-folder');
    submitBtn.disabled = true;
    submitBtn.innerText = 'Creating...';

    // In Git / HF, folders exist when a file is inside. We create a hidden placeholder file '.keep'
    const fullFolderPath = state.currentPath ? `${state.currentPath}/${folderName}` : folderName;
    const keepFilePath = `${fullFolderPath}/.keep`;

    try {
      const keepBlob = new Blob(['']);
      await uploadFileToHF(state.accessToken, state.repoName, keepFilePath, keepBlob);
      showToast(`Created folder "${folderName}"`, 'success');
      close();
      state.setLoading(true);
      const files = await fetchFileList(state.accessToken, state.repoName);
      state.setFiles(files);
      state.setPath(fullFolderPath);
    } catch (err) {
      showToast(`Failed to create folder: ${err.message}`, 'error');
      submitBtn.disabled = false;
      submitBtn.innerText = 'Create Folder';
    }
  });
}
