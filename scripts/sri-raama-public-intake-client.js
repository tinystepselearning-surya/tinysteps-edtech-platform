'use strict';
(()=>{const dialog=document.getElementById('sr-public-intake'),form=document.getElementById('sr-public-form');if(!dialog||!form||typeof dialog.showModal!=='function')return;
const fieldset=form.querySelector('fieldset'),status=form.querySelector('[role=status]');let last=null,pending=false,complete=false,opener=null;
function open(trigger){if(dialog.open)return;opener=trigger;dialog.showModal();if(!complete&&!pending){fieldset.disabled=false;form.elements.adultName.focus();}}
document.addEventListener('click',event=>{const t=event.target.closest?.('[data-sr-public-enquire],a[href], [data-sr-public-close]');if(!t)return;if(t.hasAttribute('data-sr-public-close')){if(!pending)dialog.close();return;}
if(t.hasAttribute('data-sr-public-enquire')){open(t);return;}
if(t.tagName!=='A'||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
const url=new URL(t.href,location.href),label=t.textContent.trim();
if(url.origin===location.origin&&(url.pathname==='/sri-raama/apply/'||url.hash==='#admissions-enquiry')&&/enquir|inquir|admission|apply|fee details/i.test(label)){event.preventDefault();open(t);}
});
dialog.addEventListener('cancel',event=>{if(pending)event.preventDefault();});dialog.addEventListener('close',()=>{if(complete){form.reset();complete=false;last=null;status.textContent='';}fieldset.disabled=true;opener?.focus();});
form.addEventListener('submit',async event=>{event.preventDefault();if(pending||complete||!form.reportValidity())return;const f=new FormData(form),fields={version:5,landingPath:form.dataset.path,programme:String(f.get('programme')),stream:String(f.get('stream')),adultName:String(f.get('adultName')),studentName:String(f.get('studentName')),mobile:String(f.get('mobile')),level:String(f.get('level')),campusPreference:String(f.get('campusPreference')||'')||null,adultAttested:f.has('callbackRequested'),callbackRequested:f.has('callbackRequested'),noticeVersion:form.dataset.notice};
const fingerprint=JSON.stringify(fields);if(!last||last.fingerprint!==fingerprint)last={fingerprint,requestId:crypto.randomUUID()};pending=true;fieldset.disabled=true;status.textContent='Submitting enquiry…';
try{const response=await fetch('/api/public-enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...fields,requestId:last.requestId}),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Unconfirmed');const result=await response.json();if(result.state!=='received'||typeof result.receipt!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(result.receipt))throw Error('Unconfirmed');complete=true;form.reset();last=null;status.textContent='Enquiry received. Reference: '+result.receipt;}catch{status.textContent='Enquiry not confirmed. Retry or contact our team on WhatsApp.';}finally{pending=false;fieldset.disabled=complete;}
});
})();
