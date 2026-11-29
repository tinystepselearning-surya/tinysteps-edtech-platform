import {readFileSync,writeFileSync,mkdirSync,rmSync,readdirSync,lstatSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../',import.meta.url)),read=p=>readFileSync(resolve(root,p),'utf8');
const source='infrastructure/admissions/hosted-review/',styles='infrastructure/admissions/emulator/',configPath='firebase.admissions-r01-preview.json';
export function buildReview(){
 const config=JSON.parse(read(configPath)),h=config.hosting;
 assert.deepEqual(Object.keys(config),['hosting']);
 assert.equal(h.site,'tiny-steps-admissions');assert.equal(h.public,'release-evidence/admissions-r01/site');
 assert.ok(!h.rewrites&&!h.redirects&&!h.predeploy&&!h.postdeploy);
 const headers=Object.fromEntries(h.headers[0].headers.map(x=>[x.key,x.value]));
 assert.equal(headers['X-Robots-Tag'],'noindex, nofollow, noarchive');assert.match(headers['Content-Security-Policy'],/connect-src 'none'/);
 const files=['index.html','review.css','review.js','robots.txt','404.html'];
 for(const f of files)assert.ok(lstatSync(resolve(root,source+f)).isFile()&&!lstatSync(resolve(root,source+f)).isSymbolicLink());
 const html=read(source+'index.html'),js=read(source+'review.js');
 assert.ok(!/<form\b|type=["']password|https?:\/\//i.test(html));assert.ok(!/\b(fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|sendBeacon)\s*(\(|\.)/.test(js));
 assert.match(html,/PUBLICLY ACCESSIBLE FICTIONAL PREVIEW/);assert.match(html,/not a functional backend/);
 const css=['portal.css','canonical-portal.css','institution-portal.css','academic-portal.css','crm-portal.css'].map(f=>read(styles+f)).join('\n');
 assert.ok(!/url\s*\(\s*['"]?https?:/i.test(css));
 const output=resolve(root,h.public);rmSync(output,{recursive:true,force:true});mkdirSync(output,{recursive:true});
 for(const f of files)writeFileSync(resolve(output,f),read(source+f));writeFileSync(resolve(output,'workspace.css'),css);
 const manifest={mode:'PREVIEW_ONLY',productionAuthorized:false,sourceBaseline:'0aa806ba4ffd28df95cb23853d41e49ac6a3e34f',site:h.site,configPath,files:readdirSync(output).sort().map(path=>({path,sha256:createHash('sha256').update(readFileSync(resolve(output,path))).digest('hex')}))};
 writeFileSync(resolve(output,'../manifest.json'),JSON.stringify(manifest,null,2)+'\n');return manifest;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(buildReview(),null,2));
