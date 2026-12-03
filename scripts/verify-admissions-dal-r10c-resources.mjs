import {readFileSync,writeFileSync,lstatSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {auditAcademicResources} from './admissions-dal-r10c-resource-audit.mjs';
import {drafts} from './admissions-dal01-preview.mjs';
import {evidenceByArticle} from './admissions-dal02-evidence.mjs';
import {createEditorialRecord,transition} from './admissions-dal05-workflow.mjs';
import {planEditorialCandidate} from './admissions-dal06-release.mjs';
import {suggestedEditorialResources} from './admissions-dal-r10d-editorial-resources.mjs';
import {approveTranslation,articleLanguagePaths,sampleTranslation,sampleResourceTranslations} from './admissions-dal10-regional.mjs';
const dir=resolve(process.argv[2]??'release-evidence/academy-full-learning-public'),site=join(dir,'site');
assert.ok(process.argv.length<=3,'Usage: node scripts/verify-admissions-dal-r10c-resources.mjs [candidate-directory]');
const manifest=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
const expectedHead=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const academyCandidate={manifest,expectedHead,readArtifact:path=>{
 const p=join(site,path);assert.ok(lstatSync(p).isFile(),'Missing or non-regular candidate file: '+path);return readFileSync(p);
}};
const report=auditAcademicResources(academyCandidate);
// Synthetic approval fixtures exercise strict reconciliation against the actual built artifact.
// Never persist these actors or use this rehearsal as real founder authorization.
const asOf='2026-12-03',admin={id:'synthetic-admin',role:'platform-admin'},founder={id:'synthetic-founder',role:'founder'};
const author={id:founder.id,name:'Synthetic author — rehearsal only',designation:'Fixture',bio:'Fixture only',slug:'synthetic-founder',approved:true,approvedAt:asOf};
const records=drafts.map(d=>{
 let r=createEditorialRecord(d,{...evidenceByArticle[d.slug],resources:suggestedEditorialResources(d.slug)});
 for(const [command,actor] of [[{action:'assign-author',author},admin],[{action:'submit',note:'Synthetic review only',confirmEvidence:true},admin],[{action:'approve',confirmAttribution:true},founder],[{action:'prepare-release'},admin]])r=transition(r,command,actor,{expectedVersion:r.version,asOf});
 return r;
});
const sample=records.find(r=>r.article.slug==='weekly-error-review');
assert.ok(sample,'Missing Telugu resource fixture');
const paths=articleLanguagePaths(sample.article.topic,sample.article.slug);
const translation=approveTranslation(sample,{...sampleTranslation,resources:sampleResourceTranslations},{asOf,admin,founder,confirmMeaning:true,confirmAttribution:true});
const plan=planEditorialCandidate(records,{asOf,academyCandidate,requireAcademyEvidence:true,translations:[{path:paths.en,candidate:translation}]});
const te=plan.files.find(f=>f.path===paths.te.slice(1)+'index.html');
assert.ok(te);
for(const row of sample.evidence.resources)assert.ok(te.html.includes('href="'+row.url.replaceAll('&','&amp;')+'"'));
report.teluguResourceRehearsal={classification:'SYNTHETIC_TRANSLATION_APPROVAL_ONLY',article:paths.te,resourceCount:sample.evidence.resources.length,sourceRevisionDigest:sample.release.digest,translationDigest:translation.digest,independentTeluguReview:false,productionAuthorized:false};
assert.equal(plan.resourceAcceptance.status,'LOCAL_ACADEMY_CANDIDATE_VERIFIED');
assert.equal(plan.resourceAcceptance.selectedLinks,report.mappings);
report.approvedCandidateAcceptance={...plan.resourceAcceptance,classification:'SYNTHETIC_APPROVAL_FIXTURES_ONLY'};
writeFileSync(join(dir,'dal-r10c-resource-verification.json'),JSON.stringify(report,null,2)+'\n');
console.log('DAL-R10C: '+report.articles+' article mappings; '+report.mappings+' contextual links; '+report.distinctCanonicalTargets+' canonical targets; '+report.programmeCount+' programmes. Candidate only; no deployment.');
