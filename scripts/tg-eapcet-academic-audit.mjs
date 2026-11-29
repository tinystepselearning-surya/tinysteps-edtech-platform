import {academicAudit} from './tg-eapcet-academic-audit-lib.mjs';
const report=academicAudit();
const {ledger,...summary}=report;
console.log(JSON.stringify(process.argv.includes('--ledger')?report:summary,null,2));
if(report.numericFailures.length)process.exitCode=1;
