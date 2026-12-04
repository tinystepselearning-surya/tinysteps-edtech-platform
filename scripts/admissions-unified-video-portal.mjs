// Exact-anchor integration shared by the live overlay and CRM artifact builder.
import assert from 'node:assert/strict';
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'Unified video anchor mismatch: '+a.slice(0,90));return s.replace(a,()=>b);};
export function patchUnifiedVideoPortal({html,js,css,video,videoCss}){
 assert.ok(html.includes('id="admin-shell"')&&html.includes('id="admin-navigation"')&&html.includes('id="workspace"')&&html.includes('/surya/crm/crm.js'),'Not the unified CRM administration shell');
 assert.ok(video.startsWith('<section id="video-library"')&&video.endsWith('</section>'));
 assert.ok(js.startsWith("import {mountSearch} from '/surya/portal.js';"),'Unknown CRM entrypoint');
 assert.ok(!js.includes('mountVideos'),'Video integration already present');
 assert.equal(html.includes('id="video-library"'),html.includes('<section id="video-library"'),'Unexpected existing video markup');
 const section=video.replace('<section id="video-library"','<section id="video-library" hidden');
 if(html.includes('id="video-library"'))html=once(html,video,section);
 else html=once(html,'<section id="search-intelligence"',section+'<section id="search-intelligence"');
 const navEnd='data-view="search"';
 // Existing link is preserved; insert a sibling before it rather than rewriting CRM navigation.
 const idx=html.indexOf(navEnd),anchor=html.lastIndexOf('<a ',idx);
 assert.ok(idx>=0&&anchor>=0&&html.slice(anchor,idx).includes('/surya/#search-intelligence'));
 html=html.slice(0,anchor)+'<a href="/surya/#video-library" data-view="videos"><span>Videos</span></a>'+html.slice(anchor);
 js=once(js,"import {mountSearch} from '/surya/portal.js';","import {mountSearch,mountVideos} from '/surya/portal.js';");
 js=once(js,"search:by('search-intelligence')","search:by('search-intelligence'),videos:by('video-library')");
 js=once(js,"search:'/surya/#search-intelligence'","search:'/surya/#search-intelligence',videos:'/surya/#video-library'");
 js=once(js,"location.hash==='#search-intelligence'?'search':'overview'","location.hash==='#search-intelligence'?'search':location.hash==='#video-library'?'videos':'overview'");
 js=once(js,"search:'Search intelligence'","search:'Search intelligence',videos:'Videos'");
 js=once(js,"const commandCentre=createCommandCentre();","const commandCentre=createCommandCentre();\nconst videoSession=mountVideos();");
 js=once(js,"function clearSession(){reviewShell.leave();","function clearSession(){videoSession.leave();reviewShell.leave();");
 js=once(js,"acceptSession(await api('login',{idToken:token}));","acceptSession(await api('login',{idToken:token}));videoSession.enter(token);");
 if(!css.includes('#video-library{'))css+='\n'+videoCss;
 return {html,js,css};
}

 // Applies only to the unified owner-verified dashboard; the actual CRM API mode is unchanged.
 export function patchUnifiedPersistentSession(js){
  assert.ok(js.includes('mountVideos')&&!js.includes('createPersistentOwnerSession'),'Unexpected unified authentication baseline');
  js=once(js,"import {mountSearch,mountVideos} from '/surya/portal.js';","import {mountSearch,mountVideos,createPersistentOwnerSession} from '/surya/portal.js';");
  js=once(js,"const videoSession=mountVideos();","const videoSession=mountVideos();\nconst persistentOwner=createPersistentOwnerSession({onInvalid:()=>{clearSession();msg('Session expired. Sign in again.');},onRemoteSignOut:()=>{clearSession();msg('Signed out.');}});");
  // Reverify the owner on bfcache restore instead of forcing a logout.
  js=once(js,"if(e.persisted&&authorized)onSignOut();","if(e.persisted&&authorized)onSignOut();"); // anchor verification
  js=once(js,"onSignOut:()=>{reviewApi('logout',{});clearSession();}","onSignOut:()=>{clearSession();run(restoreOwner);}");
  js=once(js,"const token=(await r.json()).idToken;","const identity=await r.json(),token=identity.idToken;");
  js=once(js,"acceptSession(await api('login',{idToken:token}));videoSession.enter(token);","const verified=await api('login',{idToken:token});await persistentOwner.remember(identity);videoSession.enter(()=>persistentOwner.getToken());acceptSession(verified);");
  js=once(js,"try{await api('logout',{});msg('Signed out.');}","try{await persistentOwner.signOut();await api('logout',{});msg('Signed out.');}");
  const boot="run(async()=>{try{acceptSession(await api('session',{}));await loadPage();if(journalUnavailable)msg('Recovery storage unavailable. Updates are blocked.');else if(pending)msg('An earlier update needs recovery. Retry the original request.');}catch{if(!context)msg('Sign in to review the dashboard.');else msg('Directory unavailable. Refresh to retry.');}});";
  const restore=`async function restoreOwner(){
   $('auth-progress').hidden=false;$('auth-stage').textContent='Restoring your administrator session…';
   try{
    if(!await persistentOwner.hasSession()){msg('Sign in to review the dashboard.');return;}
    const token=await persistentOwner.getToken({force:true});
    let verified;try{verified=await api('login',{idToken:token});}catch(e){if(e?.ownerDenied===true)await persistentOwner.invalidate();throw e;}
    videoSession.enter(()=>persistentOwner.getToken());acceptSession(verified);await loadPage();
   }catch(e){clearSession();msg(e.message||'Unable to restore administrator session.');}
   finally{$('auth-progress').hidden=true;}
  }
  run(restoreOwner);`;
  js=once(js,boot,restore);
  js=once(js,"if(!r.ok)throw Error('Administrator authorization unavailable.');","if(!r.ok){const error=Error('Administrator authorization unavailable.');error.ownerDenied=r.status===401||r.status===403;throw error;}");
  return js;
 }


// Separate held overlay for the real CRM cookie session. The review overlay is unchanged.
export function patchCookieVideoPortal({html,js,css,video,videoCss}){
 assert.ok(!html.includes('id="video-library"')&&!js.includes('createReviewApi')&&!js.includes('mountVideos'));
 assert.ok(video.startsWith('<section id="video-library"')&&video.endsWith('</section>'));
 html=once(html,'<section id="search-intelligence"',video.replace('<section id="video-library"','<section id="video-library" hidden')+'<section id="search-intelligence"');
 const idx=html.indexOf('data-view="search"'),anchor=html.lastIndexOf('<a ',idx);
 assert.ok(idx>=0&&anchor>=0&&html.slice(anchor,idx).includes('/surya/#search-intelligence'));
 html=html.slice(0,anchor)+'<a href="/surya/#video-library" data-view="videos"><span>Videos</span></a>'+html.slice(anchor);
 js=once(js,"import {mountSearch} from '/surya/portal.js';","import {mountSearch,mountVideos} from '/surya/portal.js';");
 js=once(js,"search:by('search-intelligence')","search:by('search-intelligence'),videos:by('video-library')");
 js=once(js,"search:'/surya/#search-intelligence'","search:'/surya/#search-intelligence',videos:'/surya/#video-library'");
 js=once(js,"location.hash==='#search-intelligence'?'search':'overview'","location.hash==='#search-intelligence'?'search':location.hash==='#video-library'?'videos':'overview'");
 js=once(js,"search:'Search intelligence'","search:'Search intelligence',videos:'Videos'");
 js=once(js,"function createAdminShell({onShowCrm,onHideCrm,onSignOut,mountSearch})","function createAdminShell({onShowCrm,onHideCrm,onSignOut,mountSearch,onVideoView})");
 js=once(js,"if(view!=='crm')onHideCrm();","if(view!=='crm')onHideCrm();onVideoView(view==='videos',current==='videos');");
 js=once(js,"const adminShell=createAdminShell({mountSearch,","const adminShell=createAdminShell({mountSearch,onVideoView:(active,wasActive)=>{if(active){if(!wasActive)videoSession.enterCookie();}else videoSession.leave();},");
 js=once(js,"const commandCentre=createCommandCentre();", "const commandCentre=createCommandCentre();\n"+[
 "const videoSession=mountVideos({sessionRequest:async(data,isCurrent)=>{",
 " const post=(path,body,headers={})=>fetch(path,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});",
 " const session=await post('/surya/api/videos/session',{});",
 " if(!isCurrent())throw Error('Session ended');",
 " if(session.status===401){clearSession();throw Error('Session expired. Sign in again.');}",
 " if(!session.ok)throw Error('Video session unavailable');",
 " const {csrf}=await session.json();if(!/^[a-f0-9]{64}$/.test(csrf??''))throw Error('Invalid video session');",
 " if(!isCurrent())throw Error('Session ended');",
 " const result=await post('/surya/api/videos/session/operate',data,{'X-Video-CSRF':csrf});",
 " if(!isCurrent())throw Error('Session ended');",
 " if(result.status===401||result.status===403){clearSession();throw Error('Administrator access unavailable. Sign in again.');}",
 " const body=await result.json();if(!result.ok)throw Error(body.error||'Video service unavailable');return body;",
 "}});"
 ].join('\n'));
 js=once(js,"function clearSession(){adminShell.leave();","function clearSession(){videoSession.leave();adminShell.leave();");
 js=once(js,"$('logout').addEventListener('click',()=>run(async()=>{try{","$('logout').addEventListener('click',()=>run(async()=>{videoSession.leave();try{");
 if(!css.includes('#video-library{'))css+='\n'+videoCss;
 assert.doesNotMatch(js,/createPersistentOwnerSession|createReviewApi|Authorization:'Bearer/);
 return {html,js:patchRenewableCrmSession(js),css};
}


// The deployed-style owner review and standalone CRM build are unchanged.
export function patchRenewableCrmSession(js){
 js=once(js,"import {mountSearch,mountVideos} from '/surya/portal.js';","import {mountSearch,mountVideos,createPersistentOwnerSession} from '/surya/portal.js';");
 js=once(js,"const adminShell=createAdminShell({","const persistentCrm=createPersistentOwnerSession({purpose:'crm-production',onInvalid:()=>{clearSession();msg('Session expired. Sign in again.');},onRemoteSignOut:()=>{clearSession();msg('Signed out.');}});\nlet renewalEnabled=false,sessionExpiresAt=0,sessionEpoch=0,renewalInFlight=null;\nconst adminShell=createAdminShell({");
 js=once(js,"function clearSession(){videoSession.leave();","function clearSession(){sessionEpoch++;renewalEnabled=false;sessionExpiresAt=0;videoSession.leave();");
 js=once(js,"function acceptSession(data){","function acceptSession(data){recordSessionLifetime(data);");
 js=once(js,"async function api(op,data){",[
 "function recordSessionLifetime(data){",
 " renewalEnabled=data?.renewalEnabled===true;",
 " if(renewalEnabled&&(!Number.isSafeInteger(data.sessionExpiresAt)||data.sessionExpiresAt<=Date.now()))throw Error('Invalid session expiry');",
 " sessionExpiresAt=renewalEnabled?data.sessionExpiresAt:0;",
 "}",
 "async function sessionPost(op,data){",
 " const response=await fetch(root+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'same-origin',cache:'no-store',redirect:'error'});",
 " if(!response.ok){const error=Error(response.status===401?'Sign in to manage enquiries.':'Administrator session unavailable.');error.status=response.status;throw error;}",
 " return response.json();",
 "}",
 "async function renewCrmSession(){",
 " if(renewalInFlight)return renewalInFlight;",
 " const epoch=sessionEpoch;",
 " const work=(async()=>{",
 "  if(!await persistentCrm.hasSession())throw Error('Sign in again.');",
 "  const idToken=await persistentCrm.getToken({force:true});",
 "  if(epoch!==sessionEpoch)throw Error('Session ended');",
 "  try{const value=await sessionPost('resume',{idToken});if(epoch!==sessionEpoch)throw Error('Session ended');return value;}",
 "  catch(e){if([401,403].includes(e.status)&&epoch===sessionEpoch)await persistentCrm.invalidate();throw e;}",
 " })();renewalInFlight=work;",
 " try{return await work;}finally{if(renewalInFlight===work)renewalInFlight=null;}",
 "}",
 "async function restoreCrmSession(){",
 " try{return await sessionPost('session',{});}catch(e){if(e.status!==401||!await persistentCrm.hasSession())throw e;return renewCrmSession();}",
 "}",
 "async function ensureCrmSession(){",
 " if(!context||!renewalEnabled||sessionExpiresAt-Date.now()>120000)return;",
 " const original=context,epoch=sessionEpoch;",
 " try{",
 "  // A stale cookie must be cleared by the server before resuming.",
 "  let next;try{await sessionPost('session',{});}catch(e){if(e.status!==401)throw e;}",
 "  next=await renewCrmSession();",
 "  if(epoch!==sessionEpoch||!context)throw Error('Session ended');",
 "  const scope=(next.context?.availableScopes??[next.context]).find(c=>c?.scope?.channel===original.scope.channel);",
 "  if(!scope||scope.scope.organisationId!==original.scope.organisationId||scope.bindingRevision!==original.bindingRevision||!/^[a-f0-9]{64}$/.test(next.csrf??''))throw Error('Administrator scope changed. Sign in again.');",
 "  recordSessionLifetime(next);csrf=next.csrf;context=scope;scopes=next.context.availableScopes??[next.context];",
 " }catch(e){clearSession();throw e;}",
 "}",
 "async function api(op,data){",
 " if(!['login','session','resume'].includes(op))await ensureCrmSession();"
 ].join('\n'));
 js=once(js," const session=await post('/surya/api/videos/session',{});"," await ensureCrmSession();if(!isCurrent())throw Error('Session ended');\n const session=await post('/surya/api/videos/session',{});");
 js=once(js,"const token=(await r.json()).idToken;$('password').value='';$('auth-stage').textContent='Verifying administrator access…';acceptSession(await api('login',{idToken:token}));","const identity=await r.json(),token=identity.idToken;$('password').value='';$('auth-stage').textContent='Verifying administrator access…';const verified=await api('login',{idToken:token});if(verified.renewalEnabled===true)await persistentCrm.remember(identity);acceptSession(verified);");
 js=once(js,"try{acceptSession(await api('session',{}));if(!$('crm-view').hidden)await loadPage();","try{acceptSession(await restoreCrmSession());if(!$('crm-view').hidden)await loadPage();");
 js=once(js,"catch{msg('Server sign-out could not be confirmed.');}finally{clearSession();}","catch{msg('Server sign-out could not be confirmed.');}finally{try{await persistentCrm.signOut();}finally{clearSession();}}");
 return js;
}
