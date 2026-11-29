import {readFileSync} from 'node:fs';
import {sharedBankReview,sharedWorkedCards,crossProgrammeReview} from '../packages/academy/neet/shared-review-19-8f.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
if(!files.length||new Set(files).size!==files.length)throw Error('Cannot resolve shared inventory');
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
const {results,...summary}=sharedBankReview(shared),crossProgramme=crossProgrammeReview(shared);
console.log(JSON.stringify({summary,crossProgramme,...(process.argv.includes('--evidence')?{results}:{}),...(process.argv.includes('--worked-cards')?{workedCards:sharedWorkedCards(shared)}:{})},null,2));
