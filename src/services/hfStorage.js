import { listFiles, downloadFile, uploadFiles, deleteFile, createRepo } from '@huggingface/hub';

export async function verifyTokenAndRepo(accessToken, repoName) {
  if (!accessToken || !repoName) {
    throw new Error('Access Token and Repository Name are required.');
  }

  const repo = { type: 'dataset', name: repoName };

  // 1. Try listing files from existing repo
  try {
    const files = [];
    for await (const file of listFiles({ repo, accessToken, limit: 1 })) {
      files.push(file);
    }
    return { success: true, created: false };
  } catch (err) {
    // 2. If listFiles fails (repo missing, empty, or HF returned 401/404 for non-existent dataset),
    // attempt to create the private dataset repository
    try {
      await createRepo({
        repo,
        accessToken,
        private: true
      });
      return { success: true, created: true };
    } catch (createErr) {
      const createMsg = createErr.message || '';
      // If createRepo says already exists, then access token or permissions are wrong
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
  const fileList = [];

  try {
    for await (const entry of listFiles({ repo, accessToken, recursive: true })) {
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
    // If repository is newly created or empty, return empty list
    return [];
  }

  return fileList;
}

export async function uploadFileToHF(accessToken, repoName, filePath, contentBlob) {
  const repo = { type: 'dataset', name: repoName };

  await uploadFiles({
    repo,
    accessToken,
    files: [
      {
        path: filePath,
        content: contentBlob
      }
    ],
    commitTitle: `Upload ${filePath} via Personal Storage`
  });
}

export async function downloadFileFromHF(accessToken, repoName, filePath) {
  const repo = { type: 'dataset', name: repoName };

  const response = await downloadFile({
    repo,
    path: filePath,
    accessToken
  });

  if (!response || !response.ok) {
    throw new Error(`Failed to download file: ${response ? response.statusText : 'Network error'}`);
  }

  return await response.arrayBuffer();
}

export async function deleteFileFromHF(accessToken, repoName, filePath) {
  const repo = { type: 'dataset', name: repoName };

  await deleteFile({
    repo,
    path: filePath,
    accessToken,
    commitTitle: `Delete ${filePath} via Personal Storage`
  });
}
