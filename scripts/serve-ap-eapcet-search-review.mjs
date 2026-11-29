// Loopback-only static review. Explicit allowlist, no SPA fallback, no live deployment.
import {createServer} from 'node:http';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {apSearchRoutes} from '../packages/academy/site/ap-eapcet-search.mjs';
import {outputRoot} from './build-ap-eapcet-search-review.mjs';
const files=new Map([['/','index.html'],['/robots.txt','robots.txt'],['/ap-review.css','ap-review.css'],['/review-manifest.json','review-manifest.json']]);
for(const r of apSearchRoutes)files.set(r.path,r.path.slice(1)+'index.html');
if(!existsSync(join(outputRoot,'review-manifest.json')))throw Error('Run npm run build:ap-eapcet-search-review first');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.txt':'text/plain; charset=utf-8','.json':'application/json; charset=utf-8'};
const server=createServer((req,res)=>{
 res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'");
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
 let path;try{path=new URL(req.url,'http://127.0.0.1:4178').pathname;}catch{res.writeHead(400);res.end();return;}
 if(!path.endsWith('/')&&files.has(path+'/')){res.writeHead(308,{Location:path+'/'});res.end();return;}
 const file=files.get(path)??'404.html',status=files.has(path)?200:404;
 try{const data=readFileSync(join(outputRoot,file));res.writeHead(status,{'Content-Type':types[file.slice(file.lastIndexOf('.'))]??'application/octet-stream','Content-Length':data.length});res.end(req.method==='HEAD'?undefined:data);}
 catch{res.writeHead(500);res.end();}
});
server.listen(4178,'127.0.0.1',()=>console.log('AP search review: http://127.0.0.1:4178/ap-eapcet/'));
