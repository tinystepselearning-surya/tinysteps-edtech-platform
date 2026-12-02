// Assemble a separate exact-source release review. Never deploy or enable intake.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,cpSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {verifyManifestFiles,validateArtifact} from './search-release.mjs';
import {planFamilyIntakeBrowserPolicy,compareFamilyIntakeInventory} from '../packages/academy/site/online-enquiry-release-plan.mjs';
const normalDir=resolve('release-evidence/academy-unified-public'),familyDir=resolve('release-evidence/academy-family-intake-candidate'),sdkDir=resolve('release-evidence/admissions-multibrand/online-enquiry-browser-candidate'),out=resolve('release-evidence/academy-family-intake-release-review');
const json=p=>JSON.parse(readFileSync(p,'utf8'));
assert.equal(process.argv.length,2);
assert.ok(!existsSync(out),'Fresh review directory required');
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const normal=json(join(normalDir,'manifest.json')),family=json(join(familyDir,'manifest.json')),sdk=json(join(sdkDir,'manifest.json'));
assert.equal(normal.sourceHead,head);
const config=json(join(normalDir,'firebase.unified-public.json')),admissions=json('firebase.admissions-multibrand-public.json');
validateArtifact('academy',join(normalDir,'site'),normal,config);
verifyManifestFiles(join(familyDir,'site'),family.files);
// SDK directory also contains its manifest, so verify its declared chunks individually in the family inventory.
const comparison=compareFamilyIntakeInventory(normal,family,sdk),policy=planFamilyIntakeBrowserPolicy(config,admissions);
mkdirSync(out,{recursive:true});cpSync(join(familyDir,'site'),join(out,'site'),{recursive:true});
const files=[...family.files];if(normal.indexNowKeyFile){const key=normal.indexNowKeyFile;cpSync(join(normalDir,'site',key.path),join(out,'site',key.path));files.push({path:key.path,sha256:key.sha256});}
files.sort((a,b)=>a.path.localeCompare(b.path));
const manifest={...family,mode:'FAMILY_INTAKE_RELEASE_REVIEW_NO_DEPLOYMENT',files,indexNowKeyFile:normal.indexNowKeyFile??null,providerCspVerified:false,deployAuthorized:false,productionAuthorized:false};
const search=validateArtifact('academy',join(out,'site'),manifest,policy.config);
writeFileSync(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
writeFileSync(join(out,'search-report.json'),JSON.stringify(search,null,2)+'\n');
// Deliberately non-default review filename. This config is not release authority.
writeFileSync(join(out,'firebase.family-intake.review.json'),JSON.stringify(policy.config,null,2)+'\n');
writeFileSync(join(out,'release-review.json'),JSON.stringify({mode:manifest.mode,sourceHead:head,comparison,providerCsp:policy.providerCsp,baselineCsp:policy.baselineCsp,providerCspVerified:false,productionAuthorized:false,deployAuthorized:false,required:['live exact routing','real provider CSP','trusted ingress','approved family consent and notice','customer TTL and approved retention','operator access and rollout acceptance']},null,2)+'\n');
console.log('Family intake release review assembled; unchanged public route inventory, exact SDK hashes, no activation or deployment.');
