import {draftBank} from '../packages/academy/advanced/assessment-bank.ts';
import {makeBalancedMockSeries} from '../packages/academy/advanced/balanced-mock-series.mjs';
const seed=process.argv[2]===undefined?71:Number(process.argv[2]);
const result=makeBalancedMockSeries(draftBank,{seed});
console.log(JSON.stringify({scope:'internal unapproved practice blueprint',difficultyBasis:result.difficultyBasis,publicationReady:result.publicationReady,officialPattern:result.officialPattern,capacity:result.capacity,uniqueItems:result.uniqueItems,unusedItems:result.unusedItems,mocks:result.mocks.map(m=>({id:m.id,papers:m.papers.map(p=>({id:p.id,questions:p.items.length,minutes:p.durationMinutes,summary:p.summary}))}))},null,2));
