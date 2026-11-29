import test from 'node:test';
import assert from 'node:assert/strict';
import {assets,routes,gallery,enrich,css,client,assetCommit} from '../scripts/review-sri-raama-visual-gallery.mjs';
test('exact nine approved-for-review uploads; no fabricated boards or campus assets',()=>{
 assert.equal(assets.length,9);assert.equal(new Set(assets.map(a=>a.file)).size,9);
 assert.ok(assets.every(a=>a.file.endsWith('.webp')&&a.width/a.height===16/9));
 assert.match(assetCommit,/^[a-f0-9]{40}$/);
 assert.doesNotMatch(JSON.stringify(assets),/medical-achievers-showcase|eapcet-winners-board|leadership|campus-showcase/i);
});
test('canonical achievements route contains all nine exactly once',()=>{
 const html=gallery('/sri-rama/achievements/');
 assert.equal((html.match(/<img src=/g)||[]).length,9);
 for(const a of assets)assert.equal((html.match(new RegExp('src="/__gallery_review/'+a.file.replace('.','\\.')+'"','g'))||[]).length,1);
 assert.match(html,/ACADEMIC LEGACY · LOCAL REVIEW/);
 assert.match(html,/year and state not confirmed/);
});
test('programme placement and held route boundaries',()=>{
 assert.equal(routes.length,4);
 assert.match(gallery('/sri-rama/'),/srvg-carousel/);
 assert.match(gallery('/sri-rama/programmes/jee/'),/engineering24/);
 assert.doesNotMatch(gallery('/sri-rama/programmes/jee/'),/neet24|eapcet-rank/);
 assert.match(gallery('/sri-rama/programmes/neet/'),/neet24/);
 assert.doesNotMatch(gallery('/sri-rama/programmes/neet/'),/engineering24|jee-rank/);
 for(const p of ['/','/surya/','/sri-rama/programmes/tg-eapcet/','/sri-rama/campuses/miyapur-ac/','/sri-rama/programmes/mpc/'])assert.equal(gallery(p),'');
});
test('progressive enhancement, original HTML and accessible motion',()=>{
 const base='<html><head><title>Original</title></head><body><main><h1>Original</h1><section>Keep me</section></main></body></html>';
 const html=enrich('/sri-rama/',base);
 assert.match(html,/<h1>Original<\/h1><section>Keep me<\/section>/);
 assert.equal((html.match(/<h1>/g)||[]).length,1);
 assert.match(html,/loading="lazy" decoding="async"/);
 assert.match(html,/aria-label="Choose an achievement slide"/);
 assert.match(html,/<script defer src="\/__gallery_review\/gallery\.js"><\/script>/);
 assert.match(html,/<dialog /);
 assert.match(html,/data-pause/);
 assert.equal(enrich('/surya/',base),base);
 assert.throws(()=>enrich('/sri-rama/',html));
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(css,/object-fit:contain/);
});

test('compact, interactive, independent lanes and motion safeguards',()=>{
 const html=gallery('/sri-rama/achievements/');
 assert.equal((html.match(/data-gallery-lane/g)||[]).length,2);
 assert.match(html,/data-reverse="true"/);
 assert.match(css,/--card:clamp\(240px,33vw,360px\)/);
 assert.match(css,/scroll-snap-type:x mandatory/);
 assert.match(client,/setTimeout\(\(\)=>go\(active\+\(reverse\?-1:1\)\),5400\)/);
 for(const term of ['IntersectionObserver','document.hidden','motion.matches','pointerenter','focusin','showModal','returnFocus?.focus()'])assert.ok(client.includes(term),term);
 assert.doesNotThrow(()=>new Function(client));
});
