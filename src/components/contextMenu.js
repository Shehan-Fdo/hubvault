import { state } from '../services/state.js';
import { getCleanFileName } from '../services/format.js';
import { openPreviewModal } from './filePreview.js';
import { deleteFileFromHF, deleteFilesFromHF, moveFileInHF, moveFilesManyHF, fetchFileList } from '../services/hfStorage.js';
import { isTrashPath, toTrashPath, fromTrashPath } from '../services/pathUtils.js';
import { showToast } from './toast.js';
import { triggerDirectDownload } from './fileGrid.js';
import { showConfirmModal } from './confirmModal.js';

export function showContextMenu(x, y, file) {
  if (!file || typeof file !== 'object' || !file.path) return;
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
  const isTrashed = isTrashPath(file.path);

  menu.innerHTML = isTrashed ? `
    <button class="ctx-item" id="ctx-restore">♻️ Restore File</button>
    <div style="height: 1px; background: var(--border-color); margin: 4px 0;"></div>
    <button class="ctx-item danger" id="ctx-delete-perm">🗑️ Delete Permanently</button>
  ` : `
    <button class="ctx-item" id="ctx-preview">🔍 Preview & Decrypt</button>
    <button class="ctx-item" id="ctx-download">⬇️ Download File</button>
    <button class="ctx-item" id="ctx-copy-link">🔗 Copy Direct HF Link</button>
    <button class="ctx-item" id="ctx-star">${isStarred ? '⭐ Unstar Item' : '⭐ Star Item'}</button>
    <div style="height: 1px; background: var(--border-color); margin: 4px 0;"></div>
    <button class="ctx-item danger" id="ctx-move-trash">🗑️ Move to Trash</button>
  `;


  ensureCtxStyle();
  document.body.appendChild(modalAdjustment(menu, x, y));

  if (isTrashed) {
    const btnRestore = menu.querySelector('#ctx-restore');
    if (btnRestore) {
      btnRestore.addEventListener('click', async () => {
        menu.remove();
        state.setLoading(true);
        try {
          const originalPath = fromTrashPath(file.path);
          await moveFileInHF(state.accessToken, state.repoName, file.path, originalPath);
          showToast(`Restored ${cleanName}`, 'success');
          const files = await fetchFileList(state.accessToken, state.repoName);
          state.setFiles(files);
        } catch (err) {
          showToast(`Restore failed: ${err.message}`, 'error');
          state.setLoading(false);
        }
      });
    }

    const btnDeletePerm = menu.querySelector('#ctx-delete-perm');
    if (btnDeletePerm) {
      btnDeletePerm.addEventListener('click', () => {
        menu.remove();
        showConfirmModal({
          title: `Delete ${cleanName} permanently?`,
          message: `This action cannot be undone. "${cleanName}" will be permanently removed.`,
          confirmText: 'Delete Permanently',
          isDanger: true,
          onConfirm: async () => {
            state.setLoading(true);
            try {
              await deleteFileFromHF(state.accessToken, state.repoName, file.path);
              showToast(`Permanently deleted ${cleanName}`, 'success');
              const files = await fetchFileList(state.accessToken, state.repoName);
              state.setFiles(files);
            } catch (err) {
              showToast(`Delete failed: ${err.message}`, 'error');
              state.setLoading(false);
            }
          }
        });
      });
    }
  } else {
    const btnPreview = menu.querySelector('#ctx-preview');
    if (btnPreview) {
      btnPreview.addEventListener('click', () => {
        menu.remove();
        openPreviewModal(file);
      });
    }

    const btnDownload = menu.querySelector('#ctx-download');
    if (btnDownload) {
      btnDownload.addEventListener('click', () => {
        menu.remove();
        triggerDirectDownload(file);
      });
    }

    const btnCopyLink = menu.querySelector('#ctx-copy-link');
    if (btnCopyLink) {
      btnCopyLink.addEventListener('click', () => {
        menu.remove();
        const link = `https://huggingface.co/datasets/${state.repoName}/blob/main/${file.path}`;
        navigator.clipboard.writeText(link);
        showToast('Copied Hugging Face dataset link!', 'success');
      });
    }

    const btnStar = menu.querySelector('#ctx-star');
    if (btnStar) {
      btnStar.addEventListener('click', () => {
        menu.remove();
        state.toggleStar(file.path);
        showToast(isStarred ? `Unstarred ${cleanName}` : `Starred ${cleanName}`, 'success');
      });
    }

    const btnMoveTrash = menu.querySelector('#ctx-move-trash');
    if (btnMoveTrash) {
      btnMoveTrash.addEventListener('click', async () => {
        menu.remove();
        state.setLoading(true);
        try {
          const trashPath = toTrashPath(file.path);
          await moveFileInHF(state.accessToken, state.repoName, file.path, trashPath);
          showToast(`Moved ${cleanName} to Trash`, 'success');
          const files = await fetchFileList(state.accessToken, state.repoName);
          state.setFiles(files);
        } catch (err) {
          showToast(`Move to Trash failed: ${err.message}`, 'error');
          state.setLoading(false);
        }
      });
    }
  }


  const closeMenu = (e) => {
    if (!menu.contains(e.target)) {
      menu.remove();
      document.removeEventListener('click', closeMenu);
    }
  };
  setTimeout(() => document.addEventListener('click', closeMenu), 10);
}

export function showFolderContextMenu(x, y, folderName, folderPath) {
  if (!folderPath) return;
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
  menu.style.minWidth = '180px';
  menu.style.display = 'flex';
  menu.style.flexDirection = 'column';
  menu.style.gap = '2px';

  const isTrashed = isTrashPath(folderPath) || state.currentCategory === 'trash';

  menu.innerHTML = isTrashed ? `
    <button class="ctx-item" id="ctx-open-folder">📂 Open Folder</button>
    <button class="ctx-item" id="ctx-restore-folder">♻️ Restore Folder</button>
    <div style="height: 1px; background: var(--border-color); margin: 4px 0;"></div>
    <button class="ctx-item danger" id="ctx-delete-folder-perm">🗑️ Delete Folder Permanently</button>
  ` : `
    <button class="ctx-item" id="ctx-open-folder">📂 Open Folder</button>
    <div style="height: 1px; background: var(--border-color); margin: 4px 0;"></div>
    <button class="ctx-item danger" id="ctx-move-folder-trash">🗑️ Move Folder to Trash</button>
  `;

  ensureCtxStyle();
  document.body.appendChild(modalAdjustment(menu, x, y));

  const closeMenu = (e) => {
    if (!menu.contains(e.target)) {
      menu.remove();
      document.removeEventListener('click', closeMenu);
    }
  };
  setTimeout(() => document.addEventListener('click', closeMenu), 10);

  const btnOpen = menu.querySelector('#ctx-open-folder');
  if (btnOpen) {
    btnOpen.addEventListener('click', () => {
      menu.remove();
      state.setPath(folderPath);
    });
  }

  const btnMoveTrash = menu.querySelector('#ctx-move-folder-trash');
  if (btnMoveTrash) {
    btnMoveTrash.addEventListener('click', () => {
      menu.remove();
      const folderFiles = state.files.filter(f => f && typeof f.path === 'string' && (f.path === folderPath || f.path.startsWith(folderPath + '/')));
      showConfirmModal({
        title: `Move folder "${folderName}" to Trash?`,
        message: `This will move folder "${folderName}" and all ${folderFiles.length} file(s) inside it to the Recycle Bin.`,
        confirmText: 'Move Folder to Trash',
        isDanger: true,
        onConfirm: async () => {
          state.setLoading(true);
          try {
            const pathPairs = folderFiles.map(file => ({
              oldPath: file.path,
              newPath: toTrashPath(file.path)
            }));
            await moveFilesManyHF(state.accessToken, state.repoName, pathPairs, `Move folder "${folderName}" to Trash`);
            showToast(`Moved folder "${folderName}" to Trash`, 'success');
            const files = await fetchFileList(state.accessToken, state.repoName);
            state.setFiles(files);
          } catch (err) {
            showToast(`Failed moving folder to Trash: ${err.message}`, 'error');
            state.setLoading(false);
          }
        }
      });
    });
  }

  const btnRestore = menu.querySelector('#ctx-restore-folder');
  if (btnRestore) {
    btnRestore.addEventListener('click', async () => {
      menu.remove();
      state.setLoading(true);
      try {
        const folderFiles = state.files.filter(f => f && typeof f.path === 'string' && (f.path === folderPath || f.path.startsWith(folderPath + '/')));
        const pathPairs = folderFiles.map(file => ({
          oldPath: file.path,
          newPath: fromTrashPath(file.path)
        }));
        await moveFilesManyHF(state.accessToken, state.repoName, pathPairs, `Restore folder "${folderName}"`);
        showToast(`Restored folder "${folderName}"`, 'success');
        const files = await fetchFileList(state.accessToken, state.repoName);
        state.setFiles(files);
      } catch (err) {
        showToast(`Failed restoring folder: ${err.message}`, 'error');
        state.setLoading(false);
      }
    });
  }

  const btnDeletePerm = menu.querySelector('#ctx-delete-folder-perm');
  if (btnDeletePerm) {
    btnDeletePerm.addEventListener('click', () => {
      menu.remove();
      const folderFiles = state.files.filter(f => f && typeof f.path === 'string' && (f.path === folderPath || f.path.startsWith(folderPath + '/')));
      showConfirmModal({
        title: `Delete folder "${folderName}" permanently?`,
        message: `This will permanently remove folder "${folderName}" and all ${folderFiles.length} file(s) inside it. This action cannot be undone.`,
        confirmText: 'Delete Permanently',
        isDanger: true,
        onConfirm: async () => {
          state.setLoading(true);
          try {
            const filePaths = folderFiles.map(file => file.path);
            await deleteFilesFromHF(state.accessToken, state.repoName, filePaths, `Permanently delete folder "${folderName}"`);
            showToast(`Permanently deleted folder "${folderName}"`, 'success');
            const files = await fetchFileList(state.accessToken, state.repoName);
            state.setFiles(files);
          } catch (err) {
            showToast(`Failed deleting folder: ${err.message}`, 'error');
            state.setLoading(false);
          }
        }
      });
    });
  }
}

function modalAdjustment(element, x, y) {
  const winWidth = window.innerWidth;
  const winHeight = window.innerHeight;
  if (x + 180 > winWidth) element.style.left = `${winWidth - 190}px`;
  if (y + 200 > winHeight) element.style.top = `${winHeight - 210}px`;
  return element;
}

function ensureCtxStyle() {
  if (document.getElementById('ctx-style')) return;
  const style = document.createElement('style');
  style.id = 'ctx-style';
  style.innerHTML = `
    .ctx-item {
      background: transparent;
      border: none !important;
      outline: none !important;
      padding: 8px 12px;
      text-align: left;
      font-size: 0.85rem;
      border-radius: var(--radius-sm);
      cursor: pointer;
      color: var(--text-main);
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      box-sizing: border-box;
      box-shadow: none !important;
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
  document.head.appendChild(style);
}


