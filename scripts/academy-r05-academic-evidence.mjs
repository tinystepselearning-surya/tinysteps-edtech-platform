// Evidence ledger: source inventory, not faculty approval or current-cycle certification.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export function writeAcademicEvidence(root,out,sourceHead){
 const input=(path)=>{const bytes=readFileSync(join(root,path));return {path,sha256:createHash('sha256').update(bytes).digest('hex'),data:JSON.parse(bytes.toString('utf8'))};};
 const jee=input('packages/academy/knowledge/jee-main-2026-reference.json'),advanced=input('packages/academy/advanced/syllabus-registry-2026.json'),neet=input('packages/academy/neet/registry.json'),tg=input('packages/academy/tg-eapcet/registry.json'),ap=input('packages/academy/knowledge/ap-eapcet-2026-crosswalk.json');
 const rows=[
  {programme:'jee-main',referenceCycle:jee.data.cycle,units:jee.data.units.length,concepts:jee.data.concepts.length,status:jee.data.status,sourcePaths:[jee.path],sources:jee.data.sources},
  {programme:'jee-advanced',referenceCycle:advanced.data.referenceCycle,chapters:advanced.data.chapters.length,objectives:advanced.data.chapters.reduce((n,c)=>n+c.objectives.length,0),status:advanced.data.scope,sourcePaths:[advanced.path],sources:advanced.data.source},
  {programme:'neet',referenceCycle:neet.data.referenceCycle,units:neet.data.units.length,biologyChapters:neet.data.chapters.length,status:neet.data.currentCycleStatus,sourcePaths:[neet.path],sources:neet.data.source},
  {programme:'tg-eapcet',referenceCycle:tg.data.referenceCycle,chapters:tg.data.chapters.length,status:tg.data.sourceStatus,sourcePaths:[tg.path],sources:tg.data.sources},
  {programme:'ap-eapcet',referenceCycle:ap.data.referenceCycle,units:ap.data.units.length,status:ap.data.headingInventoryComplete?'historical heading inventory; clause coverage pending':'historical inventory incomplete',sourcePaths:[ap.path],sources:ap.data.sources},
  {programme:'school-stem',developedGrades:[6,7],plannedGrades:[8,9,10],status:'curriculum catalogue and chapter-specific evidence; direct clause verification varies',sourcePaths:['packages/academy/content/school-stem-curriculum.ts','packages/academy/content/school-stem-curriculum-evidence.ts']}
 ];
 assert.equal(rows.length,6);
 const ledger={mode:'SOURCE_INVENTORY_NOT_ACADEMIC_CERTIFICATION',sourceHead,publicIndexingOwnerDirected:true,currentCycleVerified:false,independentFacultyApproved:false,rows:rows.map(r=>({...r,currentCycleVerification:'pending',independentFacultyReview:'pending',questionSolutionReview:'pending',indexEligibilityIsNotAcademicApproval:true,sourceHashes:r.sourcePaths.map(path=>({path,sha256:createHash('sha256').update(readFileSync(join(root,path))).digest('hex')}))}))};
 writeFileSync(join(out,'academic-evidence.json'),JSON.stringify(ledger,null,2)+'\n');
 return ledger;
}
