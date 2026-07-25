import { listFiles, downloadFile, uploadFiles, uploadFilesWithProgress, deleteFile, createRepo } from '@huggingface/hub';

export async function verifyTokenAndRepo(accessToken, repoName) {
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
        private: true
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

export async function downloadFileWithProgressHF(accessToken, repoName, filePath, knownSize, onProgress) {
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

  const contentLength = response.headers.get('content-length');
  let totalBytes = contentLength ? parseInt(contentLength, 10) : 0;
  if (!totalBytes && knownSize) {
    totalBytes = knownSize;
  }

  if (!response.body) {
    const buffer = await response.arrayBuffer();
    if (onProgress) {
      onProgress({ loaded: buffer.byteLength, total: buffer.byteLength || knownSize, percent: 100 });
    }
    return buffer;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let loadedBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    chunks.push(value);
    loadedBytes += value.byteLength;

    if (onProgress) {
      const activeTotal = totalBytes || loadedBytes;
      onProgress({
        loaded: loadedBytes,
        total: activeTotal,
        percent: activeTotal > 0 ? Math.min(100, Math.round((loadedBytes / activeTotal) * 100)) : 100
      });
    }
  }

  const concatenated = new Uint8Array(loadedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    concatenated.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return concatenated.buffer;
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
