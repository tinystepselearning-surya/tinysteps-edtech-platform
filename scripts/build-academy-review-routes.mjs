import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {reviewRoutes,reviewRouteFile} from '../packages/academy/site/review-routes.ts';
import {isStaticReviewRoute} from '../packages/academy/site/static-review.ts';
import {reviewMetadata} from '../packages/academy/site/metadata.ts';
import {structuredDataText} from '../packages/academy/site/structured-data.ts';
import {render} from '../apps/master-data-lab/.ssr/entry-server.js';
const dist=resolve('apps/master-data-lab/dist'),html=readFileSync(resolve(dist,'index.html'),'utf8');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const marker='<div id="root"></div>';
assert.equal(html.split(marker).length,2,'Expected one empty application root');
for(const r of reviewRoutes){
 const dest=resolve(dist,reviewRouteFile(r.path));mkdirSync(dirname(dest),{recursive:true});
 const staticPage=isStaticReviewRoute(r.id);
 const root=staticPage?'<div id="root" data-prerendered="true">'+render(r.id)+'</div>':marker+'<noscript><h1>'+escape(r.title)+'</h1><p>'+escape(r.description)+'</p><p>JavaScript is required for this interactive development review.</p><a href="/">Academy home</a></noscript>';
 if(staticPage)assert.match(root,/<h1[^>]*>/,'Missing static heading: '+r.path);
 const m=reviewMetadata(r.id);
 const json=structuredDataText(r.id);
 const schema=json?'<script type="application/ld+json" data-academy-schema="true">'+json+'</script>':'';
 const out=html.replace(/<title>[^<]*<\/title>/,()=>'<title>'+escape(m.title)+'</title><meta name="description" content="'+escape(m.description)+'"><link rel="canonical" href="'+escape(m.canonical)+'">'+schema).replace(marker,()=>root);
 writeFileSync(dest,out);
}
