import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {reviewRoutes,reviewRouteFile} from '../packages/academy/site/review-routes.ts';
const dist=resolve('apps/master-data-lab/dist'),html=readFileSync(resolve(dist,'index.html'),'utf8');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
for(const r of reviewRoutes){const dest=resolve(dist,reviewRouteFile(r.path));mkdirSync(dirname(dest),{recursive:true});const out=html.replace(/<title>[^<]*<\/title>/, '<title>'+escape(r.title)+' | Tiny Steps Academy — review</title><meta name="description" content="'+escape(r.description)+'">').replace('<div id="root"></div>','<div id="root"></div><noscript><h1>'+escape(r.title)+'</h1><p>'+escape(r.description)+'</p><p>JavaScript is required for this development review.</p><a href="/">Academy home</a></noscript>');writeFileSync(dest,out);}
