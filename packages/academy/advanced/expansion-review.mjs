import {validateItem,learnerItem} from './scoring.mjs';
export function makeBlindReviewPacket(items){
 return items.map(q=>({id:q.id,subject:q.subject,format:q.format,stem:q.stem,...(q.options?{options:q.options.map(o=>({id:o.id,text:o.text}))}:{})}));
}
export const ratingBand=score=>{if(!Number.isInteger(score)||score<0||score>8)throw Error('Invalid rubric score');return score<=3?'bridge':score<=6?'advanced-candidate':'stretch-candidate';};
export function validateReviewSubmission(item,review){
 validateItem(item);if(review?.id!==item.id||typeof review.reviewer!=='string'||!review.reviewer.trim()||typeof review.independentSolution!=='string'||!review.independentSolution.trim())throw Error('Missing reviewer or independent solution');
 const dimensions=['modelSelection','reasoningChain','constraints','representation'];
 if(!dimensions.every(k=>Number.isInteger(review.ratings?.[k])&&review.ratings[k]>=0&&review.ratings[k]<=2))throw Error('Invalid rubric dimensions');
 const score=dimensions.reduce((n,k)=>n+review.ratings[k],0);
 if(!['match','mismatch','ambiguous'].includes(review.keyAssessment))throw Error('Missing key assessment');
 return {id:item.id,reviewer:review.reviewer,independentSolution:review.independentSolution,ratings:Object.fromEntries(dimensions.map(k=>[k,review.ratings[k]])),score,band:ratingBand(score),keyAssessment:review.keyAssessment,publicationReady:false};
}
export function makeFormatBalancedMock(bank,seed=1){
 if(!Number.isSafeInteger(seed)||seed<0||seed>2147483647)throw Error('Invalid seed');
 const subjects=['physics','chemistry','mathematics'],quota={'single-choice':3,'multiple-correct':6,numeric:9};
 let state=seed>>>0;const shuffle=arr=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=state%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
 if(new Set(bank.map(q=>q.id)).size!==bank.length)throw Error('Duplicate item IDs');
 const papers=[{id:'paper-1',durationMinutes:180,items:[]},{id:'paper-2',durationMinutes:180,items:[]}];
 for(const subject of subjects)for(const [format,count] of Object.entries(quota)){const pool=shuffle(bank.filter(q=>q.subject===subject&&q.format===format));if(pool.length<2*count)throw Error('Insufficient '+subject+' '+format);for(let p=0;p<2;p++)papers[p].items.push(...pool.slice(p*count,(p+1)*count).map(learnerItem));}
 return {papers,quota,officialPattern:false,publicationReady:false};
}
