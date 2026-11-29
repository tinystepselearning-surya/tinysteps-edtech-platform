// Local synthetic CRM lifecycle through existing P08F protected routes.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
export const crmOperations=Object.freeze(['crm-campus-preferences','crm-context','crm-board','crm-list','crm-intake','crm-duplicates','crm-profile','crm-qualify','crm-reopen','crm-case','crm-pipeline','crm-assign','crm-schedule','crm-reschedule','crm-complete','crm-transition','crm-guidance','crm-recommend','crm-visit','crm-resolve-visit','crm-readiness']);
export async function verifyCrmLifecycle({post,handle,scope,other,config,campusId}){
 const base={organisationId:scope.organisationId,channel:scope.channel},otherBase={organisationId:other.organisationId,channel:other.channel};
 const call=async(path,input,expected=200)=>{const r=await post(path,input,handle);assert.equal(r.status,expected,path);return r.json();};
 const cmd=(extra,version=1)=>({...base,version,requestId:randomUUID(),expectedGrantRevision:1,...extra});
 const page={limit:10,after:null},familyReference=randomUUID(),prospectReference=randomUUID();
 const fields={source:'website',interestTrack:'mpc',familyReference,prospectReference,campusPreference:campusId,campaignReference:null,consentScenario:'sample-affirmed',leadId:null,expectedRevision:null,separateReason:null};
 const first=cmd({...fields,submissionReference:randomUUID()},2),lead=await call('crm-intake',first);
 assert.deepEqual(await call('crm-intake',first),lead);
 await call('crm-intake',{...first,source:'telephone'},403);
 await call('crm-intake',{...first,requestId:randomUUID(),submissionReference:randomUUID(),phone:'fictional-not-allowed'},403);
 const duplicate=await call('crm-duplicates',{...base,familyReference,prospectReference,...page});assert.ok(duplicate.candidates.some(x=>x.leadId===lead.leadId&&x.match==='same-synthetic-prospect'));
 const repeat=await call('crm-intake',cmd({...fields,submissionReference:randomUUID(),source:'whatsapp',consentScenario:'sample-declined',leadId:lead.leadId,expectedRevision:lead.revision},2));
 const profile=await call('crm-profile',{...base,leadId:lead.leadId});assert.equal(profile.inquiryCount,2);assert.equal(profile.marketingAuthorized,false);assert.equal(profile.contactVerified,false);assert.equal(profile.consentVerified,false);
 await call('crm-profile',{...otherBase,leadId:lead.leadId},403);
 const q=await call('crm-qualify',cmd({leadId:lead.leadId,expectedRevision:repeat.revision,decision:'ready-for-case-review'})),ac=await call('crm-case',cmd({leadId:lead.leadId,expectedRevision:q.revision}));
 const op=(expectedRevision,extra)=>cmd({admissionCaseId:ac.admissionCaseId,expectedRevision,...extra});
 const roster=await call('crm-pipeline',{...base,kind:'roster',admissionCaseId:null,...page}),counsellor=roster.records.find(x=>x.campusId===campusId);assert.ok(counsellor);
 await call('crm-assign',op(0,{counsellorId:counsellor.counsellorId}));await call('crm-transition',op(1,{destination:'counselling-review',reason:'begin-review'}));
 const dueAt=new Date(Math.floor(Date.now()/1000)*1000+86400000).toISOString(),task=await call('crm-schedule',op(2,{taskType:'counselling-review',dueAt}));
 await call('crm-complete',op(3,{taskId:task.taskId,expectedTaskRevision:1,outcome:'sample-completed'}));await call('crm-transition',op(4,{destination:'recommendation-review',reason:'counselling-reviewed'}));
 const rec=await call('crm-recommend',op(5,{offeringDraftId:config.offering,offeringRevision:1,intakeDraftId:config.intake,intakeRevision:1,feeDraftId:config.fee,feeRevision:1,referenceDay:'2027-02-01',reason:'sample-interest-aligned'}));assert.equal(rec.revision,6);
 let revision=6,visitDisposition='online-not-applicable';
 if(scope.channel==='physical'){const visit=await call('crm-visit',op(6,{recommendationId:rec.recommendationId,dueAt}));await call('crm-transition',op(7,{destination:'closed-review',reason:'sample-withdrawn'}),403);await call('crm-resolve-visit',op(7,{visitId:visit.visitId,expectedVisitRevision:1,outcome:'sample-completed'}));revision=8;visitDisposition='sample-visit-completed';}else await call('crm-visit',op(6,{recommendationId:rec.recommendationId,dueAt}),403);
 const ready=await call('crm-readiness',op(revision,{recommendationId:rec.recommendationId,visitDisposition,checklist:{academicPathReviewed:true,feeTermsReviewed:true,informationRequirementsReviewed:true}}));assert.equal(ready.readinessState,'review-held');assert.equal(ready.applicationSubmitted,false);assert.equal(ready.seatsReserved,false);
 const history=await call('crm-guidance',{...base,admissionCaseId:ac.admissionCaseId,kind:'readiness',...page});assert.equal(history.records.length,1);
 await call('crm-guidance',{...otherBase,admissionCaseId:ac.admissionCaseId,kind:'readiness',...page},403);
 const board=await call('crm-board',{...base,...page});assert.equal(board.records.length,1);assert.equal(board.records[0].admissionCaseId,ac.admissionCaseId);
 return {channel:scope.channel,intake:true,exactReplay:true,duplicateCandidate:true,repeatEnquiry:true,contactAndMarketingHeld:true,crossScopeDenied:true,qualification:true,heldCase:true,counsellor:true,task:true,recommendation:true,visit:scope.channel==='physical'?'RESOLVED_REVIEW':'NOT_APPLICABLE',readiness:'review-held',applicationSubmitted:false,seatsReserved:false};
}
