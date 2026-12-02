import {readFileSync,writeFileSync,lstatSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {auditAcademicResources} from './admissions-dal-r10c-resource-audit.mjs';
const dir=resolve(process.argv[2]??'release-evidence/academy-full-learning-public'),site=join(dir,'site');
assert.ok(process.argv.length<=3,'Usage: node scripts/verify-admissions-dal-r10c-resources.mjs [candidate-directory]');
const manifest=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
const expectedHead=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const report=auditAcademicResources({manifest,expectedHead,readArtifact:path=>{
 const p=join(site,path);assert.ok(lstatSync(p).isFile(),'Missing or non-regular candidate file: '+path);return readFileSync(p);
}});
writeFileSync(join(dir,'dal-r10c-resource-verification.json'),JSON.stringify(report,null,2)+'\n');
console.log('DAL-R10C: '+report.articles+' article mappings; '+report.mappings+' contextual links; '+report.distinctCanonicalTargets+' canonical targets; '+report.programmeCount+' programmes. Candidate only; no deployment.');
