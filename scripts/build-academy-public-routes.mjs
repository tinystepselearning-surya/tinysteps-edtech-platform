import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync} from 'node:fs';
import {dirname,resolve,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {publicRoutes,publicMetadata,publicStructuredData,publicSitemap,publicRobots} from '../packages/academy/site/public-routes.ts';
import {programmeRegistry,verifyExistingPublicScope,isReviewOnlyProgrammePath} from '../packages/academy/site/programme-registry.ts';
import {reviewRouteFile} from '../packages/academy/site/review-routes.ts';
import {render} from '../apps/academy-public/.ssr/entry-server.js';
const dist=resolve('apps/academy-public/dist'),html=readFileSync(resolve(dist,'index.html'),'utf8');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const marker='<div id="root"></div>';
assert.equal(html.split(marker).length,2);
const expected=new Set(['404.html','robots.txt','sitemap.xml']);
verifyExistingPublicScope(publicRoutes);
// Only the separately assembled full student release may link to additional entry points.
const full=process.env.VITE_ACADEMY_FULL_RELEASE==='1',entryLinks=new Set(programmeRegistry.map(p=>p.entry));
const permittedLink=p=>!isReviewOnlyProgrammePath(p)||(full&&entryLinks.has(p));
for(const r of publicRoutes){
 const file=reviewRouteFile(r.path),dest=resolve(dist,file),m=publicMetadata(r.id),json=publicStructuredData(r.id);
 expected.add(file);mkdirSync(dirname(dest),{recursive:true});
 const root=m.indexable?'<div id="root" data-prerendered="true">'+(await render(r.id))+'</div>':marker+'<noscript><h1>'+escape(r.title)+'</h1><p>'+escape(m.description)+'</p><p>Enable JavaScript to use interactive learning tools.</p><a href="/">Academy home</a></noscript>';
 if(m.indexable){assert.equal((root.match(/<h1(?:\s|>)/g)||[]).length,1,r.path+' heading');assert.doesNotMatch(root,/Development review tools|Master data management|Content studio|Independent faculty approval and current-cycle reconciliation pending|Faculty review and 2027 reconciliation pending/);}
 const schema=json?'<script type="application/ld+json" data-academy-schema="true">'+json+'</script>':'';
 const out=html.replace('<meta name="robots" content="noindex,nofollow">','<meta name="robots" content="'+m.robots+'">').replace(/<title>[^<]*<\/title>/,()=>'<title>'+escape(m.title)+'</title><meta name="description" content="'+escape(m.description)+'"><link rel="canonical" href="'+escape(m.canonical)+'">'+schema).replace(marker,()=>root);
 writeFileSync(dest,out);
}
assert.ok(publicRoutes.every(r=>!r.path.startsWith('/jee-advanced/')),'Advanced draft route leaked into public catalogue');
assert.doesNotMatch(publicSitemap(),/\/jee-advanced\//,'Advanced draft route leaked into sitemap');
writeFileSync(resolve(dist,'robots.txt'),publicRobots);writeFileSync(resolve(dist,'sitemap.xml'),publicSitemap());
writeFileSync(resolve(dist,'404.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Page not found | Tiny Steps Academy</title></head><body><main><h1>Page not found</h1><p><a href="/">Academy home</a></p></main></body></html>');
const files=[];
function walk(dir){for(const name of readdirSync(dir).sort()){const full=resolve(dir,name),stat=lstatSync(full);assert.ok(!stat.isSymbolicLink());if(stat.isDirectory())walk(full);else{const path=relative(dist,full).split(sep).join('/');assert.ok(expected.has(path)||/^assets\/[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8,}\.(js|css)$/.test(path),'Unexpected public build file: '+path);const bytes=readFileSync(full);if(path.endsWith('.html')){assert.doesNotMatch(bytes.toString(),/href="\/review\/|href="\/results\/|href="\/counselling\/|href="\/online-courses\//,'Excluded route link: '+path);for(const match of bytes.toString().matchAll(/href="(\/[^"#?]*)"/g))assert.ok(permittedLink(match[1]),'Review-only programme link leaked into public HTML: '+path+' -> '+match[1]);}if(!full&&path.endsWith('.html'))assert.doesNotMatch(bytes.toString(),/href="\/jee-advanced\//,'Advanced preview link leaked into public HTML: '+path);if(path.endsWith('.js'))assert.doesNotMatch(bytes.toString(),/ja-review-physics-measurement|DEVELOPMENT PREVIEW \/ ADVANCED PRACTICE|Why does a diameter error count twice in inferred wire resistivity\?/,'Advanced draft asset leaked into public JS: '+path);files.push({path,sha256:createHash('sha256').update(bytes).digest('hex')});}}}
walk(dist);assert.ok([...expected].every(p=>files.some(f=>f.path===p)));
mkdirSync('release-evidence',{recursive:true});writeFileSync('release-evidence/academy-public-build.json',JSON.stringify({mode:full?'FULL_ROOT_COMPONENT_NO_DEPLOYMENT':'PUBLIC_CANDIDATE_NO_DEPLOYMENT',ownerAcademicReviewWaived:true,currentCycleVerified:false,routeCount:publicRoutes.length,indexableCount:publicRoutes.filter(r=>publicMetadata(r.id).indexable).length,files},null,2)+'\n');
console.log('Public candidate built: '+publicRoutes.length+' routes; '+publicRoutes.filter(r=>publicMetadata(r.id).indexable).length+' indexable.');
