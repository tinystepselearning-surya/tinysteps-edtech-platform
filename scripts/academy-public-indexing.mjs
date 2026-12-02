// R05D owner-directed public eligibility; never applied to historical/owner review outputs.
import assert from 'node:assert/strict';
export const publicOrigin='https://academy.tinystepslearning.com';
const marker='<meta name="academy-public-indexing" content="owner-directed">';
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const attr=(tag,key)=>{const m=tag.match(new RegExp('\\b'+key+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'));return m?(m[1]??m[2]??m[3]):null;};
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&apos;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const headOf=h=>h.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]??'';
const tagList=(s,name)=>[...s.matchAll(new RegExp('<'+name+'\\b[^>]*>','gi'))].map(m=>m[0]);
const special={
 '/neet/':{title:'NEET UG Biology, Physics and Chemistry | Tiny Steps Academy',heading:'NEET UG learning and practice',description:'Explore Biology, scientific models and original Physics and Chemistry practice. Historical 2026 reference; faculty approval pending.'},
 '/tg-eapcet/':{title:'TG EAPCET Learning and Practice | Tiny Steps Academy',heading:'TG EAPCET learning workspace',description:'Explore Mathematics, Physics, Chemistry, Botany and Zoology learning, models, revision and practice. Historical 2026 reference; current-cycle verification pending.',links:[{path:'/tg-eapcet/study-guides/',title:'TG EAPCET study guides'},{path:'/tg-eapcet/test-centre/',title:'TG EAPCET free test centre'}]},
 '/tg-eapcet/test-centre/':{title:'TG EAPCET Free Test Centre | Tiny Steps Academy',heading:'TG EAPCET free test centre',description:'Configure local TG EAPCET practice and historical-format mock tests, then inspect your performance and worked feedback. Faculty review pending.'},
 '/tg-eapcet/study-guides/':{title:'TG EAPCET Study Guides | Tiny Steps Academy',heading:'TG EAPCET study guides',description:'Explore chapter and subject study guides for TG EAPCET. Original provisional educational content based on historical 2026 references; current-cycle verification pending.'},
 '/classes-6-10/':{title:'School STEM Foundations | Classes 6–7 | Tiny Steps Academy',heading:'School STEM foundations',description:'Explore concept learning, visual mathematics and science, and original practice for Classes 6–7. Classes 8–10 are planned; curriculum and faculty review varies.'},
 '/ap-eapcet/practice/':{title:'AP EAPCET Free Practice and Mock Tests | Tiny Steps Academy',heading:'AP EAPCET practice and mock tests',description:'Explore original AP EAPCET questions, revision and historical-format timed practice. Historical 2026 reference; faculty review pending.'}
};
function safePath(path){assert.match(path,/^\/(?:[a-zA-Z0-9_.~-]+\/)*$/);assert.doesNotMatch(path,/(?:^|\/)(?:review|faculty|owner-review|bitsat|release-evidence|content-studio)(?:\/|$)/i);}
export function publishStudentPage(html,path,routeDetails){
 safePath(path);
 assert.doesNotMatch(html,/<meta\b[^>]*name=["']academy-owner-preview["']/i,'Owner review must not be promoted');
 const head=headOf(html);assert.ok(head,'Missing document head '+path);
 const rawTitle=head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]??'';
 const rawDescription=tagList(head,'meta').find(t=>(attr(t,'name')??'').toLowerCase()==='description');
 const detail=routeDetails??special[path];
 const title=detail?.title??decode(rawTitle).replace(/(?:\s*[—·-]\s*)(?:review|Internal review|Editorial preview)$/i,'');
 const description=detail?.description??decode(attr(rawDescription??'','content')??'');
 assert.ok(title.trim()&&description.trim(),'Missing page-specific metadata '+path);
 const nextHead=head.replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi,'').replace(/<meta\b[^>]*>/gi,t=>['robots','googlebot','bingbot','description','academy-public-indexing'].includes((attr(t,'name')??'').toLowerCase())?'':t).replace(/<link\b[^>]*>/gi,t=>(attr(t,'rel')??'').toLowerCase().split(/\s+/).includes('canonical')?'':t);
 let result=html.replace(head,()=>nextHead+'<title>'+escape(title)+'</title><meta name="description" content="'+escape(description)+'"><meta name="robots" content="index,follow"><link rel="canonical" href="'+publicOrigin+path+'">'+marker);
 // Keep existing programme-specific JSON-LD intact. For pages without it, describe
 // only the published page and its existing site/publisher, not course approval.
 if(!tagList(head,'script').some(t=>attr(t,'type')==='application/ld+json')){
  const url=publicOrigin+path,siteId=publicOrigin+'/#website',publisherId=publicOrigin+'/#publisher';
  const graph=detail?.schema??{'@context':'https://schema.org','@graph':[{'@type':'WebPage','@id':url+'#webpage',url,name:detail?.heading??title,description,inLanguage:'en',isPartOf:{'@id':siteId},publisher:{'@id':publisherId}}]};
  if(detail?.schema){assert.equal(graph['@context'],'https://schema.org');assert.ok(graph['@graph'].some(n=>n['@type']==='WebPage'&&n.url===url));}
  const json=JSON.stringify(graph).replaceAll('<','\\u003c');
  result=result.replace('</head>',()=>'<script type="application/ld+json" data-academy-schema="true">'+json+'</script></head>');
 }
 let fallback=false;
 if(result.includes('<div id="root"></div>')){
  const heading=detail?.heading??title.replace(/\s*\|\s*Tiny Steps Academy.*$/,'');
  const links=(detail?.links??[]).map(r=>{safePath(r.path);return '<li><a href="'+r.path+'">'+escape(r.title)+'</a></li>';}).join('');
  const summary=(detail?.initialNavigation??'')+'<main class="academy-static-fallback"><section class="academy-static-hero"><h1>'+escape(heading)+'</h1><p>'+escape(description)+'</p><noscript><p>Enable JavaScript to use interactive learning tools.</p></noscript></section>'+(links?'<section class="academy-static-resources"><h2>Related learning resources</h2><ul>'+links+'</ul></section>':'')+'<p class="academy-static-return"><a href="/">All Academy programmes</a></p></main>';
  result=result.replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi,'').replace('<div id="root"></div>',()=>'<div id="root">'+summary+'</div>');
  if(!result.includes('href="/academy-navigation.css"'))result=result.replace('</head>','<link rel="stylesheet" href="/academy-navigation.css"></head>');
  fallback=true;
 }
 return {html:result,fallback};
}
export function verifyIndexablePage(html,path){
 safePath(path);const head=headOf(html);assert.ok(head,path+' missing head');
 const meta=tagList(head,'meta'),links=tagList(head,'link');
 const directives=meta.filter(t=>['robots','googlebot','bingbot'].includes((attr(t,'name')??'').toLowerCase()));
 assert.equal(directives.length,1,path+' duplicate robots directive');assert.equal(attr(directives[0],'name'),'robots');assert.equal(attr(directives[0],'content'),'index,follow');
 assert.deepEqual(links.filter(t=>(attr(t,'rel')??'').toLowerCase().split(/\s+/).includes('canonical')).map(t=>attr(t,'href')),[publicOrigin+path],path+' canonical');
 assert.equal([...head.matchAll(/<title\b[^>]*>[^<]+<\/title>/gi)].length,1,path+' document title');
 assert.equal(meta.filter(t=>attr(t,'name')==='description'&&attr(t,'content')?.trim()).length,1,path+' description');
 const schemas=[...head.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(m=>attr(m[1],'type')==='application/ld+json').map(m=>JSON.parse(m[2]));
 assert.ok(schemas.length,path+' missing page structured data');
 assert.ok(head.includes(marker),path+' missing public release marker');
 assert.match(html,/<h1(?:\s|>)/i,path+' missing initial heading');
}
