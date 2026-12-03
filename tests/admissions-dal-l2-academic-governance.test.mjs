import test from 'node:test';
import assert from 'node:assert/strict';
import {evidenceRegistryDigest,evidenceRenewalInventory,planEvidenceRenewal,academicReviewPacket,inspectFacultyReviewProposal,facultyChecks,teluguChecks} from '../scripts/admissions-dal-l2-academic-governance.mjs';
import {createEditorialRecord,transition,releaseCandidate} from '../scripts/admissions-dal05-workflow.mjs';
import {drafts} from '../scripts/admissions-dal01-preview.mjs';
import {evidenceByArticle,sources} from '../scripts/admissions-dal02-evidence.mjs';
import {facts} from '../scripts/admissions-dal04-authorities.mjs';
const asOf='2026-12-03',id='jee-advanced-2027-exam-date',d=drafts[0],admin={id:'admin',role:'platform-admin'},founder={id:'founder',role:'founder'},author={id:'founder',name:'Synthetic',designation:'Fixture',bio:'Fixture',slug:'fixture',approved:true,approvedAt:asOf};
function record(scope){let r=createEditorialRecord(d,evidenceByArticle[d.slug],scope);const go=(action,actor,extra={})=>r=transition(r,{action,...extra},actor,{expectedVersion:r.version,asOf});go('assign-author',admin,{author});go('submit',admin,{note:'Checked sources',confirmEvidence:true});go('approve',founder,{confirmAttribution:true});go('prepare-release',admin);return r;}
test('renewal inventory shows near-due and expired sources, pending portals, and no automatic renewal',()=>{
 assert.equal(evidenceRenewalInventory('2026-12-03').facts[0].status,'CURRENT');
 assert.equal(evidenceRenewalInventory('2026-12-06').facts[0].status,'RECHECK_DUE_SOON');
 const r=evidenceRenewalInventory('2026-12-10');assert.equal(r.facts[0].status,'BLOCKED_RECHECK_REQUIRED');assert.equal(r.pendingAuthorities.length,3);assert.equal(r.automaticRenewal,false);
});
test('renewal proposal binds existing fact and verified official origin, requires actual operator evidence and cannot apply',()=>{
 const prior=evidenceRenewalInventory(asOf).facts[0],input={factId:id,expectedDigest:prior.expectedDigest,decision:'confirmed',observedStatement:facts[id].statement,officialUrl:facts[id].sourceUrl,sourcePublishedAt:facts[id].sourcePublishedAt,checkedAt:asOf,recheckBy:'2026-12-10',evidenceSha256:'a'.repeat(64),reviewerRef:'synthetic-reviewer',reviewNote:'Fixture only'};
 const p=planEvidenceRenewal(input,{asOf});assert.equal(p.applyAuthorized,false);assert.equal(p.authenticatedReviewerVerified,false);assert.equal(p.requiresNewArticleReview,true);assert.equal(facts[id].verifiedAt,'2026-12-02');
 for(const change of [{expectedDigest:'b'.repeat(64)},{officialUrl:'https://example.invalid/'},{recheckBy:'2027-01-01'},{decision:'confirmed',observedStatement:'Different claim'},{reviewNote:''},{checkedAt:'2026-12-02'}])assert.throws(()=>planEvidenceRenewal({...input,...change},{asOf}));
});
test('approval binds actual registry rows, not just IDs; stale or mismatched evidence requires fresh review',()=>{
 const r=record(),original=r.review.registryDigest,key=r.evidence.sourceIds[0];assert.equal(original,evidenceRegistryDigest(r,asOf));
 assert.notEqual(original,evidenceRegistryDigest(r,asOf,{research:{...sources,[key]:{...sources[key],finding:'Changed registry finding'}}}));
 const wrong=structuredClone(r);wrong.review.registryDigest='f'.repeat(64);assert.throws(()=>releaseCandidate(wrong,asOf),/Evidence registry changed/);
 const scoped=record({examScope:{mode:'year-specific',year:2027,factIds:[id]}});assert.throws(()=>releaseCandidate(scoped,'2026-12-10'),/stale/);
});
test('independent faculty proposal must bind packet, revision, language and every check; no authentication claim',()=>{
 const r=record(),p=academicReviewPacket(r,{asOf}),lang=p.languages[0],input={packetDigest:p.packetDigest,language:'en-IN',contentDigest:lang.contentDigest,reviewerRef:'independent-fixture',qualificationEvidenceRef:'fixture only',reviewedAt:asOf,checks:Object.fromEntries(facultyChecks.map(k=>[k,true])),decision:'pass',note:'Synthetic structure check'};
 assert.equal(p.reviewStatus,'INDEPENDENT_REVIEW_REQUIRED');
 const result=inspectFacultyReviewProposal(p,input);assert.equal(result.independentReviewVerified,false);assert.equal(result.publicationAuthorized,false);
 for(const change of [{reviewerRef:'admin'},{reviewerRef:'founder'},{packetDigest:'a'.repeat(64)},{language:'te-IN'},{checks:{}},{reviewedAt:'2026-12-02'}])assert.throws(()=>inspectFacultyReviewProposal(p,{...input,...change}));
 assert.ok(teluguChecks.includes('telugu-semantic-equivalence'));
});
