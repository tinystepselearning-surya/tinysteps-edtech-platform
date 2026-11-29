// Local faculty packet export. No public build, no deployment, no approval writes.
import {inventory} from '../apps/ap-eapcet-review/src/data.mjs';
import {buildApQualityRegister,apQualityBatch,qualityGapCandidates} from '../packages/academy/assessment/ap-eapcet-quality.mjs';
const register=buildApQualityRegister();
const args=process.argv.slice(2);
if(args.length===0)console.log(JSON.stringify(register.summary,null,2));
else{
 if(args.length!==2||args[0]!=='--subject')throw Error('Usage: node scripts/ap-eapcet-quality-audit.mjs [--subject mathematics|physics|chemistry|botany|zoology]');
 const subject=args[1],ids=register.rows.filter(r=>r.subject===subject).map(r=>r.id);
 const batch=apQualityBatch(register,{subject,ids});
 const bank=new Map([...inventory.config.questions,...qualityGapCandidates].map(q=>[q.id,q]));
 console.log(JSON.stringify({...batch,items:batch.items.map(r=>({...r,question:bank.get(r.id),reviewRecord:register.rows.find(x=>x.id===r.id)})),notice:'Internal faculty review only. Do not publish answer keys or review packets.'},null,2));
}
