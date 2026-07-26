export function calculateProgress(loadedBytes, totalBytes, elapsedTimeMs) {
  // FIX #2: Prevent negative ETA and NaN/Infinity when loadedBytes >= totalBytes or invalid inputs
  if (!totalBytes || totalBytes <= 0 || loadedBytes < 0) {
    return {
      percent: 0,
      speedBytesPerSec: 0,
      etaSeconds: 0
    };
  }

  const percent = Math.min(100, Math.max(0, Math.round((loadedBytes / totalBytes) * 100)));
  const elapsedSec = Math.max(0.1, elapsedTimeMs / 1000);
  const speedBytesPerSec = loadedBytes / elapsedSec;

  const remainingBytes = Math.max(0, totalBytes - loadedBytes);
  const etaSeconds = speedBytesPerSec > 0 ? Math.ceil(remainingBytes / speedBytesPerSec) : 0;

  return {
    percent,
    speedBytesPerSec,
    etaSeconds
  };
}

export function formatDuration(seconds) {
  if (!seconds || seconds <= 0 || !isFinite(seconds)) return '0s';
  const s = Math.round(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const remS = s % 60;
  if (m < 60) {
    return remS > 0 ? `${m}m ${remS}s` : `${m}m`;
  }
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return remM > 0 ? `${h}h ${remM}m` : `${h}h`;
}

export function parseFolderPath(currentPath) {
  if (!currentPath) {
    return [{ name: 'Home', path: '' }];
  }

  const segments = currentPath.split('/').filter(Boolean);
  const breadcrumbs = [{ name: 'Home', path: '' }];

  let accumulatedPath = '';
  for (const seg of segments) {
    accumulatedPath = accumulatedPath ? `${accumulatedPath}/${seg}` : seg;
    breadcrumbs.push({
      name: seg,
      path: accumulatedPath
    });
  }

  return breadcrumbs;
}

export function getFolderContents(files, currentPath = '') {
  // FIX #3: Guard against null, undefined, or non-array files and invalid file objects missing path
  const foldersSet = new Set();
  const directFiles = [];
  const safeFiles = Array.isArray(files) ? files : [];

  const prefix = currentPath ? `${currentPath}/` : '';

  safeFiles.forEach(file => {
    if (!file || typeof file.path !== 'string') return;
    if (prefix) {
      if (file.path.startsWith(prefix)) {
        const relative = file.path.slice(prefix.length);
        const parts = relative.split('/');
        if (parts.length > 1) {
          foldersSet.add(parts[0]);
        } else {
          directFiles.push(file);
        }
      }
    } else {
      const parts = file.path.split('/');
      if (parts.length > 1) {
        foldersSet.add(parts[0]);
      } else {
        directFiles.push(file);
      }
    }
  });

  return {
    folders: Array.from(foldersSet).sort(),
    files: directFiles
  };
}

export function isTrashPath(path) {
  if (!path || typeof path !== 'string') return false;
  return path.startsWith('.trash/');
}

export function toTrashPath(path) {
  if (!path || typeof path !== 'string') return '';
  if (isTrashPath(path)) return path;
  return `.trash/${path}`;
}

export function fromTrashPath(trashPath) {
  if (!trashPath || typeof trashPath !== 'string') return '';
  if (!isTrashPath(trashPath)) return trashPath;
  return trashPath.slice(7); // remove '.trash/'
}

export function filterTrashFiles(files, isTrashMode = false) {
  const safeFiles = Array.isArray(files) ? files : [];
  return safeFiles.filter(file => {
    if (!file || typeof file.path !== 'string') return false;
    const isTrash = isTrashPath(file.path);
    return isTrashMode ? isTrash : !isTrash;
  });
}

