import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {cumulativeAnswerReview,offlineIntegrityAudit} from '../packages/academy/neet/assessment-integrity-19-8b.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
if(!files.length||new Set(files).size!==files.length)throw Error('Cannot resolve shared inventory');
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
const {results,...summary}=cumulativeAnswerReview(shared);
console.log(JSON.stringify({summary,offlineIntegrity:offlineIntegrityAudit(shared,randomBytes(32).toString('hex')), ...(process.argv.includes('--evidence')?{results}:{})},null,2));
