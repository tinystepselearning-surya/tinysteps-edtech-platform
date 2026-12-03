// L1-02: reconcile saved, already release-validated revisions with actual Academy candidate bytes.
// Local artifact acceptance is not a live probe, a publication grant, or proof of faculty review.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {auditAcademicResources} from './admissions-dal-r10c-resource-audit.mjs';
import {validateEditorialResources} from './admissions-dal-r10d-editorial-resources.mjs';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function reconcileApprovedResources(records,{academyCandidate,requireAcademyEvidence=false}={}){
 const articles=records.map(r=>({articlePath:'/sri-raama/insights/'+r.article.topic+'/'+r.article.slug+'/',revision:r.revision,revisionDigest:r.release.digest,resources:validateEditorialResources(r.evidence.resources)}));
 const used=articles.flatMap(a=>a.resources),distinct=new Set(used.map(x=>x.id));
 const common={approvedArticleCount:articles.length,selectedLinks:used.length,distinctResources:distinct.size,actualLiveReachabilityVerified:false,productionAuthorized:false,publicationAuthorized:false};
 if(!used.length)return {...common,status:'NO_SELECTED_RESOURCES',sourceHead:null,candidateManifestDigest:null,articles};
 if(!academyCandidate){
  assert.ok(!requireAcademyEvidence,'Verified Academy candidate artifact required for selected resources');
  return {...common,status:'ACADEMY_CANDIDATE_EVIDENCE_PENDING',sourceHead:null,candidateManifestDigest:null,articles};
 }
 // Re-run the existing verifier rather than trust a user-supplied report, a boolean or a URL list.
 const report=auditAcademicResources(academyCandidate),coverage=new Map();
 for(const row of report.rows){
  const prior=coverage.get(row.id);
  const key=JSON.stringify([row.url,row.programme]);
  assert.ok(prior===undefined||prior===key,'Inconsistent Academy resource evidence');
  coverage.set(row.id,key);
 }
 for(const row of used)assert.equal(coverage.get(row.id),JSON.stringify([row.url,row.programme]),'Approved resource missing from verified Academy candidate: '+row.id);
 return {...common,status:'LOCAL_ACADEMY_CANDIDATE_VERIFIED',sourceHead:report.sourceHead,candidateManifestDigest:digest(academyCandidate.manifest),articles};
}
