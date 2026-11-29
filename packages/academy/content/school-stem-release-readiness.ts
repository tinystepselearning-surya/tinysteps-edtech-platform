import {chapters} from './school-stem-curriculum.ts';
import {reconciliationStatus} from './school-stem-curriculum-evidence.ts';
import {inspectLessonLibrary} from './school-stem-lesson-quality.ts';
import {academicQualityStatus} from './school-stem-bank-quality.ts';
import {isPublicRoute} from '../site/public-routes.ts';
export function stemReleaseReadiness(){
 const a=academicQualityStatus(6),b=academicQualityStatus(7);
 const unresolved=chapters.filter(c=>c.sourceStatus==='catalogue-provisional').map(c=>({chapterId:c.id,topic:c.topic,source:c.source}));
 const supplementary=reconciliationStatus(6).corroborated+reconciliationStatus(7).corroborated;
 const lessonAudit=inspectLessonLibrary();
 const gates=[
 {id:'structural',status:a.issues.length+b.issues.length===0?'passed':'blocked',detail:'Runtime inventory field checks only'},
 {id:'objective',status:a.remainingObjective+b.remainingObjective===0?'passed':'blocked',detail:(a.remainingObjective+b.remainingObjective)+' objective answers remain for academic re-solve'},
 {id:'written',status:a.writtenPending+b.writtenPending===0?'passed':'blocked',detail:(a.writtenPending+b.writtenPending)+' written tasks remain for AI review'},
 {id:'curriculum',status:unresolved.length===0?'pending':'blocked',detail:unresolved.length+' provisional primary references; '+supplementary+' government-backed title corroborations; print sections and competencies still pending'},
 {id:'lesson-quality',status:lessonAudit.issues.length?'blocked':'pending',detail:lessonAudit.issues.length+' structural findings; '+lessonAudit.proseReviewed+' AI source-prose reviews; independent faculty and classroom acceptance pending'},
 {id:'visual-acceptance',status:'pending',detail:'Source model review recorded; independent visual, keyboard and screen-reader acceptance pending'},
 {id:'assessment-quality',status:'pending',detail:'Numeric-equivalence and lexical-overlap triage available; faculty disposition, semantic uniqueness and distractor quality acceptance pending'},
 {id:'faculty',status:'pending',detail:'Named faculty sign-off on content and assessment quality not recorded'},
 {id:'permissions',status:'pending',detail:'Source-link and content-rights review not recorded'},
 {id:'accessibility',status:'pending',detail:'Manual keyboard, screen-reader and visual accessibility acceptance not recorded'},
 {id:'technical',status:'pending',detail:'Exact-head CI and manual acceptance must be verified externally; do not infer from this module'},
 {id:'release',status:'pending',detail:'Explicit release approval and deployment authorization not recorded'}
 ] as const;
 return {eligible:false,publicRoute:isPublicRoute('foundation'),gates,unresolved,objectiveChecked:a.independentlyChecked+b.independentlyChecked,writtenReviewed:a.writtenReviewed+b.writtenReviewed};
}
