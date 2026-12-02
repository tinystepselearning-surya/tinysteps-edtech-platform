import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {reviewRelease,reviewContactSurface} from '../scripts/ga01-release-review.mjs';
import {readBaseline} from '../scripts/ga01-csp-review.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const origin='https://academy.tinystepslearning.com';
const page=(url,body='')=>'<html><head><meta name="robots" content="index,follow"><link rel="canonical" href="'+url+'"></head><body><h1>Information</h1>'+body+'</body></html>';
function fixture(run){
 const dir=mkdtempSync(join(tmpdir(),'ga01-release-'));
 try{
  const entries={'index.html':page(origin+'/'),'online-coaching/index.html':page(origin+'/online-coaching/'),'online-coaching/jee-main/index.html':page(origin+'/online-coaching/jee-main/','<input name="adultName" disabled><input type="tel" disabled>'),'sitemap.xml':'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/','/online-coaching/','/online-coaching/jee-main/'].map(p=>'<url><loc>'+origin+p+'</loc></url>').join('')+'</urlset>'};
  for(const [path,body] of Object.entries(entries)){const f=join(dir,path);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,body);}
  const manifest={sourceHead:'a'.repeat(40),indexable:3,deployAuthorized:false,files:Object.entries(entries).map(([path,body])=>({path,sha256:hash(body)}))};
  run(dir,manifest,readBaseline('academy'),entries);
 }finally{rmSync(dir,{recursive:true,force:true});}
}
test('final artifact review verifies hashes and holds contact surfaces without altering bytes',()=>fixture((dir,manifest,config,entries)=>{
 const before=JSON.stringify(config),report=reviewRelease('academy',dir,manifest,config);
 assert.equal(report.eligibleMarketingPages,2);assert.equal(report.reviewablePages,1);assert.equal(report.excludedPublicPages,1);
 assert.deepEqual(report.heldContactPages,['/online-coaching/jee-main/']);
 assert.equal(report.rows[1].proposedHtmlSha256,null);assert.equal(report.rows[1].contact.enabledContactInputCount,0);
 assert.equal(report.deployAuthorized,false);assert.equal(report.containerDestinationVerified,false);assert.equal(JSON.stringify(config),before);
 for(const [path,body] of Object.entries(entries))assert.equal(readFileSync(join(dir,path),'utf8'),body);
}));
test('reject tampered files, wrong site and unapproved baseline vendor access',()=>fixture((dir,manifest,config)=>{
 assert.throws(()=>reviewRelease('admissions',dir,manifest,config));
 const c=structuredClone(config);c.hosting.headers[0].headers.find(h=>h.key==='Content-Security-Policy').value+=" https://www.googletagmanager.com";
 assert.throws(()=>reviewRelease('academy',dir,manifest,c),/Unexpected vendor allowance/);
 writeFileSync(join(dir,'index.html'),'tampered');assert.throws(()=>reviewRelease('academy',dir,manifest,config),/hash mismatch/i);
}));
test('form, embedded and disabled contact-input surfaces are held',()=>{
 assert.equal(reviewContactSurface('<input type="radio" name="programme">').requiresSeparation,false);
 assert.equal(reviewContactSurface('<input name="mobile" disabled>').requiresSeparation,true);
 assert.equal(reviewContactSurface('<input type="email">').enabledContactInputCount,1);
 assert.equal(reviewContactSurface('<form></form>').requiresSeparation,true);
 assert.equal(reviewContactSurface('<iframe></iframe>').requiresSeparation,true);
});
