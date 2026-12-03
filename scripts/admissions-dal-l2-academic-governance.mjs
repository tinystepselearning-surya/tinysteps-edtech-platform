// L2-R04A: evidence governance and independent review packets. No source fetch, live grants or publication authority.
import {createHash} from 'node:crypto';
import {sources} from './admissions-dal02-evidence.mjs';
import {authorities,facts,usableFact,validateFactReferences} from './admissions-dal04-authorities.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(v=>Object.hasOwn(x,v));
const text=(v,n=1000)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const need=(ok,message='Academic governance evidence unavailable')=>{if(!ok)throw Error(message);};
const day=86400000;
export function evidenceRegistryDigest(record,asOf,{research=sources,officialFacts=facts,officialAuthorities=authorities}={}){
 need(date(asOf)&&Array.isArray(record.evidence?.sourceIds)&&record.examScope);
 const researchRows=record.evidence.sourceIds.map(id=>{need(Object.hasOwn(research,id)&&date(research[id].checkedOn)&&research[id].checkedOn<=asOf,'Unresolved research evidence');return [id,research[id]];});
 let officialRows=[];
 if(record.examScope.mode==='year-specific'){
  validateFactReferences(record.examScope.factIds,record.examScope.year,asOf);
  officialRows=record.examScope.factIds.map(id=>{const f=officialFacts[id],a=officialAuthorities[f?.authorityId];need(f&&a,'Exam facts missing, stale, unverified or wrong examination year');return [id,f,a];});
 }
 return hash({schema:1,research:researchRows,official:officialRows});
}
export function evidenceRenewalInventory(asOf){
 need(date(asOf));
 return {mode:'OPERATOR_REVIEW_ONLY',asOf,productionAuthorized:false,publicationAuthorized:false,automaticRenewal:false,
  facts:Object.entries(facts).map(([id,f])=>{const remaining=Math.round((Date.parse(f.recheckBy)-Date.parse(asOf))/day);return {id,authorityId:f.authorityId,exam:f.exam,year:f.year,statement:f.statement,sourceUrl:f.sourceUrl,sourceTitle:f.sourceTitle,verifiedAt:f.verifiedAt,recheckBy:f.recheckBy,remainingDays:remaining,status:!usableFact(id,{year:f.year,asOf})?'BLOCKED_RECHECK_REQUIRED':remaining<=3?'RECHECK_DUE_SOON':'CURRENT',expectedDigest:hash(f)};}),
  pendingAuthorities:Object.entries(authorities).filter(([,a])=>a.verification!=='official-page-confirmed').map(([id,a])=>({id,name:a.name,url:a.url,status:'DIRECT_CHECK_REQUIRED'}))};
}
export function planEvidenceRenewal(input,{asOf}={}){
 // No trusted fetch/identity is available here. An operator must verify the official artifact and review the proposal.
 need(date(asOf)&&exact(input,['factId','expectedDigest','decision','observedStatement','officialUrl','sourcePublishedAt','checkedAt','recheckBy','evidenceSha256','reviewerRef','reviewNote']));
 const f=Object.hasOwn(facts,input.factId)?facts[input.factId]:null;need(f&&input.expectedDigest===hash(f),'Evidence revision changed; regenerate the review packet');
 need(['confirmed','changed','withdrawn'].includes(input.decision)&&date(input.checkedAt)&&input.checkedAt===asOf&&input.checkedAt>f.verifiedAt&&date(input.sourcePublishedAt)&&input.sourcePublishedAt<=input.checkedAt&&date(input.recheckBy)&&input.recheckBy>input.checkedAt&&(Date.parse(input.recheckBy)-Date.parse(input.checkedAt))/day<=7);
 const url=new URL(input.officialUrl),base=new URL(authorities[f.authorityId].url);
 need(url.protocol==='https:'&&url.hostname===base.hostname&&!url.username&&!url.password&&url.port===''&&text(input.reviewNote)&&text(input.reviewerRef,180)&&/^[a-f0-9]{64}$/.test(input.evidenceSha256));
 need(input.decision==='withdrawn'?input.observedStatement==='':text(input.observedStatement,2000));
 need(input.decision==='confirmed'?input.observedStatement===f.statement:input.decision==='withdrawn'||input.observedStatement!==f.statement);
 const next={...f,statement:input.decision==='withdrawn'?f.statement:input.observedStatement,sourceUrl:url.href,sourcePublishedAt:input.sourcePublishedAt,verifiedAt:input.checkedAt,recheckBy:input.recheckBy,status:input.decision==='withdrawn'?'withdrawn':'verified'};
 return {mode:'HELD_EVIDENCE_RENEWAL_PROPOSAL',factId:input.factId,previousDigest:input.expectedDigest,proposedDigest:hash(next),proposedFact:next,decision:input.decision,evidenceSha256:input.evidenceSha256,reviewerRef:input.reviewerRef,reviewNote:input.reviewNote,independentSourceCheckRequired:true,authenticatedReviewerVerified:false,applyAuthorized:false,productionAuthorized:false,requiresNewArticleReview:true};
}
export const facultyChecks=Object.freeze(['conceptual-accuracy','worked-example-calculations','question-answer-accuracy','source-claim-fit','limitations-and-no-outcome-guarantees','academy-resource-relevance']);
export const teluguChecks=Object.freeze([...facultyChecks,'telugu-semantic-equivalence','telugu-terminology-and-readability','translated-resource-equivalence']);
export function academicReviewPacket(record,{asOf,translation=null}={}){
 need(date(asOf)&&record.status==='release-ready'&&record.release?.digest&&record.review?.registryDigest===evidenceRegistryDigest(record,asOf));
 const source={topic:record.article.topic,slug:record.article.slug,revision:record.revision,englishVersion:record.version,contentDigest:record.release.digest,evidenceRegistryDigest:record.review.registryDigest,preparedAt:record.release.preparedAt};
 const languages=[{language:'en-IN',contentDigest:source.contentDigest,requiredChecks:[...facultyChecks]}];
 if(translation)languages.push({language:'te-IN',contentDigest:translation.digest,requiredChecks:[...teluguChecks]});
 return {mode:'HELD_FACULTY_REVIEW_PACKET',source,languages,packetDigest:hash({source,languages}),excludedReviewerIds:[...new Set([record.author.id,record.review.actorId,record.approval.actorId,record.release.actorId,...(translation?[translation.payload.reviewerId,translation.payload.ownerId]:[])])].sort(),reviewStatus:'INDEPENDENT_REVIEW_REQUIRED',productionAuthorized:false,publicationAuthorized:false};
}
export function inspectFacultyReviewProposal(packet,proposal){
 // Caller-supplied reviewer references are not authenticated. Structural validation is not acceptance.
 need(packet?.mode==='HELD_FACULTY_REVIEW_PACKET'&&exact(proposal,['packetDigest','language','contentDigest','reviewerRef','qualificationEvidenceRef','reviewedAt','checks','decision','note']));
 const language=packet.languages.find(x=>x.language===proposal.language);
 need(language&&proposal.packetDigest===packet.packetDigest&&proposal.contentDigest===language.contentDigest&&date(proposal.reviewedAt)&&proposal.reviewedAt>=packet.source.preparedAt&&text(proposal.reviewerRef,180)&&!packet.excludedReviewerIds.includes(proposal.reviewerRef)&&text(proposal.qualificationEvidenceRef,300)&&text(proposal.note,2000));
 need(['pass','changes-required'].includes(proposal.decision)&&exact(proposal.checks,language.requiredChecks)&&Object.values(proposal.checks).every(x=>typeof x==='boolean')&&(proposal.decision==='changes-required'||Object.values(proposal.checks).every(Boolean)));
 return {mode:'HELD_FACULTY_REVIEW_PROPOSAL',packetDigest:packet.packetDigest,language:proposal.language,proposalDigest:hash(proposal),status:'REVIEWER_AND_EVIDENCE_AUTHENTICATION_REQUIRED',productionAuthorized:false,publicationAuthorized:false,independentReviewVerified:false};
}
