import {historicalBank,historicalReadiness} from '../packages/academy/tg-eapcet/historical-bank.ts';
import {createHash} from 'node:crypto';
const report=historicalReadiness();
if(process.argv.includes('--ledger')){
 const b=historicalBank(),link=new Map(b.catalogue.flatMap(c=>c.questionIds.map(id=>[id,c.id])));
 const ledger=b.items.map(q=>({id:q.id,clauseId:link.get(q.id),subject:q.subject,contentFingerprint:createHash('sha256').update(JSON.stringify(q)).digest('hex'),facultyReview:'pending',publicationReady:false}));
 console.log(JSON.stringify({...report,ledger},null,2));
}else console.log(JSON.stringify(report,null,2));
