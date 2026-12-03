// Shared response policy for authenticated editorial operations. Never return raw backend messages.
import {EditorialAuthenticationRequired,EditorialVersionConflict} from './editorial-founder-service.mjs';
const validationMessages=Object.freeze({
 'Incomplete article':'Complete the title, summary and article sections before approval.',
 'Editorial record too large':'The saved article exceeds the safe content size. Shorten or split the content before saving.',
 'Editorial transaction write capacity exceeded':'This change exceeds the safe transaction budget. No partial update was saved.',
 'Editorial transaction read capacity exceeded':'This review exceeds the safe transaction budget. No partial review is available.',
 'Publication review exceeds safe payload capacity; partitioned release validation required':'The publication inventory is too large for one consistent review. Partitioned review is required before release.',
 'Publication review exceeds safe single-transaction capacity; partitioned release validation required':'The publication inventory exceeds the article count limit. Partitioned review is required before release.',
 'Unresolved research evidence':'Add valid research references, a direct answer, practical application and limitations.',
 'Invalid article questions':'Complete each question and answer or remove the unfinished entry.',
 'Foundational comparison has changed':'The saved article or foundational source has changed. Compare again before applying corrections.',
 'Select valid foundational corrections':'Select one or more current differences before applying corrections.',
 'Foundational article requires ten questions':'This foundational article requires exactly ten completed questions before review or approval. You can save incomplete drafts.',
 'Duplicate or empty editorial question':'Use distinct, meaningful questions and answers; remove duplicated questions before review.',
 'Foundational questions require distinct answers and question marks':'Each foundational question needs its own answer and a question mark.' ,
 'Invalid Academy resource selections':'Choose up to eight distinct Academy resources and complete their learning explanations before approval.',
 'Unresolved Academy resource selection':'A selected Academy resource is no longer in the current catalogue. Remove it or select its current version, then save and review again.',
 'Exam facts missing, stale, unverified or wrong examination year':'Select current official evidence for the stated examination year.',
 'Invalid draft evidence scope':'Select a valid year and registered official evidence, or choose evergreen.',
 'Evergreen scope cannot carry exam facts':'Remove examination-year facts from evergreen articles.',
 'Explicit founder consent for this reviewed revision and reviewing administrator required':'The assigned founder must authorize delegation for this saved revision and its reviewing administrator.',
 'Founder-approved revision required for release':'The current revision requires founder approval before release preparation.',
 'Invalid draft article':'Check the draft title, summary and section lengths.',
 'Unsupported article edit':'Only the supported article fields can be edited.',
 'Evidence registry changed; submit a fresh article review':'Official or research source evidence has changed. Save a new revision and submit it for review again.',
 'Translation workflow unavailable':'Check the current English revision and translation status before continuing.',
 'Translation content too large':'Shorten the translation to fit the safe content limit.',
 'Complete Telugu fields required':'Complete all Telugu article fields before submission.',
 'Translate every article section':'Translate every English section in its saved order.',
 'Translate every question':'Translate every saved question and answer.',
 'Translate every selected Academy resource':'Translate all selected Academy resource labels and explanations.',
 'Complete Telugu resource labels and explanations required':'Complete the Telugu labels and explanations for every learning resource.',
 'Translation resource identity or order mismatch':'Keep the original English resource identities and order.'
});
export function editorialErrorResponse(e){
 if(e instanceof EditorialAuthenticationRequired)return {status:401,body:{code:'REAUTH_REQUIRED',error:'Sign in again to continue.'}};
 if(e instanceof EditorialVersionConflict)return {status:409,body:{code:'VERSION_CONFLICT',error:'The saved blog changed. Review the latest revision before retrying. Unsaved edits have not been automatically resubmitted.'}};
 if(Object.hasOwn(validationMessages,e?.message))return {status:422,body:{code:'VALIDATION',error:validationMessages[e.message]}};
 // Firestore transient statuses: outcome may be uncertain; do not promise rollback or retry automatically.
 if([4,8,10,14,'DEADLINE_EXCEEDED','RESOURCE_EXHAUSTED','ABORTED','UNAVAILABLE'].includes(e?.code))return {status:503,body:{code:'REQUEST_UNCONFIRMED',error:'The request could not be confirmed. Check the saved revision before retrying. Do not submit the same change automatically.'}};
 return {status:403,body:{error:'Operation unavailable'}};
}
