class AppState {
  constructor() {
    this.accessToken = localStorage.getItem('hf_access_token') || import.meta.env.VITE_HF_ACCESS_TOKEN || '';
    this.repoName = localStorage.getItem('hf_repo_name') || import.meta.env.VITE_HF_REPO_NAME || '';
    
    const envPassphrase = import.meta.env.VITE_VAULT_PASSPHRASE || '';
    this.passphrase = sessionStorage.getItem('vault_passphrase') || envPassphrase;
    this.isVaultUnlocked = !!this.passphrase;
    if (envPassphrase && !sessionStorage.getItem('vault_passphrase')) {
      sessionStorage.setItem('vault_passphrase', envPassphrase);
    }
    
    this.files = [];
    this.loading = false;
    this.error = null;

    this.currentCategory = 'all'; // 'all' | 'image' | 'document' | 'media' | 'code' | 'starred' | 'other'
    this.currentPath = ''; // folder path
    this.searchQuery = '';
    this.viewMode = localStorage.getItem('view_mode') || 'grid';
    this.selectedFile = null;

    // Starred files
    const savedStarred = JSON.parse(localStorage.getItem('starred_files') || '[]');
    this.starredPaths = new Set(savedStarred);

    // Multi-selection for bulk operations
    this.selectedFilePaths = new Set();

    // Real-time Upload Progress Queue
    this.uploadQueue = [];
    this.isUploadTrayMinimized = false;

    this.listeners = [];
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

  setCredentials(token, repo) {
    this.accessToken = token;
    this.repoName = repo;
    localStorage.setItem('hf_access_token', token);
    localStorage.setItem('hf_repo_name', repo);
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
    this.files = files;
    this.loading = false;
    this.selectedFilePaths.clear();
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

  // Upload Progress Management
  addUploadTask(task) {
    this.uploadQueue.push(task);
    this.notify();
  }

  updateUploadTask(id, updates) {
    const task = this.uploadQueue.find(t => t.id === id);
    if (task) {
      Object.assign(task, updates);
      this.notify();
    }
  }

  toggleUploadTrayMinimized() {
    this.isUploadTrayMinimized = !this.isUploadTrayMinimized;
    this.notify();
  }

  clearCompletedUploads() {
    this.uploadQueue = this.uploadQueue.filter(t => t.status === 'uploading');
    this.notify();
  }

  setLoading(isLoading) {
    this.loading = isLoading;
    this.notify();
  }

  getFilteredFiles() {
    return this.files.filter(file => {
      const matchesSearch = file.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                            file.path.toLowerCase().includes(this.searchQuery.toLowerCase());
      if (!matchesSearch) return false;

      if (this.currentCategory === 'starred') {
        return this.starredPaths.has(file.path);
      }

      if (this.currentCategory === 'all') return true;

      const name = file.name.endsWith('.enc') ? file.name.slice(0, -4) : file.name;
      const ext = name.split('.').pop().toLowerCase();
      
      if (this.currentCategory === 'image') return ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp', 'ico'].includes(ext);
      if (this.currentCategory === 'document') return ['pdf', 'doc', 'docx', 'txt', 'md', 'csv', 'xlsx', 'pptx', 'json', 'log'].includes(ext);
      if (this.currentCategory === 'media') return ['mp3', 'wav', 'ogg', 'flac', 'mp4', 'webm', 'mkv', 'mov', 'avi'].includes(ext);
      if (this.currentCategory === 'code') return ['js', 'ts', 'jsx', 'tsx', 'html', 'css', 'py', 'java', 'cpp', 'c', 'go', 'rs', 'php', 'rb', 'sh', 'sql', 'yaml', 'yml'].includes(ext);

      return this.currentCategory === 'other';
    });
  }
}

export const state = new AppState();
