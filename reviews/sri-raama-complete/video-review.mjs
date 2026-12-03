import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {homedir} from 'node:os';
import {join,dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
import {pages} from '../../scripts/admissions-public-content.mjs';
const dir=new URL('./',import.meta.url);
const routes=[...pages.filter(p=>p.path.startsWith('/sri-rama/')).map(p=>({path:p.path,title:p.title})),{path:'/sri-rama/fees/',title:'Fees'}];
const categories=['Institution overview','Student testimonial','Alumni testimonial','Academic leadership','Classroom learning','Sports','Yoga and wellbeing','Cultural values','Campus tour','Results'];
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
export function youtubeId(value){const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error('Use a valid HTTPS YouTube URL');let id;if(u.hostname==='youtu.be')id=u.pathname.slice(1);else if(['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname)){id=u.pathname==='/watch'?u.searchParams.get('v'):/^\/(shorts|embed|live)\//.test(u.pathname)?u.pathname.split('/')[2]:null;}if(!/^[A-Za-z0-9_-]{11}$/.test(id||''))throw Error('Invalid YouTube video ID');return id;}
export function validate(row){const id=youtubeId(row.url);const txt=(k,max)=>{if(typeof row[k]!=='string'||!row[k].trim()||row[k].length>max)throw Error('Required field: '+k);return row[k].trim()};const title=txt('title',160),summary=txt('summary',2500),category=txt('category',80),uploadedAt=txt('uploadedAt',40);if(!categories.includes(category))throw Error('Choose a category');if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/.test(uploadedAt)||!Number.isFinite(Date.parse(uploadedAt)))throw Error('Enter the original YouTube publication date and time with timezone');const duration=Number(row.duration);if(!Number.isInteger(duration)||duration<1||duration>86400)throw Error('Enter duration in seconds');if(!Array.isArray(row.routes)||!row.routes.length||row.routes.some(p=>!routes.some(r=>r.path===p)))throw Error('Select valid page placements');const rights=row.rights===true,preview=row.preview===true;if(preview&&!rights)throw Error('Confirm permission and review before preview placement');return {id,url:'https://www.youtube.com/watch?v='+id,title,summary,category,uploadedAt,duration,routes:[...new Set(row.routes)],rights,preview};}
const metadata=r=>({'@context':'https://schema.org','@type':'VideoObject',name:r.title,description:r.summary,thumbnailUrl:'https://i.ytimg.com/vi/'+r.id+'/hqdefault.jpg',uploadDate:r.uploadedAt,duration:'PT'+r.duration+'S',embedUrl:'https://www.youtube.com/embed/'+r.id});
const markup=(r)=>'<article class="sr-feature"><p class="sr-kicker">'+esc(r.category)+'</p><h3>'+esc(r.title)+'</h3><p>'+esc(r.summary)+'</p><p><time datetime="'+esc(r.uploadedAt)+'">'+esc(r.uploadedAt)+'</time></p><a class="sr-text-link" href="/sri-rama/videos/'+r.id+'/">Watch video</a></article>';
export function createVideoReview(file=join(homedir(),'.tinysteps','sri-raama-video-review.json')){
 function load(){try{const rows=JSON.parse(readFileSync(file,'utf8'));if(!Array.isArray(rows)||rows.length>250)throw Error('Invalid local catalogue');return rows.map(validate);}catch(e){if(e.code==='ENOENT')return [];throw e;}}
 function save(rows){mkdirSync(dirname(file),{recursive:true,mode:0o700});const tmp=file+'.'+randomUUID()+'.tmp';writeFileSync(tmp,JSON.stringify(rows,null,2)+'\n',{mode:0o600});renameSync(tmp,file);}
 const send=(res,headers,status,type,body,head=false)=>{res.writeHead(status,{...headers,'Content-Type':type});res.end(head?undefined:body);};
 const json=(res,h,status,data)=>send(res,h,status,'application/json; charset=utf-8',JSON.stringify(data));
 async function handle(req,res,headers){const u=new URL(req.url,'http://127.0.0.1'),p=u.pathname;if(!p.startsWith('/surya/videos/')&&!/^\/sri-rama\/videos\/[A-Za-z0-9_-]{11}\/$/.test(p))return false;
  const host=req.headers.host||'',allowed=/^(127\.0\.0\.1|localhost):\d+$/.test(host);if(!allowed){json(res,headers,403,{error:'Loopback host required'});return true;}
  const head=req.method==='HEAD',read=req.method==='GET'||head;
  try{
   if(p==='/surya/videos/api'){
    if(read){json(res,headers,200,{rows:load(),routes,categories});return true;}
    if(req.method!=='PUT'||req.headers.origin!=='http://'+host||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')){json(res,headers,403,{error:'Same-origin JSON required'});return true;}
    let body='';for await(const chunk of req){body+=chunk;if(body.length>1000000){json(res,headers,413,{error:'Too large'});return true;}}
    const data=JSON.parse(body);if(!Array.isArray(data)||data.length>250)throw Error('Invalid catalogue');const rows=data.map(validate);if(new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('Duplicate YouTube video');save(rows);json(res,headers,200,{rows});return true;
   }
   if(!read){json(res,headers,405,{error:'Read only'});return true;}
   if(p==='/surya/videos/'||p==='/surya/videos/index.html'){send(res,{...headers,'Content-Security-Policy':headers['Content-Security-Policy'].replace("connect-src 'none'","connect-src 'self'").replace("form-action 'none'","form-action 'self'")},200,'text/html; charset=utf-8',readFileSync(new URL('videos.html',dir)),head);return true;}
   if(p==='/surya/videos/app.js'||p==='/surya/videos/style.css'){const js=p.endsWith('.js');send(res,headers,200,js?'text/javascript; charset=utf-8':'text/css; charset=utf-8',readFileSync(new URL(js?'videos.js':'videos.css',dir)),head);return true;}
   const match=p.match(/^\/sri-rama\/videos\/([A-Za-z0-9_-]{11})\/$/),r=match&&load().find(x=>x.id===match[1]&&x.preview&&x.rights);
   if(!r){send(res,headers,404,'text/plain; charset=utf-8','Not found',head);return true;}
   const schema=JSON.stringify(metadata(r)).replaceAll('<','\\u003c');const html='<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+esc(r.title)+'</title><link rel="stylesheet" href="/surya/videos/style.css"><script type="application/ld+json">'+schema+'</script></head><body><main><a href="/sri-rama/">Sri Raama homepage</a><p class="eyebrow">Local watch-page review</p><h1>'+esc(r.title)+'</h1><iframe title="'+esc(r.title)+'" src="https://www.youtube-nocookie.com/embed/'+r.id+'" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><p>'+esc(r.summary)+'</p><p>Originally published: '+esc(r.uploadedAt)+' · '+r.duration+' seconds</p><a href="'+esc(r.url)+'">Watch on YouTube</a><p>This page is local and not indexable.</p></main></body></html>';
   send(res,{...headers,'Content-Security-Policy':headers['Content-Security-Policy']+"; frame-src https://www.youtube-nocookie.com"},200,'text/html; charset=utf-8',html,head);return true;
  }catch(e){json(res,headers,400,{error:e.message||'Invalid request'});return true;}
 }
 function render(html,path){const admin='<a href="/surya/videos/" class="sr-text-link">Video manager · local admin</a>';html=html.replace('</main>','<div class="wrap content">'+admin+'</div></main>');const rows=load().filter(r=>r.preview&&r.rights&&r.routes.includes(path));if(!rows.length)return html;const block='<section class="content-section sr-editorial-section" id="owner-mapped-videos"><div class="sr-editorial-heading"><p class="sr-kicker">Voices of Sri Raama</p><h2>Explore student and campus experiences.</h2></div><div class="sr-experience-grid">'+rows.map(markup).join('')+'</div></section>';const marker=/<section id="voices-of-sri-raama"[^>]*>[\s\S]*?<\/section>/;return marker.test(html)?html.replace(marker,m=>m.replace('</section>','<div class="sr-experience-grid">'+rows.map(markup).join('')+'</div></section>')):html.replace('</main>','<div class="wrap content">'+block+'</div></main>');}
 return {handle,render};
}
