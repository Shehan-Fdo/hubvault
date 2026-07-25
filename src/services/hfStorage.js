import { listFiles, downloadFile, uploadFiles, deleteFile, createRepo } from '@huggingface/hub';

export async function verifyTokenAndRepo(accessToken, repoName) {
  if (!accessToken || !repoName) {
    throw new Error('Access Token and Repository Name are required.');
  }

  const repo = { type: 'dataset', name: repoName };

  try {
    // Attempt listing files to check access and repo existence
    const files = [];
    for await (const file of listFiles({ repo, accessToken, limit: 1 })) {
      files.push(file);
    }
    return { success: true, created: false };
  } catch (err) {
    const errMessage = err.message || '';
    // If repo does not exist, attempt to create private dataset repository
    if (errMessage.includes('404') || errMessage.includes('Not Found') || errMessage.includes('does not exist')) {
      try {
        await createRepo({
          repo,
          accessToken,
          private: true
        });
        return { success: true, created: true };
      } catch (createErr) {
        throw new Error(`Failed to auto-create private repository: ${createErr.message}`);
      }
    }
    throw new Error(`Connection failed: ${err.message || 'Invalid token or repository access'}`);
  }
}

export async function fetchFileList(accessToken, repoName) {
  const repo = { type: 'dataset', name: repoName };
  const fileList = [];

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
