// Local-only preview server with path containment, explicit MIME types and no production credentials.
import {createServer} from 'node:http';
import {readFileSync,statSync} from 'node:fs';
import {resolve,extname,sep,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
const privateCss="#merit-scholarships{margin:32px 0 52px;padding:clamp(16px,3vw,32px);background:#f5f0e5;border:1px solid #ddd0b1;border-radius:20px;scroll-margin-top:100px}#merit-scholarships>.wrap{width:100%;max-width:none;margin:0;padding:0}#merit-scholarships .private-banner,#merit-scholarships .notice{padding:12px 16px;background:#fff8ea;color:#634b24;border:1px solid #e0d1ae;border-radius:8px;font-size:.85rem;margin:0 0 22px}#merit-scholarships .intro{max-width:850px;margin-bottom:22px}#merit-scholarships .kicker,#merit-scholarships .tag{display:block;font-size:.73rem;font-weight:750;letter-spacing:.07em;color:#79571c;text-transform:uppercase;margin-bottom:10px}#merit-scholarships h2{font-size:clamp(1.8rem,3.5vw,2.8rem);line-height:1.15;letter-spacing:-.035em}#merit-scholarships h3{font-size:1.3rem;line-height:1.3}#merit-scholarships .award-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}#merit-scholarships .award-card{background:white;border:1px solid #d9caa9;border-radius:12px;padding:16px}#merit-scholarships .award-card strong{display:block;color:#214563;font-size:clamp(1.65rem,4vw,2.8rem);line-height:1.2}#merit-scholarships .award-card span,#merit-scholarships .award-card small{display:block;font-size:.83rem}#merit-scholarships .fine{font-size:.82rem;margin:14px 0 20px}#merit-scholarships .split{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:20px 0}#merit-scholarships .panel{padding:clamp(16px,2.5vw,24px);background:white;border:1px solid #ddd0b1;border-radius:13px;min-width:0}#merit-scholarships .panel.dark{background:#173b52;color:white;border-color:#173b52}#merit-scholarships .panel.dark p,#merit-scholarships .panel.dark h3,#merit-scholarships .panel.dark small{color:white}#merit-scholarships .panel.dark .kicker{color:#f3d9a1}#merit-scholarships .steps{display:grid;gap:9px}#merit-scholarships .step{display:flex;align-items:center;gap:10px;border-top:1px solid #b6c3cb;padding-top:9px}#merit-scholarships .step>span{font-weight:700;font-size:.8rem}#merit-scholarships .step small{display:block}#merit-scholarships .cost-line{display:flex;flex-wrap:wrap;gap:7px;justify-content:space-between;padding:9px 0;border-top:1px solid #d9dfe1;font-size:.87rem}#merit-scholarships details{border-top:1px solid #d9dfe1;padding:10px 0}#merit-scholarships summary{cursor:pointer;font-weight:650}@media(max-width:760px){#merit-scholarships .award-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#merit-scholarships .split{grid-template-columns:1fr}}";
// Local owner markup is data, not executable HTML. Only balanced presentation
// tags and restricted class names are accepted; only the root may have an id.
export function validateOwnerFragment(value){
 const invalid=()=>{throw Error('Invalid offline owner section');};
 if(typeof value!=='string'||Buffer.byteLength(value)>65536)invalid();
 const markup=value.trim(),stack=[],allowed=new Set(['section','div','article','aside','p','h2','h3','h4','h5','strong','span','small','ul','ol','li','details','summary','em','b','i','br','table','thead','tbody','tr','th','td']);
 let offset=0,roots=0;
 for(const match of markup.matchAll(/<[^<>]*>/g)){
  const between=markup.slice(offset,match.index);if(/[<>]/.test(between)||(!stack.length&&between.trim()))invalid();
  const token=match[0],close=/^<\/([a-z]+)>$/.exec(token);
  if(close){if(stack.pop()!==close[1])invalid();}
  else{
   const open=/^<([a-z]+)((?:\s+(?:class="[A-Za-z0-9 _-]+"|id="merit-scholarships"))*)\s*\/?>$/.exec(token);
   if(!open||!allowed.has(open[1]))invalid();
   const attrs=[...open[2].matchAll(/\s+(class|id)="/g)].map(x=>x[1]);
   if(new Set(attrs).size!==attrs.length)invalid();
   if(!stack.length){if(++roots!==1||open[1]!=='section'||!attrs.includes('id'))invalid();}
   else if(attrs.includes('id'))invalid();
   if(open[1]==='br'){if(!stack.length)invalid();}
   else{if(token.endsWith('/>'))invalid();stack.push(open[1]);}
  }
  offset=match.index+token.length;
 }
 if(roots!==1||stack.length||markup.slice(offset).trim())invalid();
 return markup;
}
export function startPreview(port=4176,mode='multibrand',privateFragment=null){
 if(!['multibrand','smart-demo','hosting-demo'].includes(mode))throw Error('Unknown preview mode');
 if(privateFragment!==null){if(mode!=='multibrand')throw Error('Invalid offline owner section');privateFragment=validateOwnerFragment(privateFragment);}
 const root=fileURLToPath(new URL('../release-evidence/admissions-'+(mode==='hosting-demo'?'hosting-release':mode)+'/site/',import.meta.url));
 const config=mode==='hosting-demo'?JSON.parse(readFileSync(new URL('../firebase.admissions-multibrand-public.json',import.meta.url),'utf8')).hosting:null;
 const server=createServer((req,res)=>{
  const headers={'X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
  try{if(privateFragment&&(req.headers.host!=='127.0.0.1:'+server.address().port||req.headers['sec-fetch-site']==='cross-site')){res.writeHead(403,headers);return res.end();}if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,headers);return res.end();}const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);if(privateFragment&&path==='/__owner-review.css'){res.writeHead(200,{...headers,'Content-Type':'text/css; charset=utf-8'});return res.end(req.method==='HEAD'?undefined:privateCss);}if(config){Object.assign(headers,Object.fromEntries(config.headers.filter(h=>h.source==='**'||h.source===path||h.source.endsWith('/**')&&path.startsWith(h.source.slice(0,-2))).flatMap(h=>h.headers.map(x=>[x.key,x.value]))));headers['X-Robots-Tag']='noindex, nofollow';}let f=resolve(root,'.'+path);if(f!==resolve(root)&&!f.startsWith(resolve(root)+sep))throw Error('Outside site');if(statSync(f).isDirectory())f=resolve(f,'index.html');let bytes=readFileSync(f);if(privateFragment&&extname(f)==='.html'&&path.startsWith('/sri-rama/')&&bytes.includes('id="whole-student-life"')){const markup=bytes.toString('utf8');const section=/<section\b[^>]*\bid="whole-student-life"[^>]*>[\s\S]*?<\/section>/;if(!section.test(markup))throw Error('Missing owner insertion point');bytes=Buffer.from(markup.replace(section,m=>m+privateFragment).replace('</head>','<link rel="stylesheet" href="/__owner-review.css"></head>'));}res.writeHead(200,{...headers,'Content-Type':mime[extname(f)]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:bytes);}catch{res.writeHead(404,{...headers,'Content-Type':'text/html; charset=utf-8'});res.end(req.method==='HEAD'?undefined:readFileSync(resolve(root,'404.html')));}
 });
 return new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',()=>ok(server));});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const args=process.argv.slice(2);const mode=args[0]==='--smart-demo'?'smart-demo':'multibrand';if(args.length&&!(args.length===1&&args[0]==='--smart-demo')&&!(args.length===2&&args[0]==='--private-section'))throw Error('Usage: node scripts/serve-admissions-multibrand.mjs [--smart-demo | --private-section /absolute/path/to/section.html]');if(args[0]==='--private-section'&&!isAbsolute(args[1]))throw Error('Use an absolute local file path');const fragment=args[0]==='--private-section'?readFileSync(args[1],'utf8'):null;const server=await startPreview(4176,mode,fragment);console.log('Admissions '+mode+(fragment?' private owner':'')+' preview: http://127.0.0.1:'+server.address().port+'/sri-rama/');}
