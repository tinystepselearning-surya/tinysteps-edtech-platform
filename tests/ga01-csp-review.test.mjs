import test from 'node:test';
import assert from 'node:assert/strict';
import {proposedPolicy,readBaseline} from '../scripts/ga01-csp-review.mjs';
test('proposed changes apply only to selected marketing pages and preserve restrictions',()=>{
 for(const [platform,path] of [['academy','/online-coaching/'],['admissions','/'],['admissions','/sri-raama/'],['admissions','/sri-raama/campuses/']]){
 const config=readBaseline(platform),original=JSON.stringify(config),p=proposedPolicy(platform,path,config);
 assert.equal(JSON.stringify(config),original);assert.equal(p.deployAuthorized,false);
 assert.match(p.proposed,/script-src [^;]*https:\/\/www.googletagmanager.com/);
 assert.match(p.proposed,/connect-src [^;]*https:\/\/www.google-analytics.com/);
 for(const directive of ['frame-ancestors','form-action','object-src'])assert.ok(p.proposed.includes(directive+" 'none'"));
 assert.doesNotMatch(p.proposed,/unsafe-|doubleclick|googlesyndication|\*/);
 if(platform==='admissions'&&path!=='/')assert.match(p.proposed,/sha256-y\+REf04/);
 }
});
test('reject nonmarketing, wrong site and unexpected CSP',()=>{
 assert.throws(()=>proposedPolicy('academy','/jee/',readBaseline('academy')));
 assert.throws(()=>proposedPolicy('admissions','/surya/',readBaseline('admissions')));
 assert.throws(()=>proposedPolicy('admissions','/',readBaseline('academy')));
 const config=readBaseline('academy');config.hosting.headers[0].headers.find(h=>h.key==='Content-Security-Policy').value=config.hosting.headers[0].headers.find(h=>h.key==='Content-Security-Policy').value.replace("script-src 'self'","script-src 'unsafe-inline'");
 assert.throws(()=>proposedPolicy('academy','/online-coaching/',config));
});
