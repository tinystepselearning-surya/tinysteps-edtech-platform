// Screening only: flag lexical similarity and provably equal simple numeric options for faculty triage.
import {academicItems} from './school-stem-bank-quality.ts';
import {chapters,links} from './school-stem-curriculum.ts';
import {supplementaryChapterEvidence} from './school-stem-curriculum-evidence.ts';
type AcademicItem=ReturnType<typeof academicItems>[number];
const tokens=(s:string)=>new Set(s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]);
const normalized=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
function similarity(a:Set<string>,b:Set<string>){const intersection=[...a].filter(t=>b.has(t)).length;return intersection/(a.size+b.size-intersection||1);}
// Exact rational arithmetic with bounded integer/decimal/fraction operands. No arbitrary expression evaluation.
function rational(text:string):[bigint,bigint]|null{
 const s=text.trim().replace(/−/g,'-');
 if(!/^[+-]?\d{1,9}(?:\.\d{1,9})?$/.test(s))return null;
 const negative=s.startsWith('-'),[whole,decimal='']=s.replace(/^[+-]/,'').split('.');
 return [BigInt(whole+decimal)*(negative?-1n:1n),10n**BigInt(decimal.length)];
}
function gcd(a:bigint,b:bigint):bigint{a=a<0n?-a:a;b=b<0n?-b:b;while(b){const t=a%b;a=b;b=t;}return a;}
export function exactNumericOption(text:string):string|null{
 const s=text.normalize('NFKC').trim().replace(/−/g,'-');
 const match=s.match(/^([+-]?\d{1,9}(?:\.\d{1,9})?)\s*(?:([/×÷])\s*([+-]?\d{1,9}(?:\.\d{1,9})?))?\s*(cm²|cm2|cm|m²|m2|m\/s|km\/h|m|km|°C|°|%|L|g|kg|s|min|h)?$/i);
 if(!match)return null;
 const first=rational(match[1]);if(!first)return null;let [n,d]=first;
 if(match[2]){const second=rational(match[3]);if(!second)return null;const [n2,d2]=second;
 if(match[2]==='×'){n*=n2;d*=d2;}else{if(n2===0n)return null;n*=d2;d*=n2;}}
 if(d<0n){n=-n;d=-d;}const g=gcd(n,d);
 return (n/g).toString()+'/'+(d/g).toString()+'|'+(match[4]??'').replace('²','2').toLowerCase();
}
export function screenStemAssessment(items:readonly AcademicItem[]){
 const numericOptions:{id:string;choices:string[];containsKey:boolean}[]=[],similarPrompts:{chapterId:string;first:string;second:string;similarity:number}[]=[];
 const groups=new Map<string,{id:string;answer:string;tokens:Set<string>}[]>();
 for(const item of items){
  const q=item.question;if(q.kind!=='mcq')continue;
  const byValue=new Map<string,number[]>();q.choices.forEach((choice,i)=>{const v=exactNumericOption(choice);if(v!==null)byValue.set(v,[...(byValue.get(v)??[]),i]);});
  for(const indices of byValue.values())if(indices.length>1)numericOptions.push({id:item.id,choices:indices.map(i=>q.choices[i]),containsKey:indices.includes(q.correct)});
  const t=tokens(q.prompt);if(t.size<6)continue;
  const group=groups.get(item.chapterId)??[],answer=normalized(q.choices[q.correct]??'');
  for(const other of group){if(other.answer!==answer)continue;const score=similarity(t,other.tokens);if(score>=.7)similarPrompts.push({chapterId:item.chapterId,first:other.id,second:item.id,similarity:score});}
  group.push({id:item.id,answer,tokens:t});groups.set(item.chapterId,group);
 }
 return {scanned:items.length,mcqs:items.filter(i=>i.question.kind==='mcq').length,numericOptions,similarPrompts,scope:'Screening only: numeric equivalence with same units and same-chapter lexical overlap; human semantic and distractor review pending.'};
}
export function facultyReviewManifest(grade:6|7){
 const items=academicItems().filter(i=>chapters.some(c=>c.grade===grade&&c.id===i.chapterId)),screen=screenStemAssessment(items);
 return chapters.filter(c=>c.grade===grade).map(c=>{
 const questions=items.filter(i=>i.chapterId===c.id),lessonIds=links.filter(l=>l.chapterId===c.id&&l.kind==='selected-concept').map(l=>l.lessonId);
 return {chapterId:c.id,topic:c.topic,source:c.source,sourceStatus:c.sourceStatus,supplementary:supplementaryChapterEvidence.find(e=>e.chapterId===c.id),lessonIds,itemIds:questions.map(q=>q.id),numericFlags:screen.numericOptions.filter(f=>questions.some(q=>q.id===f.id)),similarFlags:screen.similarPrompts.filter(f=>f.chapterId===c.id),faculty:'pending' as const};
 });
}
