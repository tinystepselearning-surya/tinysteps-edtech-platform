// Candidate only: this is not a production consent-management or age-verification solution.
import {createAnalytics,eligiblePage,platforms} from './ga01-policy.mjs';
import {documentHasContactSurface} from './ga01-contact-boundary.mjs';
const platform=Object.keys(platforms).find(k=>platforms[k].origin===location.origin);
if(platform && !document.getElementById('ts-analytics-choice')){
 const page=eligiblePage(platform,location.href),config=platforms[platform];
 let tag;
 const model=createAnalytics({platform,href:location.href,referrer:document.referrer,
 push(value){window.dataLayer=window.dataLayer||[];if(Array.isArray(value)){(function(){window.dataLayer.push(arguments)})(...value);}else window.dataLayer.push(value);},
 load(src){window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});tag=document.createElement('script');tag.async=true;tag.src=src;tag.referrerPolicy='no-referrer';document.head.append(tag);}
 });
 if(model.eligible && !documentHasContactSurface(document)){
  const section=document.createElement('section');section.id='ts-analytics-choice';section.setAttribute('aria-labelledby','ts-analytics-heading');
  const heading=document.createElement('h2');heading.id='ts-analytics-heading';heading.textContent='Optional website analytics';
  const note=document.createElement('p');note.textContent='If you are an adult, you may choose to allow Google Analytics to measure visits to this information page. Advertising and enquiry information are not part of the intended measurement. Declining does not affect access. Your choice applies to this page only.';
  const status=document.createElement('p');status.setAttribute('role','status');status.textContent='Analytics is off.';
  const choices=document.createElement('div');choices.className='ts-analytics-actions';
  const yes=document.createElement('button');yes.type='button';yes.textContent='I am an adult — allow analytics';
  const no=document.createElement('button');no.type='button';no.textContent='Continue without analytics';
  const css=document.createElement('link');css.rel='stylesheet';css.href='/ga01-candidate/ga01.css';document.head.append(css);
  function stop(){
   const wasActive=model.decline();
   if(wasActive){window['ga-disable-'+config.measurement]=true;tag?.remove();}
   yes.disabled=true;status.textContent='Analytics is off.';
   return wasActive;
  }
  yes.addEventListener('click',()=>{
   if(eligiblePage(platform,location.href)!==page||documentHasContactSurface(document)){stop();status.textContent='Analytics unavailable on this page.';return;}
   if(window.dataLayer!==undefined||document.querySelector('script[src*="googletagmanager.com"]')){stop();status.textContent='Analytics unavailable on this page.';return;}
   if(model.accept(true)){yes.disabled=true;no.textContent='Withdraw analytics consent';status.textContent='You have allowed optional analytics on this page.';no.focus();}
  });
  no.addEventListener('click',()=>{const active=stop();if(active){location.reload();return;}choices.remove();status.focus?.();});
  choices.append(yes,no);section.append(heading,note,status,choices);document.body.append(section);
  // Trusted user link activations only; do not intercept, delay or modify navigation.
  document.addEventListener('click',event=>{
   if(!event.isTrusted||event.button!==0)return;
   const link=event.target instanceof Element?event.target.closest('a[href]'):null;
   if(!link||link.closest('form')||link.hasAttribute('download'))return;
   model.engage(link.getAttribute('href'),location.href);
  },true);
  window.addEventListener('pagehide',stop,{once:true});
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
  const check=()=>{if(location.href!==page)stop();};
  window.addEventListener('hashchange',check);window.addEventListener('popstate',check);
  // Navigation API is supplementary; unsupported browsers and history-based navigation
  // must be reviewed before production integration. Removing a loaded tag is not an unload guarantee.
  window.navigation?.addEventListener('navigate',event=>{if(event.destination.url!==page)stop();});
 }
}
