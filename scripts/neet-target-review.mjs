import {readFileSync} from 'node:fs';
import {targetExpansionReview,academicQualityQueue} from '../packages/academy/neet/target-review-19-8c.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
if(!files.length||new Set(files).size!==files.length)throw Error('Cannot resolve shared inventory');
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
const {results,...summary}=targetExpansionReview(shared),q=academicQualityQueue(shared);
console.log(JSON.stringify({summary,qualityQueueCounts:{pending:q.pendingReasonedChecks.length,missingOptionRationales:q.missingOptionRationales.length,missingStandaloneSolutions:q.missingStandaloneSolutions.length,semanticReviewHints:q.semanticReviewHints.length},...(process.argv.includes('--queue')?{queue:q}:{}),...(process.argv.includes('--evidence')?{results}:{})},null,2));
