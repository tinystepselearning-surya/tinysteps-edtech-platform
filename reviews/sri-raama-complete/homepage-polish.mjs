// Loopback-only final visual acceptance. No production build assets or auth changes.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {assets,approvedBlobs,prefix,compactHomepageIds,compactHomepageGallery,css,client,integrity} from '../../scripts/sri-raama-approved-gallery.mjs';
import {valuesControls,valuesClient,valuesIntegrity,valuesCss} from './values-carousel.mjs';
const dir=new URL('../../content/sri-raama/approved-gallery/',import.meta.url);
const selected=assets.filter(a=>compactHomepageIds.includes(a.id));
const extra=`
.srvg.srvg-compact{margin:0;width:100%;max-width:100%;padding:14px 16px;background:#fff;border:1px solid #d9e3ef;border-radius:16px}.srvg-compact .srvg-lane{margin:0}.srvg-compact .srvg-lane-head{margin:0 0 8px}.srvg-compact .srvg-lane-head h3{font-size:.95rem;color:#18385e}.srvg-compact .srvg-tile{width:clamp(225px,26vw,320px);flex-basis:clamp(225px,26vw,320px)}.srvg-compact .srvg-tile-label{padding:8px 10px}.srvg-compact .srvg-tile-label h3{font-size:.8rem}.srvg-compact .srvg-tile-label p{font-size:.68rem}.srvg-compact .srvg-compact-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.srvg-compact .srvg-intro{margin:0;max-width:68ch}.srvg-compact .srvg-all{white-space:nowrap}.srvg-compact .srvg-controls button{min-width:44px;min-height:44px}.srvg-compact .srvg-image img{object-fit:contain;background:#f8fafc}.srvg-compact .srvg-tile{box-shadow:none}
.sr-owner-leaders{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.sr-owner-leader{display:flex;align-items:center;gap:14px;padding:15px;background:white;border:1px solid #dbe4ef;border-radius:14px;min-width:0}.sr-owner-leader img{width:92px;height:112px;object-fit:cover;object-position:center 25%;border-radius:9px;flex:none}.sr-owner-leader h3{font-size:1.08rem;margin:0 0 4px}.sr-owner-leader p{font-size:.84rem;margin:0;color:#445a71}.sr-owner-leaders+a{display:inline-block;margin-top:12px}.sr-owner-guide{margin:16px auto 24px}.sr-owner-guide>summary{cursor:pointer;color:#1f426b;font-weight:700;padding:12px 16px;border:1px solid #d6e2f1;border-radius:12px;background:#edf4fe}.sr-owner-guide #search-answer{margin-top:12px}.sr-owner-contact{margin:14px 0}.sr-owner-contact>summary{cursor:pointer;font-size:.92rem;font-weight:650;color:#24476c}.sr-owner-contact .sr-contact-band{margin-top:10px}.sr-owner-admin{font-size:.78rem;margin:12px auto}.sr-owner-admin a{color:#445b71}.sr-owner-video-card{position:relative}.sr-owner-video-card .sr-kicker{color:#a51531}.sr-owner-video-card .sr-video-play{display:grid;place-items:center;width:100%;aspect-ratio:16/9;margin-bottom:12px;border-radius:9px;background:linear-gradient(145deg,#183765,#3679b3);color:white;font-size:2rem;text-decoration:none}.sr-owner-video-card .sr-video-play:focus-visible{outline:3px solid #a51531}
@media(max-width:680px){.sr-owner-leaders{grid-template-columns:1fr}.srvg-compact .srvg-tile{width:min(76vw,290px);flex-basis:min(76vw,290px)}.srvg.srvg-compact{padding:10px}.sr-owner-leader img{width:76px;height:92px}}
@media print{.srvg-compact .srvg-window{overflow:visible!important}.srvg-compact .srvg-belt{transform:none!important;width:100%;display:block}.srvg-compact .srvg-cycle:not([data-clone]){width:100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:0}.srvg-compact .srvg-cycle[data-clone],.srvg-compact .srvg-controls,.sr-owner-admin{display:none!important}.srvg-compact .srvg-tile{width:auto;break-inside:avoid}.sr-values-grid.sr-values-gallery{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-flow:row;grid-auto-columns:auto;overflow:visible!important;gap:10px}.sr-values-gallery .sr-value-card{break-inside:avoid}.sr-value-jumps,.sr-values-hint{display:none!important}.sr-overview-content>.sr-editorial-section{margin-bottom:20px}.sr-owner-leader,.sr-family-card,#merit-scholarships .award-card,.sr-admission-steps a{break-inside:avoid}footer{break-inside:avoid}}
`;
const serve=(res,h,type,bytes,head)=>{res.writeHead(200,{...h,'Content-Type':type});res.end(head?undefined:bytes)};
export function withHomepagePolish(extension){
 return {...extension,
 async handle(req,res,headers){
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  if(path===prefix+'owner-compact.css'||path===prefix+'gallery.js'||path===prefix+'owner-values.js'||selected.some(a=>path===prefix+a.file)){
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,headers);res.end();return true;}
   if(path===prefix+'owner-compact.css')serve(res,headers,'text/css; charset=utf-8',css+extra+valuesCss,req.method==='HEAD');
   else if(path===prefix+'owner-values.js')serve(res,headers,'text/javascript; charset=utf-8',valuesClient,req.method==='HEAD');
   else if(path===prefix+'gallery.js')serve(res,headers,'text/javascript; charset=utf-8',client,req.method==='HEAD');
   else{const a=selected.find(a=>path===prefix+a.file),bytes=readFileSync(new URL(a.file,dir));if(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')!==approvedBlobs[a.file])throw Error('Approved image integrity mismatch');serve(res,headers,'image/webp',bytes,req.method==='HEAD');}
   return true;
  }
  return extension.handle(req,res,headers);
 },
 render(html,path){
  let output=extension.render(html,path);
  if(path!=='/sri-rama/')return output;
  output=output.replace(/<nav\b[^>]*class="breadcrumbs"[^>]*>[\s\S]*?<\/nav>/,'');
  // Remove redundant chip navigation and swipe hint; keep the illustrative-photo disclosure.
  output=output.replace(/<nav class="sr-value-jumps"[^>]*>[\s\S]*?<\/nav>/,'').replace(/<div class="sr-values-hint">[\s\S]*?<\/div>/,'');
  output=output.replace(/(<div class="sr-experience-grid sr-values-grid sr-values-gallery"[^>]*>[\s\S]*?<\/article>)(\s*<\/div>)/,(_,cards,end)=>'<div class="sr-values-shell">'+cards+end+valuesControls+'</div>');
  output=output.replace('<p>Activities and schedules vary by campus and study format. Speak with our campus team about current arrangements.</p>','<details class="sr-values-note"><summary>Campus-specific activities &amp; schedules</summary><p>Activities and schedules vary by campus and study format. Speak with our campus team about current arrangements.</p></details>');
  output=output.replace(/(<section id="institution-faq"[^>]*>)([\s\S]*?)(<\/section>)/,(_,start,body,end)=>start+'<details class="sr-owner-faq"><summary>Frequently asked questions</summary>'+body+'</details>'+end);
  const result=/<section id="achievements"[^>]*>[\s\S]*?<\/section>/;
  if(!result.test(output))throw Error('Missing homepage results section');
  output=output.replace(result,()=>'<section id="achievements" class="content-section sr-editorial-section"><div class="sr-editorial-heading"><p class="sr-kicker">ACADEMIC JOURNEYS</p><h2>See where our students have gone.</h2></div>'+compactHomepageGallery()+'</section>');
  output=output.replace('</head>','<link rel="stylesheet" href="'+prefix+'owner-compact.css"><script defer src="'+prefix+'gallery.js" integrity="'+integrity+'"></script><script defer src="'+prefix+'owner-values.js" integrity="'+valuesIntegrity+'"></script></head>');
  const leaders=/<section id="leadership"[^>]*>[\s\S]*?<\/section>/;
  if(!leaders.test(output))throw Error('Missing leadership section');
  output=output.replace(leaders,()=>'<section id="leadership" class="content-section sr-editorial-section sr-leadership-section"><div class="sr-editorial-heading"><p class="sr-kicker">OUR LEADERSHIP</p><h2>Who shapes your learning?</h2></div><div class="sr-owner-leaders"><article class="sr-owner-leader"><img src="/assets/founder-vijay-vardhan.webp" alt="V. Vijay Vardhan" width="92" height="112" loading="lazy" decoding="async"><div><h3>V. Vijay Vardhan</h3><p>Founder &amp; Managing Director</p></div></article><article class="sr-owner-leader"><img src="/assets/academic-director-hari-prasad.webp" alt="K. Hari Prasad" width="92" height="112" loading="lazy" decoding="async"><div><h3>K. Hari Prasad</h3><p>Academic Director · IIT Mumbai &amp; IIM Lucknow</p></div></article></div><a class="sr-text-link" href="/sri-rama/about-us/">Meet our leadership →</a></section>');
  output=output.replace('What is Sri Raama Educational Institutions?</h2>','Sri Raama at a glance.</h2>');
  // Keep server-rendered answer, sources and internal links; collapse repetitive supplementary material for visitors.
  output=output.replace(/<section id="search-answer"[^>]*>[\s\S]*?<\/section>/,block=>'<details class="sr-owner-guide"><summary>More about programmes, campus choices and admissions</summary>'+block+'</details>');
  output=output.replace(/<section id="contact"[^>]*>[\s\S]*?<\/section>/,block=>'<details class="sr-owner-contact"><summary>Corporate office address and additional contact details</summary>'+block+'</details>');
  output=output.replace('Sri Raama Educational Institutions in partnership with Tiny Steps Learning.','Powered by Tiny Steps Academy · Learning without limits.');
  output=output.replace('<div class="wrap content"><a href="/surya/videos/" class="sr-text-link">Video manager · local admin</a></div>','<div class="wrap sr-owner-admin"><a href="/surya/videos/">Video manager · local admin</a></div>');
  return output;
 }
 };
}
