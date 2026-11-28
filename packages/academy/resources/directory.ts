import type {Reference,Subject} from '../knowledge/registry';
import type {DraftInput} from '../content/library';
// A draft resource discovery projection. No public routes, approved content or entitlement claims.
export type ResourceItem={id:string;title:string;kind:'lesson'|'question';conceptIds:string[]};
export type ResourceChapter={unitId:string;subject:Subject;ordinal:number;title:string;conceptIds:string[];conceptTitles:string[];lessons:ResourceItem[];questions:ResourceItem[];status:'draft-material'|'indexed-only';publicationReady:false};
function check(ok:unknown,msg:string):asserts ok{if(!ok)throw Error(msg);}
export function buildResourceDirectory(reference:Reference,drafts:readonly DraftInput[]):ResourceChapter[]{
 const concepts=new Map(reference.concepts.map(c=>[c.id,c]));
 const unitIds=new Set(reference.units.map(u=>u.id));
 const byConcept=new Map<string,Set<string>>();
 for(const m of reference.mappings){check(concepts.has(m.conceptId)&&unitIds.has(m.unitId),'Invalid concept mapping');const ids=byConcept.get(m.conceptId)||new Set<string>();ids.add(m.unitId);byConcept.set(m.conceptId,ids);}
 const seen=new Set<string>();
 const byUnit=new Map<string,ResourceItem[]>();
 for(const d of drafts){
  check(!seen.has(d.id)&&d.conceptIds.length>0&&d.provenance.kind==='original-draft'&&d.provenance.referenceCycle===reference.cycle,'Duplicate or invalid draft');seen.add(d.id);
  const subject=concepts.get(d.conceptIds[0])?.subject;check(subject&&d.conceptIds.every(c=>concepts.get(c)?.subject===subject&&byConcept.has(c)),'Unmapped or inconsistent draft concept');
  const units=new Set(d.conceptIds.flatMap(c=>[...byConcept.get(c)!]));
  const item:ResourceItem={id:d.id,title:d.title,kind:d.body.kind,conceptIds:d.conceptIds.slice()};
  for(const id of units){const list=byUnit.get(id)||[];list.push(item);byUnit.set(id,list);}
 }
 return reference.units.map(u=>{const mapped=reference.mappings.filter(m=>m.unitId===u.id).map(m=>m.conceptId);const items=byUnit.get(u.id)||[];return {unitId:u.id,subject:u.subject,ordinal:u.ordinal,title:u.title,conceptIds:mapped,conceptTitles:mapped.map(id=>concepts.get(id)!.title),lessons:items.filter(i=>i.kind==='lesson'),questions:items.filter(i=>i.kind==='question'),status:items.length?'draft-material':'indexed-only',publicationReady:false};});
}
export function searchResourceDirectory(directory:readonly ResourceChapter[],filter:{subject?:Subject;query?:string;withMaterial?:boolean}={}){
 const terms=(filter.query||'').trim().toLowerCase().split(/\s+/).filter(Boolean);
 return structuredClone(directory.filter(c=>(!filter.subject||c.subject===filter.subject)&&(!filter.withMaterial||c.status==='draft-material')&&terms.every(t=>[c.title,c.subject,...c.conceptTitles,...c.lessons.map(i=>i.title),...c.questions.map(i=>i.title)].join(' ').toLowerCase().includes(t))));
}
