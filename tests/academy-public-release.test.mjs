import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {publicRoutes,isPublicRoute,resolvePublicRoute,publicMetadata,publicSitemap,publicRobots,publicStructuredData} from '../packages/academy/site/public-routes.ts';
import {reviewRoutes} from '../packages/academy/site/review-routes.ts';
const excluded=['academic','content','site-plan','coverage','live','neet','foundation','results','counselling'];
test('public allowlist includes all developed academic pages and excludes unlaunched and internal tools',()=>{
 assert.equal(publicRoutes.length,reviewRoutes.length-excluded.length);
 assert.equal(new Set(publicRoutes.map(r=>r.path)).size,publicRoutes.length);
 for(const r of reviewRoutes){assert.equal(isPublicRoute(r.id),!excluded.includes(r.id));if(excluded.includes(r.id)){assert.equal(resolvePublicRoute(r.path),undefined);assert.throws(()=>publicMetadata(r.id));}else assert.equal(resolvePublicRoute(r.path).id,r.id);}
 assert.equal(resolvePublicRoute('/not-a-page/'),undefined);
});
test('public metadata, sitemap and schema support indexable educational pages only',()=>{
 const urls=new Set(),titles=new Set(),descriptions=new Set(),xml=publicSitemap();assert.match(publicRobots,/Disallow: \/review\//);
 for(const r of publicRoutes){const m=publicMetadata(r.id);assert.equal(m.canonical,'https://academy.tinystepslearning.com'+r.path);assert.ok(!titles.has(m.title),r.id);titles.add(m.title);assert.ok(m.description.trim()&&!descriptions.has(m.description.toLowerCase().trim()),r.id);descriptions.add(m.description.toLowerCase().trim());assert.ok(!urls.has(m.canonical));urls.add(m.canonical);assert.equal(xml.includes('<loc>'+m.canonical+'</loc>'),m.indexable);assert.equal(m.robots,m.indexable?'index,follow':'noindex,follow');assert.doesNotMatch(m.title,/— review/);const data=publicStructuredData(r.id);assert.equal(!!data,m.indexable,r.id);if(data){const graph=JSON.parse(data)['@graph'];assert.equal(graph[0].url,m.canonical);assert.equal(graph[0].description,m.description);assert.equal(graph[0].isPartOf['@id'],'https://academy.tinystepslearning.com/#website');assert.equal(graph[0].publisher['@id'],'https://academy.tinystepslearning.com/#publisher');assert.equal(graph.some(n=>n['@type']==='BreadcrumbList'),/^(chapter|concept|solved)-/.test(r.id));if(r.id==='home'){assert.equal(graph.filter(n=>n['@type']==='WebSite').length,1);assert.equal(graph.filter(n=>n['@type']==='Organization').length,1);}}}
 assert.equal(publicRoutes.filter(r=>publicMetadata(r.id).indexable).length,177);assert.match(publicRobots,/User-agent: OAI-SearchBot\nAllow: \/\nDisallow: \/review\//);assert.doesNotMatch(publicRobots,/User-agent: GPTBot/);
});
test('public hosting config cannot expose review build or change other services',()=>{
 const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'));
 const cfg=read('firebase.academy-public.json'),review=read('firebase.academy-review.json'),targets=read('infrastructure/targets.json');
 assert.deepEqual(Object.keys(cfg),['hosting']);assert.equal(cfg.hosting.public,'apps/academy-public/dist');assert.equal(cfg.hosting.site,targets.academy.siteId);assert.ok(!cfg.hosting.rewrites&&!cfg.hosting.redirects&&!cfg.hosting.predeploy&&!cfg.hosting.postdeploy);
 assert.equal(review.hosting.public,'apps/master-data-lab/dist');assert.ok(review.hosting.headers.some(x=>x.headers.some(h=>h.key==='X-Robots-Tag'&&h.value==='noindex, nofollow')));
 assert.ok(!cfg.hosting.headers.find(x=>x.source==='**').headers.some(h=>h.key==='X-Robots-Tag'));
});
