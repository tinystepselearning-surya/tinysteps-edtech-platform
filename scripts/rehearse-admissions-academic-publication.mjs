// Controlled production-shape rehearsal only. No Firebase configuration, cloud calls, or deploy.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,cpSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,join,relative,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {enrichAggregate,aggregateRelease,primary,datasetPath,origin,datasetSchema,insightCards} from './admissions-academic-publication.mjs';
const repo=resolve(new URL('../',import.meta.url).pathname);
const run=script=>execFileSync(process.execPath,[join(repo,'scripts',script)],{cwd:repo,stdio:'inherit'});
run('build-admissions-public.mjs');run('verify-admissions-public.mjs');
const baseline=join(repo,'release-evidence/admissions-public/site');
const temp=mkdtempSync(join(tmpdir(),'admissions-ar11-'));const out=join(temp,'site');
try{
 cpSync(baseline,out,{recursive:true});
 const data=aggregateRelease();
 writeFileSync(join(out,datasetPath.slice(1)),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
 const baselineSitemap=readFileSync(join(baseline,'sitemap.xml'),'utf8');
 const paths=[...baselineSitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
 assert.equal(paths.length,23);assert.equal(paths.filter(p=>p===primary).length,1);
 const files=[],changed=[];
 function walk(dir){for(const name of readdirSync(dir).sort()){const full=join(dir,name),st=lstatSync(full);assert.ok(!st.isSymbolicLink());if(st.isDirectory())walk(full);else{assert.ok(st.isFile());const rel=relative(out,full);
  if(rel.endsWith('index.html')){const path='/'+rel.slice(0,-'index.html'.length),before=readFileSync(full,'utf8'),after=enrichAggregate(path,before);if(after!==before){assert.ok(paths.includes(path));writeFileSync(full,after);changed.push(path);}}
  files.push(rel);
 }}}
 walk(out);
 assert.equal(changed.filter(p=>p===primary).length,1);assert.ok(changed.every(p=>p===primary||insightCards(p).length));
 assert.equal(readFileSync(join(out,'sitemap.xml'),'utf8'),baselineSitemap);
 assert.match(readFileSync(join(out,'robots.txt'),'utf8'),/User-agent: \*\nAllow: \//);
 const html=readFileSync(join(out,primary.slice(1),'index.html'),'utf8');
 assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1);
 assert.ok(!html.includes('href="'+datasetPath+'"'));
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
 assert.deepEqual(graph['@graph'].find(x=>x['@type']==='Dataset'),datasetSchema());
 assert.equal(graph['@graph'].filter(x=>x['@type']==='Dataset').length,1);
 assert.deepEqual(JSON.parse(readFileSync(join(out,datasetPath.slice(1)),'utf8')),data);
 assert.doesNotMatch(JSON.stringify(data),/student_name|hall_ticket|consent_verified|record_id/);
 const expected=JSON.parse(readFileSync(join(repo,'release-evidence/admissions-public/release-plan.json'),'utf8')).files.map(x=>x.path);
 assert.deepEqual(files.sort(),[...expected,datasetPath.slice(1)].sort());
 for(const rel of files){if(rel===datasetPath.slice(1))continue;const path='/'+rel.slice(0,-'index.html'.length);const before=readFileSync(join(baseline,rel)),after=readFileSync(join(out,rel));if(!changed.includes(path))assert.deepEqual(after,before,'Unplanned change '+rel);}
 const report={mode:'PRODUCTION_SHAPE_REHEARSAL_NO_DEPLOYMENT',primary,changedRoutes:changed.sort(),indexableRoutes:paths.length,publicDataset:datasetPath,approvedNamedRecords:0,firestoreReads:0,files:files.sort().map(path=>({path,sha256:createHash('sha256').update(readFileSync(join(out,path))).digest('hex')}))};
 writeFileSync(join(repo,'release-evidence/admissions-academic-publication-rehearsal.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({mode:report.mode,changedRoutes:report.changedRoutes,indexableRoutes:paths.length,publicDataset:datasetPath,files:files.length}));
}finally{rmSync(temp,{recursive:true,force:true});}
