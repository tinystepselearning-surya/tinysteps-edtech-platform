import {chapters} from './school-stem-curriculum.ts';
import {academicQualityStatus} from './school-stem-bank-quality.ts';
import {isPublicRoute} from '../site/public-routes.ts';
export function stemReleaseReadiness(){
 const a=academicQualityStatus(6),b=academicQualityStatus(7);
 const unresolved=chapters.filter(c=>c.sourceStatus==='catalogue-provisional').map(c=>({chapterId:c.id,topic:c.topic,source:c.source}));
 const gates=[
 {id:'structural',status:a.issues.length+b.issues.length===0?'passed':'blocked',detail:'Runtime inventory field checks only'},
 {id:'objective',status:a.remainingObjective+b.remainingObjective===0?'passed':'blocked',detail:(a.remainingObjective+b.remainingObjective)+' objective answers remain for academic re-solve'},
 {id:'written',status:a.writtenPending+b.writtenPending===0?'passed':'blocked',detail:(a.writtenPending+b.writtenPending)+' written tasks remain for AI review'},
 {id:'curriculum',status:unresolved.length===0?'pending':'blocked',detail:unresolved.length+' provisional references; print-edition and competency reconciliation required'},
 {id:'faculty',status:'pending',detail:'Named faculty sign-off on content and assessment quality not recorded'},
 {id:'permissions',status:'pending',detail:'Source-link and content-rights review not recorded'},
 {id:'accessibility',status:'pending',detail:'Manual keyboard, screen-reader and visual accessibility acceptance not recorded'},
 {id:'technical',status:'pending',detail:'Exact-head CI and manual acceptance must be verified externally; do not infer from this module'},
 {id:'release',status:'pending',detail:'Explicit release approval and deployment authorization not recorded'}
 ] as const;
 return {eligible:false,publicRoute:isPublicRoute('foundation'),gates,unresolved,objectiveChecked:a.independentlyChecked+b.independentlyChecked,writtenReviewed:a.writtenReviewed+b.writtenReviewed};
}
