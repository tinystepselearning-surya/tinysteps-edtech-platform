// J01: pure local read model. Not an approval or publication service.
export type Subject='mathematics'|'physics'|'chemistry';
export type Concept={id:string;subject:Subject;title:string;prerequisites:string[];objective:string};
export type Unit={id:string;subject:Subject;ordinal:number;title:string;sourceId:string;coverage:'unit-index-only';pages:number[]};
export type Source={id:string;cycle:number;url:string;retrieved:string;verification:'paper1-pages-inspected'|'extracted-text-only'|'listing-only'|'official-web-summary'|'not-published-on-page';scope:string};
export type Mapping={conceptId:string;unitId:string;review:'draft'};
export type Reference={schemaVersion:1;exam:'jee-main';paper:'paper-1';cycle:2026;status:'historical-reference';sources:Source[];units:Unit[];concepts:Concept[];mappings:Mapping[]};
const expected:Record<Subject,number>={mathematics:14,physics:20,chemistry:20};
function check(ok:unknown,message:string):asserts ok{if(!ok)throw new Error(message);}
function validId(x:unknown):x is string{return typeof x==='string'&&/^[a-z][a-z0-9-]{2,79}$/.test(x);}
function label(x:unknown):x is string{return typeof x==='string'&&x.length>0&&x.length<=300&&x.trim()===x&&!/[<>\u0000-\u001f]/.test(x);}
function fields(x:object,keys:string[]){check(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&Object.keys(x).every(k=>keys.includes(k)),'Unexpected or missing field');}
function unique<T extends {id:string}>(rows:T[]){const map=new Map<string,T>();for(const row of rows){check(validId(row.id)&&!map.has(row.id),'Invalid or duplicate ID');map.set(row.id,row);}return map;}
export function validateReference(input:Reference):Reference{
 fields(input,['schemaVersion','exam','paper','cycle','status','sources','units','concepts','mappings']);
 check(input.schemaVersion===1&&input.exam==='jee-main'&&input.paper==='paper-1'&&input.cycle===2026&&input.status==='historical-reference','Historical reference scope required');
 check([input.sources,input.units,input.concepts,input.mappings].every(Array.isArray),'Arrays required');
 const sources=unique(input.sources),units=unique(input.units),concepts=unique(input.concepts);
 for(const s of sources.values()){fields(s,['id','cycle','url','retrieved','verification','scope']);const u=new URL(s.url);check(u.protocol==='https:'&&!u.username&&!u.password&&['nta.gov.in','www.nta.gov.in','jeemain.nta.nic.in','jeeadv.ac.in','cdnbbsr.s3waas.gov.in'].includes(u.hostname),'Unapproved source host');check([2026,2027].includes(s.cycle)&&/^20\d\d-\d\d-\d\d$/.test(s.retrieved)&&label(s.scope)&&['paper1-pages-inspected','extracted-text-only','listing-only','official-web-summary','not-published-on-page'].includes(s.verification),'Invalid source metadata');}
 for(const u of units.values()){fields(u,['id','subject','ordinal','title','sourceId','coverage','pages']);check(Object.hasOwn(expected,u.subject)&&label(u.title)&&u.coverage==='unit-index-only','Invalid unit');const s=sources.get(u.sourceId);check(s?.cycle===input.cycle&&s.verification==='paper1-pages-inspected','Historical source required');check(Array.isArray(u.pages)&&u.pages.length>0&&u.pages.every(p=>Number.isInteger(p)&&p>=1&&p<=11)&&new Set(u.pages).size===u.pages.length,'Invalid Paper 1 page anchor');check(Number.isInteger(u.ordinal)&&u.ordinal>=1&&u.ordinal<=expected[u.subject],'Invalid unit ordinal');}
 for(const subject of Object.keys(expected) as Subject[]){const rows=input.units.filter(u=>u.subject===subject);check(rows.length===expected[subject]&&new Set(rows.map(u=>u.ordinal)).size===expected[subject],'Incomplete or duplicate unit inventory');}
 for(const c of concepts.values()){fields(c,['id','subject','title','prerequisites','objective']);check(Object.hasOwn(expected,c.subject)&&label(c.title)&&label(c.objective)&&Array.isArray(c.prerequisites)&&new Set(c.prerequisites).size===c.prerequisites.length,'Invalid concept');for(const p of c.prerequisites)check(concepts.has(p)&&p!==c.id,'Invalid prerequisite');}
 const visiting=new Set<string>(),done=new Set<string>();
 function visit(id:string){check(!visiting.has(id),'Prerequisite cycle');if(done.has(id))return;visiting.add(id);for(const p of concepts.get(id)!.prerequisites)visit(p);visiting.delete(id);done.add(id);}
 for(const id of concepts.keys())visit(id);
 const pairs=new Set<string>();for(const m of input.mappings){fields(m,['conceptId','unitId','review']);const c=concepts.get(m.conceptId),u=units.get(m.unitId);check(c&&u&&c.subject===u.subject&&m.review==='draft','Invalid draft mapping');const k=m.conceptId+':'+m.unitId;check(!pairs.has(k),'Duplicate mapping');pairs.add(k);}
 for(const id of concepts.keys())check(input.mappings.some(m=>m.conceptId===id),'Unmapped concept');
 return structuredClone(input);
}
export function coverage(input:Reference){const r=validateReference(input);return {cycle:r.cycle,unitCount:r.units.length,subjects:Object.fromEntries((Object.keys(expected) as Subject[]).map(s=>{const units=r.units.filter(u=>u.subject===s);return [s,{indexed:units.length,withDraftConcepts:units.filter(u=>r.mappings.some(m=>m.unitId===u.id)).length,facultyApproved:0}];})),conceptCount:r.concepts.length,approvedMappings:0,currentCycleVerified:false,publicationReady:false};}

// Reconciliation is intentionally pending until the exact current PDF is obtained.
export function reconciliationQueue(input:Reference){const r=validateReference(input);return r.units.map(u=>({historicalUnitId:u.id,subject:u.subject,sourcePages:u.pages.slice(),targetCycle:2027 as const,comparison:'not-compared' as const,facultyReview:'pending' as const}));}

// Deterministic prerequisite-first review order; not a mandated teaching timetable.
export function conceptReviewOrder(input:Reference):Concept[]{const r=validateReference(input);const byId=new Map(r.concepts.map(c=>[c.id,c]));const done=new Set<string>();const ordered:Concept[]=[];function visit(id:string){if(done.has(id))return;const c=byId.get(id)!;for(const p of [...c.prerequisites].sort())visit(p);done.add(id);ordered.push(c);}for(const id of [...byId.keys()].sort())visit(id);return structuredClone(ordered);}
export function unitReviewQueue(input:Reference){const r=validateReference(input);return r.units.map(u=>({unitId:u.id,subject:u.subject,pages:u.pages.slice(),conceptIds:r.mappings.filter(m=>m.unitId===u.id).map(m=>m.conceptId).sort(),clauseCoverage:'not-verified' as const,currentCycleComparison:'not-compared' as const,facultyReview:'pending' as const,publicationReady:false as const}));}
