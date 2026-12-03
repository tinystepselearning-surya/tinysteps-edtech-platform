import test from 'node:test';
import assert from 'node:assert/strict';
import {requestEditorialSession,editorialWorkspaceEnabled} from '../infrastructure/admissions/production/editorial-browser-signin.mjs';
import {privateEditorialOverlay} from '../scripts/build-admissions-dal-private-overlay.mjs';
import {createFirebaseEditorialRuntimeRehearsal} from '../infrastructure/admissions/production/editorial-firebase-runtime.mjs';
const config={projectId:'tiny-steps-admissions',appId:'1:528333125571:web:ab049091470bbdf383ef76',apiKey:'synthetic-config-key'};
const ok=v=>({ok:true,json:async()=>v});
const session={role:'platform-admin',sessionKey:'a'.repeat(64),expiresAt:Date.now()+900000,productionAuthorized:false};
test('private overlay reuses editorial editor, is held and contains no live configuration or synthetic readership entry',()=>{
 const overlay=privateEditorialOverlay();assert.equal(Object.keys(overlay).length,4);assert.equal(editorialWorkspaceEnabled,false);
 const html=overlay['surya/blogs/index.html'],js=overlay['surya/blogs/portal.js'];
 assert.match(html,/id="signin" class="primary" disabled/);assert.match(html,/noindex,nofollow,noarchive/);assert.match(html,/id="readershipReview" hidden/);
 assert.match(js,/if\(!editorialWorkspaceEnabled\)throw/);assert.doesNotMatch(js,/api\('login'/);assert.match(js,/requestEditorialSession/);
 assert.throws(()=>createFirebaseEditorialRuntimeRehearsal({db:{projectId:'tiny-steps-admissions'},auth:{app:{options:{projectId:'tiny-steps-admissions'}}}}));
});
test('candidate login pins app/project, authenticates directly with Firebase and obtains a separate editorial session',async()=>{
 const calls=[],responses=[ok(config),ok({idToken:'fixture.token.value',refreshToken:'ignored'}),ok(session)];
 const out=await requestEditorialSession({email:'fixture@example.invalid',password:'test-password',request:async(...args)=>{calls.push(args);return responses.shift();}});
 assert.deepEqual(out,{token:'fixture.token.value',session});assert.equal(calls.length,3);assert.equal(calls[0][0],'/__/firebase/init.json');assert.match(calls[1][0],/^https:\/\/identitytoolkit.googleapis.com\//);assert.equal(calls[2][0],'/surya/blogs/api/session');assert.equal(calls[2][1].headers.Authorization,'Bearer fixture.token.value');assert.equal(calls[1][1].credentials,'omit');assert.ok(calls.every(c=>c[1].redirect==='error'));
});
test('login fails closed on wrong Firebase identity, invalid tokens, owner session or expired editorial session',async()=>{
 for(const responses of [[ok({...config,projectId:'other-project'})],[ok({...config,appId:'other-app'})],[ok(config),ok({idToken:'not valid'})],[ok(config),ok({idToken:'fixture.token'}),ok({role:'Platform owner'})],[ok(config),ok({idToken:'fixture.token'}),ok({...session,expiresAt:1})],[ok(config),ok({idToken:'fixture.token'}),{ok:false}]]){
  await assert.rejects(requestEditorialSession({email:'fixture@example.invalid',password:'test-password',request:async()=>{assert.ok(responses.length);return responses.shift();}}),/Sign-in unavailable/);
 }
});
