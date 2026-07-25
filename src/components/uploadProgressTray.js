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

  tray.innerHTML = `
    <div style="background: #FFFFFF; border: 1px solid var(--border-color); border-radius: var(--radius-md); box-shadow: var(--shadow-popover); overflow: hidden; transition: all 0.3s ease;">
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; background: #F8FAFC; border-bottom: 1px solid var(--border-color); cursor: pointer;" id="tray-header">
        <div style="display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 0.9rem; color: var(--text-main);">
          <span>${titleText}</span>
          <span style="font-size: 0.75rem; color: var(--text-subtle);">(${completedTransfers.length}/${totalTasks})</span>
        </div>
        <div style="display: flex; gap: 6px;">
          <button class="icon-btn" id="btn-minimize-tray" style="width: 24px; height: 24px; font-size: 0.8rem;">
            ${state.isUploadTrayMinimized ? '▲' : '▼'}
          </button>
          <button class="icon-btn" id="btn-clear-tray" style="width: 24px; height: 24px; font-size: 0.8rem;">✕</button>
        </div>
      </div>

      ${!state.isUploadTrayMinimized ? `
        <div style="padding: 12px 16px; max-height: 240px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px;">
          <div style="display: flex; justify-content: space-between; font-size: 0.8rem; color: var(--text-muted); margin-bottom: 2px;">
            <span>Overall Batch Progress</span>
            <span>${overallPercent}% (${formatBytes(totalLoaded)} / ${formatBytes(totalSize)})</span>
          </div>

          <div style="width: 100%; height: 6px; background: #E2E8F0; border-radius: var(--radius-full); overflow: hidden; margin-bottom: 8px;">
            <div style="height: 100%; width: ${overallPercent}%; background: ${isAllCompleted ? '#16A34A' : 'var(--accent-primary)'}; transition: width 0.2s ease;"></div>
          </div>

          ${state.transferQueue.map(task => {
            const isDone = task.status === 'completed';
            const isDecrypting = !isDone && task.type === 'download' && task.percent >= 100;
            const isCommitting = !isDone && task.type === 'upload' && task.percent >= 100;
            
            let labelText = `${task.percent}%`;
            if (isDone) labelText = 'Done ✓';
            else if (isDecrypting) labelText = 'Decrypting...';
            else if (isCommitting) labelText = 'Committing...';

            const labelColor = isDone ? '#16A34A' : ((isDecrypting || isCommitting) ? '#2563EB' : 'var(--accent-primary)');
            const typeIcon = task.type === 'download' ? '⬇️' : '📤';

            return `
              <div style="font-size: 0.8rem; background: #F8FAFC; padding: 8px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border-color);">
                <div style="display: flex; justify-content: space-between; font-weight: 500; margin-bottom: 4px;">
                  <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 200px;">
                    ${typeIcon} ${task.name}
                  </span>
                  <span style="color: ${labelColor}; font-weight: 600;">
                    ${labelText}
                  </span>
                </div>

                <div style="width: 100%; height: 4px; background: #E2E8F0; border-radius: var(--radius-full); overflow: hidden;">
                  <div style="height: 100%; width: ${task.percent}%; background: ${labelColor}; transition: width 0.2s ease;"></div>
                </div>

                ${task.status === 'in_progress' && !isDecrypting && !isCommitting ? `
                  <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: var(--text-subtle); margin-top: 4px;">
                    <span>${formatBytes(task.speed || 0)}/s</span>
                    <span>ETA: ${formatDuration(task.eta || 0)}</span>
                  </div>
                ` : ''}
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
}
