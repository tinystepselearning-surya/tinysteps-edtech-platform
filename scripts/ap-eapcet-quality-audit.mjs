// Local faculty packet export. No public build, no deployment, no approval writes.
import {inventory} from '../apps/ap-eapcet-review/src/data.mjs';
import {buildApQualityRegister,apQualityBatch,apQualityChapterBatch,apQualityProgress,apQualityReviewCohorts,apQualityMappingReview,qualityGapCandidates} from '../packages/academy/assessment/ap-eapcet-quality.mjs';
const register=buildApQualityRegister(),args=process.argv.slice(2);
if(args.length===0)console.log(JSON.stringify(register.summary,null,2));
else if(args.length===1&&args[0]==='--progress')console.log(JSON.stringify(apQualityProgress(register),null,2));
else if(args.length===1&&args[0]==='--cohorts')console.log(JSON.stringify(apQualityReviewCohorts(register),null,2));
else if(args.length===1&&args[0]==='--mappings')console.log(JSON.stringify(apQualityMappingReview(register),null,2));
else{
 const [flag,value,filter]=args;
 if(args.length<2||args.length>3||!['--subject','--chapter'].includes(flag)||(filter!==undefined&&filter!=='--pending'))throw Error('Usage: [--progress | --cohorts | --mappings | --subject SUBJECT [--pending] | --chapter UNIT_ID [--pending]]');
 let batch;
 if(flag==='--chapter')batch=apQualityChapterBatch(register,{unitId:value,pendingOnly:filter==='--pending'});
 else{
  const ids=register.rows.filter(r=>r.subject===value&&(!filter||r.assistantAnswerCheck==='pending')).map(r=>r.id);
  batch=apQualityBatch(register,{subject:value,ids});
 }
 const bank=new Map([...inventory.config.questions,...qualityGapCandidates].map(q=>[q.id,q]));
 console.log(JSON.stringify({...batch,items:batch.items.map(r=>({...r,question:bank.get(r.id),reviewRecord:register.rows.find(x=>x.id===r.id)})),notice:'Internal faculty review only. Do not publish answer keys or review packets.'},null,2));
}
