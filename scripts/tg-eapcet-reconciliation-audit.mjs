import {reconciliationAudit} from '../packages/academy/tg-eapcet/reconciled-bank.ts';
const {reviewQueue,...summary}=reconciliationAudit();
console.log(JSON.stringify(process.argv.includes('--queue')?{...summary,reviewQueue}:summary,null,2));
