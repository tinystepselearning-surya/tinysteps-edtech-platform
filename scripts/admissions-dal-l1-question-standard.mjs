// L1-01: shared saved-revision question policy; no mutation of legacy evidence/digests.
import {academicSlugs} from './admissions-dal-r10-academic.mjs';
const normalized=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function editorialQuestionStandard(slug){
 return academicSlugs.includes(slug)?{required:10,maximum:10,kind:'foundational'}:{required:null,maximum:30,kind:'general'};
}
export function validateEditorialQuestionStandard(slug,questions){
 const policy=editorialQuestionStandard(slug);
 if(policy.required!==null&&questions.length!==policy.required)throw Error('Foundational article requires ten questions');
 const values=questions.map(q=>normalized(q.q)),answers=questions.map(q=>normalized(q.a));
 if(values.some(v=>!v)||answers.some(v=>!v)||new Set(values).size!==values.length)throw Error('Duplicate or empty editorial question');
 if(policy.kind==='foundational'&&(new Set(answers).size!==answers.length||questions.some(q=>!q.q.trim().endsWith('?'))))throw Error('Foundational questions require distinct answers and question marks');
 return policy;
}
