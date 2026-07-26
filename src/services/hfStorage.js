import { listFiles, downloadFile, uploadFiles, uploadFilesWithProgress, deleteFile, createRepo } from '@huggingface/hub';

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

export async function uploadFileWithProgressHF(accessToken, repoName, filePath, contentBlob, onProgress) {
  const repo = { type: 'dataset', name: repoName };
  const credentials = { accessToken };

  try {
    for await (const event of uploadFilesWithProgress({
      repo,
      credentials,
      accessToken,
      files: [
        {
          path: filePath,
          content: contentBlob
        }
      ],
      commitTitle: `Upload ${filePath} via Personal Storage`
    })) {
      if (onProgress) {
        onProgress(event);
      }
    }
  } catch (err) {
    await uploadFiles({
      repo,
      credentials,
      accessToken,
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

export function downloadFileWithProgressHF(accessToken, repoName, filePath, knownSize, onProgress) {
  return new Promise((resolve, reject) => {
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
    xhr.onabort = () => reject(new Error('File download aborted'));

    xhr.send();
  });
}

export async function deleteFileFromHF(accessToken, repoName, filePath) {
  const repo = { type: 'dataset', name: repoName };
  const credentials = { accessToken };

  await deleteFile({
    repo,
    credentials,
    accessToken,
    path: filePath,
    commitTitle: `Delete ${filePath} via Personal Storage`
  });
}

export async function moveFileInHF(accessToken, repoName, oldPath, newPath) {
  const fileBuffer = await downloadFileFromHF(accessToken, repoName, oldPath);
  const blob = new Blob([fileBuffer]);
  await uploadFileToHF(accessToken, repoName, newPath, blob);
  await deleteFileFromHF(accessToken, repoName, oldPath);
}

