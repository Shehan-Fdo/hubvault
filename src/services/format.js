export function formatBytes(bytes, decimals = 2) {
  // FIX #4: Handle non-numeric, negative, or zero bytes safely without producing NaN undefined
  if (typeof bytes !== 'number' || isNaN(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  if (i < 0) return `${bytes} B`;
  const safeIndex = Math.min(i, sizes.length - 1);
  return parseFloat((bytes / Math.pow(k, safeIndex)).toFixed(dm)) + ' ' + sizes[safeIndex];
}

export function isEncryptedFileName(filename) {
  return typeof filename === 'string' && filename.endsWith('.enc');
}

export function getCleanFileName(filename) {
  if (!filename) return '';
  if (filename.endsWith('.enc')) {
    return filename.slice(0, -4);
  }
  return filename;
}

export function getFileCategory(filename) {
  const clean = getCleanFileName(filename).toLowerCase();
  const ext = clean.substring(clean.lastIndexOf('.') + 1);

  const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp', 'ico'];
  const docExts = ['pdf', 'doc', 'docx', 'txt', 'md', 'csv', 'xlsx', 'pptx', 'json', 'log', 'zip', 'rar', '7z', 'tar', 'gz', 'xz', 'iso', 'dmg'];
  const mediaExts = ['mp3', 'wav', 'ogg', 'flac', 'mp4', 'webm', 'mkv', 'mov', 'avi'];
  const codeExts = ['js', 'ts', 'jsx', 'tsx', 'html', 'css', 'py', 'java', 'cpp', 'c', 'go', 'rs', 'php', 'rb', 'sh', 'sql', 'yaml', 'yml'];

  if (imageExts.includes(ext)) return 'image';
  if (docExts.includes(ext)) return 'document';
  if (mediaExts.includes(ext)) return 'media';
  if (codeExts.includes(ext)) return 'code';

  return 'other';
}

export function formatDate(dateString) {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
