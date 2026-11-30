// Owner-approved demonstration UI; public release requires an explicit hosting-candidate mode.
import assert from 'node:assert/strict';
import {cpSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {pages,pathways} from './admissions-public-content.mjs';

const root=new URL('../',import.meta.url);
const base='/sri-rama/';
export const demoPages=Object.freeze([...pages.filter(p=>p.path!=='/'),{path:base+'fees/',kind:'fees'}]);
const campuses=pages.filter(p=>p.campus).map(p=>p.campus);
const labels={jee:'JEE Main & Advanced',neet:'NEET UG','tg-eapcet':'EAPCET (TG & AP)',mpc:'MPC',bipc:'BiPC',mec:'MEC',cec:'CEC'};
const programmeOrder=Object.keys(labels);
assert.deepEqual([...pathways.map(p=>p.slug)].sort(),[...programmeOrder].sort(),'Programme catalogue mismatch');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const programmeButtons=page=>[...programmeOrder.map(slug=>[slug,labels[slug]]),['undecided','Help Me Choose']].map(([slug,label])=>'<label class="sr-demo-choice"><input type="radio" name="demo-programme" value="'+esc(slug)+'"'+((page.programme?.slug??'jee')===slug?' checked':'')+' required><span>'+esc(label)+'</span></label>').join('');
const campusOptions=page=>'<option value="">Help me choose</option>'+campuses.map(c=>'<option value="'+esc(c.slug)+'"'+(page.campus?.slug===c.slug?' selected':'')+'>'+esc(c.name)+'</option>').join('');
const icon='<svg viewBox="0 0 32 32" width="29" height="29" aria-hidden="true" fill="currentColor"><path d="M16 3a12.5 12.5 0 0 0-10.8 18.8L3 29l7.5-2A12.5 12.5 0 1 0 16 3Zm0 2.2a10.3 10.3 0 1 1-5.1 19.3l-.4-.2-4.2 1.1 1.2-4.1-.3-.5A10.3 10.3 0 0 1 16 5.2Z"/><path d="M12 10c-.3-.8-.6-.9-1-.9h-.9c-.4 0-1 .4-1.3 1-.4.6-.8 1.7-.4 3.3.4 1.7 2.2 4 4.1 5.4 1.8 1.4 4.8 3 6.7 2.8 1.5-.2 2.5-1 2.8-2 .2-.7.2-1.2 0-1.4l-3.1-1.5c-.4-.2-.7-.1-.9.3l-1 1.1c-.2.3-.5.3-.9.1-1.8-.8-3.5-2.2-4.4-3.9-.2-.3-.2-.6 0-.8l.8-.9c.3-.3.3-.6.1-1Z"/></svg>';
const cta=(label='Enquire Now')=>'<button type="button" class="sr-demo-cta" data-sr-demo-open="enquiry">'+esc(label)+'</button>';
function modal(page){
 const title=page.kind==='fees'?'Request Fee Details':'Admission Inquiry';
 return '<dialog id="sr-smart-admission-demo" aria-labelledby="sr-demo-heading" aria-describedby="sr-demo-notice"><div class="sr-demo-inner"><button type="button" class="sr-demo-close" data-sr-demo-close aria-label="Close admission inquiry">×</button><p class="sr-demo-kicker">SRI RAAMA · DEMO</p><h2 id="sr-demo-heading">'+title+'</h2><p id="sr-demo-notice">Explore the inquiry experience using sample details only. Nothing is saved or sent.</p><p id="sr-demo-wa-note" hidden>WhatsApp is shown for demonstration only. No conversation will be opened.</p><form method="dialog" id="sr-demo-form"><div class="sr-demo-name-row"><label class="sr-demo-field">Parent name<input id="sr-demo-parent" autocomplete="name" maxlength="80" placeholder="Parent name" required></label><label class="sr-demo-field">Student name <small>(optional)</small><input id="sr-demo-student" autocomplete="off" maxlength="80" placeholder="Student name"></label></div><label class="sr-demo-field">Parent mobile number<span class="sr-demo-phone"><span>+91</span><input id="sr-demo-mobile" autocomplete="tel-national" inputmode="tel" type="tel" maxlength="20" placeholder="Enter mobile number" required></span></label><fieldset class="sr-demo-programmes"><legend>Interested programme</legend><div class="sr-demo-options">'+programmeButtons(page)+'</div></fieldset><label class="sr-demo-field">Preferred campus <small>(optional)</small><select id="sr-demo-campus">'+campusOptions(page)+'</select></label><button type="submit" class="sr-demo-submit">Submit Admission Inquiry</button></form><div id="sr-demo-success" role="status" tabindex="-1" hidden><span class="sr-demo-check" aria-hidden="true">✓</span><h3>Thank you!</h3><p>Demo inquiry completed successfully. No information was saved or sent to the admissions team.</p><button type="button" class="sr-demo-submit" data-sr-demo-close>Done</button></div></div></dialog>';
}
export function enrichSmartDemo(html,page,{mode='preview'}={}){
 assert.ok(demoPages.some(p=>p.path===page.path),'Unknown demo route');
 assert.ok(['preview','hosting-demo'].includes(mode),'Unknown smart demo mode');
 assert.match(html,mode==='preview'?/<meta name="robots" content="noindex,nofollow">/:/<meta name="robots" content="(?:noindex,nofollow|index,follow)">/,'Unexpected robots policy');
 assert.ok(!html.includes('sr-smart-admission-demo'),'Already enriched');
 assert.equal(html.split('</head>').length,2);
 assert.equal(html.split('</body>').length,2);
 assert.equal(html.split('<div class="sr-enquiry-actions">').length,2,'Missing or duplicated contact band');
 let result=html.replace('</head>','<meta name="sr-admissions-demo" content="synthetic-only"><link rel="stylesheet" href="/assets/sr-admissions-smart-demo.css"></head>');
 result=result.replace('<div class="sr-enquiry-actions">','<div class="sr-enquiry-actions">'+cta(page.kind==='fees'?'Request Fee Details':'Enquire About Admissions'));
 // Keep existing editorial links and native destinations; JS enhances applicable admission CTAs.
 result=result.replace(/<div class="hero-actions">([\s\S]*?)<\/div>/, (all,inside)=>inside.includes(base+'apply/')||inside.includes('#admissions-enquiry')?all:'<div class="hero-actions">'+cta()+inside+'</div>');
 return result.replace('</body>',modal(page)+'<button type="button" class="sr-demo-whatsapp" aria-label="WhatsApp — demo only" title="WhatsApp (demo)" data-sr-demo-open="whatsapp">'+icon+'</button><script defer src="/assets/sr-admissions-smart-demo.js" integrity="'+demoScriptIntegrity+'"></script></body>');
}
const css=[
 '#sr-smart-admission-demo{box-sizing:border-box;border:0;border-radius:22px;width:min(540px,calc(100% - 24px));max-height:calc(100dvh - 24px);padding:0;overflow:auto;background:#fff;color:#182234;box-shadow:0 24px 100px #10182e55;font:inherit}',
 '#sr-smart-admission-demo::backdrop{background:#10182e99;backdrop-filter:blur(3px)}',
 '#sr-smart-admission-demo [hidden]{display:none!important}.sr-demo-inner{position:relative;padding:clamp(18px,4vw,30px)}.sr-demo-close{position:absolute;right:14px;top:12px;background:#f2f3f6;color:#182234;border:0;border-radius:50%;width:36px;height:36px;font-size:24px;line-height:1;cursor:pointer}',
 '.sr-demo-kicker{font-size:11px;letter-spacing:.12em;font-weight:800;color:#a51e32;margin:0 38px 6px 0}#sr-demo-heading{font-size:clamp(23px,4vw,30px);line-height:1.2;margin:0 38px 8px 0}#sr-demo-notice,#sr-demo-wa-note{font-size:13px;line-height:1.45;color:#465366;margin:0 0 15px}',
 '#sr-demo-form{display:grid;gap:12px}.sr-demo-name-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:end}.sr-demo-field{display:block;min-width:0;font-size:13px;font-weight:700;color:#182234}.sr-demo-field small{font-weight:400;color:#526070}.sr-demo-field input,.sr-demo-field select{display:block;box-sizing:border-box;width:100%;min-height:44px;margin-top:5px;border:1px solid #b9c1cd;border-radius:9px;padding:9px 11px;background:white;color:#182234;font:inherit;font-size:16px;font-weight:400}',
 '.sr-demo-phone{display:flex;align-items:center;border:1px solid #b9c1cd;border-radius:9px;margin-top:5px;padding-left:11px;overflow:hidden;gap:9px}.sr-demo-phone>span{color:#465366;font-size:14px}.sr-demo-phone input{border:0;border-left:1px solid #d7dbe2;border-radius:0;margin:0;min-width:0}',
 '.sr-demo-programmes{min-width:0;border:0;padding:0;margin:0}.sr-demo-programmes legend{font-size:13px;font-weight:700;margin-bottom:7px}.sr-demo-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.sr-demo-choice{position:relative;cursor:pointer;min-width:0}.sr-demo-choice input{position:absolute;opacity:0;width:1px;height:1px}.sr-demo-choice span{display:flex;align-items:center;justify-content:center;box-sizing:border-box;text-align:center;min-height:43px;border:1px solid #b9c1cd;border-radius:9px;padding:6px 8px;font-size:12px;font-weight:650;line-height:1.25}.sr-demo-choice input:checked+span{background:#fff0f1;border:2px solid #a51e32;color:#8b1528;padding:5px 7px}.sr-demo-choice input:focus-visible+span{outline:3px solid #254d96;outline-offset:2px}',
 '.sr-demo-submit,.sr-demo-cta{min-height:44px;border:0;border-radius:10px;background:#a51e32;color:white;padding:11px 16px;font:inherit;font-weight:750;cursor:pointer;text-align:center}.sr-demo-submit{width:100%}.sr-demo-submit:hover,.sr-demo-cta:hover{background:#81162a}.sr-demo-submit:focus-visible,.sr-demo-cta:focus-visible,.sr-demo-whatsapp:focus-visible,.sr-demo-close:focus-visible,.sr-demo-field input:focus-visible,.sr-demo-field select:focus-visible{outline:3px solid #254d96;outline-offset:2px}',
 '.sr-demo-whatsapp{position:fixed;z-index:70;right:20px;bottom:calc(20px + env(safe-area-inset-bottom,0px));width:56px;height:56px;border-radius:50%;border:1px solid #08733f;background:#128c4e;color:#fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 5px 20px #0003}',
 '#sr-demo-success{text-align:center;padding:12px 0}#sr-demo-success h3{margin:8px 0;font-size:24px}#sr-demo-success p{line-height:1.5}.sr-demo-check{display:inline-grid;place-items:center;border-radius:50%;width:52px;height:52px;background:#e4f7eb;color:#106b40;font-size:28px;font-weight:700}',
 '@media(max-width:700px){.sr-demo-whatsapp{right:14px;bottom:calc(82px + env(safe-area-inset-bottom,0px));width:50px;height:50px}.sr-demo-options{gap:6px}.sr-demo-inner{padding:18px}}'
].join('\n');
export const demoClientScript=[
 "'use strict';",
 "(()=>{const dialog=document.getElementById('sr-smart-admission-demo');if(!dialog||typeof dialog.showModal!=='function')return;",
 "const form=document.getElementById('sr-demo-form'),parent=document.getElementById('sr-demo-parent'),mobile=document.getElementById('sr-demo-mobile'),student=document.getElementById('sr-demo-student'),success=document.getElementById('sr-demo-success'),wa=document.getElementById('sr-demo-wa-note');",
 "let opener=null;const open=(target,whatsapp=false)=>{if(dialog.open)return;opener=target;form.hidden=false;success.hidden=true;wa.hidden=!whatsapp;dialog.showModal();parent.focus();};",
 "document.addEventListener('click',event=>{if(!(event.target instanceof Element))return;const close=event.target.closest('[data-sr-demo-close]');if(close){dialog.close();return;}const trigger=event.target.closest('[data-sr-demo-open]');if(trigger){event.preventDefault();open(trigger,trigger.dataset.srDemoOpen==='whatsapp');return;}const anchor=event.target.closest('a[href]');if(!anchor||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;const url=new URL(anchor.href,location.href);if(url.origin===location.origin&&((/^\\/sri-raa?ma\\/apply\\/$/.test(url.pathname)&&!url.search)||((url.pathname===location.pathname)&&url.hash==='#admissions-enquiry'))){event.preventDefault();open(anchor);}});",
 "dialog.addEventListener('close',()=>{form.reset();parent.setCustomValidity('');mobile.setCustomValidity('');success.hidden=true;form.hidden=false;wa.hidden=true;opener?.focus();opener=null;});",
 "parent.addEventListener('input',()=>parent.setCustomValidity(''));mobile.addEventListener('input',()=>mobile.setCustomValidity(''));",
 "form.addEventListener('submit',event=>{event.preventDefault();const raw=mobile.value.replace(/[\\s()-]/g,'');const normalized=raw.replace(/^\\+?91(?=[6-9]\\d{9}$)/,'');parent.setCustomValidity(parent.value.trim()?'':'Enter a parent name.');mobile.setCustomValidity(/^[6-9]\\d{9}$/.test(normalized)?'':'Enter a valid 10-digit Indian mobile number.');if(!form.reportValidity())return;form.reset();parent.value='';student.value='';mobile.value='';form.hidden=true;success.hidden=false;success.focus();});",
 "})();"
].join('\n');
export const demoScriptIntegrity='sha256-'+createHash('sha256').update(demoClientScript).digest('base64');
export const demoAssetPaths=Object.freeze(['assets/sr-admissions-smart-demo.css','assets/sr-admissions-smart-demo.js']);
export function writeSmartDemoAssets(out){
 writeFileSync(new URL(demoAssetPaths[0],out),css,{flag:'wx'});
 writeFileSync(new URL(demoAssetPaths[1],out),demoClientScript,{flag:'wx'});
 return [...demoAssetPaths];
}
export function buildSmartDemo(){
 execFileSync(process.execPath,[fileURLToPath(new URL('scripts/build-admissions-multibrand.mjs',root))],{cwd:fileURLToPath(root),stdio:'inherit'});
 const source=new URL('release-evidence/admissions-multibrand/site/',root),out=new URL('release-evidence/admissions-smart-demo/site/',root);
 assert.match(readFileSync(new URL('robots.txt',source),'utf8'),/Disallow:\s*\//);
 rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});cpSync(source,out,{recursive:true});
 for(const page of demoPages){const target=new URL(page.path.slice(1)+'index.html',out);writeFileSync(target,enrichSmartDemo(readFileSync(target,'utf8'),page));}
 writeSmartDemoAssets(out);
 writeFileSync(new URL('../README-DEMO.txt',out),'LOCAL DEMO ONLY. No lead storage, messaging, or network submission. Do not deploy this directory.\n');
 console.log('Smart admissions demo: '+demoPages.length+' institutional routes, isolated noindex output at release-evidence/admissions-smart-demo/site/. No cloud writes.');
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])buildSmartDemo();
