// Local-only preview server with path containment, explicit MIME types and no production credentials.
import {createServer} from 'node:http';
import {readFileSync,statSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
export function startPreview(port=4176,mode='multibrand'){
 if(!['multibrand','smart-demo','hosting-demo'].includes(mode))throw Error('Unknown preview mode');
 const root=fileURLToPath(new URL('../release-evidence/admissions-'+(mode==='hosting-demo'?'hosting-release':mode)+'/site/',import.meta.url));
 const config=mode==='hosting-demo'?JSON.parse(readFileSync(new URL('../firebase.admissions-multibrand-public.json',import.meta.url),'utf8')).hosting:null;
 const server=createServer((req,res)=>{
  const headers={'X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
  try{if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,headers);return res.end();}const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);if(config){Object.assign(headers,Object.fromEntries(config.headers.filter(h=>h.source==='**'||h.source===path||h.source.endsWith('/**')&&path.startsWith(h.source.slice(0,-2))).flatMap(h=>h.headers.map(x=>[x.key,x.value]))));headers['X-Robots-Tag']='noindex, nofollow';}let f=resolve(root,'.'+path);if(f!==resolve(root)&&!f.startsWith(resolve(root)+sep))throw Error('Outside site');if(statSync(f).isDirectory())f=resolve(f,'index.html');const bytes=readFileSync(f);res.writeHead(200,{...headers,'Content-Type':mime[extname(f)]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:bytes);}catch{res.writeHead(404,{...headers,'Content-Type':'text/html; charset=utf-8'});res.end(req.method==='HEAD'?undefined:readFileSync(resolve(root,'404.html')));}
 });
 return new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',()=>ok(server));});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const mode=process.argv[2]==='--smart-demo'?'smart-demo':'multibrand';const server=await startPreview(4176,mode);console.log('Admissions '+mode+' preview: http://127.0.0.1:'+server.address().port+'/');}
