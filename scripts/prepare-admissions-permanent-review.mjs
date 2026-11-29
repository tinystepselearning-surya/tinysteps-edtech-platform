// W07.8G. Assemble a distinct public-only, non-indexable permanent review artifact.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,rmSync,mkdirSync,cpSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root=new URL('../',import.meta.url),evidence=new URL('release-evidence/admissions-multibrand/',root),source=new URL('site/',evidence),dest=new URL('review-site/',evidence);
const json=u=>JSON.parse(readFileSync(u,'utf8'));
const audit=json(new URL('seo-audit.json',evidence)),manifest=json(new URL('preview-manifest.json',evidence)),lab=json(new URL('browser-lab.json',evidence));
assert.equal(audit.mode,'PREVIEW_ONLY');assert.equal(audit.routes.length,29);assert.equal(audit.reachableFromRoot,29);assert.equal(audit.priorEligible,23);assert.equal(audit.held,6);assert.deepEqual(audit.findings,[]);
assert.equal(manifest.mode,'LOCAL_PREVIEW_ONLY');assert.equal(manifest.totalPreviewRoutes,29);assert.equal(lab.rows.length,87);
const config=json(new URL('firebase.admissions-permanent-review.json',root));
assert.deepEqual(Object.keys(config),['hosting']);
const h=config.hosting;
assert.equal(h.site,'tiny-steps-admissions-preview');assert.equal(h.public,'release-evidence/admissions-multibrand/review-site');assert.equal(h.trailingSlash,true);
assert.ok(!h.rewrites&&!h.redirects&&!h.target);
const headers=Object.fromEntries(h.headers[0].headers.map(x=>[x.key,x.value]));
assert.match(headers['X-Robots-Tag'],/noindex/);assert.match(headers['Content-Security-Policy'],/connect-src 'none'/);assert.match(headers['Content-Security-Policy'],/form-action 'none'/);
const routeFiles=new Set(audit.routes.map(r=>r.path.slice(1)+'index.html'));
function walk(dir,prefix=''){
 return readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(x=>{
  const path=prefix+x.name;assert.ok(!x.isSymbolicLink(),'Symlink denied: '+path);
  if(x.isDirectory())return walk(new URL(x.name+'/',dir),path+'/');
  assert.ok(x.isFile(),'Not a regular file: '+path);return [path];
 });
}
const allowed=path=>routeFiles.has(path)||['robots.txt','404.html','assets/tiny-steps-icon.svg','assets/sri-raama-logo.jpg','assets/founder-vijay-vardhan.webp','assets/academic-director-hari-prasad.webp','assets/founder-vijay-vardhan.jpeg','assets/space-grotesk.ttf','assets/manrope.ttf','assets/space-grotesk-OFL.txt','assets/manrope-OFL.txt'].includes(path)||/^assets\/index-[A-Za-z0-9_-]+\.(css|js)$/.test(path)||/^assets\/site\.css$/.test(path)||/^images\/homepage\/(?:academy|admissions|english|hero-master|hero-mobile)\.webp$/.test(path);
const files=walk(source);assert.ok(files.every(allowed),'Unexpected files: '+files.filter(x=>!allowed(x)).join(', '));assert.equal(files.filter(x=>routeFiles.has(x)).length,29);
assert.ok(!existsSync(new URL('sitemap.xml',source)));
rmSync(dest,{recursive:true,force:true});mkdirSync(dest,{recursive:true});cpSync(source,dest,{recursive:true});
// A persistent public review URL should permit crawlers to read noindex. Do not
// publish production identity graphs or canonical hints from the review host.
// Keep the original candidate untouched for production schema review.
writeFileSync(new URL('robots.txt',dest),'User-agent: *\nAllow: /\n');
for(const path of routeFiles){
 const file=new URL(path,dest),original=readFileSync(file,'utf8');
 assert.match(original,/noindex,nofollow/);
 const html=original.replace(/<link rel="canonical" href="[^"]*">/g,'').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'').replace(/<meta property="og:[^"]+" content="[^"]*">/g,'');
 assert.doesNotMatch(html,/rel="canonical"|application\/ld\+json/);
 assert.equal(html.slice(html.indexOf('</head>')),original.slice(original.indexOf('</head>')),'Changed rendered body '+path);
 writeFileSync(file,html);
}
const entries=walk(dest).map(path=>{const bytes=readFileSync(new URL(path,dest));return {path,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};});
assert.deepEqual(entries.map(x=>x.path),files);
const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
assert.match(commit,/^[0-9a-f]{40}$/);
const release={mode:'PERMANENT_PUBLIC_REVIEW_ONLY',project:'tiny-steps-admissions',site:h.site,url:'https://'+h.site+'.web.app',commit,routes:audit.routes.map(r=>r.path),entries,totalBytes:entries.reduce((n,e)=>n+e.bytes,0),productionAuthorized:false,adminIncluded:false,searchIndexing:false};
writeFileSync(new URL('permanent-review-manifest.json',evidence),JSON.stringify(release,null,2)+'\n');
console.log('Permanent review package: '+release.routes.length+' routes, '+entries.length+' files, '+release.totalBytes+' bytes; exact head '+commit+'. No cloud action.');
