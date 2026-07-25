import * as hub from '@huggingface/hub';

console.log('Hub exports:', Object.keys(hub));
console.log('createRepo function string:', hub.createRepo.toString());
