import { getFileCategory } from './format.js';
import { isTrashPath } from './pathUtils.js';


class AppState {
  constructor() {
    this.accessToken = localStorage.getItem('hf_access_token') || import.meta.env.VITE_HF_ACCESS_TOKEN || '';
    
    this.vaultMode = localStorage.getItem('vault_mode') || 'private'; // 'private' | 'public'
    this.privateRepoName = localStorage.getItem('hf_private_repo_name') || import.meta.env.VITE_HF_REPO_NAME || 'ShehanKavindu/CloudStorage';
    this.publicRepoName = localStorage.getItem('hf_public_repo_name') || 'ShehanKavindu/PublicStorage';

    this.passphrase = sessionStorage.getItem('vault_passphrase') || '';
    this.isVaultUnlocked = !!this.passphrase;

    
    this.files = [];
    this.privateFiles = [];
    this.publicFiles = [];
    this.privateQuotaBytes = 99 * 1024 * 1024 * 1024; // 99 GB
    this.publicQuotaBytes = 8 * 1024 * 1024 * 1024 * 1024; // 8 TB

    this.loading = false;
    this.error = null;

    this.currentCategory = 'all';
    this.currentPath = '';
    this.searchQuery = '';
    this.viewMode = localStorage.getItem('view_mode') || 'grid';
    this.selectedFile = null;

    let savedStarred = [];
    try {
      // FIX #5: Wrap JSON.parse in try-catch to protect against corrupt localStorage data
      savedStarred = JSON.parse(localStorage.getItem('starred_files') || '[]');
    } catch {
      savedStarred = [];
    }
    this.starredPaths = new Set(Array.isArray(savedStarred) ? savedStarred : []);

    this.selectedFilePaths = new Set();

    this.transferQueue = [];
    this.isUploadTrayMinimized = false;

    this.listeners = [];
  }

  get repoName() {
    return this.vaultMode === 'public' ? this.publicRepoName : this.privateRepoName;
  }

  get activeQuotaBytes() {
    return this.vaultMode === 'private' ? this.privateQuotaBytes : this.publicQuotaBytes;
  }

  get activeQuotaLabel() {
    return this.vaultMode === 'private' ? '99 GB' : '8 TB';
  }

  get privateUsedBytes() {
    const list = this.vaultMode === 'private' ? this.files : (this.privateFiles || []);
    return list.reduce((sum, f) => sum + (f && f.size ? f.size : 0), 0);
  }

  get publicUsedBytes() {
    const list = this.vaultMode === 'public' ? this.files : (this.publicFiles || []);
    return list.reduce((sum, f) => sum + (f && f.size ? f.size : 0), 0);
  }

  get totalUsedBytes() {
    return this.privateUsedBytes + this.publicUsedBytes;
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify() {
    this.listeners.forEach(listener => listener(this));
  }

  setCredentials(token, privateRepo, publicRepo) {
    this.accessToken = token;
    this.privateRepoName = privateRepo || this.privateRepoName;
    this.publicRepoName = publicRepo || this.publicRepoName;
    localStorage.setItem('hf_access_token', token);
    localStorage.setItem('hf_private_repo_name', this.privateRepoName);
    localStorage.setItem('hf_public_repo_name', this.publicRepoName);
    this.notify();
  }

  setVaultMode(mode) {
    this.vaultMode = mode;
    localStorage.setItem('vault_mode', mode);
    this.currentPath = '';
    this.selectedFilePaths.clear();
    if (mode === 'private' && this.privateFiles.length > 0) {
      this.files = this.privateFiles;
    } else if (mode === 'public' && this.publicFiles.length > 0) {
      this.files = this.publicFiles;
    }
    this.notify();
  }

  setPassphrase(passphrase) {
    this.passphrase = passphrase;
    if (passphrase) {
      this.isVaultUnlocked = true;
      sessionStorage.setItem('vault_passphrase', passphrase);
    } else {
      this.isVaultUnlocked = false;
      sessionStorage.removeItem('vault_passphrase');
    }
    this.notify();
  }

  setFiles(files) {
    this.files = Array.isArray(files) ? files : [];
    if (this.vaultMode === 'private') {
      this.privateFiles = this.files;
    } else {
      this.publicFiles = this.files;
    }
    this.loading = false;
    this.selectedFilePaths.clear();
    this.notify();
  }

  setPrivateFiles(files) {
    this.privateFiles = Array.isArray(files) ? files : [];
    if (this.vaultMode === 'private') {
      this.files = this.privateFiles;
    }
    this.notify();
  }

  setPublicFiles(files) {
    this.publicFiles = Array.isArray(files) ? files : [];
    if (this.vaultMode === 'public') {
      this.files = this.publicFiles;
    }
    this.notify();
  }

  setCategory(category) {
    this.currentCategory = category;
    this.selectedFilePaths.clear();
    this.notify();
  }

  setPath(path) {
    this.currentPath = path;
    this.selectedFilePaths.clear();
    this.notify();
  }

  setSearchQuery(query) {
    this.searchQuery = query;
    this.notify();
  }

  setViewMode(mode) {
    this.viewMode = mode;
    localStorage.setItem('view_mode', mode);
    this.notify();
  }

  toggleStar(filePath) {
    if (this.starredPaths.has(filePath)) {
      this.starredPaths.delete(filePath);
    } else {
      this.starredPaths.add(filePath);
    }
    localStorage.setItem('starred_files', JSON.stringify(Array.from(this.starredPaths)));
    this.notify();
  }

  toggleFileSelection(filePath) {
    if (this.selectedFilePaths.has(filePath)) {
      this.selectedFilePaths.delete(filePath);
    } else {
      this.selectedFilePaths.add(filePath);
    }
    this.notify();
  }

  clearSelection() {
    this.selectedFilePaths.clear();
    this.notify();
  }

  selectAllCurrent(filePaths) {
    filePaths.forEach(p => this.selectedFilePaths.add(p));
    this.notify();
  }

  addTransferTask(task) {
    this.transferQueue.push(task);
    this.notify();
  }

  updateTransferTask(id, updates) {
    const task = this.transferQueue.find(t => t.id === id);
    if (task) {
      Object.assign(task, updates);
      this.notify();
    }
  }

  cancelTransferTask(id) {
    const task = this.transferQueue.find(t => t.id === id);
    if (task && task.status === 'in_progress') {
      if (task.abortController) {
        try { task.abortController.abort(); } catch {}
      }
      task.status = 'cancelled';
      this.notify();
    }
  }

  cancelAllTransfers() {
    this.transferQueue.forEach(task => {
      if (task.status === 'in_progress') {
        if (task.abortController) {
          try { task.abortController.abort(); } catch {}
        }
        task.status = 'cancelled';
      }
    });
    this.notify();
  }

  toggleUploadTrayMinimized() {
    this.isUploadTrayMinimized = !this.isUploadTrayMinimized;
    this.notify();
  }

  clearCompletedTransfers() {
    this.transferQueue = this.transferQueue.filter(t => t.status === 'in_progress');
    this.notify();
  }

  setLoading(isLoading) {
    this.loading = isLoading;
    this.notify();
  }

  getFilteredFiles() {
    if (!Array.isArray(this.files)) return [];

    const isTrashView = this.currentCategory === 'trash';

    return this.files.filter(file => {
      if (!file || typeof file.path !== 'string') return false;

      const isTrash = isTrashPath(file.path);
      if (isTrashView !== isTrash) return false;

      const fileName = file.name || file.path.split('/').pop() || '';
      
      const query = (this.searchQuery || '').toLowerCase();
      const matchesSearch = fileName.toLowerCase().includes(query) || file.path.toLowerCase().includes(query);
      if (!matchesSearch) return false;

      if (isTrashView) return true;

      if (this.currentCategory === 'starred') {
        return this.starredPaths.has(file.path);
      }

      if (this.currentCategory === 'all') return true;

      const category = getFileCategory(fileName);
      return category === this.currentCategory;
    });
  }
}


export const state = new AppState();
