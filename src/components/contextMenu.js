import { state } from '../services/state.js';
import { openPreviewModal } from './filePreview.js';
import { deleteFileFromHF, fetchFileList } from '../services/hfStorage.js';
import { showToast } from './toast.js';

export function showContextMenu(x, y, file) {
  hideContextMenu();

  const menu = document.createElement('div');
  menu.id = 'file-context-menu';
  menu.style.position = 'fixed';
  menu.style.left = `${x}px`;
  menu.style.top = `${y}px`;
  menu.style.zIndex = '300';
  menu.style.background = 'rgba(18, 24, 38, 0.95)';
  menu.style.border = '1px solid var(--border-color-glow)';
  menu.style.borderRadius = 'var(--radius-md)';
  menu.style.boxShadow = 'var(--shadow-card)';
  menu.style.padding = '8px';
  menu.style.minWidth = '180px';
  menu.style.backdropFilter = 'blur(12px)';

  const isStarred = state.starredPaths.has(file.path);
  const hfUrl = `https://huggingface.co/datasets/${state.repoName}/blob/main/${file.path}`;

  menu.innerHTML = `
    <div class="menu-item" id="ctx-preview" style="padding: 8px 12px; border-radius: var(--radius-sm); cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 0.85rem; transition: background 0.2s;">
      <span>👁️</span> <span>Preview & Decrypt</span>
    </div>
    <div class="menu-item" id="ctx-star" style="padding: 8px 12px; border-radius: var(--radius-sm); cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 0.85rem; transition: background 0.2s;">
      <span>${isStarred ? '⭐' : '☆'}</span> <span>${isStarred ? 'Remove Star' : 'Add to Starred'}</span>
    </div>
    <div class="menu-item" id="ctx-copy-link" style="padding: 8px 12px; border-radius: var(--radius-sm); cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 0.85rem; transition: background 0.2s;">
      <span>🔗</span> <span>Copy HF File Link</span>
    </div>
    <div style="height: 1px; background: var(--border-color); margin: 4px 0;"></div>
    <div class="menu-item" id="ctx-delete" style="padding: 8px 12px; border-radius: var(--radius-sm); cursor: pointer; display: flex; align-items: center; gap: 8px; font-size: 0.85rem; color: var(--accent-rose); transition: background 0.2s;">
      <span>🗑️</span> <span>Delete File</span>
    </div>
  `;

  document.body.appendChild(menu);

  // Auto-adjust positioning if off-screen
  const rect = menu.getBoundingClientRect();
  if (rect.right > window.innerWidth) menu.style.left = `${window.innerWidth - rect.width - 12}px`;
  if (rect.bottom > window.innerHeight) menu.style.top = `${window.innerHeight - rect.height - 12}px`;

  menu.querySelectorAll('.menu-item').forEach(item => {
    item.addEventListener('mouseenter', () => item.style.background = 'rgba(255,255,255,0.06)');
    item.addEventListener('mouseleave', () => item.style.background = 'transparent');
  });

  menu.querySelector('#ctx-preview').addEventListener('click', () => {
    hideContextMenu();
    openPreviewModal(file);
  });

  menu.querySelector('#ctx-star').addEventListener('click', () => {
    hideContextMenu();
    state.toggleStar(file.path);
    showToast(isStarred ? 'Removed from Starred' : 'Added to Starred', 'info');
  });

  menu.querySelector('#ctx-copy-link').addEventListener('click', async () => {
    hideContextMenu();
    try {
      await navigator.clipboard.writeText(hfUrl);
      showToast('Hugging Face link copied to clipboard!', 'success');
    } catch {
      showToast('Failed to copy link', 'error');
    }
  });

  menu.querySelector('#ctx-delete').addEventListener('click', async () => {
    hideContextMenu();
    if (!confirm(`Delete "${file.name}" permanently?`)) return;
    try {
      await deleteFileFromHF(state.accessToken, state.repoName, file.path);
      showToast(`Deleted ${file.name}`, 'success');
      state.setLoading(true);
      const files = await fetchFileList(state.accessToken, state.repoName);
      state.setFiles(files);
    } catch (err) {
      showToast(`Delete failed: ${err.message}`, 'error');
    }
  });

  setTimeout(() => {
    document.addEventListener('click', hideContextMenu, { once: true });
  }, 10);
}

export function hideContextMenu() {
  const existing = document.getElementById('file-context-menu');
  if (existing) existing.remove();
}
