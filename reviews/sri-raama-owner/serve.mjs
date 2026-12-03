import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const page=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const args=process.argv.slice(2);
if(args.length!==0 && (args.length!==2 || args[0]!=='--private-section')) throw new Error('Usage: node reviews/sri-raama-owner/serve.mjs [--private-section /absolute/path/to/owner-section.html]');
let html=page;
if(args.length){
 const fragment=readFileSync(args[1],'utf8');
 if(!fragment.includes('id="merit-scholarships"') || /<(?:script|form|iframe|object|embed|input|textarea)\b/i.test(fragment)) throw new Error('Unexpected private review fragment');
 html=html.replace('<!-- OWNER_PRIVATE_SECTION -->',()=>fragment).replace('<!-- OWNER_PRIVATE_NAV -->','<a href="#merit-scholarships">Merit scholars</a>');
}
const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow, noarchive','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff'};
const server=createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});return res.end();}
 if(!['/','/index.html','/sri-raama/'].includes(req.url)){res.writeHead(404,{'Cache-Control':'no-store'});return res.end('Not found');}
 res.writeHead(200,headers);res.end(req.method==='HEAD'?undefined:html);
});
server.listen(4188,'127.0.0.1',()=>console.log('Sri Raama owner review: http://127.0.0.1:4188/ — local only'));
