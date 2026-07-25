import { createRepo, listFiles, downloadFile, uploadFiles, deleteFile } from '@huggingface/hub';

console.log('listFiles string:', listFiles.toString().slice(0, 300));
console.log('downloadFile string:', downloadFile.toString().slice(0, 300));
console.log('uploadFiles string:', uploadFiles.toString().slice(0, 300));
console.log('deleteFile string:', deleteFile.toString().slice(0, 300));
