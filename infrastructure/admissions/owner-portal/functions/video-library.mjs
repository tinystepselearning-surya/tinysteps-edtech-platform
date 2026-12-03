import {withVerifiedOwnerRead,origin,project} from './owner-session.mjs';
export const categories=['Student testimonial','Alumni testimonial','Parent testimonial','Academic leadership','Classroom learning','Campus tour','Sports','Wellbeing','Cultural activities','Achievements','Institution overview'];
export const placements=['homepage','jee','neet','eapcet','mpc','bipc','mec','cec','campus-life','digital-learning','leadership','achievements','kukatpally','nizampet','mehdipatnam','gudimalkapur','miyapur-ac','miyapur-girls'];
const idPattern=/^[A-Za-z0-9_-]{11}$/;
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const text=(v,max,min=1)=>{if(typeof v!=='string'||v.trim().length<min||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))fail('Invalid text field');return v.trim();};
export function youtubeId(value){let u;try{u=new URL(text(value,500));}catch{fail('Enter a valid YouTube link');}if(u.protocol!=='https:'||u.username||u.password||u.port)fail('Use an HTTPS YouTube link');let id;if(u.hostname==='youtu.be')id=u.pathname.slice(1);else if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname))id=u.pathname==='/watch'?u.searchParams.get('v'): /^\/(?:shorts|embed|live)\/[^/]+\/?$/.test(u.pathname)?u.pathname.split('/')[2]:null;if(!idPattern.test(id??''))fail('Invalid YouTube video ID');return id;}
const keys=['url','title','summary','category','tags','placements','publishedAt','durationSeconds','language','speakerLabel','transcript','rightsConfirmed','metadataVerified','publicPlayableVerified','consentReference','placementSettings'];
// Lower priority number appears first; featured always precedes ordinary cards.
export function validatePlacementSettings(mapped,settings){
 if(!Array.isArray(mapped)||mapped.length>placements.length||mapped.some(x=>!placements.includes(x)))fail('Invalid placements');
 const unique=[...new Set(mapped)];
 if(settings===undefined)return unique.map(placement=>({placement,featured:false,priority:100}));
 if(!Array.isArray(settings)||settings.length!==unique.length)fail('Each selected placement needs one display setting');
 const seen=new Set();
 for(const x of settings){if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='featured,placement,priority'||!unique.includes(x.placement)||seen.has(x.placement)||typeof x.featured!=='boolean'||!Number.isInteger(x.priority)||x.priority<1||x.priority>999)fail('Invalid placement display setting');seen.add(x.placement);}
 return unique.map(placement=>({...settings.find(x=>x.placement===placement)}));
}
export const placementPath=placement=>'admissionsVideoPlacements/'+placement;
export function placementCards(rows,placement){
 if(!placements.includes(placement))fail('Invalid placement');
 return rows.filter(r=>r.placements.includes(placement)).map(r=>{
  const setting=validatePlacementSettings(r.placements,r.placementSettings).find(x=>x.placement===placement);
  return {id:r.id,title:r.title,summary:r.summary.slice(0,240),category:r.category,durationSeconds:r.durationSeconds,publishedAt:r.publishedAt,featured:setting.featured,priority:setting.priority};
 }).sort((a,b)=>Number(b.featured)-Number(a.featured)||a.priority-b.priority||Date.parse(b.publishedAt)-Date.parse(a.publishedAt)||a.id.localeCompare(b.id)).slice(0,8);
}
export function validateVideo(input,now=new Date()){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!keys.includes(k)))fail('Invalid video fields');
 const id=youtubeId(input.url),title=text(input.title,150),summary=text(input.summary,2000,20),category=text(input.category,80);
 if(!categories.includes(category))fail('Choose a category');
 if(!Array.isArray(input.tags)||input.tags.length>15||!Array.isArray(input.placements)||input.placements.length>placements.length||input.placements.some(x=>!placements.includes(x)))fail('Invalid tags or placements');
 const tags=[...new Set(input.tags.map(x=>text(x,60)))],mapped=[...new Set(input.placements)];
 const publishedAt=text(input.publishedAt,35);if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/.test(publishedAt)||!Number.isFinite(Date.parse(publishedAt))||Date.parse(publishedAt)>now.getTime())fail('Enter the original YouTube publication time with timezone');
 const [y,m,d]=publishedAt.slice(0,10).split('-').map(Number);const day=new Date(Date.UTC(y,m-1,d));if(day.getUTCFullYear()!==y||day.getUTCMonth()!==m-1||day.getUTCDate()!==d||Number(publishedAt.slice(11,13))>23||Number(publishedAt.slice(14,16))>59)fail('Invalid publication date or time');
 const durationSeconds=input.durationSeconds;if(!Number.isInteger(durationSeconds)||durationSeconds<1||durationSeconds>28800)fail('Duration must be 1–28800 seconds');
 const language=text(input.language,20);if(!['en','te','hi','mul'].includes(language))fail('Choose a language');
 for(const k of ['rightsConfirmed','metadataVerified','publicPlayableVerified'])if(typeof input[k]!=='boolean')fail('Invalid verification field');
 return {id,url:'https://www.youtube.com/watch?v='+id,title,summary,category,tags,placements:mapped,placementSettings:validatePlacementSettings(mapped,input.placementSettings),publishedAt,durationSeconds,language,speakerLabel:text(input.speakerLabel??'',100,0),transcript:text(input.transcript??'',16000,0),rightsConfirmed:input.rightsConfirmed,metadataVerified:input.metadataVerified,publicPlayableVerified:input.publicPlayableVerified,consentReference:text(input.consentReference??'',250,0)};
}
export const privatePath=(tenant,id)=>'tenants/'+tenant+'/admissionsVideos/'+id;
export const publicPath=id=>'admissionsPublishedVideos/'+id;
export function publicProjection(r){return {...Object.fromEntries(['id','url','title','summary','category','tags','placements','publishedAt','durationSeconds','language','speakerLabel','transcript','updatedAt'].map(k=>[k,r[k]])),placementSettings:validatePlacementSettings(r.placements,r.placementSettings)};}
export function createVideoService({auth,db,publicationEnabled=false,now=()=>new Date()}){
 // The authorization callback does not pass the transaction itself; bind it in the adapter without sharing mutable state.
 const transaction=(token,use)=>withVerifiedOwnerRead({token,verify:t=>auth.verifyIdToken(t,true),readTransaction:fn=>db.runTransaction(tx=>fn(Object.assign(path=>tx.get(db.doc(path)).then(s=>s.data()),{tx})))},(principal,read)=>use(principal,read,read.tx));
 return async(token,input)=>{
  if(!input||typeof input!=='object'||Array.isArray(input))fail('Invalid request');
  if(input.op==='list')return transaction(token,async(p,read,tx)=>{const snap=await tx.get(db.collection('tenants/'+p.tenantId+'/admissionsVideos').limit(501));if(snap.size>500)fail('Catalogue limit reached',409);return {rows:snap.docs.map(d=>d.data()).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)),publicationEnabled};});
  if(!['save','publish','unpublish','remap'].includes(input.op))fail('Unknown action');
  const row=input.op==='save'?validateVideo(input.video,now()):null,id=row?.id??input.id;
  if(!idPattern.test(id??'')||!Number.isInteger(input.revision)||input.revision<0)fail('Invalid video revision');
  return transaction(token,async(p,read,tx)=>{
   const path=privatePath(p.tenantId,id),existing=await read(path),shared=await read(publicPath(id));
   if((existing?.revision??0)!==input.revision)fail('Record changed; reload before saving',409);
   if(shared&&shared.tenantId!==p.tenantId)fail('Video already belongs to another catalogue',409);
   const stamp=now().toISOString();let next,publicNext=null,changePublic=false;
   if(input.op==='save'){
    if(existing?.status==='published')fail('Unpublish before editing',409);
    if(!existing){const count=await tx.get(db.collection('tenants/'+p.tenantId+'/admissionsVideos').limit(500));if(count.size>=500)fail('Catalogue limit reached',409);}
    next={...row,status:'draft',revision:input.revision+1,createdAt:existing?.createdAt??stamp,updatedAt:stamp,createdBy:existing?.createdBy??p.personId,updatedBy:p.personId};
   }else{
    if(!existing)fail('Video not found',404);
    if(input.op==='publish'){
     if(!publicationEnabled)fail('Public publishing is not enabled',409);
     if(!existing.rightsConfirmed||!existing.metadataVerified||!existing.publicPlayableVerified||!existing.consentReference||!existing.placements.length)fail('Confirm metadata, playability, publication rights, consent and placements before publishing',409);
     next={...existing,status:'published',revision:existing.revision+1,updatedAt:stamp,updatedBy:p.personId};
     publicNext=publicProjection(next);changePublic=true;
    }else if(input.op==='remap'){
     if(Object.keys(input).some(k=>!['op','id','revision','placements','placementSettings'].includes(k)))fail('Only placement fields may be changed');
     const settings=validatePlacementSettings(input.placements,input.placementSettings),mapped=settings.map(x=>x.placement);
     if(existing.status==='published'&&(!publicationEnabled||!mapped.length))fail('Unpublish before removing all placements or changing a disabled publication',409);
     next={...existing,placements:mapped,placementSettings:settings,revision:existing.revision+1,updatedAt:stamp,updatedBy:p.personId};
     if(existing.status==='published'){if(!shared)fail('Public record unavailable',409);publicNext=publicProjection(next);changePublic=true;}
    }else{
     next={...existing,status:'draft',revision:existing.revision+1,updatedAt:stamp,updatedBy:p.personId};
     changePublic=!!shared;
    }
   }
   if(changePublic){
    // Read catalogue once before writes; atomically maintain small per-placement feeds.
    const snap=await tx.get(db.collection('admissionsPublishedVideos').limit(501));
    if(snap.size>500||(!shared&&publicNext&&snap.size>=500))fail('Public catalogue limit reached',409);
    const rows=snap.docs.map(d=>publicProjection(d.data())).filter(r=>r.id!==id);
    if(publicNext)rows.push(publicNext);
    const affected=new Set([...(shared?.placements??[]),...(publicNext?.placements??[])]);
    for(const label of affected){const cards=placementCards(rows,label);tx.set(db.doc(placementPath(label)),{version:1,placement:label,cards,updatedAt:stamp});}
    if(publicNext)tx.set(db.doc(publicPath(id)),{...publicNext,tenantId:p.tenantId});else tx.delete(db.doc(publicPath(id)));
   }
   tx.set(db.doc(path),next);
   return {row:next};
  });
 };
}
export async function handleVideoAdmin(req,res,service){
 res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive','Referrer-Policy':'no-referrer'});
 const match=/^Bearer ([A-Za-z0-9_.-]{1,8192})$/.exec(req.get('authorization')??'');
 if(req.method!=='POST'||req.path!=='/surya/api/videos'||req.get('origin')!==origin||!match||!/^application\/json(?:;|$)/i.test(req.get('content-type')??''))return res.status(403).json({error:'Access unavailable'});
 if(!req.rawBody||req.rawBody.length>65536)return res.status(413).json({error:'Request too large'});
 try{return res.status(200).json(await service(match[1],req.body));}catch(e){return res.status([400,404,409].includes(e.status)?e.status:403).json({error:[400,404,409].includes(e.status)?e.message:'Access unavailable'});}
}
export const videoRoot='/videos/sri-raama/';
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const xml=v=>esc(v);
const thumb=r=>'https://i.ytimg.com/vi/'+r.id+'/hqdefault.jpg';
const embed=r=>'https://www.youtube.com/embed/'+r.id;
const watch=r=>origin+videoRoot+r.id+'/';
const duration=r=>'PT'+r.durationSeconds+'S';
const json=v=>JSON.stringify(v).replaceAll('<','\\u003c');
export function videoObject(r){return {'@context':'https://schema.org','@type':'VideoObject',name:r.title,description:r.summary,thumbnailUrl:[thumb(r)],uploadDate:r.publishedAt,duration:duration(r),embedUrl:embed(r),url:watch(r),inLanguage:r.language,keywords:r.tags.join(', '),...(r.transcript?{transcript:r.transcript}:{})};}
const page=(title,description,canonical,body,meta='')=>'<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+'</title><meta name="description" content="'+esc(description)+'"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="'+esc(canonical)+'"><link rel="stylesheet" href="/assets/site.css"><link rel="stylesheet" href="/videos/sri-raama/style.css">'+meta+'</head><body><main class="wrap content"><p><a href="/sri-raama/">Sri Raama Educational Institutions</a> · <a href="'+videoRoot+'">Video library</a></p>'+body+'</main></body></html>';
export function renderWatch(r){return page(r.title+' | Sri Raama',r.summary,watch(r),'<h1>'+esc(r.title)+'</h1><iframe title="'+esc(r.title)+'" src="'+embed(r)+'" width="960" height="540" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><p><a href="'+esc(r.url)+'">Watch on YouTube</a></p><p>'+esc(r.summary)+'</p><p>'+esc(r.category)+' · '+esc(r.speakerLabel)+' · <time datetime="'+esc(r.publishedAt)+'">'+esc(r.publishedAt)+'</time> · '+Math.floor(r.durationSeconds/60)+' min '+r.durationSeconds%60+' sec</p><p>'+esc(r.tags.join(' · '))+'</p>'+(r.transcript?'<details><summary>Video transcript</summary><p>'+esc(r.transcript)+'</p></details>':'')+'<p><a href="/sri-raama/apply/">Explore admissions</a></p>','<meta property="og:title" content="'+esc(r.title)+'"><meta property="og:description" content="'+esc(r.summary)+'"><meta property="og:image" content="'+thumb(r)+'"><meta property="og:type" content="video.other"><script type="application/ld+json">'+json(videoObject(r))+'</script>');}
export function renderLibrary(rows,placement=null){return page('Student testimonials & videos | Sri Raama','Explore reviewed student experiences, academic videos and campus life.',origin+videoRoot,'<h1>Voices of Sri Raama</h1>'+ (placement?'<p><a href="'+videoRoot+'">View all videos</a> · '+esc(placement)+'</p>':'')+'<div class="video-grid">'+rows.map(r=>'<article><a href="'+watch(r)+'"><img src="'+thumb(r)+'" alt="'+esc(r.title)+'" width="480" height="360" loading="lazy"><h2>'+esc(r.title)+'</h2></a><p>'+esc(r.category)+' · '+esc(r.summary)+'</p></article>').join('')+'</div>');}
export function renderVideoSitemap(rows){return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">'+rows.map(r=>'<url><loc>'+xml(watch(r))+'</loc><lastmod>'+xml(r.updatedAt)+'</lastmod><video:video><video:thumbnail_loc>'+xml(thumb(r))+'</video:thumbnail_loc><video:title>'+xml(r.title)+'</video:title><video:description>'+xml(r.summary)+'</video:description><video:player_loc>'+xml(embed(r))+'</video:player_loc><video:duration>'+r.durationSeconds+'</video:duration><video:publication_date>'+xml(r.publishedAt)+'</video:publication_date></video:video></url>').join('')+'</urlset>';}
export function createPublicVideoHandler({db,enabled=false}){
 return async(req,res)=>{
  res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'self'; img-src https://i.ytimg.com; frame-src https://www.youtube.com; script-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'","Referrer-Policy":"strict-origin-when-cross-origin"});
  const missing=()=>res.set('X-Robots-Tag','noindex').status(404).send('Not found');
  if(!enabled||!['GET','HEAD'].includes(req.method))return missing();
  try{
   const path=req.path;
   if(path===videoRoot+'feed.json'){
    res.set('X-Robots-Tag','noindex, nofollow');
    const label=req.query?.placement;if(typeof label!=='string'||!placements.includes(label))return res.status(400).json({error:'Invalid placement'});
    const snap=await db.doc(placementPath(label)).get(),data=snap.data();
    return res.json({placement:label,cards:data?.version===1&&data.placement===label?data.cards:[]});
   }
   if(path===videoRoot+'style.css')return res.type('text/css').send('main.wrap{max-width:1050px;margin:auto;padding:24px}iframe{display:block;width:100%;height:auto;aspect-ratio:16/9;border:0;background:#122d48}.video-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px}.video-grid article{padding:14px;border:1px solid #dce5ef;border-radius:12px}.video-grid img{width:100%;height:auto;aspect-ratio:4/3;object-fit:contain}h1{overflow-wrap:anywhere}p{white-space:pre-wrap;overflow-wrap:anywhere}');
   if(path===videoRoot||path===videoRoot.slice(0,-1)||path===videoRoot+'sitemap.xml'){
    const snap=await db.collection('admissionsPublishedVideos').limit(501).get();if(snap.size>500)throw Error('Catalogue limit');
    const rows=snap.docs.map(d=>publicProjection(d.data())).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt));
    if(path.endsWith('sitemap.xml'))return res.type('application/xml').send(renderVideoSitemap(rows));
    const placement=typeof req.query?.placement==='string'&&placements.includes(req.query.placement)?req.query.placement:null;
    if(placement)res.set('X-Robots-Tag','noindex, follow');
    return res.type('html').send(renderLibrary(placement?rows.filter(r=>r.placements.includes(placement)):rows,placement));
   }
   const match=/^\/videos\/sri-raama\/([A-Za-z0-9_-]{11})\/?$/.exec(path);if(!match)return missing();
   const snap=await db.doc(publicPath(match[1])).get();if(!snap.exists)return missing();
   return res.type('html').send(renderWatch(publicProjection(snap.data())));
  }catch{return res.set('X-Robots-Tag','noindex').status(503).send('Temporarily unavailable');}
 };
}
