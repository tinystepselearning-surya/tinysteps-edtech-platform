'use strict';
const $=id=>document.getElementById(id),show=(id,on)=>{$(id).hidden=!on;},status=s=>$('status').textContent=s;
let translationQueue=false,translationDirty=false,translationInputs=[];
let token=null,session=null,selected=null,rows=[],cursor=null,busy=false,dirty=false,historyBefore=null,locked=false,expiryTimer=null,sourceComparison=null;
const admin=()=>session?.role==='platform-admin';
const labels={draft:'Draft',reviewed:'Awaiting approval','changes-requested':'Returned',approved:'Approved','release-ready':'Ready for release',deleted:'Deleted'};
const node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
function lockSession(){
 if(!session||locked)return;
 clearTimeout(expiryTimer);expiryTimer=null;token=null;locked=true;
 show('workspace',false);show('login',true);$('password').value='';
 $('loginHeading').textContent='Sign in again';$('loginNote').textContent='Your unfinished work stays in this tab. Sign in with the same account to resume. Nothing will be submitted automatically.';show('loginNote',true);
 status('Session expired. Sign in again to continue.');$('password').focus();
}
function scheduleExpiry(){
 clearTimeout(expiryTimer);
 if(!session||locked)return;
 const check=()=>{if(busy){expiryTimer=setTimeout(check,250);return;}if(Date.now()>=session.expiresAt)lockSession();else scheduleExpiry();};
 expiryTimer=setTimeout(check,Math.max(0,session.expiresAt-Date.now()));
}
async function api(op,input){
 let r,v;
 try{
  r=await fetch('/surya/blogs/api/'+op,{method:'POST',headers:{'Content-Type':'application/json',...(op!=='login'&&token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(input),cache:'no-store'});
  v=await r.json();
  if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid response');
 }catch{
  // A network or response failure may follow a successful server write. Never replay automatically.
  throw Error('The request could not be confirmed. Check the saved revision before retrying. Unsaved work remains in this tab.');
 }
 if(!r.ok){if(op!=='login'&&r.status===401&&v.code==='REAUTH_REQUIRED')lockSession();const e=Error(v.error||'Operation unavailable');e.status=r.status;throw e;}
 return v;
}
async function task(fn){
 if(busy)return;
 busy=true;
 const main=$('main'),wasInert=main.inert;
 // Include inputs/selects/textarea, and prevent interaction with dynamically rendered controls.
 // Restore original disabled states, not a blanket enable (including held sign-in).
 const controls=[...document.querySelectorAll('button,input,select,textarea')].map(control=>({control,disabled:control.disabled}));
 main.setAttribute('aria-busy','true');main.inert=true;
 for(const {control} of controls)control.disabled=true;
 try{await fn();}catch(e){status(e.message||'Operation unavailable');}
 finally{
  for(const {control,disabled} of controls)if(control.isConnected)control.disabled=disabled;
  main.inert=wasInert;busy=false;main.setAttribute('aria-busy','false');
 }
}
function click(id,fn){$(id).addEventListener('click',()=>task(fn));}
function clearDetail(){translationDirty=false;translationInputs=[];$('translationFields').replaceChildren();$('translationFeedback').value='';$('translationPanel').open=false;show('translationPanel',false);selected=null;dirty=false;historyBefore=null;sourceComparison=null;$('sourceDifferences').replaceChildren();show('applySource',false);$('sourcePanel').open=false;show('olderHistory',false);show('returnedFeedback',false);$('returnedFeedback').textContent='';show('reassignPanel',false);$('assignedFounder').replaceChildren();$('examMode').value='evergreen';$('examYear').value='';$('examFacts').replaceChildren();$('examHint').textContent='';show('examFields',false);show('detail',false);$('preview').replaceChildren();$('sections').replaceChildren();$('questions').replaceChildren();$('questionHint').textContent='';$('resourceSelections').replaceChildren();$('resourcePicker').replaceChildren();$('history').replaceChildren();$('feedback').value='';for(const id of ['title','summary','answer','application','limitations'])$(id).value='';$('articleTitle').textContent='';$('articleMeta').textContent='';$('approvalLabel').textContent='';$('references').replaceChildren();$('editPanel').open=false;}
function reset(){translationQueue=false;show('translationQueue',false);clearTimeout(expiryTimer);expiryTimer=null;locked=false;token=null;session=null;$('loginHeading').textContent='Sign in';show('loginNote',false);$('loginNote').textContent='';rows=[];cursor=null;clearDetail();show('workspace',false);show('login',true);show('signout',false);show('createPanel',false);$('list').replaceChildren();$('email').value='';$('password').value='';$('newFounder').replaceChildren();$('importFounder').replaceChildren();$('releaseReview').replaceChildren();$('readershipReport').replaceChildren();show('adminTools',false);$('newTitle').value='';$('newSlug').value='';}
function guard(){return (!dirty&&!translationDirty&&!$('translationFeedback').value.trim()&&!$('feedback').value.trim()&&!$('newTitle').value.trim()&&!$('newSlug').value.trim())||window.confirm('Discard unsaved edits?');}
window.addEventListener('beforeunload',e=>{if(dirty||translationDirty||$('translationFeedback').value.trim()||$('feedback').value.trim()||$('newTitle').value.trim()||$('newSlug').value.trim()){e.preventDefault();e.returnValue='';}});
function renderList(){const out=$('list');out.replaceChildren();for(const r of rows){const b=node('button',r.title||'Untitled draft');b.type='button';b.className='listItem';b.append(node('small',r.topic+' · Revision '+r.revision));b.setAttribute('aria-pressed',String(selected?.articleId===r.articleId));b.addEventListener('click',()=>task(async()=>{if(guard())await open(r.articleId);}));out.append(b);}if(!out.children.length)out.append(node('p',admin()?'No blogs in this status.':translationQueue?(cursor?'No Telugu approvals on this page. Continue to the next page.':'No Telugu translations awaiting your approval.'):'No blogs awaiting your approval.'));show('next',!!cursor);}
async function list(after=null){const v=await api(admin()?'admin-list':translationQueue?'founder-translation-list':'founder-list',{limit:20,after,...(admin()?{status:$('filter').value}:{})});rows=v.items;cursor=v.nextCursor;renderList();show('first',!!after);}
function field(label,value,area=false,max=8000){const l=node('label',label),e=node(area?'textarea':'input');e.value=value||'';e.maxLength=max;l.append(e);return {l,e};}
function updateQuestionHint(){const n=$('questions').children.length,p=selected?.questionStandard;const complete=p?.required!==null&&p?.required!==undefined; $('questionHint').textContent=complete?n+' / '+p.required+' questions · Exactly ten distinct completed questions required for approval. Incomplete drafts may be saved.':n+' questions · Use distinct, meaningful questions. Up to thirty allowed.';}
function entry(target,a='',b=''){const container=node('div');container.className='entry';const question=target==='questions',f=field(question?'Question':'Heading',a,false,500),g=field(question?'Answer':'Paragraph',b,true);const remove=node('button','Remove');remove.type='button';remove.addEventListener('click',()=>{container.remove();dirty=true;if(question)updateQuestionHint();});container.append(f.l,g.l,remove);$(target).append(container);if(question)updateQuestionHint();}
function historyItem(a){return node('li',a.date+' · '+a.role+' · '+a.action+(a.note?' · '+a.note:''));}
function pairs(target){return [...$(target).children].map(e=>[e.querySelector('input').value,e.querySelector('textarea').value]);}
function selectedFacts(){return [...$('examFacts').querySelectorAll('input:checked')].map(e=>e.value);}
function renderFacts(ids=[]){
 const year=Number($('examYear').value),out=$('examFacts');out.replaceChildren();
 show('examFields',$('examMode').value==='year-specific');
 if($('examMode').value!=='year-specific')return;
 const rows=session.examFacts.filter(f=>f.year===year||ids.includes(f.id));
 for(const f of rows){
  const l=node('label'),cb=node('input');cb.type='checkbox';cb.value=f.id;cb.checked=ids.includes(f.id);l.append(cb,document.createTextNode(f.exam+' · '+f.year+' · '+(f.usable?'Verified until '+f.recheckBy:'Not currently usable')));out.append(l,node('p',f.statement));
  const link=node('a',f.sourceTitle);link.href=f.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';out.append(link);
 }
 $('examHint').textContent=rows.length?'Only current evidence matching the selected examination year can be approved.':'No registered official evidence for this year. You can save a draft, but cannot submit it yet.';
}
function readScope(){
 if($('examMode').value==='evergreen')return {mode:'evergreen',year:null,factIds:[]};
 const year=Number($('examYear').value);
 if(!Number.isInteger(year)||year<2000||year>2100)throw Error('Enter an examination year between 2000 and 2100.');
 return {mode:'year-specific',year,factIds:selectedFacts()};
}
$('examMode').addEventListener('change',()=>renderFacts([]));
$('examYear').addEventListener('change',()=>renderFacts(selectedFacts()));
const resourceStages={explore:'Explore',learn:'Understand',practise:'Practise',assess:'Assess',revise:'Revise'};
const resourceRows=new WeakMap();
function currentResource(row){const found=session?.academyResources?.find(x=>x.id===row.id);return found&&found.url===row.url&&found.label===row.label&&found.programme===row.programme?found:null;}
function resourceLink(row){const current=currentResource(row);if(!current)return node('span',row.label+' · resource changed or unavailable; remove and reselect');const a=node('a',current.label);a.href=current.url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function resourceEntry(row){
 const div=node('div');div.className='entry';resourceRows.set(div,{id:row.id,url:row.url,label:row.label,programme:row.programme});
 const stage=node('select');stage.className='resourceStage';for(const [id,label] of Object.entries(resourceStages)){const o=node('option',label);o.value=id;stage.append(o);}stage.value=row.stage;
 const sl=node('label','Learning stage');sl.append(stage);
 const reason=field('Why this helps the reader',row.reason,true,600);reason.e.className='resourceReason';
 const remove=node('button','Remove learning resource');remove.type='button';remove.addEventListener('click',()=>{div.remove();dirty=true;refreshResourcePicker();});
 div.append(resourceLink(row),node('p',row.programme),sl,reason.l,remove);$('resourceSelections').append(div);
}
function readResources(){return [...$('resourceSelections').children].map(el=>({...resourceRows.get(el),stage:el.querySelector('.resourceStage').value,reason:el.querySelector('.resourceReason').value}));}
function refreshResourcePicker(){
 const picker=$('resourcePicker'),used=new Set(readResources().map(x=>x.id)),first=node('option','Select an Academy resource');first.value='';
 picker.replaceChildren(first);
 for(const row of session?.academyResources||[]){if(used.has(row.id))continue;const o=node('option',row.label+' — '+row.programme);o.value=row.id;picker.append(o);}
 $('addResource').disabled=used.size>=8;
}
function renderResources(rows){$('resourceSelections').replaceChildren();for(const row of rows||[])resourceEntry(row);refreshResourcePicker();}
function previewResources(out,rows){
 if(!rows?.length)return;out.append(node('h3','Academy learning resources'),node('p','Review the saved link, learning stage and explanation. Live access and academic fit are not automatically certified.'));
 for(const row of rows){const line=node('p',(resourceStages[row.stage]||'Review')+' · ');line.append(resourceLink(row));out.append(line,node('p',row.reason));}
}
function preview(p){const out=$('preview');out.replaceChildren(node('p',p.summary));if(p.evidence.answer)out.append(node('h3','Direct answer'),node('p',p.evidence.answer));for(const [h,t] of p.sections)out.append(node('h3',h),node('p',t));if(p.evidence.application)out.append(node('h3','Practical application'),node('p',p.evidence.application));if(p.evidence.limitations)out.append(node('h3','Evidence limitations'),node('p',p.evidence.limitations));for(const q of p.evidence.questions)out.append(node('h3',q.q),node('p',q.a));if(p.evidence.sourceIds.length){out.append(node('h3','Research references'));for(const id of p.evidence.sourceIds){const s=session.references.find(x=>x.id===id);const line=node('p');if(s){const a=node('a',s.title);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';line.append(a);}else line.textContent='Unresolved reference';out.append(line);}}if(p.examScope.mode==='year-specific'){out.append(node('h3','Official examination evidence'),node('p','Exam year: '+p.examScope.year));for(const id of p.examScope.factIds){const f=session.examFacts.find(x=>x.id===id);if(!f){out.append(node('p','Unresolved official evidence'));continue;}const line=node('p',f.statement+' · '+(f.usable&&f.year===p.examScope.year?'Verified until '+f.recheckBy:'Evidence requires recheck')+' · '),link=node('a',f.sourceTitle);link.href=f.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';line.append(link);out.append(line);}}previewResources(out,p.evidence.resources);if(p.review)out.append(node('p','Admin review: '+p.review.note));}
async function open(id){clearDetail();const p=await api(admin()?'admin-detail':translationQueue?'founder-translation-detail':'founder-detail',{articleId:id});selected=p;$('articleTitle').textContent=p.title;$('articleMeta').textContent=(labels[p.status]||p.status)+' · Revision '+p.revision;preview(p);show('detail',true);show('adminEditor',admin());show('founderActions',!admin()&&!translationQueue);show('delegate',!admin()&&!p.consent);$('consentStatus').textContent=p.consent?'Delegated consent recorded for revision '+p.consent.revision+' on '+p.consent.date+'.':'';if(admin()){const e=p.evidence;$('title').value=p.title;$('summary').value=p.summary;$('answer').value=e.answer;$('application').value=e.application;$('limitations').value=e.limitations;$('examMode').value=p.examScope.mode;$('examYear').value=p.examScope.year??'';renderFacts(p.examScope.factIds);renderResources(e.resources);p.sections.forEach(([h,t])=>entry('sections',h,t));e.questions.forEach(q=>entry('questions',q.q,q.a));updateQuestionHint();$('references').replaceChildren();for(const s of session.references){const l=node('label'),cb=node('input');cb.type='checkbox';cb.value=s.id;cb.checked=e.sourceIds.includes(s.id);l.append(cb,document.createTextNode(s.title));$('references').append(l);}$('approvalLabel').textContent=p.approval?(p.approval.mode==='admin-on-behalf'?'Approved on behalf of founder':'Approved directly by founder'):'';show('submit',p.status==='draft');show('proxy',p.status==='reviewed'&&!!p.consent);show('prepare',p.status==='approved');show('delete',p.status!=='deleted');show('editPanel',p.status!=='deleted');show('sourcePanel',p.status!=='deleted'&&p.questionStandard?.kind==='foundational');const recent=[...p.audit].reverse();
 $('history').replaceChildren(...recent.map(historyItem));historyBefore=recent.at(-1)?.version??null;show('olderHistory',historyBefore!==null&&historyBefore>1);
 const feedback=p.status==='changes-requested'?p.audit.findLast(a=>a.action==='founder-request-changes')?.note:null;
 $('returnedFeedback').textContent=feedback?'Founder feedback: '+feedback:'';show('returnedFeedback',!!feedback);
 const reassignable=['draft','changes-requested'].includes(p.status);
 $('assignedFounder').replaceChildren(...session.founders.map(f=>{const o=node('option',f.name);o.value=f.id;return o;}));
 $('assignedFounder').value=p.author?.id??'';show('reassignPanel',reassignable&&session.founders.some(f=>f.id!==p.author?.id));}renderTranslation(p);dirty=false;renderList();}
function renderTranslation(p){
 const t=p.translation,visible=!!t?.available;
 show('translationPanel',visible);$('translationStatus').textContent=t?'Telugu status: '+t.status+' · Translation version '+t.version:'';if(!visible)return;
 const editable=admin()&&t.status!=='submitted';
 $('translationStatus').textContent='Telugu status: '+t.status+' · Translation version '+t.version+(t.note?' · Founder feedback: '+t.note:'');
 const out=$('translationFields');out.replaceChildren();translationInputs=[];
 const add=(path,label,source,value,max)=>{
  const l=node('label',label),a=node('textarea');a.maxLength=max;a.lang='te-IN';a.value=value??'';a.readOnly=!editable;
  l.append(node('small','English: '+source),a);out.append(l);translationInputs.push({path,a});
 };
 const c=t.content;
 for(const [k,label,max,source] of [['title','Title',180,p.title],['summary','Summary',500,p.summary],['answer','Direct answer',8000,p.evidence.answer],['application','Practical application',8000,p.evidence.application],['limitations','Limitations',8000,p.evidence.limitations]])add([k],label,source,c[k],max);
 p.sections.forEach(([h,b],i)=>{add(['sections',i,0],'Section '+(i+1)+' heading',h,c.sections[i][0],8000);add(['sections',i,1],'Section '+(i+1)+' text',b,c.sections[i][1],8000);});
 p.evidence.questions.forEach((q,i)=>{add(['questions',i,'q'],'Question '+(i+1),q.q,c.questions[i].q,8000);add(['questions',i,'a'],'Answer '+(i+1),q.a,c.questions[i].a,8000);});
 (p.evidence.resources??[]).forEach((r,i)=>{add(['resources',i,'label'],'Resource label',r.label,c.resources[i].label,180);add(['resources',i,'reason'],'Resource explanation',r.reason,c.resources[i].reason,600);});
 show('saveTranslation',editable);show('submitTranslation',admin()&&t.status==='draft');show('approveTranslation',!admin()&&translationQueue&&t.status==='submitted');show('returnTranslation',!admin()&&translationQueue&&t.status==='submitted');show('translationFeedbackLabel',!admin()&&translationQueue&&t.status==='submitted');
 if(translationQueue)$('translationPanel').open=true;
}
$('translationFields').addEventListener('input',()=>{translationDirty=true;});
async function translate(action,extra={}){
 if(!selected?.translation?.available)return;
 if(dirty||(translationDirty&&action!=='save')){status('Save or discard unsaved edits first.');return;}
 const id=selected.articleId,t=selected.translation;
 await api(admin()?'admin-translation':'founder-translation',{articleId:id,expectedVersion:selected.version,expectedTranslationVersion:t.version,action,...extra});
 translationDirty=false;clearDetail();await list();if(admin()){await open(id);$('translationPanel').open=true;}
 status('Telugu translation '+({save:'saved',submit:'submitted',approve:'approved',return:'returned'}[action])+'. No live publication.');
}
click('translationQueue',async()=>{if(!guard())return;clearDetail();translationQueue=!translationQueue;$('translationQueue').textContent=translationQueue?'Switch to English approvals':'Switch to Telugu approvals';$('queueTitle').textContent=translationQueue?'Telugu approvals':'Awaiting approval';await list();});
click('saveTranslation',()=>{const c=structuredClone(selected.translation.content);for(const {path,a} of translationInputs){let dest=c;for(const k of path.slice(0,-1))dest=dest[k];dest[path.at(-1)]=a.value;}return translate('save',{content:c});});
click('submitTranslation',()=>{if(window.confirm('I reviewed this Telugu translation for meaning and completeness. Submit for founder approval?'))return translate('submit',{confirmMeaning:true});});
click('approveTranslation',()=>{if(window.confirm('I confirm Telugu meaning and attribution for this exact translated revision.'))return translate('approve',{confirmMeaning:true,confirmAttribution:true});});
click('returnTranslation',()=>{const note=$('translationFeedback').value.trim();if(!note){status('Enter translation feedback.');return;}return translate('return',{note});});
async function mutate(action,extra={},allowDirty=false){$('releaseReview').replaceChildren();$('readershipReport').replaceChildren();if(!selected)return;if(translationDirty&&action!=='delete'){status('Save or discard your Telugu edits before continuing.');return;}if((dirty||translationDirty)&&!allowDirty){status('Save or discard your edits before continuing.');return;}const id=selected.articleId,version=selected.version;await api('admin-command',{articleId:id,expectedVersion:version,action,...extra});dirty=false;clearDetail();if(action==='delete'){await list();status('Blog deleted from active list.');return;}const target={edit:'draft','save-draft':'draft','adopt-source-corrections':'draft','assign-author':'draft',submit:'reviewed','approve-on-behalf':'approved','prepare-release':'release-ready'}[action];$('filter').value=target;await list();await open(id);status(action==='prepare-release'?'Release candidate ready. No live publication.':'Changes saved.');}
async function decide(decision,extra){if(!selected)return;await api('founder-decide',{articleId:selected.articleId,expectedVersion:selected.version,decision,...extra});clearDetail();await list();status(decision==='approve'?'Blog approved.':decision==='delegate'?'Delegated consent recorded.':'Blog returned to admin.');}
click('signin',async()=>{
 const recovering=locked,prior=session;
 try{
  const r=await api('login',{email:$('email').value.trim().toLowerCase(),password:$('password').value});
  $('password').value='';
  if(!r.session||typeof r.session.sessionKey!=='string'||!Number.isFinite(r.session.expiresAt))throw Error('Invalid session');
  if(recovering&&r.session.sessionKey!==prior.sessionKey){status('Use the same authorised account to resume. Sign out to discard this workspace.');return;}
  token=r.token;session=r.session;locked=false;
  if(recovering){
   let message='Session restored. Review and save your changes when ready.';
   if(selected){
    try{
     const latest=await api(admin()?'admin-detail':translationQueue?'founder-translation-detail':'founder-detail',{articleId:selected.articleId});
     if(latest.status==='deleted'){clearDetail();message='The selected blog is no longer available.';}
     else if(latest.version!==selected.version||latest.translation?.version!==selected.translation?.version){if(dirty||translationDirty||$('translationFeedback').value.trim()||$('feedback').value.trim()||latest.translation?.version!==selected.translation?.version){message='The saved revision changed. Your edits remain in this tab, but cannot overwrite the newer revision. Copy any needed text before refreshing.';}else{await open(latest.articleId);}}
    }catch(e){if(e.status!==403)throw e;clearDetail();message='Access to the selected blog is no longer available.';}
   }
   await list();
   if(locked)return;
   show('login',false);show('workspace',true);show('loginNote',false);$('loginHeading').textContent='Sign in';scheduleExpiry();status(message);return;
  }
  show('login',false);show('workspace',true);show('signout',true);$('roleLabel').textContent=admin()?'Platform Admin':'Founder';$('workspaceTitle').textContent=admin()?'Blog Management':'Blog Approval Queue';$('queueTitle').textContent=admin()?'Blogs':'Awaiting approval';show('newBlog',admin());show('translationQueue',!admin());$('translationQueue').textContent='Switch to Telugu approvals';show('adminTools',admin());show('filterLabel',admin());
  if(admin()){$('filter').value='draft';$('newFounder').replaceChildren(...session.founders.map(f=>{const o=node('option',f.name);o.value=f.id;return o;}));$('importFounder').replaceChildren(...[...$('newFounder').options].map(o=>o.cloneNode(true)));}
  await list();scheduleExpiry();status('Signed in.');
 }catch(e){
  $('password').value='';
  if(recovering){clearTimeout(expiryTimer);token=null;session=prior;locked=true;show('workspace',false);show('login',true);show('loginNote',true);}else reset();
  throw e;
 }
});
click('signout',()=>{if(guard()){reset();status('Signed out.');}});
click('refresh',async()=>{if(!guard())return;clearDetail();await list();status('Refreshed.');});
click('next',async()=>{if(guard()){clearDetail();await list(cursor);}});click('first',async()=>{if(guard()){clearDetail();await list();}});
$('filter').addEventListener('change',()=>task(async()=>{if(guard()){clearDetail();await list();}else $('filter').value=selected?.status||'draft';}));
click('newBlog',()=>{if(!guard())return;clearDetail();show('createPanel',true);$('newTitle').focus();});click('cancelCreate',()=>show('createPanel',false));
click('create',async()=>{const title=$('newTitle').value.trim(),slug=$('newSlug').value.trim()||title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,100);const r=await api('admin-create',{title,slug,topic:$('newTopic').value,founderId:$('newFounder').value});$('newTitle').value='';$('newSlug').value='';show('createPanel',false);$('filter').value='draft';await list();await open(r.articleId);$('editPanel').open=true;status('Draft created.');});
$('editPanel').addEventListener('input',()=>{dirty=true;});click('addSection',()=>{if($('sections').children.length<30){entry('sections');dirty=true;}});click('addQuestion',()=>{if($('questions').children.length<30){entry('questions');dirty=true;}});
click('addResource',()=>{const row=session?.academyResources?.find(x=>x.id===$('resourcePicker').value);if(!row||readResources().length>=8||readResources().some(x=>x.id===row.id))return;resourceEntry({...row,stage:'explore',reason:''});dirty=true;refreshResourcePicker();});
click('save',()=>mutate('save-draft',{patch:{title:$('title').value,summary:$('summary').value,sections:pairs('sections')},evidence:{answer:$('answer').value,application:$('application').value,limitations:$('limitations').value,sourceIds:[...$('references').querySelectorAll('input:checked')].map(e=>e.value),questions:pairs('questions').map(([q,a])=>({q,a})),resources:readResources()},examScope:readScope()},true));
const comparisonText=v=>typeof v==='string'?v:JSON.stringify(v,null,2);
click('compareSource',async()=>{
 if(!selected||!admin())return;
 if(dirty){status('Save or discard your edits before comparing the saved revision.');return;}
 sourceComparison=null;$('sourceDifferences').replaceChildren();show('applySource',false);
 const c=await api('admin-source-comparison',{articleId:selected.articleId,expectedVersion:selected.version});
 if(!c.available){$('sourceDifferences').append(node('p','No matching foundational source is available.'));return;}
 sourceComparison=c;
 $('sourceDifferences').append(node('p',c.changes.length+' differences · Saved revision '+c.revision+' · Source '+c.sourceDigest.slice(0,12)));
 if(!c.changes.length)return;
 for(const item of c.changes){
  const detail=node('details'),summary=node('summary',item.label);detail.append(summary);
  const label=node('label'),check=node('input');check.type='checkbox';check.value=item.id;label.append(check,document.createTextNode(' Replace this item with the current source'));
  const saved=node('pre',comparisonText(item.saved)),source=node('pre',comparisonText(item.source));saved.className=source.className='sourceText';
  detail.append(label,node('h4','Saved content'),saved,node('h4','Current foundational source'),source);$('sourceDifferences').append(detail);
 }
 show('applySource',true);
});
click('applySource',async()=>{
 if(!selected||!sourceComparison||dirty){status('Save or discard edits and compare again.');return;}
 const changeIds=[...$('sourceDifferences').querySelectorAll('input:checked')].map(x=>x.value);
 if(!changeIds.length){status('Select at least one difference.');return;}
 if(!window.confirm('Replace only the '+changeIds.length+' selected items? This creates a new draft and clears previous approval.'))return;
 await mutate('adopt-source-corrections',{comparisonDigest:sourceComparison.comparisonDigest,changeIds,confirmReplacement:true});
});
click('olderHistory',async()=>{if(!selected||historyBefore===null)return;const r=await api('admin-history',{articleId:selected.articleId,limit:20,before:historyBefore});$('history').append(...r.items.map(historyItem));historyBefore=r.nextBefore;show('olderHistory',historyBefore!==null);});
click('reassign',()=>{if(dirty){status('Save or discard edits before changing the founder.');return;}const founderId=$('assignedFounder').value;if(!founderId||founderId===selected?.author?.id){status('Select a different approved founder.');return;}if(window.confirm('Change the assigned founder? The blog will remain a draft and require fresh approval.'))return mutate('assign-author',{founderId});});
click('submit',()=>{if(!dirty&&window.confirm('I reviewed this blog and its evidence. Submit for approval?'))return mutate('submit',{confirmEvidence:true});if(dirty)status('Save edits before submitting.');});
click('proxy',()=>{if(!dirty&&window.confirm('Use the founder’s recorded authorization for this exact saved revision?'))return mutate('approve-on-behalf',{confirmFounderConsent:true,confirmEvidence:true,note:'Used authenticated founder delegation for this revision'});if(dirty)status('Save edits before approving.');});
click('prepare',()=>mutate('prepare-release'));click('delete',()=>{if(guard()&&window.confirm('Delete this blog from the active list?'))return mutate('delete',{confirmDelete:true},true);});
click('delegate',()=>{if(window.confirm('Authorize the reviewing administrator to approve this exact revision on your behalf?'))return decide('delegate',{confirmAttribution:true});});
click('approve',()=>{if(window.confirm('Approve this exact saved revision and its attribution to you?'))return decide('approve',{confirmAttribution:true});});click('returnBlog',()=>{const note=$('feedback').value.trim();if(!note){status('Enter feedback before returning the blog.');return;}return decide('return',{note});});

click('importDrafts',async()=>{if(!guard()||!window.confirm('Load the existing academic drafts for admin review? No blogs will be submitted or published.'))return;const founderId=$('importFounder').value;if(!founderId){status('Select an approved founder profile.');return;}const r=await api('admin-import',{founderId,confirmImport:true});clearDetail();$('releaseReview').replaceChildren();$('readershipReport').replaceChildren();$('filter').value='draft';await list();status('Drafts imported: '+r.imported+' · Existing URLs skipped: '+r.skipped+'.');});
click('reviewPublication',async()=>{if(!guard())return;$('releaseReview').replaceChildren();$('readershipReport').replaceChildren();const r=await api('publication-review',{});$('releaseReview').append(node('h3','Publication review — not live'),node('p',r.articleCount+' approved articles · '+r.routeCount+' candidate routes'));if(r.capacity?.basis==='ESTIMATED_UTF8_JSON_PLUS_DOCUMENT_OVERHEAD')$('releaseReview').append(node('p','Review capacity: '+r.capacity.readDocuments+' document reads · '+(r.capacity.readBytes/(1024*1024)).toFixed(2)+' MiB estimated data · '+r.capacity.distinctValidatedAuthors+' founder profiles validated.'));if(Number.isSafeInteger(r.translationCount))$('releaseReview').append(node('p',r.translationCount+' approved Telugu translation'+(r.translationCount===1?'':'s')+' · Held candidates only.'));if(r.academicAcceptance?.status==='INDEPENDENT_FACULTY_REVIEW_REQUIRED')$('releaseReview').append(node('p','Independent faculty review required · '+r.academicAcceptance.reviews.length+' article review packets · Real reviewer qualifications not verified.'));if(r.evidenceRenewal?.facts){$('releaseReview').append(node('h3','Official evidence renewal'));for(const fact of r.evidenceRenewal.facts)$('releaseReview').append(node('p',fact.exam+' '+fact.year+' · '+fact.status+' · Recheck by '+fact.recheckBy));for(const authority of r.evidenceRenewal.pendingAuthorities??[])$('releaseReview').append(node('p',authority.name+' · Direct check required'));}const acceptance=r.resourceAcceptance;if(acceptance?.status==='ACADEMY_CANDIDATE_EVIDENCE_PENDING')$('releaseReview').append(node('p',acceptance.selectedLinks+' selected Academy links · Candidate and live resource verification pending.'));else if(acceptance?.status==='NO_SELECTED_RESOURCES')$('releaseReview').append(node('p','No selected Academy learning resources.'));else $('releaseReview').append(node('p','Resource acceptance unavailable; publication remains held.'));for(const a of r.articles)$('releaseReview').append(node('p',a.title+' · Revision '+a.revision+' · '+(a.approvalMode==='admin-on-behalf'?'Approved on behalf':'Founder approved')+' · '+a.canonical));status('Publication review generated. No live publication.');});

click('readershipReview',async()=>{if(!guard())return;const out=$('readershipReport');out.replaceChildren();const r=await api('readership-rehearsal',{});if(r.classification!=='SYNTHETIC_REHEARSAL_ONLY')throw Error('Unexpected report source');out.append(node('h3','Readership report — fictional demonstration'),node('p','Example period: '+r.from+' to '+r.to+' · Not actual Google Analytics or Search Console data.'));if(!r.rows.length)out.append(node('p','No ready-to-publish blogs in the candidate.'));const fmt=n=>n===null||n===undefined?'Unavailable':n.toLocaleString('en-IN');for(const row of r.rows){const a=r.articles.find(x=>x.path===row.path);const section=node('article');section.className='entry';section.append(node('h3',a?.title||row.path),node('p','Article view events: '+fmt(row.events?.articleViewEvents)),node('p','30-second engagement events: '+fmt(row.events?.active30Events)+' · 75% depth events: '+fmt(row.events?.depth75Events)),node('p','Research reference clicks: '+fmt(row.events?.referenceOpenEvents)+' · Admission guidance clicks: '+fmt(row.events?.guidanceClickEvents)),node('p','Search appearances: '+fmt(row.search?.impressions)+' · Search clicks: '+fmt(row.search?.clicks)));out.append(section);}for(const note of r.notes)out.append(node('p',note));status('Fictional readership report displayed. No live data.');});
