// Private, local reporting only. Editorial queries are hypotheses, not measured rankings.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
export const origins=Object.freeze({academy:'https://academy.tinystepslearning.com',admissions:'https://admissions.tinystepslearning.com'});
const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
export const normalQuery=q=>q.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const queries=new Map(),pages=new Map();
function page(site,path,family){
 assert.match(path,/^\/(?:[a-z0-9-]+\/)*$/);
 const url=origins[site]+path,k=site+'|'+url;
 const p=pages.get(k)??{site,url,families:[]};if(!p.families.includes(family))p.families.push(family);pages.set(k,p);
 return url;
}
function add(site,query,paths,family){
 const q=normalQuery(query);assert.ok(q);
 const k=site+'|'+q,t=queries.get(k)??{site,query:q,families:[],expectedDestinations:[]};
 if(!t.families.includes(family))t.families.push(family);
 for(const p of paths){const url=page(site,p,family);if(!t.expectedDestinations.includes(url))t.expectedDestinations.push(url);}
 queries.set(k,t);
}
const sr='/sri-raama/',directory=sr+'campuses/';
for(const region of ['Hyderabad','Telangana']){
 const path=sr+'junior-colleges-in-'+region.toLowerCase()+'/';
 for(const noun of ['intermediate','junior'])add('admissions','best '+noun+' colleges in '+region,[path],'R06-priority-regional');
}
const campuses=load('./admissions-campus-search-priorities.json').groups;
export const campusSlugs=Object.freeze(campuses.filter(g=>g.slug!=='directory').map(g=>g.slug));
assert.equal(campusSlugs.length,6);
const localities={kukatpally:['Kukatpally','KPHB','Moosapet','Vivek Nagar'],nizampet:['Nizampet','Bachupally','Pragathi Nagar','Hydernagar'],mehdipatnam:['Mehdipatnam','Tolichowki','Humayun Nagar','Masab Tank'],gudimalkapur:['Gudimalkapur','Attapur','Karwan','Asif Nagar'],'miyapur-ac':['Miyapur','Hafeezpet','Mathrusree Nagar'],'miyapur-girls':['Miyapur','Chandanagar','Calvary Road']};
const actualCampusPaths=campuses.filter(g=>g.slug!=='directory').map(g=>g.path);
for(const noun of ['junior','intermediate'])for(const prefix of ['','best '])for(const form of ['college','colleges'])add('admissions',prefix+noun+' '+form+' near me',[directory,...actualCampusPaths],'R06-near-me');
for(const g of campuses){
 for(const row of g.rows)add('admissions',row.query,[g.path],'R06-campus-decision');
 if(g.slug==='directory')continue;
 assert.ok(localities[g.slug]);
 for(const loc of localities[g.slug])for(const noun of ['junior','intermediate']){
  add('admissions','best '+noun+' colleges in '+loc,[g.path],'R06-neighbourhood');
  add('admissions',noun+' colleges near '+loc,[g.path],'R06-neighbourhood');
 }
 if(g.slug.startsWith('miyapur-')){
  const format=g.slug==='miyapur-ac'?'boys ac residential':'girls residential';
  for(const region of ['Miyapur','Hyderabad','Telangana'])add('admissions',format+' junior colleges in '+region,[g.path],'R06-residential');
 }
}
for(const g of load('../packages/academy/site/programme-question-priorities.json')){
 for(const q of g.queries)add('academy',q,[g.path],'R01-programme');
 for(const row of g.rows)add('academy',row.keyword,[g.path],'R01-concept');
}
for(const g of load('../packages/academy/site/subject-question-priorities.json').groups)for(const row of g.rows)add('academy',row.query,[g.path],'R02-subject');
for(const g of load('../packages/academy/site/agriculture-question-priorities.json').groups){
 const path=(g.programme==='TG EAPCET'?'/tg-eapcet/':'/ap-eapcet/')+g.subject+'/';
 for(const row of g.rows)add('academy',row.query,[path],'R03-agriculture');
}
for(const g of load('../packages/academy/site/stem-question-priorities.json').groups)for(const row of g.rows)add('academy',row.query,['/classes-6-10/'],'R04-STEM');
for(const g of load('../packages/academy/site/commercial-question-priorities.json').groups)for(const row of g.rows)add('academy',row.query,[g.path],'R05-commercial');
page('academy','/learning-lab/','R08-learning-lab');
export const targets=Object.freeze([...queries.values()].sort((a,b)=>a.site.localeCompare(b.site)||a.query.localeCompare(b.query)));
export const pageTargets=Object.freeze([...pages.values()].sort((a,b)=>a.url.localeCompare(b.url)));
export const measurementPlan={version:'R09-v1',queryTargets:targets.length,pageTargets:pageTargets.length,primaryRegionalQueries:targets.filter(t=>t.families.includes('R06-priority-regional')).length,campusCount:campusSlugs.length,draftArticlesExcluded:true,releaseVerified:false,measuredDemand:false};
assert.equal(measurementPlan.primaryRegionalQueries,4);
