import type {ReviewView} from '../../../packages/academy/site/review-routes';
const loaders={
 learn:()=>import('../../master-data-lab/src/LearningWorkspace'),
 resources:()=>import('../../master-data-lab/src/ResourceWorkspace'),
 knowledge:()=>import('../../master-data-lab/src/KnowledgeWorkspace'),
 academic:()=>import('../../master-data-lab/src/AcademicResourcePage'),
 revision:()=>import('../../master-data-lab/src/StudentRevisionWorkspace'),
 bank:()=>import('../../master-data-lab/src/QuestionBankWorkspace'),
 timed:()=>import('../../master-data-lab/src/TestCentreWorkspace'),
 performance:()=>import('../../master-data-lab/src/PerformanceWorkspace'),
 practice:()=>import('../../master-data-lab/src/PracticeWorkspace')
};
type ModuleKey=keyof typeof loaders;
export type LoadedViews=Partial<{[K in ModuleKey]:Awaited<ReturnType<typeof loaders[K]>>}>;
function moduleFor(view:ReviewView):ModuleKey|undefined{
 if(view==='learn'||view==='resources'||view==='practice'||view==='performance')return view;
 if(view==='exam-guide'||view.startsWith('subject-')||view.startsWith('chapter-'))return 'knowledge';
 if(view.startsWith('concept-')||view.startsWith('solved-'))return 'academic';
 if(view==='revision'||view==='concepts')return 'revision';
 if(view==='question-bank'||view==='daily-practice')return 'bank';
 if(view==='test-centre')return 'timed';
}
export async function loadView(view:ReviewView):Promise<LoadedViews>{const key=moduleFor(view);return key?{[key]:await loaders[key]()} as LoadedViews:{};}
