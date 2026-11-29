import {reviewRoutes,type ReviewView} from './review-routes.ts';
import {reviewMetadata,academyOrigin} from './metadata.ts';
import {isStaticReviewRoute} from './static-review.ts';
// Planning only. No public release mode, credentials or deployment in this module.
// Explicit owner decision in Phase 14.3. This is a waiver, not an academic endorsement.
export const ownerAcademicWaiverRef='EDX-14.3-OWNER-ACADEMIC-WAIVER';
export type PublicationEvidence={id:ReviewView;currentSyllabusRef:string;technicalReviewRef:string;ownerApprovalRef:string;revisionRef:string}&({academicReviewRef:string;academicReviewWaiverRef?:never}|{academicReviewRef?:never;academicReviewWaiverRef:typeof ownerAcademicWaiverRef});
const potential=new Set(['home','jee','blog','about','resources','exam-guide','revision']);
export function isPublicationCandidate(id:ReviewView){return isStaticReviewRoute(id)&&(potential.has(id)||/^(chapter|subject|concept|solved)-/.test(id));}
export function publicationPlan(evidence:readonly PublicationEvidence[]){
 const known=new Set(reviewRoutes.map(r=>r.id)),seen=new Set<ReviewView>();
 for(const e of evidence){
  if(!known.has(e.id)||!isPublicationCandidate(e.id)||seen.has(e.id))throw Error('Invalid or duplicate publication candidate: '+e.id);
  for(const k of ['currentSyllabusRef','technicalReviewRef','ownerApprovalRef','revisionRef'] as const)if(typeof e[k]!=='string'||!e[k].trim())throw Error('Missing publication evidence: '+k);
  const reviewed=typeof e.academicReviewRef==='string'&&!!e.academicReviewRef.trim()&&e.academicReviewWaiverRef===undefined;
  const waived=e.academicReviewRef===undefined&&e.academicReviewWaiverRef===ownerAcademicWaiverRef&&e.ownerApprovalRef===ownerAcademicWaiverRef&&(/^(chapter|concept|solved|subject)-/.test(e.id)||['resources','revision','exam-guide'].includes(e.id));
  if(!reviewed&&!waived)throw Error('Missing academic review or applicable explicit owner waiver');
  seen.add(e.id);
 }
 const rows=reviewRoutes.map(r=>({id:r.id,path:r.path,canonical:reviewMetadata(r.id).canonical,candidate:isPublicationCandidate(r.id),approvedInPlan:seen.has(r.id)}));
 const urls=rows.filter(r=>r.approvedInPlan).map(r=>r.canonical).sort();
 return {mode:'OFFLINE_PLAN_ONLY',origin:academyOrigin,rows,urls,approvedCount:urls.length,reviewIndexable:false,deployAuthorized:false};
}
const xmlEscape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&apos;");
export function plannedSitemap(evidence:readonly PublicationEvidence[]){
 const {urls}=publicationPlan(evidence);
 if(!urls.length)return null;
 if(urls.length>50000)throw Error('Sitemap URL limit exceeded');
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'  <url><loc>'+xmlEscape(u)+'</loc></url>').join('\n')+'\n</urlset>\n';
}
// No verified publication approval has been recorded. Do not populate using
// simulated content approvals or merely passing CI.
export const recordedPublicationEvidence:readonly PublicationEvidence[]=[];
