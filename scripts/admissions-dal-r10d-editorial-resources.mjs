// DAL-R10D: revision-bound Academy resource snapshots. Local editorial rehearsal only.
// Keep legacy evidence objects without a resources field byte-compatible with existing approvals.
import {mappedArticleSlugs,resourcesForArticle} from './admissions-dal-r10c-resources.mjs';
const catalogue=new Map();
for(const slug of mappedArticleSlugs)for(const row of resourcesForArticle(slug)){
 const {id,url,label,programme}=row;
 const entry=Object.freeze({id,url,label,programme});
 const prior=catalogue.get(id);
 if(prior&&JSON.stringify(prior)!==JSON.stringify(entry))throw Error('Conflicting Academy resource catalogue');
 catalogue.set(id,entry);
}
const stages=['explore','learn','practise','assess','revise'];
export const resourceStageLabels=Object.freeze({explore:'Explore',learn:'Understand',practise:'Practise',assess:'Assess',revise:'Revise'});
export const maxEditorialResources=8;
export function editorialResourceCatalogue(){return [...catalogue.values()].map(x=>({...x}));}
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export function validateEditorialResources(rows,{draft=false}={}){
 if(rows===undefined)return [];
 if(!Array.isArray(rows)||rows.length>maxEditorialResources)throw Error('Invalid Academy resource selections');
 const ids=new Set();
 for(const row of rows){
  if(!exact(row,['id','url','label','programme','stage','reason'])||typeof row.id!=='string'||ids.has(row.id)||!stages.includes(row.stage)||typeof row.reason!=='string'||row.reason.length>600||(!draft&&!row.reason.trim()))throw Error('Invalid Academy resource selections');
  const current=catalogue.get(row.id);
  if(!current||row.url!==current.url||row.label!==current.label||row.programme!==current.programme)throw Error('Unresolved Academy resource selection');
  ids.add(row.id);
 }
 return structuredClone(rows);
}
export function suggestedEditorialResources(slug){
 return validateEditorialResources(resourcesForArticle(slug).map(({id,url,label,programme,stage,reason})=>({id,url,label,programme,stage,reason})));
}
