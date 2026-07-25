export function calculateProgress(loaded, total, elapsedMs) {
  const percent = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
  const elapsedSec = elapsedMs / 1000;
  const speedBytesPerSec = elapsedSec > 0 ? Math.round(loaded / elapsedSec) : 0;
  const remainingBytes = total - loaded;
  const etaSeconds = speedBytesPerSec > 0 ? Math.ceil(remainingBytes / speedBytesPerSec) : 0;

  return {
    percent,
    speedBytesPerSec,
    etaSeconds
  };
}

export function parseFolderPath(currentPath) {
  if (!currentPath) {
    return [{ name: 'Home', path: '' }];
  }

  const parts = currentPath.split('/').filter(Boolean);
  const breadcrumbs = [{ name: 'Home', path: '' }];

  let accumulated = '';
  for (const part of parts) {
    accumulated = accumulated ? `${accumulated}/${part}` : part;
    breadcrumbs.push({ name: part, path: accumulated });
  }

  return breadcrumbs;
}

export function getFolderContents(allFiles, currentPath) {
  const folders = new Set();
  const files = [];

  const prefix = currentPath ? `${currentPath}/` : '';

  for (const file of allFiles) {
    if (currentPath && !file.path.startsWith(prefix)) {
      continue;
    }

    const relativePath = currentPath ? file.path.slice(prefix.length) : file.path;
    const parts = relativePath.split('/');

    if (parts.length > 1) {
      folders.add(parts[0]);
    } else if (parts.length === 1 && parts[0]) {
      files.push(file);
    }
  }

  return {
    folders: Array.from(folders).sort(),
    files
  };
}
