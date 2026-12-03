import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {auditAcademicContent} from './admissions-dal-r10e-content-audit.mjs';
const path=resolve('release-evidence/admissions-dal-r10e-content-audit.json');
const report={...auditAcademicContent(),sourceHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()};
mkdirSync(dirname(path),{recursive:true});writeFileSync(path,JSON.stringify(report,null,2)+'\n');
console.log('DAL-R10E: '+report.articleCount+' drafts, '+report.questionCount+' questions, '+report.resourceMappings+' mappings; structural audit only, no deployment.');
