// W06c: internal UX only. No real contact input, network, persistence, consent authority or record creation.
import type {Page,Partner} from './catalogue';
export const choices=[
 ['mpc','Intermediate MPC'],['bipc','Intermediate BiPC'],['mec','Intermediate MEC'],['cec','Intermediate CEC'],
 ['jee','MPC with JEE Main & Advanced'],['neet','BiPC with NEET-UG'],['tg-eapcet','TG EAPCET preparation'],['undecided','Help me choose']
] as const;
export const contacts=[['sample-contact-a','Sample adult A'],['sample-contact-b','Sample adult B']] as const;
export type Draft={programme:string;campus:string;relationship:string;channel:string;contact:string;consent:boolean};
export type State={step:1|2|3|4;draft:Draft;error:string};
export type Event={type:'set';field:Exclude<keyof Draft,'consent'>;value:string}|{type:'consent';value:boolean}|{type:'next'|'back'|'submit'|'reset'};
const blank=(page:Page,partner:Partner):Draft=>({programme:page.programme&&choices.some(x=>x[0]===page.programme?.slug)?page.programme.slug:'',campus:page.campus&&partner.campuses.some(c=>c.id===page.campus?.id)?page.campus.id:'',relationship:'',channel:'',contact:'',consent:false});
export function initial(page:Page,partner:Partner):State{
 if(page.partner?.id!==partner.id||!['guidance','campus','programme'].includes(page.kind))throw Error('Unsupported review context');
 return {step:1,draft:blank(page,partner),error:''};
}
export function academicError(d:Draft,p:Partner):string{
 if(!choices.some(x=>x[0]===d.programme))return 'Choose an academic pathway or select Help me choose.';
 if(d.campus!==''&&!p.campuses.some(c=>c.id===d.campus))return 'Choose a campus from this institution.';
 return '';
}
export function contactError(d:Draft):string{
 if(d.relationship==='minor-self')return 'Please ask a parent or legal guardian to complete this enquiry.';
 if(!['adult-self','adult-guardian'].includes(d.relationship))return 'Choose who is making the enquiry.';
 if(!['phone','email'].includes(d.channel))return 'Choose one preferred contact method.';
 if(!contacts.some(c=>c[0]===d.contact))return 'Choose a fictional adult contact for this review.';
 return '';
}
export function transition(s:State,event:Event,page:Page,p:Partner):State{
 if(event.type==='reset')return initial(page,p);
 if(s.step===4)return s;
 if(event.type==='set'){
  const {field,value}=event;
  const allowed=field==='programme'?s.step===1&&choices.some(x=>x[0]===value):field==='campus'?s.step===1&&(value===''||p.campuses.some(c=>c.id===value)):field==='relationship'?s.step===2&&['','adult-self','adult-guardian','minor-self'].includes(value):field==='channel'?s.step===2&&['','phone','email'].includes(value):field==='contact'?s.step===2&&(value===''||contacts.some(x=>x[0]===value)):false;
  if(!allowed)return s;
  const d={...s.draft,[field]:value,consent:false};
  if(field==='relationship'&&value!==s.draft.relationship){d.channel='';d.contact='';}
  if(field==='channel'&&value!==s.draft.channel)d.contact='';
  return {...s,draft:d,error:''};
 }
 if(event.type==='consent')return s.step===3&&typeof event.value==='boolean'?{...s,draft:{...s.draft,consent:event.value},error:''}:s;
 if(event.type==='back')return s.step===1?s:{...s,step:s.step===3?2:1,draft:{...s.draft,consent:false},error:''};
 if(event.type==='next'){
  if(s.step===1){const error=academicError(s.draft,p);return error?{...s,error}:{...s,step:2,error:''};}
  if(s.step===2){const error=academicError(s.draft,p)||contactError(s.draft);return error?{...s,error}:{...s,step:3,error:''};}
 }
 if(event.type==='submit'&&s.step===3){
  const error=academicError(s.draft,p)||contactError(s.draft)||(!s.draft.consent?'Acknowledge the sample notice before completing this review.':'');
  return error?{...s,error}:{...s,step:4,draft:blank(page,p),error:''};
 }
 return s;
}
