import {readFileSync} from 'node:fs';
import {syllabusBaseline,syllabusReconciliation} from '../packages/academy/neet/syllabus-reconciliation-19-9a.mjs';
const source=readFileSync(new URL('../packages/academy/content/draft-inventory.ts',import.meta.url),'utf8');
const files=[...source.matchAll(/import\s+\w+\s+from\s+'\.\/(.+?\.json)'/g)].map(m=>m[1]);
if(!files.length||new Set(files).size!==files.length)throw Error('Cannot resolve shared inventory');
const shared=files.flatMap(f=>JSON.parse(readFileSync(new URL('../packages/academy/content/'+f,import.meta.url),'utf8')));
const report=process.argv.includes('--baseline-only')?syllabusBaseline():syllabusReconciliation(shared);
const {units,items,...summary}=report;
console.log(JSON.stringify({...summary,...(process.argv.includes('--units')?{units}:{}),...(process.argv.includes('--items')?{items}:{itemSummary:items.map(({id,unitId,topic,candidateLeadCount,reviewStatus})=>({id,unitId,topic,candidateLeadCount,reviewStatus}))})},null,2));
