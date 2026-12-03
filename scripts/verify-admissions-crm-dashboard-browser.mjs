// Static dashboard browser verification using intercepted fictional responses only.
// No network, live Firebase, credentials or contact records.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const origin='https://admissions.tinystepslearning.com',prefix='/surya/api/crm-production/',root=new URL('../release-evidence/admissions-crm-production/',import.meta.url);
const assets={'/surya/crm/':['index.html','text/html'],'/surya/crm/crm.js':['crm.js','text/javascript'],'/surya/crm/crm.css':['crm.css','text/css']};
const id='11111111-1111-4111-8111-111111111111',sourceId='22222222-2222-4222-8222-222222222222';
const physical={bindingRevision:1,scope:{channel:'physical'},programmes:['mpc'],operations:['list-physical-leads','get-physical-lead','create-physical-lead','list-physical-lead-history']};
const online={bindingRevision:1,scope:{channel:'online'},operations:['list-online-leads','list-online-inbox','deliver-online-source','get-online-lead','update-online-lead-workflow','list-online-lead-history','get-online-lead-contact','list-online-follow-ups']};
const ctx={context:{...online,availableScopes:[online,physical]},csrf:'a'.repeat(64)};
const browser=await chromium.launch({headless:true}),results=[];
try{
 for(const width of [1440,768,390]){
  const page=await browser.newPage({viewport:{width,height:900},timezoneId:'UTC'});
  const errors=[],attempts=[];let physicalLead=null,physicalRequest=null,physicalLost=true,lost=true,imported=false,importLost=true,imports=[],workflow={bucket:'new',revision:0,nextFollowUpAt:null,closureReason:null,updatedAt:null};
  const row=()=>({leadId:id,status:'received',revision:1,interestTrack:'neet-ug',level:'class-12',workflow:{...workflow}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin!==origin){await route.abort();return;}
   const asset=assets[u.pathname];
   if(asset){await route.fulfill({status:200,contentType:asset[1],body:readFileSync(new URL('site/surya/crm/'+asset[0],root))});return;}
   if(!u.pathname.startsWith(prefix)||req.method()!=='POST'){await route.abort();return;}
   const op=u.pathname.slice(prefix.length),body=req.postDataJSON();
   if(op!=='session')assert.equal(req.headers()['x-crm-csrf'],ctx.csrf);
   let data;
   if(op==='session')data=ctx;
   else if(op==='list-physical-leads')data={records:physicalLead?[physicalLead]:[],nextCursor:null,pageOnly:true,excluded:0};
   else if(op==='create-physical-lead'){assert.equal(body.programme,'mpc');assert.equal(body.callbackRequested,true);assert.equal(body.captureMethod,'telephone');physicalLead={leadId:sourceId,status:'received',revision:1,interestTrack:'mpc',level:'class-10',campusPreference:'kukatpally',workflow:{bucket:'new',revision:0,nextFollowUpAt:null,closureReason:null,updatedAt:null}};physicalRequest=body.requestId;if(physicalLost){physicalLost=false;await route.abort();return;}data={leadId:sourceId,replayed:true};}
   else if(op==='inspect-physical-source'){assert.equal(body.sourceRequestId,physicalRequest);data={deliveryState:'delivered',lead:{leadId:sourceId}};}
   else if(op==='get-physical-lead'){assert.equal(body.leadId,sourceId);data=physicalLead;}
   else if(op==='list-physical-lead-history')data={records:[],nextCursor:null,pageOnly:true};
   else if(op==='list-online-leads')data={records:[row()],nextCursor:null,pageOnly:true,excluded:0};
   else if(op==='list-online-follow-ups')data={records:workflow.bucket==='follow-up'?[row()]:[],nextCursor:null,pageOnly:true,excluded:0};
   else if(op==='list-online-inbox')data={records:imported?[]:[{sourceRequestId:sourceId,programme:'neet-ug',level:'class-12',receivedAt:new Date().toISOString()}],nextCursor:null,pageOnly:true,excluded:0};
   else if(op==='deliver-online-source'){assert.equal(body.sourceRequestId,sourceId);imports.push(body);imported=true;if(importLost){importLost=false;await route.abort();return;}assert.deepEqual(body,imports[0]);data={leadId:id,replayed:true};}
   else if(op==='get-online-lead'){assert.equal(body.leadId,id);data=row();}
   else if(op==='list-online-lead-history')data={records:workflow.revision?[{bucket:workflow.bucket,occurredAt:workflow.updatedAt,nextFollowUpAt:workflow.nextFollowUpAt,closureReason:workflow.closureReason}]:[],nextCursor:null,pageOnly:true};
   else if(op==='get-online-lead-contact')data={leadId:id,adultName:'Fictional Parent',studentName:'Fictional Student',mobile:'+919999999998',callbackRequested:true,contactVerified:false,marketingAuthorized:false};
   else if(op==='update-online-lead-workflow'){
    attempts.push(body);
    if(lost){lost=false;workflow={bucket:body.bucket,revision:1,nextFollowUpAt:body.nextFollowUpAt,closureReason:body.closureReason,updatedAt:new Date().toISOString()};await route.abort();return;}
    assert.deepEqual(body,attempts[0]);data={leadId:id,...workflow,replayed:true};
   }else if(op==='logout')data={signedOut:true};else{await route.abort();return;}
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
  });
  await page.goto(origin+'/surya/crm/');await page.getByRole('button',{name:'Import lead'}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow '+width);
  assert.equal(await page.locator('#inbox-tab').getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'Import lead'}).click();await page.getByRole('button',{name:'Retry exact request'}).waitFor();await page.getByRole('button',{name:'Retry exact request'}).click();await page.getByText('Update confirmed.',{exact:true}).waitFor();assert.equal(imports.length,2);assert.equal(await page.locator('#detail').isVisible(),true);
  await page.getByRole('button',{name:'Incoming enquiries'}).click();await page.getByText('No eligible undelivered enquiries on this page.',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Lead directory'}).click();await page.getByRole('button',{name:'Manage lead'}).click();
  await page.getByRole('button',{name:'Show callback contact'}).click();await page.getByText('Parent: Fictional Parent').waitFor();
  const call=page.getByRole('link',{name:'Call parent'}),chat=page.getByRole('link',{name:'Open WhatsApp'});
  assert.equal(await call.getAttribute('href'),'tel:+919999999998');const wa=new URL(await chat.getAttribute('href'));assert.equal(wa.origin,'https://wa.me');assert.equal(wa.pathname,'/919999999998');assert.ok(!wa.searchParams.get('text').includes('Fictional'));assert.equal(await chat.getAttribute('rel'),'noopener noreferrer');assert.equal(await chat.getAttribute('referrerpolicy'),'no-referrer');
  await page.getByRole('button',{name:'Prepare contacted update'}).click();assert.equal(await page.locator('#new-bucket').inputValue(),'contacted');assert.equal(attempts.length,0);
  await page.getByRole('button',{name:'Follow up tomorrow'}).click();assert.equal(await page.locator('#new-bucket').inputValue(),'follow-up');assert.ok(await page.locator('#due').inputValue());assert.equal(attempts.length,0);
  await page.getByRole('button',{name:'Hide contact details'}).click();assert.equal(await chat.count(),0);assert.equal(await call.count(),0);
  await page.getByRole('button',{name:'Show callback contact'}).click();await chat.waitFor();
  await page.locator('#new-bucket').selectOption('follow-up');await page.locator('#due').fill('2027-01-02T10:30');
  await page.getByRole('button',{name:'Save update'}).click();await page.getByRole('button',{name:'Retry exact request'}).waitFor();assert.equal(await page.locator('#scope-select').isDisabled(),true);
  await page.getByRole('button',{name:'Retry exact request'}).click();await page.getByText('Update confirmed.',{exact:true}).waitFor();
  await page.locator('#due-filter').selectOption('upcoming');await page.getByText('Page refreshed.',{exact:true}).waitFor();
  assert.equal(attempts.length,2);assert.equal(attempts[0].nextFollowUpAt,'2027-01-02T05:00:00.000Z');
  assert.equal(await page.getByText('Parent: Fictional Parent').count(),0);assert.equal(await page.getByRole('link',{name:'Open WhatsApp'}).count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.locator('#scope-select').selectOption('physical');await page.getByRole('heading',{name:'Record physical enquiry'}).waitFor();await page.getByText('Page refreshed.',{exact:true}).waitFor();
  await page.locator('#physical-adult').fill('Fictional Parent');await page.locator('#physical-student').fill('Fictional Learner');await page.locator('#physical-mobile').fill('+919999999998');await page.locator('#physical-campus').selectOption('kukatpally');await page.locator('#physical-consent').check();await page.getByRole('button',{name:'Create physical lead'}).click();await page.getByRole('button',{name:'Retry exact request'}).waitFor();const saved=await page.evaluate(()=>sessionStorage.getItem('admissions-crm-pending-v1'));assert.ok(saved.includes(physicalRequest));assert.ok(!saved.includes('Fictional Parent')&&!saved.includes('9999999998'));await page.reload();await page.getByRole('button',{name:'Retry exact request'}).waitFor();await page.getByRole('button',{name:'Retry exact request'}).click();await page.getByText('Update confirmed.',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>sessionStorage.getItem('admissions-crm-pending-v1')),null);assert.equal(await page.locator('#physical-adult').inputValue(),'');assert.match(await page.locator('#lead-summary').textContent(),/Campus preference: kukatpally/);
  await page.locator('#scope-select').selectOption('online');await page.getByText('Page refreshed.',{exact:true}).waitFor();assert.equal(await page.locator('#physical-entry').isVisible(),false);
  assert.deepEqual(errors,[]);
  await page.getByRole('button',{name:'Sign out'}).click();await page.getByRole('heading',{name:'Administrator sign in'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Manage lead'}).count(),0);
  results.push({width,defaultInbox:true,importRecovery:true,manualContactActions:true,followUpDraftOnly:true,exactRetry:true,ist:true,contactCleared:true,physicalScopeAndEntry:true,signOut:true});
  await page.close();
 }
}finally{await browser.close();}
writeFileSync(new URL('dashboard-browser-acceptance.json',root),JSON.stringify({mode:'INTERCEPTED_FICTIONAL_BROWSER_ONLY',productionAuthorized:false,results},null,2)+'\n');
