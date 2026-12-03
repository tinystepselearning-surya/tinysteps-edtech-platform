// Offline reconciliation of downloaded CI reports. Missing reports are not a pass.
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {reconcileHeldEditorialEvidence} from './admissions-dal-l1-acceptance.mjs';
const dir=resolve(process.argv[2]??'release-evidence'),load=p=>existsSync(join(dir,p))?JSON.parse(readFileSync(join(dir,p),'utf8')):undefined;
const sourceHead=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),sourceTree=execFileSync('git',['rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim();
const prep=load('admissions-dal-production-preparation.json');
// EDX may run on a PR merge commit, not exact head. Re-run offline preparation on the exact head instead of treating merge SHA as head.
const preparation=prep?{...prep,sourceHead:prep.checkout}:undefined;
const report=reconcileHeldEditorialEvidence({sourceHead,sourceTree,runtime:load('admissions-dal-r02e/production-runtime-rehearsal.json'),hosting:load('admissions-dal-private-overlay/acceptance.json'),academy:load('academy-full-learning-public/dal-r10c-resource-verification.json'),preparation});
mkdirSync(dir,{recursive:true});writeFileSync(join(dir,'admissions-dal-l1-acceptance.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));if(report.status!=='REHEARSAL_REPORTS_RECONCILED')process.exitCode=1;
