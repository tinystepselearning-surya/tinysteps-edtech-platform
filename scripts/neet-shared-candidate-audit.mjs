import {readFileSync} from 'node:fs';
import {auditSharedCandidates} from '../packages/academy/neet/shared-candidate-audit.mjs';
const inventory=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...inventory.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
if(!files.length||new Set(files).size!==files.length)throw Error('Cannot resolve shared inventory');
const records=files.flatMap(file=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+file,import.meta.url),'utf8')));
const report=auditSharedCandidates(records);
console.log(JSON.stringify({files:files.length,...report},null,2));
