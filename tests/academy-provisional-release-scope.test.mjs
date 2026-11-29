import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {provisionalApInputs,verifyProvisionalScope} from '../packages/academy/site/provisional-release-scope.mjs';
import {isReviewOnlyProgrammePath} from '../packages/academy/site/programme-registry.ts';
const read=name=>JSON.parse(readFileSync(new URL('../docs/architecture/evidence/'+name,import.meta.url),'utf8'));
const base=read('EDX_24_1_INTEGRATION_INPUTS.json'),overlay=read('EDX_24_2_PROVISIONAL_RELEASE_INPUTS.json');
test('explicit provisional mode refreshes only AP input; original registry and manifest remain unchanged',()=>{
 const before=structuredClone(base),m=provisionalApInputs(base,overlay);
 assert.deepEqual(base,before);
 assert.equal(m.programmes.find(p=>p.id==='ap-eapcet').sha,overlay.programmeOverrides[0].sha);
 assert.deepEqual(m.programmes.filter(p=>p.id!=='ap-eapcet'),base.programmes.filter(p=>p.id!=='ap-eapcet'));
 assert.equal(m.deployAuthorized,false);assert.equal(isReviewOnlyProgrammePath('/ap-eapcet/'),true);
 for(const change of [{deployAuthorized:true},{publicationAuthorized:true},{programmeOverrides:[]},{programmeOverrides:[{...overlay.programmeOverrides[0],id:'neet'}]},{programmeOverrides:[{...overlay.programmeOverrides[0],facultyApproved:true}]}])assert.throws(()=>provisionalApInputs(base,{...overlay,...change}));
});
const apPaths=['/ap-eapcet/','/ap-eapcet/practice/',...Array.from({length:135},(_,i)=>'/ap-eapcet/guide-'+i+'/')];
const candidate={mode:'INTEGRATED_CANDIDATE_NO_DEPLOYMENT',deployAuthorized:false,productionBaselineVerified:false,programmes:['jee-main','ap-eapcet'],apSha:overlay.programmeOverrides[0].sha,routes:321,indexable:185,apRoutes:137,apIndexable:8,rows:apPaths.map((path,i)=>({path,indexable:i===0||(i>=2&&i<=8)})),files:[{path:'index.html'},{path:'ap-eapcet/index.html'},{path:'ap-eapcet/practice/index.html'}],sitemapUrls:Array.from({length:185},(_,i)=>'https://academy.tinystepslearning.com/guide-'+i+'/')};
test('candidate scope rejects other programme exposure and false production authority',()=>{
 const r=verifyProvisionalScope(candidate,overlay);assert.deepEqual(r.publicCandidateProgrammes,['jee-main','ap-eapcet']);
 assert.equal(r.reviewOnlyProgrammes.length,4);assert.equal(r.deployAuthorized,false);
 for(const patch of [{deployAuthorized:true},{productionBaselineVerified:true},{apSha:'0'.repeat(40)},{routes:322},{programmes:['jee-main','ap-eapcet','neet']},{files:[...candidate.files,{path:'neet/index.html'}]},{files:[...candidate.files,{path:'ap-eapcet/faculty-workbench.html'}]},{sitemapUrls:[...candidate.sitemapUrls.slice(1),'https://academy.tinystepslearning.com/tg-eapcet/']},{rows:candidate.rows.map(r=>r.path==='/ap-eapcet/practice/'?{...r,indexable:true}:r)}])assert.throws(()=>verifyProvisionalScope({...candidate,...patch},overlay));
});
