import {readFileSync} from 'node:fs';
import {biologyBankReview,biologyWorkedCards,biologyChapterReview,biologyQualityFollowup} from '../packages/academy/neet/biology-review-19-8e.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
if(!files.length||new Set(files).size!==files.length)throw Error('Cannot resolve shared inventory');
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
const {results,...summary}=biologyBankReview(shared),chapters=biologyChapterReview(shared),queue=biologyQualityFollowup(shared);
const chapterArg=process.argv.find(x=>x.startsWith('--chapter='));
console.log(JSON.stringify({summary,chapters,queueSummary:{remaining:queue.remaining.length,overlapReview:queue.overlapReview.length,sourceChangeProposals:queue.sourceChangeProposals.length},...(process.argv.includes('--queue')?{queue}:{}),...(process.argv.includes('--evidence')?{results}:{}),...(process.argv.includes('--worked-cards')||chapterArg?{workedCards:biologyWorkedCards(shared,chapterArg?.slice(10))}:{})},null,2));
