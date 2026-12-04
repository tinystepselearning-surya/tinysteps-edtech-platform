// Final canonical institutional entity enrichment. Only public, institution-published facts.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {authoritySources,leaders} from './admissions-leadership-content.mjs';
import {sources} from './admissions-public-content.mjs';
const origin='https://admissions.tinystepslearning.com',base='/sri-raama/';
const institutionalUrl=origin+base,institutionId=institutionalUrl+'#institution';
const leadershipUrl=institutionalUrl+'about-us/';
const ref=id=>({'@id':id});
const founderId=leadershipUrl+'#founder',directorId=leadershipUrl+'#academic-director';
const leadershipPaths=new Set([base,base+'about-us/']);
const references={
 [base]:[authoritySources.home,sources.intermediate],
 [base+'about-us/']:[authoritySources.about],
 [base+'learning-methodology/']:[authoritySources.jee,authoritySources.neet,authoritySources.about],
 [base+'achievements/']:[authoritySources.brochure2023,authoritySources.brochure2025],
 [base+'programmes/jee/']:[authoritySources.jee],
 [base+'programmes/neet/']:[authoritySources.neet],
 [base+'programmes/eapcet/']:[authoritySources.eapcet],
 [base+'programmes/']:[sources.intermediate],
 [base+'programmes/mpc/']:[sources.intermediate],
 [base+'programmes/bipc/']:[sources.intermediate],
 [base+'programmes/mec/']:[sources.intermediate],
 [base+'programmes/cec/']:[sources.intermediate]
};
const pattern=/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
export function enrichInstitutionalEntity(path,html){
 assert.ok(path.startsWith(base));
 const matches=[...html.matchAll(pattern)];
 assert.equal(matches.length,1,path+' expected a single graph');
 const graph=JSON.parse(matches[0][1]);
 assert.ok(Array.isArray(graph['@graph']));
 const nodes=graph['@graph'];
 const institution=nodes.find(n=>n['@id']===institutionId);
 assert.ok(institution&&institution['@type']==='EducationalOrganization',path+' missing canonical institution');
 assert.equal(institution.url,institutionalUrl);
 institution.sameAs=[...new Set([...(institution.sameAs??[]),authoritySources.home])];
 const page=nodes.find(n=>n['@type']==='WebPage'&&n.url===origin+path);
 assert.ok(page,path+' missing canonical WebPage');
 const sourceUrls=references[path]??(path.startsWith(base+'campuses/')?[sources.contact]:[]);
 if(sourceUrls.length)page.citation=[...new Set([...(page.citation??[]),...sourceUrls])];
 if(leadershipPaths.has(path)){
  assert.equal(leaders[0].name,'V. Vijay Vardhan');
  assert.equal(leaders[1].name,'K. Hari Prasad');
  const people=[
   {'@type':'Person','@id':founderId,name:leaders[0].name,jobTitle:'Founder and Managing Director',worksFor:ref(institutionId),url:leadershipUrl},
   {'@type':'Person','@id':directorId,name:leaders[1].name,jobTitle:'Academic Director',worksFor:ref(institutionId),url:leadershipUrl}
  ];
  // Do not infer external identity links, professional credentials, alumni dates or author approval.
  institution.founder=ref(founderId);
  if(path===base+'about-us/')page.mainEntity=people.map(p=>ref(p['@id']));
  for(const p of people){
   const prior=nodes.find(n=>n['@id']===p['@id']);
   if(prior)assert.deepEqual(prior,p);
   else nodes.push(p);
  }
 }
 assert.equal(new Set(nodes.map(n=>n['@id']).filter(Boolean)).size,nodes.filter(n=>n['@id']).length,path+' duplicate entity identifiers');
 const raw=JSON.stringify(graph).replaceAll('<','\\u003c');
 const result=html.replace(matches[0][0],()=>'<script type="application/ld+json">'+raw+'</script>');
 assert.equal(result.slice(result.indexOf('</head>')),html.slice(html.indexOf('</head>')),path+' visible body changed');
 return result;
}
export function publishInstitutionalEntities(out,routes){
 const targets=routes.filter(r=>r.indexable&&r.path.startsWith(base));
 const result=[];
 for(const {path} of targets){
  const file=resolve(out,path.slice(1)+'index.html'),before=readFileSync(file,'utf8');
  assert.ok(before.includes('<link rel="canonical" href="'+origin+path+'">'),path);
  const after=enrichInstitutionalEntity(path,before);
  writeFileSync(file,after);
  result.push({path,institutionId,sourceType:'INSTITUTION_PUBLISHED',independentlyVerified:false});
 }
 return {mode:'BUILD_ONLY',routes:result,leadershipProfiles:2,newCanonicalRoutes:0,independentCredentialVerification:false};
}
