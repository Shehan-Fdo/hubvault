import { state } from '../services/state.js';
import { formatBytes } from '../services/format.js';
import { formatDuration } from '../services/pathUtils.js';

export function renderUploadProgressTray() {
  let tray = document.getElementById('upload-progress-tray');
  
  if (state.transferQueue.length === 0) {
    if (tray) tray.remove();
    return;
  }

  if (!tray) {
    tray = document.createElement('div');
    tray.id = 'upload-progress-tray';
    tray.style.position = 'fixed';
    tray.style.bottom = '24px';
    tray.style.right = '24px';
    tray.style.width = '360px';
    tray.style.zIndex = '150';
    document.body.appendChild(tray);
  }

  const activeTransfers = state.transferQueue.filter(t => t.status === 'in_progress');
  const completedTransfers = state.transferQueue.filter(t => t.status === 'completed');
  const totalTasks = state.transferQueue.length;
  const isAllCompleted = activeTransfers.length === 0;

  const totalLoaded = state.transferQueue.reduce((acc, t) => acc + (t.loaded || 0), 0);
  const totalSize = state.transferQueue.reduce((acc, t) => acc + (t.total || 0), 0);
  const overallPercent = totalSize > 0 ? Math.min(100, Math.round((totalLoaded / totalSize) * 100)) : 0;

  const activeUploads = activeTransfers.filter(t => t.type === 'upload');
  const activeDownloads = activeTransfers.filter(t => t.type === 'download');

  let titleText = '✓ Transfers finished';
  if (activeUploads.length > 0 && activeDownloads.length > 0) {
    titleText = '⚡ Uploading & Downloading...';
  } else if (activeUploads.length > 0) {
    titleText = '⚡ Uploading files...';
  } else if (activeDownloads.length > 0) {
    titleText = '⬇️ Downloading files...';
  }

  const totalSpeed = activeTransfers.reduce((acc, t) => acc + (t.speed || 0), 0);
  const maxEta = activeTransfers.length > 0 ? Math.max(...activeTransfers.map(t => t.eta || 0)) : 0;

  tray.innerHTML = `
    <div style="background: #FFFFFF; border: 1px solid var(--border-color); border-radius: var(--radius-md); box-shadow: var(--shadow-popover); overflow: hidden; transition: all 0.3s ease;">
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; background: #F8FAFC; border-bottom: 1px solid var(--border-color); cursor: pointer;" id="tray-header">
        <div style="display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 0.9rem; color: var(--text-main);">
          <span>${titleText}</span>
          <span style="font-size: 0.75rem; color: var(--text-subtle);">(${completedTransfers.length}/${totalTasks})</span>
        </div>
        <div style="display: flex; align-items: center; gap: 6px;">
          ${activeTransfers.length > 0 ? `
            <button class="btn btn-secondary" id="btn-cancel-all-tasks" style="padding: 2px 8px; font-size: 0.72rem; color: #DC2626; border-color: #FECACA;" title="Cancel all active transfers">Cancel All</button>
          ` : ''}
          <button class="icon-btn" id="btn-minimize-tray" style="width: 24px; height: 24px; font-size: 0.8rem;">
            ${state.isUploadTrayMinimized ? '▲' : '▼'}
          </button>
          <button class="icon-btn" id="btn-clear-tray" style="width: 24px; height: 24px; font-size: 0.8rem;" title="Close & clear finished">✕</button>
        </div>
      </div>

      ${!state.isUploadTrayMinimized ? `
        <div style="padding: 12px 16px; max-height: 240px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px;">
          <div style="display: flex; justify-content: space-between; font-size: 0.8rem; color: var(--text-muted); margin-bottom: 2px;">
            <span>Overall Batch Progress</span>
            <span>${overallPercent}% (${formatBytes(totalLoaded)} / ${formatBytes(totalSize)})</span>
          </div>

          ${activeTransfers.length > 0 ? `
            <div style="display: flex; justify-content: space-between; font-size: 0.72rem; color: var(--text-subtle); margin-bottom: 2px;">
              <span>⚡ Speed: <strong>${formatBytes(totalSpeed)}/s</strong></span>
              <span>⏱️ ETA: <strong>${formatDuration(maxEta)}</strong></span>
            </div>
          ` : ''}

          <div style="width: 100%; height: 6px; background: #E2E8F0; border-radius: var(--radius-full); overflow: hidden; margin-bottom: 8px;">
            <div style="height: 100%; width: ${overallPercent}%; background: ${isAllCompleted ? '#16A34A' : 'var(--accent-primary)'}; transition: width 0.2s ease;"></div>
          </div>

          ${state.transferQueue.map(task => {
            const isDone = task.status === 'completed';
            const isCancelled = task.status === 'cancelled';
            const isError = task.status === 'error';
            const isDecrypting = !isDone && !isCancelled && task.type === 'download' && task.percent >= 100;
            const isCommitting = !isDone && !isCancelled && task.type === 'upload' && task.percent >= 100;
            
            let labelText = `${task.percent}%`;
            if (isDone) labelText = 'Done ✓';
            else if (isCancelled) labelText = 'Cancelled 🛑';
            else if (isError) labelText = 'Failed ⚠️';
            else if (isDecrypting) labelText = 'Decrypting...';
            else if (isCommitting) labelText = 'Committing...';

            let labelColor = 'var(--accent-primary)';
            if (isDone) labelColor = '#16A34A';
            else if (isCancelled) labelColor = '#64748B';
            else if (isError) labelColor = '#DC2626';
            else if (isDecrypting || isCommitting) labelColor = '#2563EB';

            const typeIcon = task.type === 'download' ? '⬇️' : '📤';

            return `
              <div style="font-size: 0.8rem; background: #F8FAFC; padding: 8px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border-color);">
                <div style="display: flex; justify-content: space-between; align-items: center; font-weight: 500; margin-bottom: 4px;">
                  <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 180px;" title="${task.name}">
                    ${typeIcon} ${task.name}
                  </span>
                  <div style="display: flex; align-items: center; gap: 4px;">
                    <span style="color: ${labelColor}; font-weight: 600;">
                      ${labelText}
                    </span>
                    ${task.status === 'in_progress' ? `
                      <button class="icon-btn btn-cancel-task" data-id="${task.id}" title="Cancel this transfer" style="width: 20px; height: 20px; font-size: 0.75rem; color: #DC2626; padding: 0;">🚫</button>
                    ` : ''}
                  </div>
                </div>

                <div style="width: 100%; height: 4px; background: #E2E8F0; border-radius: var(--radius-full); overflow: hidden;">
                  <div style="height: 100%; width: ${isCancelled ? 0 : task.percent}%; background: ${labelColor}; transition: width 0.2s ease;"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}
    </div>
  `;

  tray.querySelector('#tray-header').addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    state.toggleUploadTrayMinimized();
  });

  tray.querySelector('#btn-minimize-tray').addEventListener('click', () => {
    state.toggleUploadTrayMinimized();
  });

  tray.querySelector('#btn-clear-tray').addEventListener('click', () => {
    state.clearCompletedTransfers();
  });

  tray.querySelector('#btn-cancel-all-tasks')?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.cancelAllTransfers();
  });

  tray.querySelectorAll('.btn-cancel-task').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = e.currentTarget.dataset.id;
      state.cancelTransferTask(id);
    });
  });
}
