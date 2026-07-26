import { state } from './services/state.js';
import { renderSidebar } from './components/sidebar.js';
import { renderNavbar } from './components/navbar.js';
import { renderFileGrid } from './components/fileGrid.js';
import { renderUploadProgressTray } from './components/uploadProgressTray.js';
import { initGlobalDragAndDrop } from './components/uploadModal.js';
import { verifyTokenAndRepo, fetchFileList } from './services/hfStorage.js';

function initApp() {
  window.state = state;
  const sidebarContainer = document.getElementById('sidebar-container');
  const navbarContainer = document.getElementById('navbar-container');
  const mainContentContainer = document.getElementById('main-content') || document.getElementById('file-grid-container');

  const updateUI = () => {
    if (sidebarContainer) renderSidebar(sidebarContainer);
    if (navbarContainer) renderNavbar(navbarContainer);
    if (mainContentContainer) renderFileGrid(mainContentContainer);
    renderUploadProgressTray();
  };

  state.subscribe(updateUI);
  updateUI();

  initGlobalDragAndDrop();

  if (state.accessToken && state.repoName) {
    state.setLoading(true);
    verifyTokenAndRepo(state.accessToken, state.repoName, state.vaultMode === 'private')
      .then(() => fetchFileList(state.accessToken, state.repoName))
      .then(files => {
        state.setFiles(files);
        // Background sync second vault repo if available
        const otherRepo = state.vaultMode === 'private' ? state.publicRepoName : state.privateRepoName;
        if (otherRepo) {
          fetchFileList(state.accessToken, otherRepo)
            .then(otherFiles => {
              if (state.vaultMode === 'private') {
                state.setPublicFiles(otherFiles);
              } else {
                state.setPrivateFiles(otherFiles);
              }
            })
            .catch(() => {});
        }
      })
      .catch(err => {
        console.error('Initial bucket connection error:', err);
        state.setLoading(false);
      });
  }
}

document.addEventListener('DOMContentLoaded', initApp);
