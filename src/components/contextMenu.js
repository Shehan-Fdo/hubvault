import { state } from '../services/state.js';
import { getCleanFileName } from '../services/format.js';
import { openPreviewModal } from './filePreview.js';
import { deleteFileFromHF, fetchFileList } from '../services/hfStorage.js';
import { showToast } from './toast.js';
import { triggerDirectDownload } from './fileGrid.js';
import { showConfirmModal } from './confirmModal.js';

export function showContextMenu(x, y, file) {
  let menu = document.getElementById('context-menu');
  if (menu) menu.remove();

  menu = document.createElement('div');
  menu.id = 'context-menu';
  menu.style.position = 'fixed';
  menu.style.left = `${x}px`;
  menu.style.top = `${y}px`;
  menu.style.zIndex = '300';
  menu.style.background = '#FFFFFF';
  menu.style.border = '1px solid var(--border-color)';
  menu.style.borderRadius = 'var(--radius-md)';
  menu.style.boxShadow = 'var(--shadow-popover)';
  menu.style.padding = '6px';
  menu.style.minWidth = '170px';
  menu.style.display = 'flex';
  menu.style.flexDirection = 'column';
  menu.style.gap = '2px';

  const cleanName = getCleanFileName(file.name);
  const isStarred = state.starredPaths.has(file.path);

  menu.innerHTML = `
    <button class="ctx-item" id="ctx-preview">🔍 Preview & Decrypt</button>
    <button class="ctx-item" id="ctx-download">⬇️ Download File</button>
    <button class="ctx-item" id="ctx-copy-link">🔗 Copy Direct HF Link</button>
    <button class="ctx-item" id="ctx-star">${isStarred ? '⭐ Unstar Item' : '⭐ Star Item'}</button>
    <div style="height: 1px; background: var(--border-color); margin: 4px 0;"></div>
    <button class="ctx-item danger" id="ctx-delete">🗑️ Delete File</button>
  `;

  const style = document.createElement('style');
  style.id = 'ctx-style';
  style.innerHTML = `
    .ctx-item {
      background: transparent;
      border: none;
      padding: 8px 12px;
      text-align: left;
      font-size: 0.85rem;
      border-radius: var(--radius-sm);
      cursor: pointer;
      color: var(--text-main);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .ctx-item:hover {
      background: #F1F5F9;
    }
    .ctx-item.danger {
      color: #DC2626;
    }
    .ctx-item.danger:hover {
      background: #FEF2F2;
    }
  `;
  if (!document.getElementById('ctx-style')) {
    document.head.appendChild(style);
  }

  document.body.appendChild(modalAdjustment(menu, x, y));

  menu.querySelector('#ctx-preview').addEventListener('click', () => {
    menu.remove();
    openPreviewModal(file);
  });

  menu.querySelector('#ctx-download').addEventListener('click', () => {
    menu.remove();
    triggerDirectDownload(file);
  });

  menu.querySelector('#ctx-copy-link').addEventListener('click', () => {
    menu.remove();
    const link = `https://huggingface.co/datasets/${state.repoName}/blob/main/${file.path}`;
    navigator.clipboard.writeText(link);
    showToast('Copied Hugging Face dataset link!', 'success');
  });

  menu.querySelector('#ctx-star').addEventListener('click', () => {
    menu.remove();
    state.toggleStar(file.path);
    showToast(isStarred ? `Unstarred ${cleanName}` : `Starred ${cleanName}`, 'success');
  });

  menu.querySelector('#ctx-delete').addEventListener('click', () => {
    menu.remove();
    showConfirmModal({
      title: `Delete ${cleanName}?`,
      message: `Permanently remove "${cleanName}" from your Hugging Face storage repository?`,
      confirmText: 'Delete File',
      isDanger: true,
      onConfirm: async () => {
        state.setLoading(true);
        try {
          await deleteFileFromHF(state.accessToken, state.repoName, file.path);
          showToast(`Deleted ${cleanName}`, 'success');
          const files = await fetchFileList(state.accessToken, state.repoName);
          state.setFiles(files);
        } catch (err) {
          showToast(`Delete failed: ${err.message}`, 'error');
          state.setLoading(false);
        }
      }
    });
  });

  const closeMenu = (e) => {
    if (!menu.contains(e.target)) {
      menu.remove();
      document.removeEventListener('click', closeMenu);
    }
  };
  setTimeout(() => document.addEventListener('click', closeMenu), 10);
}

function modalAdjustment(element, x, y) {
  const winWidth = window.innerWidth;
  const winHeight = window.innerHeight;
  if (x + 180 > winWidth) element.style.left = `${winWidth - 190}px`;
  if (y + 200 > winHeight) element.style.top = `${winHeight - 210}px`;
  return element;
}
