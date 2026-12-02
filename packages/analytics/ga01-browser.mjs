// Candidate only. Never add to production pages before the reviewed GA01 release.
import {createAnalytics,platforms} from './ga01-policy.mjs';
const platform=Object.keys(platforms).find(k=>platforms[k].origin===location.origin);
if(platform && !document.getElementById('ts-analytics-choice')){
 const model=createAnalytics({platform,href:location.href,referrer:document.referrer,
 push(value){window.dataLayer=window.dataLayer||[];if(Array.isArray(value)){(function(){window.dataLayer.push(arguments)})(...value);}else window.dataLayer.push(value);},
 load(src){const s=document.createElement('script');s.async=true;s.src=src;s.referrerPolicy='no-referrer';document.head.append(s);}
 });
 if(model.eligible){
  const section=document.createElement('section');section.id='ts-analytics-choice';section.setAttribute('aria-label','Optional website analytics');
  const note=document.createElement('p');note.textContent='Optional analytics: adults may allow Google Analytics to measure visits to this information page. No advertising or enquiry details. Declining does not affect access.';
  const yes=document.createElement('button');yes.type='button';yes.textContent='I am an adult — allow analytics';
  const no=document.createElement('button');no.type='button';no.textContent='Continue without analytics';
  yes.addEventListener('click',()=>{if(model.accept(true)){yes.disabled=true;no.textContent='Withdraw analytics consent';note.textContent='Optional analytics allowed on this page. You can withdraw at any time.';}});
  no.addEventListener('click',()=>{const active=model.decline();if(active){location.reload();return;}section.remove();});
  section.append(note,yes,no);document.body.append(section);
  // Do not carry analytics consent into a different document or learning workspace.
  window.addEventListener('pagehide',()=>model.decline(),{once:true});
 }
}
