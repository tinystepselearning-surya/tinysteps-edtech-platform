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
const clearSearch=mountSearch(()=>!$('workspace').hidden);
function logout(){clearSearch();form.reset();$('workspace').hidden=true;$('login').hidden=false;message.textContent='';$('display-name').textContent='';email.focus();}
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
  $('display-name').textContent=owner.displayName;form.reset();message.textContent='';$('login').hidden=true;$('workspace').hidden=false;$('sign-out').focus();
 }catch{message.textContent='Sign-in unavailable. Check your credentials or contact the platform owner.';}
 finally{pw.value='';submit.disabled=false;submit.textContent='Sign in';form.removeAttribute('aria-busy');$('auth-progress').hidden=true;busy=false;}
});

}
