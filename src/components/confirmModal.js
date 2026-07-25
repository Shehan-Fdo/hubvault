export function showConfirmModal({
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmText = 'Delete',
  cancelText = 'Cancel',
  isDanger = true,
  onConfirm
}) {
  const existing = document.getElementById('confirm-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'confirm-modal';
  modal.className = 'modal-overlay open';

  modal.innerHTML = `
    <div class="modal-card" style="max-width: 420px; width: 90%;">
      <div class="modal-header">
        <h3 class="modal-title" style="font-size: 1.15rem;">${title}</h3>
        <button class="icon-btn" id="btn-close-confirm">✕</button>
      </div>
      <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 24px; line-height: 1.5;">${message}</p>
      <div style="display: flex; gap: 10px; justify-content: flex-end;">
        <button class="btn btn-secondary" id="btn-cancel-confirm" style="font-size: 0.85rem;">${cancelText}</button>
        <button class="btn ${isDanger ? 'btn-danger' : 'btn-primary'}" id="btn-ok-confirm" style="font-size: 0.85rem;">${confirmText}</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const close = () => modal.remove();
  modal.querySelector('#btn-close-confirm').addEventListener('click', close);
  modal.querySelector('#btn-cancel-confirm').addEventListener('click', close);

  modal.querySelector('#btn-ok-confirm').addEventListener('click', () => {
    close();
    if (onConfirm) onConfirm();
  });
}
