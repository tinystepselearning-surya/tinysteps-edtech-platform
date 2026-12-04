// Aggregate-only input. No query strings, identifiers, credentials, network or persistence.
const searchHosts=Object.freeze(['academy.tinystepslearning.com','admissions.tinystepslearning.com']);
const exactKeys=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export function validateSearchSnapshot(value,now=new Date()){
 if(!(now instanceof Date)||!Number.isFinite(now.getTime()))throw Error('Invalid validation clock');
 const reject=()=>{throw Error('Invalid aggregate search snapshot');};
 if(!exactKeys(value,['version','source','searchType','from','to','rows'])||value.version!==1||value.source!=='Google Search Console'||value.searchType!=='web'||!validDate(value.from)||!validDate(value.to)||value.from>value.to||value.to>now.toISOString().slice(0,10)||!Array.isArray(value.rows)||value.rows.length>2)reject();
 const seen=new Set();
 for(const row of value.rows){
  if(!exactKeys(row,['host','clicks','impressions','position'])||!searchHosts.includes(row.host)||seen.has(row.host)||!Number.isSafeInteger(row.clicks)||!Number.isSafeInteger(row.impressions)||row.clicks<0||row.impressions<row.clicks||!(row.position===null||(row.impressions>0&&Number.isFinite(row.position)&&row.position>=1)))reject();
  seen.add(row.host);
 }
 return {from:value.from,to:value.to,rows:searchHosts.map(host=>{const r=value.rows.find(x=>x.host===host);return r?{...r,ctr:r.impressions?r.clicks/r.impressions:null}: {host,clicks:null,impressions:null,position:null,ctr:null};})};
}

export function validateSearchReport(value,now=new Date()){
 if(!(now instanceof Date)||!Number.isFinite(now.getTime()))throw Error('Invalid validation clock');
 if(value?.version===1)return {current:validateSearchSnapshot(value,now),previous:null,comparison:null,collectedAt:null};
 if(!exactKeys(value,['version','current','previous','collectedAt'])||value.version!==2)throw Error('Invalid comparative report');
 const current=validateSearchSnapshot(value.current,now),previous=validateSearchSnapshot(value.previous,now);
 const days=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000+1;
 if(days(current.from,current.to)!==days(previous.from,previous.to)||Date.parse(current.from)-Date.parse(previous.to)!==86400000)throw Error('Comparison periods must be consecutive and equally long');
 const collectedAt=value.collectedAt;
 if(typeof collectedAt!=='string'||!Number.isFinite(Date.parse(collectedAt))||new Date(collectedAt).toISOString()!==collectedAt||Date.parse(collectedAt)>now.getTime()||collectedAt.slice(0,10)<current.to)throw Error('Invalid reported collection time');
 const diff=(a,b)=>a===null||b===null?null:a-b;
 const comparison=current.rows.map((r,i)=>{
  const p=previous.rows[i];
  return {host:r.host,clicks:diff(r.clicks,p.clicks),impressions:diff(r.impressions,p.impressions),ctrPoints:r.ctr===null||p.ctr===null?null:(r.ctr-p.ctr)*100,position:diff(r.position,p.position)};
 });
 return {current,previous,comparison,collectedAt};
}

export function mountSearch(isAuthorized){
 const $=id=>document.getElementById(id);
 let searchGeneration=0;
const searchUpload=$('search-upload'),searchStatus=$('search-status');
const example={version:1,source:'Google Search Console',searchType:'web',from:'2026-11-01',to:'2026-11-27',rows:[]};
$('search-example').textContent=JSON.stringify(example,null,2);
function clearSearch(){searchGeneration++;searchUpload.value='';$('search-period').textContent='No measurement snapshot loaded.';$('search-metrics').replaceChildren();const p=document.createElement('p');p.textContent='Clicks, impressions, CTR and average position: unavailable.';$('search-metrics').append(p);searchStatus.textContent='Local session only. No upload, storage or automatic refresh.';}
$('search-clear').addEventListener('click',clearSearch);
searchUpload.addEventListener('change',async()=>{const generation=++searchGeneration;const file=searchUpload.files?.[0];if(!file)return;try{if(file.size>16384)throw Error('size');const report=validateSearchReport(JSON.parse(await file.text())),snapshot=report.current;if(generation!==searchGeneration||!isAuthorized())return;$('search-period').textContent=snapshot.from+' to '+snapshot.to+' · owner-supplied web search aggregates'+(report.previous?' · compared with '+report.previous.from+' to '+report.previous.to+' · reported collection '+report.collectedAt.slice(0,10):'');$('search-metrics').replaceChildren();for(const r of snapshot.rows){const row=document.createElement('article');const h=document.createElement('h4');h.textContent=r.host.startsWith('academy.')?'Academy':'Admissions';const p=document.createElement('p');const fmt=n=>n===null?'Unavailable':n.toLocaleString('en-IN');p.textContent='Clicks: '+fmt(r.clicks)+' · Impressions: '+fmt(r.impressions)+' · CTR: '+(r.ctr===null?'Unavailable':(r.ctr*100).toFixed(2)+'%')+' · Avg position: '+(r.position===null?'Unavailable':r.position.toFixed(1));row.append(h,p);if(report.comparison){const d=report.comparison.find(x=>x.host===r.host),delta=document.createElement('p'),signed=(n,places)=>n===null?'Unavailable':(n>0?'+':'')+n.toFixed(places);delta.textContent='Change vs prior: clicks '+signed(d.clicks,0)+' · impressions '+signed(d.impressions,0)+' · CTR '+signed(d.ctrPoints,2)+' pp · position '+signed(d.position,1)+' (lower is better)';row.append(delta);}$('search-metrics').append(row);}searchStatus.textContent='Snapshot loaded for this session. No data was sent or stored.';}catch{if(generation!==searchGeneration||!isAuthorized())return;clearSearch();searchStatus.textContent='Snapshot rejected. Use the aggregate format shown below.';}});

 return clearSearch;
}
if(typeof document!=='undefined'&&document.getElementById('portal-root')){
const project='tiny-steps-admissions',app='1:528333125571:web:ab049091470bbdf383ef76';
const $=id=>document.getElementById(id);
const form=$('sign-in'),submit=$('submit'),message=$('message'),pw=$('password'),email=$('email');
let busy=false;
const videoSession=mountVideos();
const clearSearch=mountSearch(()=>!$('workspace').hidden);
function logout(){videoSession.leave();clearSearch();form.reset();$('workspace').hidden=true;$('login').hidden=false;message.textContent='';$('display-name').textContent='';email.focus();}
$('sign-out').addEventListener('click',logout);
form.addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;busy=true;submit.disabled=true;submit.textContent='Signing in…';form.setAttribute('aria-busy','true');$('auth-progress').hidden=false;$('auth-stage').textContent='Connecting securely…';message.textContent='';
 try{
  const configResponse=await fetch('/__/firebase/init.json',{cache:'no-store',redirect:'error'});
  if(!configResponse.ok)throw Error('configuration');const config=await configResponse.json();
  if(config.projectId!==project||config.appId!==app||typeof config.apiKey!=='string'||!config.apiKey)throw Error('configuration');
  $('auth-stage').textContent='Signing in…';
  const response=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+encodeURIComponent(config.apiKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email.value.trim(),password:pw.value,returnSecureToken:true}),cache:'no-store',redirect:'error'});
  pw.value='';if(!response.ok)throw Error('authentication');
  const result=await response.json();if(typeof result.idToken!=='string')throw Error('authentication');
  $('auth-stage').textContent='Verifying administrator access…';
  const checked=await fetch('/surya/api/session',{method:'POST',headers:{Authorization:'Bearer '+result.idToken},cache:'no-store',redirect:'error'});
  if(!checked.ok)throw Error('authorization');
  const owner=await checked.json();
  if(owner.role!=='Platform owner'||!Array.isArray(owner.capabilities)||!owner.capabilities.includes('owner-session')||typeof owner.displayName!=='string')throw Error('authorization');
  videoSession.enter(result.idToken); $('display-name').textContent=owner.displayName;form.reset();message.textContent='';$('login').hidden=true;$('workspace').hidden=false;$('sign-out').focus();
 }catch{message.textContent='Sign-in unavailable. Check your credentials or contact the platform owner.';}
 finally{pw.value='';submit.disabled=false;submit.textContent='Sign in';form.removeAttribute('aria-busy');$('auth-progress').hidden=true;busy=false;}
});


}

// Shared video workspace. Token remains only in the verified owner's document memory.
export function mountVideos({sessionRequest}={}){
 const cookieMode=Symbol('cookie-video-session');
 const $=id=>document.getElementById(id);
 let videoToken=null,videoGeneration=0;
const videoCategories=['Student testimonial','Alumni testimonial','Parent testimonial','Academic leadership','Classroom learning','Campus tour','Sports','Wellbeing','Cultural activities','Achievements','Institution overview'];
const videoPlacements=['homepage','jee','neet','eapcet','mpc','bipc','mec','cec','campus-life','digital-learning','leadership','achievements','kukatpally','nizampet','mehdipatnam','gudimalkapur','miyapur-ac','miyapur-girls'];
let videoRows=[],videoRevision=0,videoEditing=null,videoPublish=false,videoBusy=false;
const videoFields=['url','title','summary','category','publishedAt','durationSeconds','language','speakerLabel','transcript','consentReference','metadataLanguage'];
const videoChecks=['rightsConfirmed','metadataVerified','publicPlayableVerified'];
for(const c of videoCategories){const o=document.createElement('option');o.value=o.textContent=c;$('video-category').append(o);}
for(const p of videoPlacements){
 const group=document.createElement('div'),l=document.createElement('label'),i=document.createElement('input'),f=document.createElement('input'),fl=document.createElement('label'),n=document.createElement('input'),nl=document.createElement('label');
 i.type='checkbox';i.value=p;i.dataset.placement=p;l.append(i,document.createTextNode(' '+p));
 f.type='checkbox';f.dataset.featured=p;f.disabled=true;fl.append(f,document.createTextNode(' Featured'));
 n.type='number';n.min='1';n.max='999';n.value='100';n.defaultValue='100';n.dataset.priority=p;n.disabled=true;nl.append(document.createTextNode('Priority '),n);
 i.onchange=()=>{f.disabled=n.disabled=!i.checked;};group.append(l,fl,nl);$('video-placements').append(group);
}
const vboxes=()=>[...$('video-placements').querySelectorAll('[data-placement]')];
const setting=(type,p)=>$('video-placements').querySelector('[data-'+type+'="'+p+'"]');
const vstatus=s=>$('video-status').textContent=s;
const translationLanguages=['en','te','hi'];
const extraFields=['chapters',...translationLanguages.flatMap(l=>['translation-'+l+'-title','translation-'+l+'-summary'])];
let mappingOnly=false;
function mode(value){mappingOnly=value;for(const k of [...videoFields,...videoChecks,'tags',...extraFields])$('video-'+k).disabled=value;$('video-save').textContent=value?'Save placement changes':'Save draft';}
function resetVideo(){videoRevision=0;videoEditing=null;mode(false);$('video-form').reset();$('video-url').readOnly=false;for(const x of vboxes())x.onchange();}
function readMapping(){return vboxes().filter(x=>x.checked).map(x=>({placement:x.value,featured:setting('featured',x.value).checked,priority:Number(setting('priority',x.value).value)}));}
function readSearchDetails(){
 const chapters=$('video-chapters').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(line=>{const m=/^(\d+)\s*-\s*(\d+)\s*\|\s*(.+)$/.exec(line);if(!m)throw Error('Chapters must use start-end | title');return {startSeconds:Number(m[1]),endSeconds:Number(m[2]),title:m[3].trim()};});
 const translations=translationLanguages.map(language=>({language,title:$('video-translation-'+language+'-title').value.trim(),summary:$('video-translation-'+language+'-summary').value.trim()})).filter(t=>t.title||t.summary);
 return {chapters,translations};
}
function fillSearchDetails(row){
 $('video-chapters').value=(row.chapters??[]).map(c=>c.startSeconds+'-'+c.endSeconds+' | '+c.title).join('\n');
 for(const l of translationLanguages){const t=row.translations?.find(x=>x.language===l);$('video-translation-'+l+'-title').value=t?.title??'';$('video-translation-'+l+'-summary').value=t?.summary??'';}
}
function fillMapping(row){for(const x of vboxes()){x.checked=row.placements.includes(x.value);const s=row.placementSettings?.find(y=>y.placement===x.value);setting('featured',x.value).checked=s?.featured??false;setting('priority',x.value).value=s?.priority??100;x.onchange();}}
async function videoApi(data){
 if(!videoToken)throw Error('Sign in again');
 const generation=videoGeneration;
 if(videoToken===cookieMode){
  const result=await sessionRequest(data,()=>generation===videoGeneration&&videoToken===cookieMode);
  if(generation!==videoGeneration||videoToken!==cookieMode)throw Error('Session ended');return result;
 }
 const token=typeof videoToken==='function'?await videoToken():videoToken;
 if(generation!==videoGeneration)throw Error('Session ended');
 const res=await fetch('/surya/api/videos',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store',redirect:'error'});
 if(generation!==videoGeneration)throw Error('Session ended');
 let j;try{j=await res.json();}catch{throw Error('Video service is not deployed or available');}
 if(generation!==videoGeneration)throw Error('Session ended');if(!res.ok)throw Error(j.error||'Video service unavailable');return j;
}
async function refreshVideos(){const j=await videoApi({op:'list'});videoRows=j.rows;videoPublish=j.publicationEnabled;drawVideos();}
function drawVideos(){
 const list=$('video-list');list.replaceChildren();
 for(const row of videoRows){
  const article=document.createElement('article'),h=document.createElement('h4'),p=document.createElement('p'),edit=document.createElement('button'),action=document.createElement('button');
  h.textContent=row.title;p.textContent=row.category+' · '+row.status+' · '+row.publishedAt+' · '+row.durationSeconds+' sec';
  edit.type='button';edit.textContent=row.status==='published'?'Edit placement':'Edit';edit.onclick=()=>{mode(row.status==='published');videoEditing=row.id;videoRevision=row.revision;for(const k of videoFields)$('video-'+k).value=row[k]??(k==='metadataLanguage'?'en':'');fillSearchDetails(row);$('video-tags').value=row.tags.join(', ');for(const k of videoChecks)$('video-'+k).checked=row[k];fillMapping(row);$('video-url').readOnly=true;vstatus(mappingOnly?'Editing published placements only.':'Editing draft');};
  action.type='button';action.textContent=row.status==='published'?'Unpublish':'Publish';action.disabled=row.status!=='published'&&!videoPublish;
  action.onclick=async()=>{if(videoBusy||!confirm(action.textContent+' this video?'))return;videoBusy=true;const generation=videoGeneration;try{await videoApi({op:row.status==='published'?'unpublish':'publish',id:row.id,revision:row.revision});await refreshVideos();resetVideo();vstatus('Video status updated.');}catch(e){if(generation===videoGeneration)vstatus(e.message);}finally{videoBusy=false;}};
  article.append(h,p,edit,action);
  if(row.status==='published'){const a=document.createElement('a');a.href='/videos/sri-raama/'+encodeURIComponent(row.id)+'/';a.textContent='Watch page';article.append(a);}
  list.append(article);
 }
 if(!videoRows.length)list.textContent='No videos yet.';
}
$('video-load').onclick=async()=>{if(videoBusy)return;videoBusy=true;const generation=videoGeneration;try{await refreshVideos();$('video-editor').hidden=false;vstatus(videoPublish?'Video library ready.':'Draft saving available; publishing disabled.');}catch(e){if(generation===videoGeneration)vstatus(e.message);}finally{videoBusy=false;}};
$('video-reset').onclick=resetVideo;
$('video-form').addEventListener('submit',async e=>{e.preventDefault();if(videoBusy)return;videoBusy=true;const generation=videoGeneration;try{const placementSettings=readMapping();if(mappingOnly){await videoApi({op:'remap',id:videoEditing,revision:videoRevision,placements:placementSettings.map(x=>x.placement),placementSettings});resetVideo();await refreshVideos();vstatus('Placement changes saved.');return;}const video=Object.fromEntries(videoFields.map(k=>[k,$('video-'+k).value]));video.durationSeconds=Number(video.durationSeconds);video.tags=$('video-tags').value.split(',').map(x=>x.trim()).filter(Boolean);video.placements=placementSettings.map(x=>x.placement);video.placementSettings=placementSettings;Object.assign(video,readSearchDetails());for(const k of videoChecks)video[k]=$('video-'+k).checked;await videoApi({op:'save',video,revision:videoRevision});resetVideo();await refreshVideos();vstatus('Draft saved in Firestore.');}catch(e){if(generation===videoGeneration)vstatus(e.message);}finally{videoBusy=false;}});

 return {enterCookie(){if(typeof sessionRequest!=='function')throw Error('Video session unavailable');videoToken=cookieMode;videoGeneration++;},enter(token){if((typeof token!=='string'&&typeof token!=='function')||!token)throw Error('Video session unavailable');videoToken=token;videoGeneration++;},leave(){videoToken=null;videoGeneration++;videoRows=[];videoPublish=false;resetVideo();$('video-editor').hidden=true;$('video-list').replaceChildren();$('video-form').reset();$('video-status').textContent='';}};
}

// First-party persistent owner authentication for the unified admin workspace.
// Persist only the Firebase refresh credential in IndexedDB, never the password or ID token.
export function createPersistentOwnerSession({onInvalid=()=>{},onRemoteSignOut=()=>{},purpose='owner-review'}={}){
 if(!['owner-review','crm-production'].includes(purpose))throw Error('Unknown session storage purpose');
 const database=purpose==='crm-production'?'admissions-crm-auth-v1':'admissions-owner-auth-v1',store='session',key='owner';
 let dbPromise,active=null,cached=null,inflight=null,generation=0;
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel(database):null;
 function db(){return dbPromise??=new Promise((resolve,reject)=>{const req=indexedDB.open(database,1);req.onupgradeneeded=()=>req.result.createObjectStore(store);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('Browser session storage unavailable'));});}
 async function transaction(mode,operation){const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction(store,mode),s=tx.objectStore(store);let value;const req=s.get(key);req.onsuccess=()=>{try{value=operation(req.result,s);}catch(e){tx.abort();}};tx.oncomplete=()=>resolve(value);tx.onerror=tx.onabort=()=>reject(Error('Browser session storage unavailable'));});}
 const read=()=>transaction('readonly',v=>v);
 const valid=r=>r&&typeof r.id==='string'&&typeof r.refreshToken==='string'&&r.refreshToken.length>0;
 async function config(){const r=await fetch('/__/firebase/init.json',{cache:'no-store',redirect:'error'});if(!r.ok)throw Error('Configuration unavailable');const c=await r.json();if(c.projectId!=='tiny-steps-admissions'||c.appId!=='1:528333125571:web:ab049091470bbdf383ef76'||typeof c.apiKey!=='string'||!c.apiKey)throw Error('Configuration unavailable');return c;}
 function clearMemory(){generation++;active=null;cached=null;inflight=null;}
 async function clear(id=null){clearMemory();await transaction('readwrite',(v,s)=>{if(!id||v?.id===id)s.delete(key);});channel?.postMessage({type:'signed-out',id});}
 async function invalidate(id){await clear(id);onInvalid();}
 if(channel)channel.onmessage=e=>{if(e.data?.type==='signed-out'&&(!e.data.id||active===e.data.id)){clearMemory();onRemoteSignOut();}};
 async function remember(result){
  if(typeof result.idToken!=='string'||typeof result.refreshToken!=='string'||!result.refreshToken)throw Error('Firebase did not return a renewable session');
  const id=crypto.randomUUID(),seconds=Number(result.expiresIn)||3600;
  await transaction('readwrite',(_,s)=>{s.put({id,refreshToken:result.refreshToken},key);});
  clearMemory();active=id;cached={token:result.idToken,until:Date.now()+Math.max(0,seconds-60)*1000};
 }
 async function getToken({force=false}={}){
  const record=await read();if(!valid(record)||active&&active!==record.id){clearMemory();onRemoteSignOut();throw Error('Sign in again');}
  active=record.id;if(!force&&cached&&cached.until>Date.now())return cached.token;if(inflight)return inflight;
  const epoch=generation,id=record.id;
  const work=(async()=>{
   const cfg=await config();
   const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(cfg.apiKey),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:record.refreshToken}),cache:'no-store',redirect:'error'});
   const data=await r.json().catch(()=>({}));if(!r.ok){
    const code=String(data.error?.message??'').split(' : ')[0];
    if(['TOKEN_EXPIRED','USER_DISABLED','USER_NOT_FOUND','INVALID_REFRESH_TOKEN','INVALID_GRANT','INVALID_USER_TOKEN'].includes(code)||r.status===401){await invalidate(id);throw Error('Session no longer valid. Sign in again.');}
    throw Error('Session refresh unavailable. Refresh this page to retry.');
   }
   if(typeof data.id_token!=='string'||typeof data.refresh_token!=='string'||data.project_id!=='528333125571')throw Error('Invalid session response');
   if(generation!==epoch)throw Error('Session ended');
   const saved=await transaction('readwrite',(v,s)=>{if(v?.id!==id)return false;if(v.refreshToken===record.refreshToken)s.put({id,refreshToken:data.refresh_token},key);return true;});
   if(!saved||generation!==epoch)throw Error('Session ended');
   cached={token:data.id_token,until:Date.now()+Math.max(0,(Number(data.expires_in)||3600)-60)*1000};return cached.token;
  })();inflight=work;try{return await work;}finally{if(inflight===work)inflight=null;}
 }
 return {remember,getToken,async hasSession(){return valid(await read());},signOut:()=>clear(),invalidate:()=>invalidate(active),forgetMemory:clearMemory};
}
