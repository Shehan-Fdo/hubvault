import { state } from './services/state.js';
import { fetchFileList } from './services/hfStorage.js';
import { renderNavbar } from './components/navbar.js';
import { renderSidebar } from './components/sidebar.js';
import { renderFileGrid } from './components/fileGrid.js';
import { renderUploadProgressTray } from './components/uploadProgressTray.js';
import { initGlobalDragAndDrop } from './components/uploadModal.js';
import { openAuthModal } from './components/authModal.js';
import { showToast } from './components/toast.js';

function initApp() {
  const sidebarContainer = document.getElementById('sidebar-container');
  const navbarContainer = document.getElementById('navbar-container');
  const mainContent = document.getElementById('main-content');

  const renderAll = () => {
    renderSidebar(sidebarContainer);
    renderNavbar(navbarContainer);
    renderFileGrid(mainContent);
    renderUploadProgressTray();
  };

  // Subscribe state changes to re-render UI
  state.subscribe(() => {
    renderAll();
  });

  // Global viewport drag-and-drop overlay
  initGlobalDragAndDrop();

  // Initial render
  renderAll();

  // Load files if credentials present
  if (state.accessToken && state.repoName) {
    state.setLoading(true);
    fetchFileList(state.accessToken, state.repoName)
      .then(files => {
        state.setFiles(files);
      })
      .catch(err => {
        showToast(`Failed loading vault files: ${err.message}`, 'error');
        state.setLoading(false);
      });
  } else {
    openAuthModal();
  }
}

document.addEventListener('DOMContentLoaded', initApp);
