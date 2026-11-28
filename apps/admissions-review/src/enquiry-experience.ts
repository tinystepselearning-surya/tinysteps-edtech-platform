// W06c.1: single-view UX review. Only allowlisted fictional choices; no real PII or network.
import type {Page,Partner} from './catalogue';
export const choices=[
 ['mpc','Intermediate MPC'],['bipc','Intermediate BiPC'],['mec','Intermediate MEC'],['cec','Intermediate CEC'],
 ['jee','MPC with JEE Main & Advanced'],['neet','BiPC with NEET-UG'],['tg-eapcet','TG EAPCET preparation'],['undecided','Help me choose']
] as const;
export const parentSamples=[['sample-parent-a','Sample parent A'],['sample-parent-b','Sample parent B']] as const;
export const studentSamples=[['sample-student-a','Sample student A'],['sample-student-b','Sample student B']] as const;
export const mobileSamples=[['sample-mobile-a','+91 ••••• ••101 (sample)'],['sample-mobile-b','+91 ••••• ••202 (sample)']] as const;
export type Draft={parentName:string;studentName:string;mobile:string;programme:string;campus:string};
export type State={draft:Draft;completed:boolean;message:string;showMessage:boolean;error:string};
export type Event={type:'set';field:keyof Draft;value:string}|{type:'submit'|'reset'|'preview-message'};
const blank=(page:Page,partner:Partner):Draft=>({parentName:'',studentName:'',mobile:'',programme:page.programme&&choices.some(x=>x[0]===page.programme?.slug)?page.programme.slug:'',campus:page.campus&&partner.campuses.some(c=>c.id===page.campus?.id)?page.campus.id:''});
export function initial(page:Page,partner:Partner):State{
 if(page.partner?.id!==partner.id||!['guidance','campus','programme'].includes(page.kind))throw Error('Unsupported review context');
 return {draft:blank(page,partner),completed:false,message:'',showMessage:false,error:''};
}
const inList=(list:readonly (readonly [string,string])[],v:string)=>list.some(x=>x[0]===v);
export function validationError(d:Draft,p:Partner):string{
 if(!inList(parentSamples,d.parentName))return 'Choose a sample parent name.';
 if(!inList(studentSamples,d.studentName))return 'Choose a sample student name.';
 if(!inList(mobileSamples,d.mobile))return 'Choose a sample mobile number.';
 if(!inList(choices,d.programme))return 'Choose an academic programme or select Help me choose.';
 if(d.campus!==''&&!p.campuses.some(c=>c.id===d.campus))return 'Choose a campus from this institution.';
 return '';
}
function sampleMessage(d:Draft,p:Partner){
 return ['SAMPLE ONLY — not a submitted enquiry','Hello, I would like to discuss admission at '+p.name+'.','Parent name: '+parentSamples.find(x=>x[0]===d.parentName)![1],'Student name: '+studentSamples.find(x=>x[0]===d.studentName)![1],'Mobile: '+mobileSamples.find(x=>x[0]===d.mobile)![1],'Programme: '+choices.find(x=>x[0]===d.programme)![1],'Preferred campus: '+(p.campuses.find(x=>x.id===d.campus)?.name??'Help me choose')].join('\n');
}
export function transition(s:State,event:Event,page:Page,p:Partner):State{
 if(event.type==='reset')return initial(page,p);
 if(s.completed)return event.type==='preview-message'?{...s,showMessage:!s.showMessage}:s;
 if(event.type==='set'){
  const {field,value}=event;
  const allowed=field==='parentName'?inList(parentSamples,value):field==='studentName'?inList(studentSamples,value):field==='mobile'?inList(mobileSamples,value):field==='programme'?inList(choices,value):field==='campus'?value===''||p.campuses.some(c=>c.id===value):false;
  if(!allowed)return s;
  return {...s,draft:{...s.draft,[field]:value},error:''};
 }
 if(event.type==='submit'){
  const error=validationError(s.draft,p);
  return error?{...s,error}:{...s,draft:blank(page,p),completed:true,message:sampleMessage(s.draft,p),showMessage:false,error:''};
 }
 return s;
}
