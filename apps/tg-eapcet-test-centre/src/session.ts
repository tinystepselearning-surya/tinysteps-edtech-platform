// Shared synchronous attempt restoration; UI modules can be loaded on demand.
import {restoreAttempt,type TestPlan,type Attempt,type SavedAttempt} from '../../../packages/academy/tg-eapcet/test-centre.ts';
// No cross-visit learner history. Use only this tab's temporary session storage.
const legacyProgressKey='tg-eapcet-local-progress-v1';
export const progressKey='tg-eapcet-session-progress-v1';
export function readSessionProgress():string|null{
 // Retire only the former Academy learner-history key; never clear unrelated storage.
 try{localStorage.removeItem(legacyProgressKey);}catch{}
 return sessionStorage.getItem(progressKey);
}
export const storageKey='tg-eapcet-draft-attempt-v1';
export type Session={plan:TestPlan;attempt:Attempt;saved:SavedAttempt};
export function readTestSession():Session|null{try{const raw=sessionStorage.getItem(storageKey);if(!raw)return null;const saved=JSON.parse(raw) as SavedAttempt;return {...restoreAttempt(saved,Date.now()),saved};}catch{return null;}}
