import { listFiles, downloadFile, uploadFiles, uploadFilesWithProgress, deleteFile, deleteFiles, commit, createRepo } from '@huggingface/hub';

export async function verifyTokenAndRepo(accessToken, repoName, isPrivate = true) {
  if (!accessToken || !repoName) {
    throw new Error('Access Token and Repository Name are required.');
  }

  const repo = { type: 'dataset', name: repoName };
  const credentials = { accessToken };

  try {
    const files = [];
    for await (const file of listFiles({ repo, credentials, accessToken, limit: 1 })) {
      files.push(file);
    }
    return { success: true, created: false };
  } catch (err) {
    try {
      await createRepo({
        repo,
        credentials,
        accessToken,
        private: isPrivate
      });
      return { success: true, created: true };
    } catch (createErr) {
      const createMsg = createErr.message || '';
      if (createMsg.includes('already exists') || createMsg.includes('409')) {
        return { success: true, created: false };
      }
      if (createMsg.includes('401') || createMsg.includes('Invalid token') || createMsg.includes('Unauthorized') || createMsg.includes('username or password')) {
        throw new Error('Invalid Hugging Face Access Token or insufficient permissions. Ensure your token has write access.');
      }
      throw new Error(`Hugging Face connection failed: ${createMsg || err.message}`);
    }
  }
}

export async function fetchFileList(accessToken, repoName) {
  const repo = { type: 'dataset', name: repoName };
  const credentials = { accessToken };
  const fileList = [];

  try {
    for await (const entry of listFiles({ repo, credentials, accessToken, recursive: true })) {
      if (entry.type === 'file' && !entry.path.startsWith('.git')) {
        fileList.push({
          path: entry.path,
          name: entry.path.split('/').pop(),
          size: entry.size || 0,
          oid: entry.oid || '',
          lfs: !!entry.lfs
        });
      }
    }
  } catch (err) {
    // FIX #6: Log fetch error instead of swallowing completely
    console.error('Failed to fetch file list from HF:', err);
    return [];
  }

  return fileList;
}

export async function uploadFileToHF(accessToken, repoName, filePath, contentBlob) {
  const repo = { type: 'dataset', name: repoName };
  const credentials = { accessToken };

  await uploadFiles({
    repo,
    credentials,
    accessToken,
    files: [{ path: filePath, content: contentBlob }],
    commitTitle: `Upload ${filePath} via Personal Storage`
  });
}

export async function uploadFileWithProgressHF(accessToken, repoName, filePath, contentBlob, onProgress, abortSignal) {
  const repo = { type: 'dataset', name: repoName };
  const credentials = { accessToken };

  if (abortSignal && abortSignal.aborted) {
    const err = new Error('Upload cancelled');
    err.name = 'AbortError';
    throw err;
  }

  try {
    for await (const event of uploadFilesWithProgress({
      repo,
      credentials,
      accessToken,
      abortSignal,
      files: [
        {
          path: filePath,
          content: contentBlob
        }
      ],
      commitTitle: `Upload ${filePath} via Personal Storage`
    })) {
      if (abortSignal && abortSignal.aborted) {
        const err = new Error('Upload cancelled');
        err.name = 'AbortError';
        throw err;
      }
      if (onProgress) {
        onProgress(event);
      }
    }
  } catch (err) {
    if (abortSignal && abortSignal.aborted) throw err;
    if (err && err.name === 'AbortError') throw err;
    await uploadFiles({
      repo,
      credentials,
      accessToken,
      abortSignal,
      files: [{ path: filePath, content: contentBlob }],
      commitTitle: `Upload ${filePath} via Personal Storage`
    });
  }
}

export async function downloadFileFromHF(accessToken, repoName, filePath) {
  const repo = { type: 'dataset', name: repoName };
  const credentials = { accessToken };

  const response = await downloadFile({
    repo,
    credentials,
    accessToken,
    path: filePath
  });

  if (!response || !response.ok) {
    throw new Error(`Failed to download file: ${response ? response.statusText : 'Network error'}`);
  }

  return await response.arrayBuffer();
}

export function downloadFileWithProgressHF(accessToken, repoName, filePath, knownSize, onProgress, abortSignal) {
  return new Promise((resolve, reject) => {
    if (abortSignal && abortSignal.aborted) {
      const err = new Error('Download cancelled');
      err.name = 'AbortError';
      reject(err);
      return;
    }

    if (typeof XMLHttpRequest === 'undefined') {
      downloadFileFromHF(accessToken, repoName, filePath)
        .then(buffer => {
          if (onProgress) onProgress({ loaded: buffer.byteLength, total: buffer.byteLength, percent: 100 });
          resolve(buffer);
        })
        .catch(reject);
      return;
    }

    const xhr = new XMLHttpRequest();
    const url = `https://huggingface.co/datasets/${repoName}/resolve/main/${encodeURIComponent(filePath)}`;

    xhr.open('GET', url, true);
    if (accessToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    }
    xhr.responseType = 'arraybuffer';

    if (abortSignal) {
      abortSignal.addEventListener('abort', () => {
        xhr.abort();
        const err = new Error('Download cancelled');
        err.name = 'AbortError';
        reject(err);
      });
    }

    if (onProgress) {
      onProgress({ loaded: 0, total: knownSize || 1, percent: 1 });
    }

    xhr.onprogress = (event) => {
      const loaded = event.loaded;
      const total = (event.lengthComputable && event.total) ? event.total : (knownSize || loaded);
      const percent = total > 0 ? Math.min(99, Math.max(1, Math.round((loaded / total) * 100))) : 50;

      if (onProgress) {
        onProgress({ loaded, total, percent });
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const buffer = xhr.response;
        if (onProgress) {
          onProgress({ loaded: buffer.byteLength, total: buffer.byteLength, percent: 100 });
        }
        resolve(buffer);
      } else {
        reject(new Error(`Download failed (HTTP ${xhr.status}): ${xhr.statusText || 'Access Denied'}`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during file download'));
    xhr.onabort = () => {
      const err = new Error('File download aborted');
      err.name = 'AbortError';
      reject(err);
    };

    xhr.send();
  });
}

export async function deleteFilesFromHF(accessToken, repoName, filePaths, commitTitle) {
  if (!filePaths || filePaths.length === 0) return;
  const repo = { type: 'dataset', name: repoName };
  const credentials = { accessToken };

  if (filePaths.length === 1) {
    await deleteFile({
      repo,
      credentials,
      accessToken,
      path: filePaths[0],
      commitTitle: commitTitle || `Delete ${filePaths[0]} via Personal Storage`
    });
    return;
  }

  await deleteFiles({
    repo,
    credentials,
    accessToken,
    paths: filePaths,
    commitTitle: commitTitle || `Delete ${filePaths.length} files via Personal Storage`
  });
}

export async function deleteFileFromHF(accessToken, repoName, filePath) {
  return deleteFilesFromHF(accessToken, repoName, [filePath]);
}

export async function moveFilesManyHF(accessToken, repoName, pathPairs, commitTitle) {
  if (!pathPairs || pathPairs.length === 0) return;
  const repo = { type: 'dataset', name: repoName };
  const credentials = { accessToken };

  const downloaded = await Promise.all(
    pathPairs.map(pair => downloadFileFromHF(accessToken, repoName, pair.oldPath).then(buffer => ({ ...pair, buffer })))
  );

  const operations = [];
  downloaded.forEach(item => {
    operations.push({
      operation: 'addOrUpdate',
      path: item.newPath,
      content: new Blob([item.buffer])
    });
    operations.push({
      operation: 'delete',
      path: item.oldPath
    });
  });

  await commit({
    repo,
    credentials,
    accessToken,
    title: commitTitle || `Move ${pathPairs.length} file(s) via Personal Storage`,
    operations
  });
}

export async function moveFileInHF(accessToken, repoName, oldPath, newPath) {
  return moveFilesManyHF(accessToken, repoName, [{ oldPath, newPath }]);
}


