import test from 'node:test';
import assert from 'node:assert/strict';
import {assets,routes,gallery,enrich,css,client,assetCommit} from '../scripts/sri-raama-approved-gallery.mjs';
test('exact nine source assets and original dimensions',()=>{
 assert.equal(assets.length,9);assert.equal(new Set(assets.map(a=>a.file)).size,9);
 assert.ok(assets.every(a=>a.file.endsWith('.webp')&&a.width/a.height===16/9));
 assert.match(assetCommit,/^[a-f0-9]{40}$/);
});
test('canonical page contains six selected originals exactly once and retains two presentation styles',()=>{
 const html=gallery('/sri-rama/achievements/');
 assert.equal((html.match(/<img src=/g)||[]).length,6);
 const withheld=new Set(['eapcet-rank','ipe25','eapcet-panel']);
 for(const a of assets)assert.equal(html.split('src="/images/sri-raama/'+a.file+'"').length,withheld.has(a.id)?1:2);
 assert.match(html,/data-stage/);assert.match(html,/data-rail/);assert.match(html,/Published with institutional permission/);
 assert.doesNotMatch(html,/year and state not confirmed|senior totals require confirmation/);
});
test('relevant page placement, no leakage onto held routes',()=>{
 assert.equal(routes.length,4);
 assert.match(gallery('/sri-rama/'),/data-stage/);
 assert.match(gallery('/sri-rama/programmes/jee/'),/engineering24/);
 assert.doesNotMatch(gallery('/sri-rama/programmes/jee/'),/neet24|eapcet-rank/);
 assert.match(gallery('/sri-rama/programmes/neet/'),/neet24/);
 assert.doesNotMatch(gallery('/sri-rama/programmes/neet/'),/engineering24|jee-rank/);
 for(const p of ['/','/surya/','/sri-rama/programmes/tg-eapcet/','/sri-rama/campuses/miyapur-ac/','/sri-rama/programmes/mpc/'])assert.equal(gallery(p),'');
});
test('HTML fallback and native motion features',()=>{
 const base='<html><head><title>Original</title></head><body><main><h1>Original</h1><section>Keep me</section></main></body></html>';
 const html=enrich('/sri-rama/',base);
 assert.ok(html.includes('<h1>Original</h1><section>Keep me</section>'));
 assert.equal(html.split('<h1>').length,2);
 assert.match(html,/loading="lazy" decoding="async"/);
 assert.ok(html.includes('<script defer src="/images/sri-raama/gallery.js" integrity="sha256-'));
 assert.equal(enrich('/surya/',base),base);assert.throws(()=>enrich('/sri-rama/',html));
 for(const term of ['IntersectionObserver','ResizeObserver','document.hidden','motion.matches','showModal','iterations:Infinity','cloneNode(true)','animation.pause()','card.inert'])assert.ok(client.includes(term),term);
 assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/object-fit:contain/);
 assert.doesNotMatch(css,/srvg-carousel::before|srvg-carousel::after/);
 assert.doesNotThrow(()=>new Function(client));
});

test('R06 gallery belongs to the consolidated home achievements area',()=>{
 const h=enrich('/sri-rama/','<html><head></head><body><main><div id="achievements"><section class="content-section" id="academic-insights"><h2>Academic results</h2></section></div><section id="admissions">Admissions</section></main></body></html>');
 assert.equal((h.match(/id="visual-achievements"/g)||[]).length,1);
 assert.match(h,/<div id="achievements"><section class="content-section" id="academic-insights">[\s\S]*?<\/section><section class="srvg" id="visual-achievements"[\s\S]*?<\/section><\/div><section id="admissions">/);
});

test('original image viewer has a real approved route-specific link before JavaScript',()=>{
 for(const route of routes){
  const html=gallery(route);
  const first=html.match(/class="srvg-image" href="([^"]+)"/)?.[1];
  const original=html.match(/<a data-original href="([^"]+)" target="_blank" rel="noopener">/)?.[1];
  assert.ok(first,route);assert.equal(original,first,route);
  assert.ok(assets.some(a=>original==='/images/sri-raama/'+a.file),route);
  assert.doesNotMatch(html,/<a\b(?![^>]*\bhref="[^"]+")[^>]*>/,route+' uncrawlable anchor');
 }
});
