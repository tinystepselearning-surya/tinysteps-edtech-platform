// L1-03: explicit two-way comparison, not an automatic merge or provenance claim.
import {createHash} from 'node:crypto';
import {drafts} from './admissions-dal01-preview.mjs';
import {evidenceByArticle} from './admissions-dal02-evidence.mjs';
import {suggestedEditorialResources} from './admissions-dal-r10d-editorial-resources.mjs';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sourceFor=r=>drafts.find(d=>d.slug===r.article.slug&&d.topic===r.article.topic);
const editable=['draft','changes-requested','reviewed','approved','release-ready'];
export function compareFoundationalSource(record){
 const d=sourceFor(record);
 if(!d||!editable.includes(record.status))return {available:false,productionAuthorized:false};
 const e={...evidenceByArticle[d.slug],resources:suggestedEditorialResources(d.slug)};
 const changes=[];
 const add=(id,label,saved,source)=>{
  if(!equal(saved,source))changes.push({id,label,saved:structuredClone(saved),source:structuredClone(source)});
 };
 const a=record.article,old=record.evidence;
 for(const key of ['title','summary'])add('article:'+key,key==='title'?'Title':'Summary',a[key],d[key]);
 for(const key of ['answer','application','limitations','sourceIds','resources']){
  const labels={answer:'Direct answer',application:'Practical application',limitations:'Evidence limitations',sourceIds:'Research references (complete selection)',resources:'Academy resources (complete selection)'};
  add('evidence:'+key,labels[key],key==='resources'?(old.resources??[]):old[key],e[key]);
 }
 // Individual replacements are safe only when every item has the same unique identity and order.
 // Otherwise display the complete collection, including removals/reordering, for explicit review.
 const compareList=(key,saved,source,identity,label)=>{
  const ids=saved.map(identity),next=source.map(identity);
  if(equal(ids,next)&&new Set(ids).size===ids.length){
   for(let i=0;i<source.length;i++)add(key+':'+i,label+' '+(i+1)+' — '+next[i],saved[i],source[i]);
  }else add(key+':all',label+'s (complete collection; structure differs)',saved,source);
 };
 compareList('sections',a.sections,d.sections,s=>s[0],'Section');
 compareList('questions',old.questions,e.questions,q=>q.q,'Question');
 const sourceDigest=sha([d,e]),comparisonDigest=sha([record.version,record.revision,a,old,record.examScope,record.author,sourceDigest,changes]);
 return {available:true,mode:'MANUAL_COMPARISON_ONLY',version:record.version,revision:record.revision,sourceDigest,comparisonDigest,changes,productionAuthorized:false};
}
export function selectedFoundationalUpdate(record,{comparisonDigest,changeIds}){
 const comparison=compareFoundationalSource(record);
 if(!comparison.available||comparison.comparisonDigest!==comparisonDigest)throw Error('Foundational comparison has changed');
 if(!Array.isArray(changeIds)||!changeIds.length||changeIds.length>70||new Set(changeIds).size!==changeIds.length)throw Error('Select valid foundational corrections');
 const byId=new Map(comparison.changes.map(c=>[c.id,c]));
 if(changeIds.some(id=>!byId.has(id)))throw Error('Select valid foundational corrections');
 const patch=structuredClone({title:record.article.title,summary:record.article.summary,sections:record.article.sections}),evidence=structuredClone(record.evidence);
 for(const id of changeIds){
  const value=structuredClone(byId.get(id).source),[group,key]=id.split(':');
  if(group==='article')patch[key]=value;
  else if(group==='evidence')evidence[key]=value;
  else {const target=group==='sections'?patch:evidence;if(key==='all')target[group]=value;else target[group][Number(key)]=value;}
 }
 return {action:'save-draft',patch,evidence,examScope:structuredClone(record.examScope),note:'Selected foundational corrections: '+changeIds.join(', ')+'; source '+comparison.sourceDigest.slice(0,12)};
}
