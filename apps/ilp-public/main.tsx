import * as React from 'react';
import {createRoot} from 'react-dom/client';
const params=new URLSearchParams(window.location.search),lab=params.get('lab'),host=document.getElementById('ilp-public-root')!;
async function mount(){
 if(lab==='exam'){
  const [{ExamStudio},{curriculumEntry}]=await Promise.all([import('../../packages/interactive-learning/ui/ExamStudio.tsx'),import('../../packages/interactive-learning/curriculum/bridge.ts')]);
  const entry=curriculumEntry(params.get('chapter'));
  document.body.dataset.ilpWorkspace='exam';
  createRoot(host).render(<ExamStudio publicLearning initialCurriculumUnit={entry?.unitId} initialPathway={entry?.pathway??params.get('pathway')??undefined} initialLab={entry?undefined:params.get('concept')??undefined} initialAssessment={params.get('view')==='assessment'} initialReview={params.get('view')==='review'}/>);
 }else if(lab==='builder'){
  const {BlockBuilder}=await import('../../packages/interactive-learning/ui/BlockBuilder.tsx');
  createRoot(host).render(<BlockBuilder examHref="?lab=exam"/>);
 }
}
void mount().catch(()=>{const p=document.createElement('p');p.setAttribute('role','alert');p.textContent='The interactive tool could not load. Please refresh or return to the Learning Lab.';host.prepend(p);});
