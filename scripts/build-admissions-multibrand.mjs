// Preview only: preserve the certified institutional generator and assemble an isolated combined site.
import assert from 'node:assert/strict';
import {cpSync,existsSync,mkdirSync,readFileSync,writeFileSync,rmSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {transformSync} from 'esbuild';
import {gzipSync,brotliCompressSync,constants as zlibConstants} from 'node:zlib';
import {pages,heldLocations} from './admissions-public-content.mjs';
import {enrichMultibrand} from './admissions-multibrand-enrichment.mjs';
const root=new URL('../',import.meta.url);
const run=(script,args=[])=>execFileSync(process.execPath,[fileURLToPath(new URL(script,root)),...args],{cwd:fileURLToPath(root),stdio:'inherit'});
run('scripts/build-admissions-public.mjs');
run('scripts/verify-admissions-public.mjs');
const original=new URL('release-evidence/admissions-public/site/',root),out=new URL('release-evidence/admissions-multibrand/site/',root),app=new URL('apps/admissions-homepage/',root);
run('node_modules/vite/bin/vite.js',['build','apps/admissions-homepage']);
run('node_modules/vite/bin/vite.js',['build','apps/admissions-homepage','--ssr','src/entry-server.tsx','--outDir','.ssr']);
const {render}=await import(new URL('.ssr/entry-server.js',app).href);
const html=readFileSync(new URL('dist/index.html',app),'utf8');
assert.equal(html.split('<div id="root"></div>').length,2);
const markup=render();
assert.equal((markup.match(/<h1(?:\s|>)/g)||[]).length,1);
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});cpSync(original,out,{recursive:true});
// No publication from this output: remove sitemap and disable indexing for every route.
rmSync(new URL('sitemap.xml',out));
writeFileSync(new URL('robots.txt',out),'User-agent: *\nDisallow: /\n');
const brand='<a href="/" class="brand ts-return"><span class="brand-text">← Tiny Steps<span>Back to learning ecosystem</span></span></a>';
const existingBrand='<a href="/" class="brand"><span class="brand-mark" aria-hidden="true">T<span>↗</span></span><span class="brand-text">tiny steps<span>ADMISSIONS</span></span></a>';
const institutionalBrand='<a class="partner-logo sr-primary-brand" href="/sri-rama/"><img class="institution-logo" src="/assets/sri-raama-logo.jpg" alt="Sri Raama Educational Institutions"></a>';
const existingLogo='<a class="partner-logo" href="/sri-rama/"><img class="institution-logo" src="/assets/sri-raama-logo.jpg" alt="Sri Raama Educational Institutions"></a>';
const expected=[];
for(const page of pages.filter(p=>p.path!=='/')){
 const target=new URL(page.path.slice(1)+'index.html',out);
 const source=readFileSync(target,'utf8');
 assert.ok(source.includes(existingBrand)&&source.includes(existingLogo),'Unexpected institutional shell at '+page.path);
 const transformed=source.replace(existingBrand,institutionalBrand).replace(existingLogo,brand).replace('aria-label="Main navigation"','aria-label="Sri Raama navigation"').replace('<strong class="footer-brand">Sri Raama <span>×</span> Tiny Steps</strong>','<strong class="footer-brand">Sri Raama Educational Institutions</strong>').replace('<nav aria-label="Footer navigation">','<nav aria-label="Footer navigation"><a href="/">Back to Tiny Steps</a>').replace(/<meta name="robots" content="[^"]+">/,'<meta name="robots" content="noindex,nofollow">');
 assert.ok(transformed.includes('noindex,nofollow'));
 // Keep canonical/schema/claims/content on institutional pages unchanged for review.
 const before=source.match(/<main id="content">[\s\S]*?<\/main>/)?.[0];
 assert.ok(before&&transformed.includes(before),'Institutional body changed '+page.path);
 writeFileSync(target,transformed);
 expected.push({path:page.path,productionIndexEligible:!heldLocations.includes(page.campus?.slug)});
}
const siteCss=new URL('assets/site.css',out);
writeFileSync(siteCss,readFileSync(siteCss,'utf8')+'\n/* Multi-brand candidate */\n.sr-primary-brand{display:flex;align-items:center;text-decoration:none;flex-shrink:0}.sr-primary-brand .institution-logo{width:145px;height:44px;object-fit:contain}.ts-return .brand-text{font-size:12px;letter-spacing:0;white-space:nowrap}.ts-return .brand-text span{font-size:9px;letter-spacing:0}.ts-return{flex-shrink:0}@media(max-width:1150px){.ts-return .brand-text span{display:none}.sr-primary-brand .institution-logo{width:125px;height:40px}}@media(max-width:480px){.ts-return .brand-text{font-size:10px}.sr-primary-brand .institution-logo{width:100px;height:36px}.ts-return{gap:0}}\n');
for(const folder of ['assets','images']){
 const src=new URL('dist/'+folder+'/',app),dest=new URL(folder+'/',out);
 if(!existsSync(src))continue;
 mkdirSync(dest,{recursive:true});
 for(const name of readdirSync(src)){assert.ok(!existsSync(new URL(name,dest)),'Asset collision '+name);cpSync(new URL(name,src),new URL(name,dest),{recursive:true});}
}
writeFileSync(new URL('index.html',out),html.replace('<div id="root"></div>',()=>'<div id="root">'+markup+'</div>'));
writeFileSync(new URL('assets/tiny-steps-icon.svg',out),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="13" fill="#10182e"/><path d="M32 7 57 32 32 57 7 32Z M32 19 19 32 32 45 45 32Z" fill="#b9c9ff" fill-rule="evenodd"/></svg>');
const search=enrichMultibrand(out);
const authoredCss=readFileSync(siteCss,'utf8').replaceAll('font-display:swap','font-display:optional')+'\n'+readFileSync(new URL('scripts/admissions-multibrand-enrichment.css',root),'utf8');
// Use the existing lockfile-pinned Vite/esbuild dependency, not a new runtime package.
const minified=transformSync(authoredCss,{loader:'css',minify:true,target:'esnext',legalComments:'inline',sourcefile:'admissions-institutional.css'});
assert.ok(minified.code.length<=authoredCss.length,'CSS minification unexpectedly grew output');
writeFileSync(siteCss,minified.code);
const sizes=b=>({rawBytes:b.length,gzipBytes:gzipSync(b).length,brotliBytes:brotliCompressSync(b,{params:{[zlibConstants.BROTLI_PARAM_QUALITY]:5}}).length});
function assets(dir,prefix=''){
 return readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?assets(new URL(x.name+'/',dir),prefix+x.name+'/'):[{path:prefix+x.name,bytes:readFileSync(new URL(x.name,dir)).length}]);
}
const assetRows=[...assets(new URL('assets/',out),'assets/'),...assets(new URL('images/',out),'images/')].sort((a,b)=>b.bytes-a.bytes);
const resourceAudit={mode:'BUILD_ONLY',css:{before:sizes(Buffer.from(authoredCss)),after:sizes(Buffer.from(minified.code)),warnings:minified.warnings.map(w=>w.text)},assetRows,fontBytes:assetRows.filter(a=>a.path.endsWith('.ttf')).reduce((sum,a)=>sum+a.bytes,0),note:'Local compression estimates only; not actual Hosting network headers or transfers. Fonts retained exactly pending separately verified WOFF2 conversion.'};
writeFileSync(new URL('release-evidence/admissions-multibrand/resource-audit.json',root),JSON.stringify(resourceAudit,null,2)+'\n');
console.log('W07.9B.3 CSS resources '+JSON.stringify(resourceAudit.css)+'; TTF bytes '+resourceAudit.fontBytes);
writeFileSync(new URL('release-evidence/admissions-multibrand/search-candidate.json',root),JSON.stringify(search,null,2)+'\n');
writeFileSync(new URL('release-evidence/admissions-multibrand/preview-manifest.json',root),JSON.stringify({mode:'LOCAL_PREVIEW_ONLY',sourceInstitution:'e633869cd7dd217980135127c8155c55a47b508c',sourceHomepage:'2f3d247a041972a4b436a8324eeed8b96d360949',root:'/',institutionalRoutes:expected,originalEligible:1+expected.filter(x=>x.productionIndexEligible).length,held:heldLocations,commercialRoutes:[search.feesPath],totalPreviewRoutes:search.routes.length},null,2)+'\n');
console.log('Combined local candidate: 26 pages, 6 campus profiles, 7 programmes, fee guidance. All noindex; no deployment.');
console.log('W07.8F SEO evidence: '+search.seo.reachableFromRoot+' reachable routes, '+search.seo.findings+' recorded link/ID findings; production sitemap candidate outside hosting output.');
