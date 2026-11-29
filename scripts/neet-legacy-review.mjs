import {readFileSync} from 'node:fs';
import {legacyBankReview,legacyWorkedSolutionCards,remainingLegacyQualityQueue} from '../packages/academy/neet/legacy-review-19-8d.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
if(!files.length||new Set(files).size!==files.length)throw Error('Cannot resolve shared inventory');
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
const {results,...summary}=legacyBankReview(shared),queue=remainingLegacyQualityQueue(shared);
console.log(JSON.stringify({summary,qualityQueueCounts:{pending:queue.pendingReasonedChecks.length,missingOptionRationales:queue.missingOptionRationales.length,missingStandaloneSourceSolutions:queue.missingStandaloneSourceSolutions.length,semanticReviewHints:queue.semanticReviewHints.length},...(process.argv.includes('--queue')?{queue}:{}),...(process.argv.includes('--evidence')?{results}:{}),...(process.argv.includes('--worked-cards')?{workedCards:legacyWorkedSolutionCards(shared)}:{})},null,2));
