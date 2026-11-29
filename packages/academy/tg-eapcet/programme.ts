import registry from './registry.json' with {type:'json'};
// Phase 22A.1: isolated, local authoring and assessment preview. Not publication authority.
export const subjects=['mathematics','physics','chemistry','botany','zoology'] as const;
export type Subject=typeof subjects[number];
export type Stream='engineering'|'agriculture-pharmacy';
export const reference={
 exam:'tg-eapcet',referenceCycle:2026,targetCycle:2027,
 currentCycleVerified:false,publicationReady:false,
 syllabusScope:'Telangana Intermediate first and second year',
 sourceStatus:'historical documents on third-party mirrors; official portal unavailable at review',
 checkedOn:'2026-11-29',
 officialPortal:'https://eapcet.tgche.ac.in/',
 sources:{
 engineering:'https://static.collegedekho.com/media/uploads/2026/02/19/syllabus-e.pdf',
 agriculturePharmacy:'https://static.collegedekho.com/media/uploads/2026/02/19/syllabus-ap.pdf',
 engineeringBooklet:'https://cdn.testbook.com/1771489153550-05%20I%20Booklet%20-%20E%20-%202026.pdf/1771489155.pdf',
 agriculturePharmacyBooklet:'https://cdn.testbook.com/1771489182566-06%20I%20Booklet%20-%20AP%20-%202026.pdf/1771489184.pdf'
 }
} as const;
const profiles={
 engineering:{mathematics:80,physics:40,chemistry:40,botany:0,zoology:0},
 'agriculture-pharmacy':{mathematics:0,physics:40,chemistry:40,botany:40,zoology:40}
} as const;
export function examProfile(stream:Stream){
 if(!Object.hasOwn(profiles,stream))throw Error('Unknown TG EAPCET stream');
 return {stream,questions:160,durationSeconds:10800,correct:1,incorrect:0,unanswered:0,format:'single-choice' as const,quotas:{...profiles[stream]},referenceCycle:2026,currentCycleVerified:false};
}
export type Chapter={id:string;subject:Subject;title:string;objective:string;revision:string;reuseCandidate:'jee-main'|'neet-ug';sourcePage:number;sourceStream:Stream};
export const chapters:readonly Chapter[]=[
 {id:'tg-functions',subject:'mathematics',title:'Functions',objective:'Find domains, ranges and inverses of real functions.',revision:'For a one-to-one function, solve y=f(x) for x to find the inverse; restrict the domain as required.',reuseCandidate:'jee-main',sourcePage:1,sourceStream:'engineering'},
 {id:'tg-linear-motion',subject:'physics',title:'Motion in a straight line',objective:'Apply constant-acceleration equations with a consistent sign convention.',revision:'Use v=u+at and s=ut+at²/2 only for constant acceleration; displacement is signed.',reuseCandidate:'jee-main',sourcePage:5,sourceStream:'engineering'},
 {id:'tg-atomic-structure',subject:'chemistry',title:'Atomic structure',objective:'Relate quantum numbers and orbital capacities.',revision:'A subshell with quantum number l has 2l+1 orbitals; each orbital holds at most two electrons.',reuseCandidate:'jee-main',sourcePage:15,sourceStream:'agriculture-pharmacy'},
 {id:'tg-plant-reproduction',subject:'botany',title:'Plant reproduction',objective:'Distinguish fertilisation products and their ploidy.',revision:'In typical angiosperms, syngamy forms a diploid zygote; triple fusion produces a triploid primary endosperm nucleus.',reuseCandidate:'neet-ug',sourcePage:1,sourceStream:'agriculture-pharmacy'},
 {id:'tg-circulation',subject:'zoology',title:'Human circulation',objective:'Calculate cardiac output and trace blood flow.',revision:'Cardiac output equals heart rate times stroke volume. Pulmonary arteries carry blood away from the heart to the lungs.',reuseCandidate:'neet-ug',sourcePage:6,sourceStream:'agriculture-pharmacy'}
];
export type Question={id:string;chapterId:string;subject:Subject;stem:string;choices:readonly [string,string,string,string];correctIndex:0|1|2|3;solution:string;review:'draft';targetSeconds:number};
function q(id:string,chapterId:string,subject:Subject,stem:string,choices:Question['choices'],correctIndex:Question['correctIndex'],solution:string):Question{return {id,chapterId,subject,stem,choices,correctIndex,solution,review:'draft',targetSeconds:60};}
export const questions:readonly Question[]=[
 q('tg-math-001','tg-functions','mathematics','For f(x)=3x−7, what is f⁻¹(8)?',['3','5','15','17'],1,'Solve 3x−7=8, giving 3x=15 and x=5.'),
 q('tg-math-002','tg-functions','mathematics','What is the real domain of f(x)=√(5−2x)?',['x ≥ 5/2','All real x','x ≤ 5/2','x ≠ 5/2'],2,'The radicand must be nonnegative: 5−2x ≥ 0, so x ≤ 5/2. Equality is allowed.'),
 q('tg-phys-001','tg-linear-motion','physics','A particle starts at 4 m/s and accelerates uniformly at 3 m/s² for 2 s. What is its final speed?',['10 m/s','7 m/s','14 m/s','6 m/s'],0,'Apply v=u+at=4+3×2=10 m/s.'),
 q('tg-phys-002','tg-linear-motion','physics','A particle starts from rest and accelerates at 2 m/s² for 5 s. What distance does it cover?',['5 m','10 m','50 m','25 m'],3,'With u=0 and constant acceleration, s=at²/2=2×25/2=25 m.'),
 q('tg-chem-001','tg-atomic-structure','chemistry','How many orbitals are present in a d subshell?',['3','5','7','10'],1,'For d, l=2. The number of orbitals is 2l+1=5; ten is the maximum electron count.'),
 q('tg-chem-002','tg-atomic-structure','chemistry','What is the maximum number of electrons in the third principal shell?',['8','10','18','32'],2,'The shell capacity is 2n². For n=3, this is 2×9=18.'),
 q('tg-bot-001','tg-plant-reproduction','botany','In a typical diploid angiosperm, one male gamete fuses with two haploid polar nuclei. What is the ploidy of the primary endosperm nucleus?',['3n','2n','n','4n'],0,'The three haploid nuclei contribute one set each: n+n+n=3n.'),
 q('tg-bot-002','tg-plant-reproduction','botany','Which structure normally develops into the seed after fertilisation in a flowering plant?',['Ovary wall','Stigma','Anther','Ovule'],3,'The fertilised ovule develops into the seed; the ovary usually develops into the fruit.'),
 q('tg-zoo-001','tg-circulation','zoology','A heart beats 75 times per minute with a stroke volume of 80 mL. What is its cardiac output?',['0.6 L/min','6 L/min','60 L/min','1.55 L/min'],1,'Cardiac output =75×80=6000 mL/min=6 L/min.'),
 q('tg-zoo-002','tg-circulation','zoology','Which vessel transports blood from the right ventricle towards the lungs?',['Aorta','Pulmonary vein','Pulmonary artery','Superior vena cava'],2,'The pulmonary artery carries blood from the right ventricle towards the lungs; pulmonary veins return it to the left atrium.')
];
export function validateInventory(items:readonly Question[]=questions){
 const ids=new Set<string>(),stems=new Set<string>();
 for(const item of items){
  const ch=registry.chapters.find(c=>c.id===item.chapterId);
  const stem=item.stem.trim().replace(/\s+/g,' ');
  if(!ch||ch.subject!==item.subject||!/^tg-[a-z]+-\d{3}$/.test(item.id)||ids.has(item.id)||!stem||stems.has(stem)||item.choices.length!==4||new Set(item.choices.map(x=>x.trim().toLowerCase())).size!==4||item.choices.some(x=>!x.trim())||!Number.isInteger(item.correctIndex)||item.correctIndex<0||item.correctIndex>3||!item.solution.trim()||item.review!=='draft'||!Number.isInteger(item.targetSeconds)||item.targetSeconds<=0)throw Error('Invalid or duplicate TG EAPCET draft: '+item.id);
  ids.add(item.id);stems.add(stem);
 }
}
export function planFullMock(stream:Stream,items:readonly Question[]=questions){
 validateInventory(items);const p=examProfile(stream);
 const cells=subjects.filter(s=>p.quotas[s]>0).map(subject=>{
  const eligible=items.filter(q=>q.subject===subject).sort((a,b)=>a.id.localeCompare(b.id));
  const selected=eligible.slice(0,p.quotas[subject]);
  return {subject,required:p.quotas[subject],available:eligible.length,selected,missing:p.quotas[subject]-selected.length};
 });
 const missing=cells.reduce((n,c)=>n+c.missing,0);
 return {profile:p,cells,missing,complete:missing===0,publicationReady:false as const};
}
export function planChapterDrill(stream:Stream,chapterId:string,limit:number,items:readonly Question[]=questions){
 validateInventory(items);const p=examProfile(stream),ch=registry.chapters.find(c=>c.id===chapterId);
 const subject=subjects.find(s=>s===ch?.subject);
 if(!ch||!subject||!p.quotas[subject]||!Number.isSafeInteger(limit)||limit<1||limit>40)throw Error('Invalid chapter drill');
 const selected=items.filter(q=>q.chapterId===chapterId).sort((a,b)=>a.id.localeCompare(b.id)).slice(0,limit);
 return {selected,missing:limit-selected.length,complete:selected.length===limit,durationSeconds:selected.reduce((n,q)=>n+q.targetSeconds,0),publicationReady:false as const};
}
export function scoreDraft(items:readonly Question[],answers:Readonly<Record<string,number>>){
 validateInventory(items);let correct=0,incorrect=0,unanswered=0;
 for(const [id,index] of Object.entries(answers)){if(!items.some(q=>q.id===id)||!Number.isInteger(index)||index<0||index>3)throw Error('Invalid answer');}
 for(const q of items){if(!Object.hasOwn(answers,q.id))unanswered++;else if(answers[q.id]===q.correctIndex)correct++;else incorrect++;}
 return {correct,incorrect,unanswered,marks:correct,maximum:items.length};
}
