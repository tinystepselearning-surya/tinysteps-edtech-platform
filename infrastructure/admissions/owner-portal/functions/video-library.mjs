import {withVerifiedOwnerRead,origin,project} from './owner-session.mjs';
export const categories=['Student testimonial','Alumni testimonial','Parent testimonial','Academic leadership','Classroom learning','Campus tour','Sports','Wellbeing','Cultural activities','Achievements','Institution overview'];
export const placements=['homepage','jee','neet','eapcet','mpc','bipc','mec','cec','campus-life','digital-learning','leadership','achievements','kukatpally','nizampet','mehdipatnam','gudimalkapur','miyapur-ac','miyapur-girls'];
const idPattern=/^[A-Za-z0-9_-]{11}$/;
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const text=(v,max,min=1)=>{if(typeof v!=='string'||v.trim().length<min||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))fail('Invalid text field');return v.trim();};
export function youtubeId(value){let u;try{u=new URL(text(value,500));}catch{fail('Enter a valid YouTube link');}if(u.protocol!=='https:'||u.username||u.password||u.port)fail('Use an HTTPS YouTube link');let id;if(u.hostname==='youtu.be')id=u.pathname.slice(1);else if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname))id=u.pathname==='/watch'?u.searchParams.get('v'): /^\/(?:shorts|embed|live)\/[^/]+\/?$/.test(u.pathname)?u.pathname.split('/')[2]:null;if(!idPattern.test(id??''))fail('Invalid YouTube video ID');return id;}
const keys=['url','title','summary','category','tags','placements','publishedAt','durationSeconds','language','speakerLabel','transcript','rightsConfirmed','metadataVerified','publicPlayableVerified','consentReference','placementSettings','chapters','metadataLanguage','translations'];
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
export function validateChapters(value=[],duration){
 if(!Array.isArray(value)||value.length>20)fail('Use at most 20 video chapters');
 let end=0;
 return value.map(c=>{
  if(!c||typeof c!=='object'||Array.isArray(c)||Object.keys(c).sort().join(',')!=='endSeconds,startSeconds,title'||!Number.isInteger(c.startSeconds)||!Number.isInteger(c.endSeconds)||c.startSeconds<end||c.startSeconds<0||c.endSeconds<=c.startSeconds||c.endSeconds>duration)fail('Chapters must be ordered, non-overlapping and within video duration');
  end=c.endSeconds;return {startSeconds:c.startSeconds,endSeconds:c.endSeconds,title:text(c.title,100)};
 });
}
const metadataLanguages=['en','te','hi'];
export function validateTranslations(value=[],primary='en'){
 if(!metadataLanguages.includes(primary)||!Array.isArray(value)||value.length>2)fail('Invalid metadata language or translations');
 const seen=new Set([primary]);
 return value.map(t=>{
  if(!t||typeof t!=='object'||Array.isArray(t)||Object.keys(t).sort().join(',')!=='language,summary,title'||!metadataLanguages.includes(t.language)||seen.has(t.language))fail('Choose distinct translation languages');
  seen.add(t.language);return {language:t.language,title:text(t.title,150),summary:text(t.summary,2000,20)};
 });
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
 return {id,url:'https://www.youtube.com/watch?v='+id,title,summary,category,tags,placements:mapped,placementSettings:validatePlacementSettings(mapped,input.placementSettings),publishedAt,durationSeconds,language,metadataLanguage:input.metadataLanguage??'en',translations:validateTranslations(input.translations,input.metadataLanguage??'en'),chapters:validateChapters(input.chapters,durationSeconds),speakerLabel:text(input.speakerLabel??'',100,0),transcript:text(input.transcript??'',16000,0),rightsConfirmed:input.rightsConfirmed,metadataVerified:input.metadataVerified,publicPlayableVerified:input.publicPlayableVerified,consentReference:text(input.consentReference??'',250,0)};
}
export const privatePath=(tenant,id)=>'tenants/'+tenant+'/admissionsVideos/'+id;
export const publicPath=id=>'admissionsPublishedVideos/'+id;
export function publicProjection(r){return {...Object.fromEntries(['id','url','title','summary','category','tags','placements','publishedAt','durationSeconds','language','speakerLabel','transcript','updatedAt'].map(k=>[k,r[k]])),placementSettings:validatePlacementSettings(r.placements,r.placementSettings),metadataLanguage:r.metadataLanguage??'en',translations:validateTranslations(r.translations,r.metadataLanguage??'en'),chapters:validateChapters(r.chapters,r.durationSeconds)};}
export function createVideoService({auth,db,publicationEnabled=false,now=()=>new Date(),credential='id-token'}){
 if(!['id-token','session-cookie'].includes(credential))throw Error('Unsupported video credential');
 const verify=credential==='session-cookie'?t=>auth.verifySessionCookie(t,true):t=>auth.verifyIdToken(t,true);
 // The authorization callback does not pass the transaction itself; bind it in the adapter without sharing mutable state.
 const transaction=(token,use)=>withVerifiedOwnerRead({token,verify,readTransaction:fn=>db.runTransaction(tx=>fn(Object.assign(path=>tx.get(db.doc(path)).then(s=>s.data()),{tx})))},(principal,read)=>use(principal,read,read.tx));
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
const clipUrl=(r,seconds)=>watch(r)+'?t='+seconds;
export function timestampOffset(value,duration){if(value===undefined)return null;if(typeof value!=='string'||!/^(?:0|[1-9]\d{0,4})$/.test(value)||Number(value)>=duration)fail('Invalid video timestamp');return Number(value);}
const json=v=>JSON.stringify(v).replaceAll('<','\\u003c');
export function videoObject(r){return {'@context':'https://schema.org','@type':'VideoObject',name:r.title,description:r.summary,thumbnailUrl:[thumb(r)],uploadDate:r.publishedAt,duration:duration(r),embedUrl:embed(r),url:watch(r),inLanguage:r.language,keywords:r.tags.join(', '),...(r.transcript?{transcript:r.transcript}:{}),...(r.durationSeconds>=30&&r.chapters?.length?{hasPart:r.chapters.map(c=>({'@type':'Clip',name:c.title,startOffset:c.startSeconds,endOffset:c.endSeconds,url:clipUrl(r,c.startSeconds)}))}:{})};}
const placementLabels={homepage:'Sri Raama overview',jee:'IIT-JEE',neet:'NEET-UG',eapcet:'EAPCET (TG & AP)',mpc:'MPC',bipc:'BiPC',mec:'MEC',cec:'CEC','campus-life':'Campus life','digital-learning':'Digital learning',leadership:'Leadership',achievements:'Achievements',kukatpally:'Kukatpally',nizampet:'Nizampet',mehdipatnam:'Mehdipatnam',gudimalkapur:'Gudimalkapur','miyapur-ac':'Miyapur AC','miyapur-girls':'Miyapur Girls'};
const placementUrl=p=>p==='homepage'?'/sri-raama/':p==='leadership'?'/sri-raama/about-us/':['jee','neet','eapcet','mpc','bipc','mec','cec'].includes(p)?'/sri-raama/programmes/'+p+'/':['campus-life','digital-learning','achievements'].includes(p)?'/sri-raama/'+p+'/':'/sri-raama/campuses/'+p+'/';
const languages={en:'English',te:'Telugu',hi:'Hindi',mul:'Multiple languages'};
const displayDuration=r=>Math.floor(r.durationSeconds/60)+':'+String(r.durationSeconds%60).padStart(2,'0');
const dateLabel=r=>r.publishedAt.slice(0,10);
const page=(title,description,canonical,body,meta='',robots='index,follow,max-image-preview:large')=>'<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+'</title><meta name="description" content="'+esc(description)+'"><meta name="robots" content="'+robots+'"><link rel="canonical" href="'+esc(canonical)+'"><link rel="stylesheet" href="/videos/sri-raama/style.css">'+meta+'</head><body class="video-page"><a class="video-skip" href="#video-main">Skip to content</a><header class="video-header"><a class="video-brand" href="/sri-raama/">Sri Raama <span>Educational Institutions</span></a><nav aria-label="Main navigation"><a href="'+videoRoot+'">Video library</a><a href="/sri-raama/programmes/">Programmes</a><a href="/sri-raama/apply/">Admissions</a></nav></header><main id="video-main" class="video-wrap">'+body+'</main><footer class="video-footer"><a href="/sri-raama/">Sri Raama Educational Institutions</a><span>Powered by Tiny Steps Academy · Learning without limits.</span></footer></body></html>';
const breadcrumb=label=>'<nav class="video-breadcrumb" aria-label="Breadcrumb"><a href="/sri-raama/">Sri Raama</a> / <a href="'+videoRoot+'">Videos</a>'+ (label?' / <span aria-current="page">'+esc(label)+'</span>':'')+'</nav>';
const contextual=r=>r.placements.filter(p=>placements.includes(p)).map(p=>'<a href="'+placementUrl(p)+'">'+esc(placementLabels[p])+'</a>').join('');
const timecode=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const chaptersHtml=r=>r.chapters?.length?'<section class="video-detail video-chapters"><h2>Key moments</h2><ol>'+r.chapters.map(c=>'<li><a href="'+esc(clipUrl(r,c.startSeconds))+'"><span>'+timecode(c.startSeconds)+'</span> '+esc(c.title)+'</a></li>').join('')+'</ol></section>':'';
const translationsHtml=r=>r.translations?.length?'<section class="video-detail"><h2>Additional language summaries</h2>'+r.translations.map(t=>'<section lang="'+t.language+'"><h3>'+esc(t.title)+'</h3><p>'+esc(t.summary)+'</p></section>').join('')+'</section>':'';
export function renderWatch(r,start=null){
 return page(r.title+' | Sri Raama',r.summary,watch(r),breadcrumb(r.title)+'<article class="video-watch"><p class="video-kicker">'+esc(r.category)+'</p><h1 lang="'+esc(r.metadataLanguage??'en')+'">'+esc(r.title)+'</h1><div class="video-player"><iframe title="'+esc(r.title)+'" src="'+embed(r)+(start===null?'':'?start='+start)+'" width="960" height="540" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><div class="video-meta"><span>'+esc(languages[r.language]??r.language)+'</span><span>'+displayDuration(r)+'</span><time datetime="'+esc(r.publishedAt)+'">'+esc(dateLabel(r))+'</time><a href="'+esc(r.url)+'">Watch on YouTube</a></div><section class="video-detail"><h2>About this video</h2><p lang="'+esc(r.metadataLanguage??'en')+'">'+esc(r.summary)+'</p>'+(r.speakerLabel?'<p class="video-speaker">'+esc(r.speakerLabel)+'</p>':'')+(r.tags.length?'<div class="video-tags">'+r.tags.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>':'')+(r.transcript?'<details class="video-transcript"><summary>Read the video transcript</summary><p>'+esc(r.transcript)+'</p></details>':'')+'</section>'+chaptersHtml(r)+translationsHtml(r)+'<section class="video-related"><h2>Explore related programmes and campus life</h2><div class="video-tags">'+contextual(r)+'</div><p><a href="'+videoRoot+'">Browse all videos</a></p></section><aside class="video-admission"><h2>Plan your next step</h2><p>Discuss your academic goals and campus preferences with admissions.</p><a class="video-button" href="/sri-raama/apply/">Explore admissions</a></aside></article>','<meta property="og:title" content="'+esc(r.title)+'"><meta property="og:description" content="'+esc(r.summary)+'"><meta property="og:image" content="'+thumb(r)+'"><meta property="og:type" content="video.other"><script type="application/ld+json">'+json(videoObject(r))+'</script>');
}
export const libraryPageSize=12;
export function libraryFilters(query={}){
 const result={q:'',category:'',language:'',placement:'',page:1};
 for(const k of Object.keys(result)){
  const val=query[k];if(val===undefined||val==='')continue;
  if(typeof val!=='string')fail('Invalid video filter');
  if(k==='q'){if(val.length>120||/[\u0000-\u001f]/.test(val))fail('Invalid search query');result.q=val.trim();}
  else if(k==='category'){if(!categories.includes(val))fail('Unknown video category');result.category=val;}
  else if(k==='language'){if(!Object.hasOwn(languages,val))fail('Unknown language');result.language=val;}
  else if(k==='placement'){if(!placements.includes(val))fail('Unknown placement');result.placement=val;}
  else if(k==='page'){if(!/^[1-9]\d{0,2}$/.test(val)||Number(val)>Math.ceil(500/libraryPageSize))fail('Invalid library page');result.page=Number(val);}
 }
 return result;
}
const normalize=s=>String(s).normalize('NFKC').toLocaleLowerCase('en-IN');
export function filterLibrary(rows,f){
 const terms=normalize(f.q).split(/\s+/).filter(Boolean);
 return rows.filter(r=>(!f.category||r.category===f.category)&&(!f.language||r.language===f.language)&&(!f.placement||r.placements.includes(f.placement))&&terms.every(t=>normalize([r.title,r.summary,r.category,r.speakerLabel,...r.tags,...(r.translations??[]).flatMap(t=>[t.title,t.summary]),...(r.chapters??[]).map(c=>c.title)].join(' ')).includes(t))).sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)||a.id.localeCompare(b.id));
}
const libraryHref=(f,page=1)=>{const q=new URLSearchParams();for(const k of ['q','category','language','placement'])if(f[k])q.set(k,f[k]);if(page>1)q.set('page',String(page));return videoRoot+(q.size?'?'+q.toString():'');};
const select=(name,label,options,value)=>'<label>'+label+'<select name="'+name+'"><option value="">All</option>'+options.map(([k,t])=>'<option value="'+esc(k)+'"'+(k===value?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
export function renderLibrary(rows,placement=null,filters=null){
 const f=filters??libraryFilters(placement?{placement}:{});
 const matches=filterLibrary(rows,f),pages=Math.max(1,Math.ceil(matches.length/libraryPageSize)),current=f.page;
 const slice=matches.slice((current-1)*libraryPageSize,current*libraryPageSize);
 const filtered=!!(f.q||f.category||f.language||f.placement||current>1);
 const form='<form class="video-filters" method="get" action="'+videoRoot+'"><label class="video-search">Search videos<input name="q" type="search" maxlength="120" value="'+esc(f.q)+'" placeholder="Topic, programme or experience"></label>'+select('category','Category',categories.map(c=>[c,c]),f.category)+select('language','Language',Object.entries(languages),f.language)+select('placement','Related page',Object.entries(placementLabels),f.placement)+'<div class="video-filter-actions"><button class="video-button" type="submit">Find videos</button><a href="'+videoRoot+'">Clear filters</a></div></form>';
 const cards=slice.map(r=>'<article class="video-library-card"><a href="'+watch(r)+'"><div class="video-library-thumbnail"><img src="'+thumb(r)+'" alt="" width="480" height="360" loading="lazy" decoding="async"><span class="video-play-icon" aria-hidden="true">▶</span><span class="video-duration">'+displayDuration(r)+'</span></div><p class="video-kicker">'+esc(r.category)+'</p><h2>'+esc(r.title)+'</h2></a><p class="video-card-meta">'+esc(languages[r.language]??r.language)+' · '+esc(dateLabel(r))+'</p><p class="video-card-summary">'+esc(r.summary.slice(0,240))+'</p></article>').join('');
 const pagination='<nav class="video-pagination" aria-label="Video library pages">'+(current>1?'<a href="'+esc(libraryHref(f,current-1))+'">Previous</a>':'')+'<span>Page '+current+' of '+pages+'</span>'+(current<pages?'<a href="'+esc(libraryHref(f,current+1))+'">Next</a>':'')+'</nav>';
 return page('Student testimonials & videos | Sri Raama','Explore reviewed student experiences, academic videos and campus life.',origin+videoRoot,breadcrumb('')+'<div class="video-intro"><p class="video-kicker">Student voices · Academic life</p><h1>Voices of Sri Raama</h1><p>Discover student experiences, academic journeys and campus life through our reviewed videos.</p></div>'+form+'<p class="video-count">'+matches.length+' video'+(matches.length===1?'':'s')+' found</p>'+(slice.length?'<div class="video-grid">'+cards+'</div>':'<p class="video-empty">No videos match these selections. <a href="'+videoRoot+'">View all videos</a>.</p>')+(pages>1||current>1?pagination:''),'',filtered?'noindex,follow':'index,follow,max-image-preview:large');
}
export const videoCss=`
*{box-sizing:border-box}.video-page{margin:0;background:#f4f7fb;color:#20364d;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;line-height:1.55}.video-page a{color:#234f83;text-underline-offset:3px}.video-page a:focus-visible,.video-page button:focus-visible,.video-page input:focus-visible,.video-page select:focus-visible,.video-page summary:focus-visible{outline:3px solid #416cb0;outline-offset:3px}.video-skip{position:absolute;left:12px;top:-100px;background:white;padding:12px;z-index:2}.video-skip:focus{top:12px}.video-header,.video-footer{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding:18px max(20px,calc((100vw - 1120px)/2));background:#fff;border-bottom:1px solid #dce5ef}.video-brand{font-size:1.18rem;font-weight:800;text-decoration:none}.video-brand span{font-size:.8rem;font-weight:500;display:block}.video-header nav{display:flex;gap:16px;flex-wrap:wrap;font-size:.9rem}.video-footer{border-top:1px solid #dce5ef;border-bottom:0;font-size:.8rem}.video-wrap{max-width:1160px;margin:auto;padding:20px 20px 44px;min-height:60vh}.video-breadcrumb{font-size:.78rem;color:#627387;overflow-wrap:anywhere;margin-bottom:20px}.video-kicker{font-size:.75rem;font-weight:750;color:#84546e;text-transform:uppercase;letter-spacing:.065em;margin:0 0 6px}.video-intro{margin-bottom:20px}.video-page h1{font-size:clamp(1.7rem,3vw,2.65rem);line-height:1.2;letter-spacing:-.035em;color:#153b65;margin:0 0 14px;overflow-wrap:anywhere}.video-page h2{font-size:1.18rem;line-height:1.35;color:#183b61;overflow-wrap:anywhere}.video-filters{display:grid;grid-template-columns:1.45fr 1fr 1fr 1fr;gap:12px;background:#fff;padding:16px;border:1px solid #dce5ef;border-radius:14px}.video-filters label{font-size:.8rem;font-weight:650;min-width:0}.video-filters input,.video-filters select{display:block;width:100%;font:inherit;padding:10px;margin-top:5px;border:1px solid #a9bdd1;border-radius:8px;background:white;color:#183b61;min-height:44px}.video-filter-actions{grid-column:1/-1;display:flex;gap:14px;align-items:center;flex-wrap:wrap}.video-button{display:inline-flex;align-items:center;min-height:44px;border:0;border-radius:8px;padding:10px 16px;background:#234f83;color:#fff!important;text-decoration:none;font:inherit;font-weight:650;cursor:pointer}.video-count,.video-card-meta{font-size:.83rem;color:#51667e}.video-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.video-library-card{border:1px solid #dce5ef;border-radius:14px;padding:12px;background:white;min-width:0}.video-library-card>a{text-decoration:none}.video-library-thumbnail{position:relative;aspect-ratio:16/9;background:#173651;display:grid;place-items:center;overflow:hidden;border-radius:9px}.video-library-thumbnail img{width:100%;height:100%;object-fit:contain}.video-play-icon,.video-duration{position:absolute;color:#fff;background:#142d46e8;padding:6px 10px;border-radius:7px}.video-play-icon{left:50%;top:50%;transform:translate(-50%,-50%);font-size:1.1rem}.video-duration{right:8px;bottom:8px;font-size:.75rem}.video-library-card .video-kicker{margin-top:12px}.video-library-card h2{margin:5px 0;font-size:1.04rem}.video-card-summary{font-size:.87rem;margin:8px 0;overflow-wrap:anywhere}.video-pagination{display:flex;justify-content:center;align-items:center;gap:16px;margin-top:24px;font-size:.9rem}.video-empty{padding:20px;background:white;border-radius:12px}.video-watch{max-width:960px;margin:auto}.video-player{aspect-ratio:16/9;background:#122d48;border-radius:14px;overflow:hidden}.video-player iframe{display:block;width:100%;height:100%;border:0}.video-meta{display:flex;align-items:center;gap:10px 18px;flex-wrap:wrap;margin:12px 0 20px;color:#52677b;font-size:.85rem}.video-detail,.video-related,.video-admission{background:white;border:1px solid #dce5ef;border-radius:14px;padding:18px;margin-top:16px}.video-detail h2,.video-related h2,.video-admission h2{margin:0 0 10px}.video-detail p{white-space:pre-wrap;overflow-wrap:anywhere}.video-tags{display:flex;gap:8px;flex-wrap:wrap}.video-tags span,.video-tags a{border:1px solid #d9e4f0;background:#f2f7fd;border-radius:999px;padding:5px 11px;font-size:.8rem;overflow-wrap:anywhere;max-width:100%}.video-transcript{border-top:1px solid #dce5ef;margin-top:16px;padding-top:12px}.video-transcript summary{font-weight:650;cursor:pointer}.video-admission{background:#e9f2fc}.video-chapters ol{list-style:none;padding:0;margin:0;display:grid;gap:6px}.video-chapters a{display:flex;gap:12px;align-items:center;padding:9px 0}.video-chapters a span{font-variant-numeric:tabular-nums;min-width:42px;font-weight:700}@media(max-width:900px){.video-filters{grid-template-columns:1fr 1fr}.video-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.video-wrap{padding:16px 12px 32px}.video-grid,.video-filters{grid-template-columns:1fr}.video-header,.video-footer{padding:14px 12px}.video-header nav{gap:10px}.video-detail,.video-related,.video-admission{padding:14px}}
`;
export function renderVideoSitemap(rows){
 const seen=new Set();
 for(const r of rows){if(!idPattern.test(r.id)||seen.has(r.id)||!Number.isInteger(r.durationSeconds)||r.durationSeconds<1||r.durationSeconds>28800||!Number.isFinite(Date.parse(r.publishedAt))||!Number.isFinite(Date.parse(r.updatedAt))||typeof r.title!=='string'||!r.title.trim()||typeof r.summary!=='string'||!r.summary.trim())throw Error('Invalid public video sitemap record');seen.add(r.id);}
 return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">'+rows.map(r=>'<url><loc>'+xml(watch(r))+'</loc><lastmod>'+xml(r.updatedAt)+'</lastmod><video:video><video:thumbnail_loc>'+xml(thumb(r))+'</video:thumbnail_loc><video:title>'+xml(r.title)+'</video:title><video:description>'+xml(r.summary)+'</video:description><video:player_loc>'+xml(embed(r))+'</video:player_loc><video:duration>'+r.durationSeconds+'</video:duration><video:publication_date>'+xml(r.publishedAt)+'</video:publication_date></video:video></url>').join('')+'</urlset>';}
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
   if(path===videoRoot+'style.css')return res.type('text/css').send(videoCss);
   if(path===videoRoot||path===videoRoot.slice(0,-1)||path===videoRoot+'sitemap.xml'){
    const snap=await db.collection('admissionsPublishedVideos').limit(501).get();if(snap.size>500)throw Error('Catalogue limit');
    const rows=snap.docs.map(d=>publicProjection(d.data())).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt));
    if(path.endsWith('sitemap.xml'))return res.type('application/xml').send(renderVideoSitemap(rows));
    let f;try{f=libraryFilters(req.query??{});}catch{return res.set('X-Robots-Tag','noindex').status(400).send('Invalid video filter');}
    if(f.q||f.category||f.language||f.placement||f.page>1)res.set('X-Robots-Tag','noindex, follow');
    if(f.page>Math.max(1,Math.ceil(filterLibrary(rows,f).length/libraryPageSize)))return missing();
    // Only the read-only library's native GET form may submit to this origin.
    res.set('Content-Security-Policy',"default-src 'none'; style-src 'self'; img-src https://i.ytimg.com; frame-src 'none'; script-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    return res.type('html').send(renderLibrary(rows,null,f));
   }
   const match=/^\/videos\/sri-raama\/([A-Za-z0-9_-]{11})\/?$/.exec(path);if(!match)return missing();
   const snap=await db.doc(publicPath(match[1])).get();if(!snap.exists)return missing();
   const row=publicProjection(snap.data());let start;try{start=timestampOffset(req.query?.t,row.durationSeconds);}catch{return res.set('X-Robots-Tag','noindex').status(400).send('Invalid video timestamp');}
   return res.type('html').send(renderWatch(row,start));
  }catch{return res.set('X-Robots-Tag','noindex').status(503).send('Temporarily unavailable');}
 };
}
