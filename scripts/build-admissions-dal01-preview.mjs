// Generate a separate local-only preview, never the production Hosting output.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {base,previewRoutes,renderPreview,previewCss} from './admissions-dal01-preview.mjs';
const output=fileURLToPath(new URL('../release-evidence/admissions-dal01-preview/site/',import.meta.url));
rmSync(output,{recursive:true,force:true});
mkdirSync(resolve(output,'assets'),{recursive:true});
for(const path of previewRoutes){
 assert.match(path,/^\/(?:[a-z0-9-]+\/)+$/);
 const target=resolve(output,path.slice(1),'index.html');
 mkdirSync(dirname(target),{recursive:true});
 writeFileSync(target,renderPreview(path));
}
writeFileSync(resolve(output,'assets/dal01.css'),previewCss);
writeFileSync(resolve(output,'robots.txt'),'User-agent: *\nDisallow: /\n');
writeFileSync(resolve(output,'index.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow,noarchive"><title>DAL01 preview</title></head><body><h1>DAL01 editorial preview</h1><a href="'+base+'">Open Academic Insights</a></body></html>');
console.log('DAL01: '+previewRoutes.length+' editorial routes, local-only, no sitemap or deployment. '+output);
