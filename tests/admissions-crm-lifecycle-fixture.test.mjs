import test from 'node:test';
import {createLifecycleFixture} from '../scripts/admissions-review/crm-lifecycle-fixture.mjs';
function invariant(ok,message){if(!ok)throw Error(message)}
const scope={"tenant":"sample-tenant-a","organisation":"sample-org-a","funnel":"physical","campus":null},now="2026-12-03T04:00:00.000Z",start="2026-12-01T00:00:00.000Z",expires="2026-12-04T04:00:00.000Z";
function auth(role="acquisition",patch={}){return {scope,actor:"sample-actor-a",role,active:true,generation:1,startAt:start,endAt:null,...patch}}
function cmd(kind,n,expectedRevision,payload){return {kind,operation:"sample-request-"+n,expectedRevision,payload}}
function consent(n="grant",revision=null,decision="granted"){return cmd("consent",n,revision,{contact:"sample-contact-a",decision,notice:"sample-notice-a"})}
function intake(n="first",revision=null,patch={}){return cmd("intake",n,revision,{receipt:"sample-receipt-"+n,inquiry:"sample-inquiry-"+n,lead:"sample-lead-a",prospect:"sample-prospect-a",family:"sample-family-a",contact:"sample-contact-a",interest:"jee-main",cycle:"sample-cycle-a",mode:"new",receivedAt:now,expiresAt:expires,...patch})}
function qualify(n="qual",revision=1,decision="qualified"){return cmd("qualify",n,revision,{lead:"sample-lead-a",decision,evidence:"sample-decision-a"})}
function open(n="open",patch={}){return cmd("open",n,2,{lead:"sample-lead-a",caseId:"sample-case-a",offering:"sample-offering-a",cycle:"sample-cycle-a",evidence:"sample-decision-a",...patch})}
function fresh(withIntake=true){const f=createLifecycleFixture(scope);f.action(consent(),auth(),now);if(withIntake)f.action(intake(),auth(),now);return f}
function mustReject(f,command,authority=auth(),time=now){const before=JSON.stringify(f.counts());let rejected=false;try{f.action(command,authority,time)}catch{rejected=true}invariant(rejected,"expected rejection");invariant(JSON.stringify(f.counts())===before,"partial mutation")}
test("exact replay does not duplicate evidence",()=>{const f=fresh();const before=JSON.stringify(f.counts());const r=f.action(intake(),auth(),now);invariant(r.replayed&&JSON.stringify(f.counts())===before,"replay failed")});
test("conflicting operation payload rejected",()=>mustReject(fresh(),intake("first",null,{interest:"neet-ug"})));
test("same receipt with new operation rejected",()=>mustReject(fresh(),intake("other",1,{receipt:"sample-receipt-first",mode:"repeat"})));
test("same inquiry with new receipt rejected",()=>mustReject(fresh(),intake("other",1,{inquiry:"sample-inquiry-first",mode:"repeat"})));
test("repeat retains distinct inquiry",()=>{const f=fresh();const r=f.action(intake("repeat",1,{mode:"repeat"}),auth(),now);invariant(r.revision===2&&f.counts().leads===1&&f.counts().inquiries===2,"repeat failed")});
test("stale repeat rejected",()=>mustReject(fresh(),intake("repeat",2,{mode:"repeat"})));
test("siblings not merged",()=>{const f=fresh();f.action(intake("sibling",null,{lead:"sample-lead-b",prospect:"sample-prospect-b",mode:"distinct-prospect"}),auth(),now);invariant(f.counts().prospects===2&&f.counts().leads===2,"sibling lost")});
test("shared contact requires explicit review",()=>mustReject(fresh(),intake("sibling",null,{lead:"sample-lead-b",prospect:"sample-prospect-b"})));
test("new cycle distinct lead same prospect",()=>{const f=fresh();f.action(intake("cycle",null,{lead:"sample-lead-b",cycle:"sample-cycle-b",mode:"new-cycle"}),auth(),now);invariant(f.counts().prospects===1&&f.counts().leads===2,"cycle failed")});
test("same cycle cannot masquerade as new cycle",()=>mustReject(fresh(),intake("cycle",null,{lead:"sample-lead-b",mode:"new-cycle"})));
test("withdrawal blocks subsequent processing",()=>{const f=fresh();f.action(consent("withdraw",1,"withdrawn"),auth(),now);mustReject(f,intake("repeat",1,{mode:"repeat"}));mustReject(f,qualify());invariant(f.counts().inquiries===1,"history lost")});
test("marketing not granted by callback",()=>{const f=fresh(false);const r=f.action(intake(),auth(),now);invariant(r.marketingAuthorized===false&&r.productionAuthorized===false,"invalid permission")});
test("fresh explicit consent can resume fixture",()=>{const f=fresh();f.action(consent("withdraw",1,"withdrawn"),auth(),now);f.action(consent("renew",2),auth(),now);f.action(intake("repeat",1,{mode:"repeat"}),auth(),now);invariant(f.counts().inquiries===2,"renew failed")});
test("expired receipt cannot replay",()=>mustReject(fresh(),intake(),auth(),expires));
test("revoked authority blocks even replay",()=>mustReject(fresh(),intake(),auth("acquisition",{active:false})));
test("advanced authority fence blocks replay",()=>{const f=fresh();f.advanceGeneration(2);mustReject(f,intake());invariant(f.action(intake(),auth("acquisition",{generation:2}),now).replayed,"current replay failed")});
test("foreign scope rejected",()=>mustReject(fresh(),intake(),auth("acquisition",{scope:{...scope,organisation:"sample-org-b"}})));
test("expired grant rejected",()=>mustReject(fresh(),intake(),auth("acquisition",{endAt:now})));
test("case requires qualified lead",()=>mustReject(fresh(),open(),auth("central-admissions")));
test("qualification and case distinct",()=>{const f=fresh();f.action(qualify(),auth(),now);const r=f.action(open(),auth("central-admissions"),now);invariant(r.admissionConfirmed===false&&f.counts().cases===1,"case failure");mustReject(f,open("second",{caseId:"sample-case-b"}),auth("central-admissions"))});
test("case evidence must match",()=>{const f=fresh();f.action(qualify(),auth(),now);mustReject(f,open("wrong",{evidence:"sample-decision-b"}),auth("central-admissions"))});
test("wrong role cannot open case",()=>{const f=fresh();f.action(qualify(),auth(),now);mustReject(f,open())});
test("injected contact field rejected",()=>{const f=fresh(false),e=intake();mustReject(f,{...e,payload:{...e.payload,mobile:"9999999999"}})});
test("case cannot predate qualification",()=>{const f=fresh(),later="2026-12-03T05:00:00.000Z";f.action(qualify(),auth(),later);mustReject(f,open(),auth("central-admissions"),now);const result=f.action(open(),auth("central-admissions"),later);invariant(result.admissionConfirmed===false&&f.counts().cases===1,"valid chronological case rejected")});
