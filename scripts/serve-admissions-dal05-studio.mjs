// Local loopback-only publishing studio with synthetic roles. No production services or persistence.
import {createServer} from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {drafts,esc,previewCss} from './admissions-dal01-preview.mjs';
import {sources,evidenceByArticle} from './admissions-dal02-evidence.mjs';
import {createEditorialRecord,transition,releaseCandidate} from './admissions-dal05-workflow.mjs';
const port=4182,host='127.0.0.1',origin='http://'+host+':'+port;
const token=randomBytes(32).toString('hex');
const actors={editor:{id:'demo-editor',role:'editor'},reviewer:{id:'demo-reviewer',role:'reviewer'},owner:{id:'demo-owner',role:'owner'},publisher:{id:'demo-publisher',role:'publisher'},founder:{id:'demo-author',role:'founder'}};
const demoAuthor={id:'demo-author',name:'Synthetic author — rehearsal only',designation:'Demo designation',bio:'Synthetic author profile for workflow testing only.',slug:'demo-author',approved:true};
const records=new Map(drafts.map(d=>[d.slug,createEditorialRecord(d,evidenceByArticle[d.slug])]));
const today=()=>new Date().toISOString().slice(0,10);
const form=(id,r,action,fields,label)=>'<form method="post" action="/"><input type="hidden" name="csrf" value="'+token+'"><input type="hidden" name="id" value="'+esc(id)+'"><input type="hidden" name="version" value="'+r.version+'"><input type="hidden" name="action" value="'+action+'">'+fields+'<button type="submit">'+esc(label)+'</button></form>';
const note='<label>Review or decision note<textarea name="note" required maxlength="1000"></textarea></label>';
const confirm=(label)=>'<label><input type="checkbox" name="confirm" value="yes" required> '+esc(label)+'</label>';
function page(id,error='',view='team'){
 if(view==='founder')return founderPage(id,error);
 const r=records.get(id)||records.values().next().value;id=r.article.slug;
 const a=r.article,e=r.evidence;
 let controls='';
 if(['draft','changes-requested'].includes(r.status)){
  controls+=form(id,r,'edit','<label>Title<input name="title" required maxlength="180" value="'+esc(a.title)+'"></label><label>Summary<textarea name="summary" required maxlength="500">'+esc(a.summary)+'</textarea></label><label>Sections (JSON array of heading and paragraph pairs)<textarea name="sections" rows="8" required>'+esc(JSON.stringify(a.sections,null,2))+'</textarea></label><fieldset><legend>Research references</legend>'+Object.entries(sources).map(([k,s])=>'<label><input type="checkbox" name="source" value="'+esc(k)+'" '+(e.sourceIds.includes(k)?'checked':'')+'> '+esc(s.title)+'</label>').join('')+'</fieldset>','Save revision · editor');
  controls+=form(id,r,'assign-author','','Assign synthetic author · owner');
  if(r.status==='draft')controls+=form(id,r,'submit','','Submit for academic review · editor');
 }
 if(r.status==='in-review')controls+=form(id,r,'review',note+confirm('I reviewed the evidence and the current revision'),'Complete academic review · reviewer')+form(id,r,'request-changes',note,'Request changes · reviewer');
 if(r.status==='reviewed')controls+='<p>Awaiting founder decision.</p><p><a href="/?view=founder&amp;id='+esc(id)+'">Open founder approval queue</a></p>';
 if(r.status==='approved')controls+=form(id,r,'prepare-release','','Prepare local candidate · publisher');
 if(['in-review','reviewed','approved','release-ready'].includes(r.status))controls+=form(id,r,'reopen',note,'Reopen and invalidate approvals · owner');
 let candidate='';
 if(r.status==='release-ready'){try{candidate='<h2>Local metadata candidate</h2><pre>'+esc(JSON.stringify(releaseCandidate(r,today()).metadata,null,2))+'</pre>';}catch(err){candidate='<p>'+esc(err.message)+'</p>';}}
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>Academic Publishing Studio · local rehearsal</title><link rel="stylesheet" href="/studio.css"></head><body><header><div class="dal-shell"><strong>Sri Raama · Academic Publishing Studio</strong></div></header><main class="dal-shell"><p class="dal-notice">LOCAL REHEARSAL ONLY · synthetic actors and author · in-memory state · no authentication, Firebase or live publishing</p><h1>Editorial workspace</h1><p><a href="/?view=founder">Founder approval queue (synthetic preview)</a></p><nav aria-label="Draft selection" class="dal-topic-nav">'+[...records.values()].map(x=>'<a href="/?id='+esc(x.article.slug)+'">'+esc(x.article.title)+'</a>').join('')+'</nav>'+(error?'<p role="alert">'+esc(error)+'</p>':'')+'<section><h2>'+esc(a.title)+'</h2><p>State: '+esc(r.status)+' · revision '+r.revision+' · version '+r.version+'</p><p>Author: '+esc(r.author?.name||'Unassigned')+'</p><div class="dal-grid"><article class="dal-card"><h3>Editorial preview</h3><p>'+esc(a.summary)+'</p>'+a.sections.map(([h,p])=>'<h4>'+esc(h)+'</h4><p>'+esc(p)+'</p>').join('')+'</article><article class="dal-card"><h3>Workflow controls</h3>'+controls+'</article></div></section><section><h2>Audit trail</h2>'+ (r.audit.length?'<ol>'+r.audit.map(x=>'<li>'+esc(x.date+' · '+x.role+' · '+x.action+' → '+x.to+(x.note?' · '+x.note:''))+'</li>').join('')+'</ol>':'<p>No decisions recorded.</p>')+candidate+'</section></main></body></html>';
}

function founderPage(id,error=''){
 const assigned=[...records.values()].filter(r=>r.author?.id===actors.founder.id);
 const pending=assigned.filter(r=>r.status==='reviewed'),approved=assigned.filter(r=>['approved','release-ready'].includes(r.status)),returned=assigned.filter(r=>r.status==='changes-requested'&&r.audit.at(-1)?.action==='founder-request-changes');
 const selected=pending.find(r=>r.article.slug===id)||pending[0];
 const list=(items)=>items.length?'<ul>'+items.map(r=>'<li><a href="/?view=founder&amp;id='+esc(r.article.slug)+'">'+esc(r.article.title)+'</a> · revision '+r.revision+'</li>').join('')+'</ul>':'<p>No articles.</p>';
 let detail='';
 if(selected){
  const a=selected.article,e=selected.evidence;
  detail='<section class="dal-card"><h2>'+esc(a.title)+'</h2><p>Revision '+selected.revision+' · Academic review complete</p><p>'+esc(a.summary)+'</p><h3>Direct answer</h3><p>'+esc(e.answer)+'</p>'+a.sections.map(([h,t])=>'<h3>'+esc(h)+'</h3><p>'+esc(t)+'</p>').join('')+'<h3>Research references</h3><ul>'+e.sourceIds.map(id=>'<li>'+esc(sources[id].title)+'</li>').join('')+'</ul><h3>Evidence limitations</h3><p>'+esc(e.limitations)+'</p><h3>Academic reviewer feedback</h3><p>'+esc(selected.review.note)+'</p>'+form(a.slug,selected,'approve',confirm('I approve this exact revision and its attribution to me'),'Approve article · founder')+form(a.slug,selected,'founder-request-changes',note,'Return to team · founder')+'</section>';
 }
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>Founder approval queue · local rehearsal</title><link rel="stylesheet" href="/studio.css"></head><body><header><div class="dal-shell"><strong>Sri Raama · Founder workspace</strong></div></header><main class="dal-shell"><p class="dal-notice">LOCAL REHEARSAL ONLY · synthetic founder · no authentication or live publication</p><h1>Blog approval queue</h1><p><a href="/">Return to editorial team rehearsal</a></p>'+(error?'<p role="alert">'+esc(error)+'</p>':'')+'<div class="dal-grid"><section class="dal-card"><h2>Awaiting my approval ('+pending.length+')</h2>'+list(pending)+'</section><section class="dal-card"><h2>Approved ('+approved.length+')</h2>'+list(approved)+'</section><section class="dal-card"><h2>Returned to team ('+returned.length+')</h2>'+list(returned)+'</section></div>'+detail+'<p>Founder approval records consent to this revision. A separate publisher prepares release; this workspace cannot publish a live article.</p></main></body></html>';
}

const studioCss=previewCss+'\nform{margin:1rem 0;padding:1rem;border:1px solid #ded9cf;border-radius:6px}label{display:block;margin:.5rem 0}textarea,input:not([type=checkbox]){display:block;width:100%;font:inherit;padding:.45rem;border:1px solid #8794a0}button{font:inherit;background:#142b46;color:white;border:0;padding:.6rem 1rem;border-radius:4px;cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere}fieldset{border:1px solid #ded9cf}';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const reply=(res,status,type,body)=>{res.writeHead(status,{...headers,'Content-Type':type});res.end(body);};
const actions={edit:'editor','assign-author':'owner',submit:'editor',review:'reviewer','request-changes':'reviewer',approve:'founder','founder-request-changes':'founder','prepare-release':'publisher',reopen:'owner'};
const server=createServer(async(req,res)=>{
 if(req.headers.host!==host+':'+port)return reply(res,403,'text/plain','Invalid host');
 let url;try{url=new URL(req.url,origin);}catch{return reply(res,400,'text/plain','Invalid request URL');}
 if(url.origin!==origin)return reply(res,403,'text/plain','Invalid request URL');
 if(req.method==='GET'&&url.pathname==='/studio.css')return reply(res,200,'text/css; charset=utf-8',studioCss);
 if(req.method==='GET'&&url.pathname==='/')return reply(res,200,'text/html; charset=utf-8',page(url.searchParams.get('id'),'',url.searchParams.get('view')));
 if(req.method!=='POST'||url.pathname!=='/')return reply(res,404,'text/plain','Not found');
 if(req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'))return reply(res,403,'text/plain','Invalid request origin or content type');
 let id='',view='team';
 try{
  const chunks=[];let length=0;
  for await(const chunk of req){length+=chunk.length;if(length>65536){reply(res,413,'text/plain','Request too large');return;}chunks.push(chunk);}
  const f=new URLSearchParams(Buffer.concat(chunks).toString('utf8')),csrf=f.get('csrf')||'';
  if(!/^[0-9a-f]{64}$/.test(csrf)||!timingSafeEqual(Buffer.from(csrf),Buffer.from(token)))return reply(res,403,'text/plain','Invalid token');
  id=f.get('id');const r=records.get(id),action=f.get('action');view=['approve','founder-request-changes'].includes(action)?'founder':'team';
  if(!r||!Object.hasOwn(actions,action))throw Error('Unknown record or action');
  const command={action,note:f.get('note')||'',confirmEvidence:f.get('confirm')==='yes',confirmAttribution:f.get('confirm')==='yes'};
  if(action==='edit'){command.patch={title:f.get('title'),summary:f.get('summary'),sections:JSON.parse(f.get('sections'))};command.evidence={...r.evidence,sourceIds:f.getAll('source')};}
  if(action==='assign-author')command.author={...demoAuthor,approvedAt:today()};
  records.set(id,transition(r,command,actors[actions[action]],{expectedVersion:Number(f.get('version')),asOf:today()}));
  res.writeHead(303,{...headers,Location:'/?'+(view==='founder'?'view=founder&':'')+'id='+encodeURIComponent(id)});res.end();
 }catch(err){reply(res,400,'text/html; charset=utf-8',page(id,err.message,view));}
});
server.listen(port,host,()=>console.log('DAL05 local rehearsal only: '+origin));
