// Produce an operator review inventory; no network access, no file mutation other than explicit held report.
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {evidenceRenewalInventory} from './admissions-dal-l2-academic-governance.mjs';
const asOf=process.argv[2]??new Date().toISOString().slice(0,10);
if(process.argv.length>3)throw Error('Usage: node scripts/verify-admissions-dal-evidence-renewal.mjs [YYYY-MM-DD]');
const report=evidenceRenewalInventory(asOf);
const dir=resolve('release-evidence/admissions-dal-academic-governance');mkdirSync(dir,{recursive:true});writeFileSync(resolve(dir,'evidence-renewal-inventory.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
