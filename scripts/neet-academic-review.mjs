import {readFileSync} from 'node:fs';
import {academicReviewBank,blindReviewPacket,evaluateAnswerEvidence,reviewSummary} from '../packages/academy/neet/academic-review-19-8.mjs';
import sample from '../packages/academy/neet/answer-review-19-8a.json' with {type:'json'};
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
if(!files.length||new Set(files).size!==files.length)throw Error('Cannot resolve shared inventory');
const records=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
const bank=academicReviewBank(records),byId=new Map(bank.map(q=>[q.id,q]));
const [mode,subject,unit]=process.argv.slice(2);
if(mode==='--blind'){
 if(!subject)throw Error('Specify physics, chemistry or biology');
 console.log(JSON.stringify({publicationReady:false,questions:blindReviewPacket(bank,subject,unit)},null,2));
}else if(mode==='--evaluate'){
 if(!subject)throw Error('Specify an evidence JSON file (array of evidence records)');
 const evidence=JSON.parse(readFileSync(subject,'utf8'));
 console.log(JSON.stringify({publicationReady:false,results:evaluateAnswerEvidence(bank,evidence)},null,2));
}else if(mode===undefined){
 const evidence=sample.evidence.map(({snapshot,...e})=>{const q=byId.get(e.id);if(!q)throw Error('Missing sample '+e.id);const actual={stem:q.stem,choices:q.choices,correct:q.correct,solution:q.solution,difficulty:q.difficulty,conceptIds:q.conceptIds};if(JSON.stringify(actual)!==JSON.stringify(snapshot))throw Error('Sample snapshot changed '+e.id);return {...e,fingerprint:q.fingerprint};});
 const checks=evaluateAnswerEvidence(bank,evidence);
 console.log(JSON.stringify({summary:reviewSummary(records),provisionalAnswerChecks:{method:sample.reviewMethod,count:checks.length,agreement:checks.filter(e=>e.answerAgreement).length,remaining:bank.length-checks.length,facultyApproved:0,checks}},null,2));
}else throw Error('Unknown command');
