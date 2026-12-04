import test from 'node:test';
import assert from 'node:assert/strict';
import {buildOwnerRecords} from '../infrastructure/admissions/production/owner-bootstrap-plan.mjs';
import {project,origin} from '../infrastructure/admissions/owner-portal/functions/owner-session.mjs';
import {createVideoCookieHandler,videoSessionRoutes} from '../infrastructure/admissions/owner-portal/functions/video-cookie-session.mjs';
import {createVideoService,validateVideo,youtubeId,publicPath,privatePath,publicProjection,placementPath,placementCards,validatePlacementSettings,validateChapters,validateTranslations,timestampOffset,videoObject,libraryFilters,filterLibrary,libraryPageSize,renderWatch,renderVideoSitemap,renderLibrary,handleVideoAdmin,createPublicVideoHandler} from '../infrastructure/admissions/owner-portal/functions/video-library.mjs';
const now=()=>new Date('2026-12-03T10:00:00Z');
const input={url:'https://youtu.be/4UbnfQrZCCo',title:'Synthetic student experience',summary:'Synthetic summary for a test only.',category:'Student testimonial',tags:['JEE','Hyderabad'],placements:['homepage','jee'],publishedAt:'2026-01-01T09:30:00+05:30',durationSeconds:135,language:'en',speakerLabel:'',transcript:'Synthetic transcript',rightsConfirmed:true,metadataVerified:true,publicPlayableVerified:true,consentReference:'PRIVATE-REFERENCE'};
function fixture(publicationEnabled=true){
 const uid='sample-owner',docs=new Map(buildOwnerRecords({uid,displayName:'Sample Owner',at:now()}).map(x=>[x.path,x.data])),tenant=docs.get('config/admissions-owner-bootstrap-v1').value.tenantId;
 const token={uid,aud:project,email_verified:true,firebase:{sign_in_provider:'password'}};
 const doc=path=>({path,get:async()=>snapshot(path)}),snapshot=path=>({exists:docs.has(path),data:()=>structuredClone(docs.get(path))});
 const collection=path=>({limit:n=>({path,n,query:true,get:async()=>query(path,n)})}),query=(path,n)=>{const rows=[...docs.keys()].filter(k=>k.startsWith(path+'/')&&k.slice(path.length+1).indexOf('/')<0).slice(0,n);return {size:rows.length,docs:rows.map(snapshot)}};
 const db={doc,collection,runTransaction:async fn=>{const changes=[];let writing=false;const tx={get:async ref=>{assert.equal(writing,false,'Read after write');return ref.query?query(ref.path,ref.n):snapshot(ref.path)},set(ref,data){writing=true;changes.push(()=>docs.set(ref.path,structuredClone(data)))},delete(ref){writing=true;changes.push(()=>docs.delete(ref.path))}};const out=await fn(tx);changes.forEach(f=>f());return out}};
 const auth={verifyIdToken:async(t,revoked)=>{assert.equal(revoked,true);if(t!=='valid')throw Error('Invalid token');return token;}};
 return {docs,tenant,token,db,service:createVideoService({auth,db,publicationEnabled,now})};
}
test('valid metadata and strict source URL',()=>{
 assert.equal(youtubeId(input.url),'4UbnfQrZCCo');assert.equal(validateVideo(input,now()).url,'https://www.youtube.com/watch?v=4UbnfQrZCCo');
 for(const url of ['https://youtube.com.evil.example/watch?v=4UbnfQrZCCo','http://youtu.be/4UbnfQrZCCo','https://user@youtu.be/4UbnfQrZCCo'])assert.throws(()=>youtubeId(url));
 for(const change of [{publishedAt:'2026-02-30T09:00:00+05:30'},{publishedAt:'2027-01-01T00:00:00Z'},{durationSeconds:0},{placements:['unapproved']},{tags:Array(16).fill('x')},{extra:'unexpected'}])assert.throws(()=>validateVideo({...input,...change},now()));
});
test('owner-only draft, revision conflict, publication projection and withdrawal',async()=>{
 const f=fixture(),id=youtubeId(input.url),privateDoc=privatePath(f.tenant,id);
 await assert.rejects(f.service('invalid',{op:'save',video:input,revision:0}));assert.equal(f.docs.has(privateDoc),false);
 f.token.email_verified=false;await assert.rejects(f.service('valid',{op:'save',video:input,revision:0}));f.token.email_verified=true;
 const {row}=await f.service('valid',{op:'save',video:input,revision:0});assert.equal(row.status,'draft');assert.equal(row.revision,1);assert.equal(f.docs.has(publicPath(id)),false);
 assert.equal((await f.service('valid',{op:'list'})).rows.length,1);
 await assert.rejects(f.service('valid',{op:'save',video:input,revision:0}),/Record changed/);
 const published=await f.service('valid',{op:'publish',id,revision:1});assert.equal(published.row.status,'published');
 const record=f.docs.get(publicPath(id));assert.equal(record.title,input.title);assert.equal(record.consentReference,undefined);assert.equal(record.createdBy,undefined);
 await assert.rejects(f.service('valid',{op:'save',video:input,revision:2}),/Unpublish/);
 const withdrawn=await f.service('valid',{op:'unpublish',id,revision:2});assert.equal(withdrawn.row.status,'draft');assert.equal(f.docs.has(publicPath(id)),false);
});
test('consent and feature gate',async()=>{
 for(const [enabled,change] of [[false,{}],[true,{rightsConfirmed:false}],[true,{consentReference:''}],[true,{metadataVerified:false}],[true,{publicPlayableVerified:false}],[true,{placements:[]}]]){const f=fixture(enabled);await f.service('valid',{op:'save',video:{...input,...change},revision:0});await assert.rejects(f.service('valid',{op:'publish',id:youtubeId(input.url),revision:1}));assert.equal(f.docs.has(publicPath(youtubeId(input.url))),false);}
});
test('watch-page SEO, sitemap and escape unsafe text',()=>{
 const row=publicProjection({...validateVideo({...input,title:'Test </script><script>alert(1)</script>'},now()),updatedAt:now().toISOString()});
 const html=renderWatch(row);assert.match(html,/VideoObject/);assert.match(html,/uploadDate/);assert.match(html,/PT135S/);assert.match(html,/rel="canonical"/);assert.match(html,/youtube.com\/embed\/4UbnfQrZCCo/);assert.doesNotMatch(html,/<script>alert/);assert.doesNotMatch(html,/PRIVATE-REFERENCE/);
 const xml=renderVideoSitemap([row]);assert.match(xml,/video:thumbnail_loc/);assert.match(xml,/video:duration>135/);assert.doesNotMatch(xml,/PRIVATE-REFERENCE/);
 assert.match(renderLibrary([row]),/4UbnfQrZCCo/);
});
function response(){return {headers:{},statusCode:200,body:null,set(k,v){Object.assign(this.headers,typeof k==='object'?k:{[k]:v});return this},status(n){this.statusCode=n;return this},json(x){this.body=x;return this},send(x){this.body=x;return this},type(){return this}}}
test('HTTP auth boundary and public drafts never returned',async()=>{
 let calls=0;const f=fixture(),req={method:'POST',path:'/surya/api/videos',rawBody:Buffer.from('{}'),body:{op:'list'},get:k=>({authorization:'Bearer a.b.c',origin:'https://evil.invalid','content-type':'application/json'}[k])};
 const res=response();await handleVideoAdmin(req,res,async()=>{calls++});assert.equal(res.statusCode,403);assert.equal(calls,0);
 const id=youtubeId(input.url);await f.service('valid',{op:'save',video:input,revision:0});
 const serve=createPublicVideoHandler({db:f.db,enabled:true}),q={method:'GET',path:'/videos/sri-raama/'+id+'/',query:{}};
 const draft=response();await serve(q,draft);assert.equal(draft.statusCode,404);
 await f.service('valid',{op:'publish',id,revision:1});const live=response();await serve(q,live);assert.equal(live.statusCode,200);assert.match(live.body,/VideoObject/);assert.doesNotMatch(live.body,/PRIVATE-REFERENCE/);
 const gated=response();await createPublicVideoHandler({db:f.db,enabled:false})(q,gated);assert.equal(gated.statusCode,404);
 await f.service('valid',{op:'unpublish',id,revision:2});const gone=response();await serve(q,gone);assert.equal(gone.statusCode,404);
});

test('per-page priority, featured ordering and atomic remap/unpublish feeds',async()=>{
 const f=fixture(),first=youtubeId(input.url),second='kdQp5HEaKQI';
 const firstSettings=[{placement:'homepage',featured:false,priority:10},{placement:'jee',featured:true,priority:20}];
 const secondSettings=[{placement:'homepage',featured:true,priority:99}];
 assert.throws(()=>validatePlacementSettings(['jee'],[{placement:'jee',featured:true,priority:0}]));
 assert.throws(()=>validatePlacementSettings(['jee'],[{placement:'neet',featured:true,priority:1}]));
 assert.throws(()=>validatePlacementSettings(['jee','neet'],[{placement:'jee',featured:true,priority:1},{placement:'jee',featured:false,priority:2}]));
 await f.service('valid',{op:'save',video:{...input,placementSettings:firstSettings},revision:0});
 assert.equal(f.docs.has(placementPath('homepage')),false);
 await f.service('valid',{op:'publish',id:first,revision:1});
 await f.service('valid',{op:'save',video:{...input,url:'https://youtu.be/'+second,placements:['homepage'],placementSettings:secondSettings},revision:0});
 await f.service('valid',{op:'publish',id:second,revision:1});
 const feed=()=>f.docs.get(placementPath('homepage')).cards;
 assert.deepEqual(feed().map(x=>x.id),[second,first]);assert.equal(feed()[0].consentReference,undefined);assert.equal(feed()[0].transcript,undefined);
 const serve=createPublicVideoHandler({db:f.db,enabled:true}),q={method:'GET',path:'/videos/sri-raama/feed.json',query:{placement:'homepage'}},res=response();
 await serve(q,res);assert.deepEqual(res.body.cards.map(x=>x.id),[second,first]);assert.equal(res.headers['X-Robots-Tag'],'noindex, nofollow');
 await assert.rejects(f.service('valid',{op:'remap',id:first,revision:2,placements:['neet'],placementSettings:[{placement:'neet',featured:true,priority:1}],title:'Unauthorized change'}));
 await f.service('valid',{op:'remap',id:first,revision:2,placements:['neet'],placementSettings:[{placement:'neet',featured:true,priority:1}]});
 assert.deepEqual(feed().map(x=>x.id),[second]);assert.deepEqual(f.docs.get(placementPath('jee')).cards,[]);assert.equal(f.docs.get(placementPath('neet')).cards[0].id,first);
 assert.equal(f.docs.get(privatePath(f.tenant,first)).title,input.title);
 await assert.rejects(f.service('valid',{op:'remap',id:first,revision:2,placements:['jee']}),/Record changed/);
 await f.service('valid',{op:'unpublish',id:first,revision:3});assert.deepEqual(f.docs.get(placementPath('neet')).cards,[]);
 const many=Array.from({length:12},(_,i)=>({...validateVideo(input,now()),id:String(i).padStart(11,'0'),placementSettings:firstSettings}));assert.equal(placementCards(many,'homepage').length,8);
 const invalid=response();await serve({...q,query:{placement:'../../private'}},invalid);assert.equal(invalid.statusCode,400);
 const gated=response();await createPublicVideoHandler({db:f.db,enabled:false})(q,gated);assert.equal(gated.statusCode,404);
});

test('public library search, category, language and placement filters, safe pagination',()=>{
 const rows=Array.from({length:15},(_,i)=>publicProjection({...validateVideo({...input,title:'Synthetic JEE experience '+i,language:i===0?'te':'en',category:i===0?'Alumni testimonial':'Student testimonial'},now()),id:String(i).padStart(11,'0'),updatedAt:now().toISOString()}));
 const f=libraryFilters({q:'  JEE  ',language:'te',category:'Alumni testimonial',placement:'jee'});
 assert.equal(filterLibrary(rows,f).length,1);
 assert.throws(()=>libraryFilters({q:['x','y']}));assert.throws(()=>libraryFilters({page:'0'}));assert.throws(()=>libraryFilters({placement:'private'}));assert.throws(()=>libraryFilters({q:'x'.repeat(121)}));
 const all=renderLibrary(rows);assert.equal((all.match(/class="video-library-card"/g)||[]).length,libraryPageSize);assert.match(all,/15 videos found/);assert.match(all,/\?page=2/);assert.match(all,/index,follow,max-image-preview:large/);
 const filtered=renderLibrary(rows,null,f);assert.equal((filtered.match(/class="video-library-card"/g)||[]).length,1);assert.match(filtered,/noindex,follow/);assert.match(filtered,/value="te" selected/);
 const second=renderLibrary(rows,null,libraryFilters({page:'2'}));assert.equal((second.match(/class="video-library-card"/g)||[]).length,3);assert.match(second,/Page 2 of 2/);
 const hostile=renderLibrary(rows,null,libraryFilters({q:'"><script>alert(1)</script>'}));assert.doesNotMatch(hostile,/<script>/);assert.match(hostile,/No videos match/);
 assert.match(renderWatch(rows[0]),/class="video-player"/);assert.match(renderWatch(rows[0]),/\/sri-raama\/programmes\/jee\//);assert.match(renderWatch(rows[0]),/Read the video transcript/);assert.doesNotMatch(renderWatch(rows[0]),/autoplay/);
});
test('public library filters have read-only GET form policy and noindex; withdrawn videos stay absent',async()=>{
 const f=fixture(),id=youtubeId(input.url),serve=createPublicVideoHandler({db:f.db,enabled:true}),q={method:'GET',path:'/videos/sri-raama/',query:{q:'student',language:'en'}};
 await f.service('valid',{op:'save',video:input,revision:0});
 let res=response();await serve(q,res);assert.match(res.body,/0 videos found/);
 await f.service('valid',{op:'publish',id,revision:1});
 res=response();await serve(q,res);assert.equal(res.statusCode,200);assert.match(res.body,/1 video found/);assert.equal(res.headers['X-Robots-Tag'],'noindex, follow');assert.match(res.headers['Content-Security-Policy'],/form-action 'self'/);assert.doesNotMatch(res.body,/PRIVATE-REFERENCE/);
 res=response();await serve({...q,query:{page:'2'}},res);assert.equal(res.statusCode,404);
 res=response();await serve({...q,query:{language:'invalid'}},res);assert.equal(res.statusCode,400);
 await f.service('valid',{op:'unpublish',id,revision:2});res=response();await serve(q,res);assert.match(res.body,/0 videos found/);
});

test('VL-04 reviewed key moments use the same canonical watch path and real embed offsets',async()=>{
 const chapters=[{startSeconds:0,endSeconds:25,title:'Introduction'},{startSeconds:25,endSeconds:80,title:'Learning experience & doubts'}];
 const translations=[{language:'te',title:'విద్యార్థి అనుభవం',summary:'విద్యార్థి తన చదువు అనుభవాన్ని ఈ వీడియోలో వివరిస్తారు.'}];
 const f=fixture(),id=youtubeId(input.url),video={...input,chapters,translations,metadataLanguage:'en'};
 await f.service('valid',{op:'save',video,revision:0});
 await f.service('valid',{op:'publish',id,revision:1});
 const row=publicProjection(f.docs.get(publicPath(id))),schema=videoObject(row);
 assert.equal(schema.hasPart.length,2);assert.equal(schema.hasPart[1].startOffset,25);assert.equal(schema.hasPart[1].endOffset,80);assert.equal(schema.hasPart[1].url,schema.url+'?t=25');
 assert.equal(videoObject({...row,durationSeconds:25,chapters:[chapters[0]]}).hasPart,undefined);
 assert.equal(timestampOffset('25',135),25);assert.equal(timestampOffset(undefined,135),null);
 for(const value of ['135','-1','1.5','1e2','0001',['1']])assert.throws(()=>timestampOffset(value,135));
 const serve=createPublicVideoHandler({db:f.db,enabled:true}),q={method:'GET',path:'/videos/sri-raama/'+id+'/',query:{t:'25'}};
 let res=response();await serve(q,res);assert.equal(res.statusCode,200);assert.match(res.body,/embed\/4UbnfQrZCCo\?start=25/);assert.match(res.body,/rel="canonical" href="https:\/\/admissions.tinystepslearning.com\/videos\/sri-raama\/4UbnfQrZCCo\/"/);assert.match(res.body,/lang="te"/);assert.match(res.body,/Learning experience &amp; doubts/);assert.match(res.body,/విద్యార్థి అనుభవం/);assert.doesNotMatch(res.body,/PRIVATE-REFERENCE/);
 const structured=JSON.parse(res.body.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);assert.deepEqual(structured,schema);
 res=response();await serve({...q,query:{t:'999'}},res);assert.equal(res.statusCode,400);
 assert.equal(filterLibrary([row],libraryFilters({q:'విద్యార్థి'})).length,1);
 const sitemap=renderVideoSitemap([row]);assert.equal((sitemap.match(/<url>/g)||[]).length,1);assert.ok(sitemap.includes('<loc>'+schema.url+'</loc>'));assert.doesNotMatch(sitemap,/\?t=|PRIVATE-REFERENCE/);assert.throws(()=>renderVideoSitemap([row,row]));
 await f.service('valid',{op:'unpublish',id,revision:2});
 res=response();await serve(q,res);assert.equal(res.statusCode,404);
 res=response();await serve({method:'GET',path:'/videos/sri-raama/sitemap.xml',query:{}},res);assert.doesNotMatch(res.body,new RegExp(id));
});
test('VL-04 metadata validation, safe defaults and no inaccurate clips',()=>{
 const good={startSeconds:0,endSeconds:10,title:'Opening'};
 for(const chapters of [[{...good,endSeconds:136}],[good,{startSeconds:5,endSeconds:20,title:'Overlap'}],[{...good,startSeconds:-1}],[{...good,endSeconds:0}],[{...good,title:''}],Array(21).fill(good)])assert.throws(()=>validateChapters(chapters,135));
 assert.deepEqual(validateChapters(undefined,135),[]);assert.deepEqual(validateTranslations(undefined,'en'),[]);
 for(const translations of [[{language:'en',title:'Duplicate',summary:input.summary}],[{language:'xx',title:'Invalid',summary:input.summary}],[{language:'te',title:'Missing summary',summary:''}]])assert.throws(()=>validateTranslations(translations,'en'));
 const legacy=validateVideo(input,now());assert.equal(legacy.metadataLanguage,'en');assert.deepEqual(legacy.chapters,[]);assert.deepEqual(legacy.translations,[]);
 const row=publicProjection({...legacy,title:'A & B <review>',updatedAt:now().toISOString()});assert.match(renderVideoSitemap([row]),/A &amp; B &lt;review&gt;/);assert.doesNotMatch(renderWatch(row),/hasPart/);
});


test('held video cookie adapter: owner revalidation, cookie-bound CSRF, revision and draft gates',async()=>{
 const f=fixture(),cookie='aaa.bbb.ccc',other='ddd.eee.fff',secret='fixture-only-secret-'.repeat(4);
 let calls=0,revoked=false;
 const auth={verifySessionCookie:async(t,check)=>{calls++;assert.equal(check,true);if(revoked||![cookie,other].includes(t))throw Error('Invalid session');return f.token;},verifyIdToken:async()=>{throw Error('Wrong credential mechanism');}};
 const handler=createVideoCookieHandler({enabled:true,auth,db:f.db,csrfSecret:secret,now});
 const req=(path,body,headers={},method='POST')=>({path,originalUrl:path,method,rawBody:Buffer.from(JSON.stringify(body)),get:k=>({origin,'content-type':'application/json',cookie:'__session='+cookie,...headers}[k.toLowerCase()])});
 const run=async(handler,request)=>{const res=response();await handler(request,res);return res;};
 const [session,operate]=videoSessionRoutes;
 const off=await run(createVideoCookieHandler(),req(session,{}));assert.equal(off.statusCode,503);assert.equal(calls,0);
 for(const bad of [req(session,{}, {origin:'https://evil.invalid'}),req(session,{}, {authorization:'Bearer aaa.bbb.ccc'}),req(session,{}, {cookie:''}),req(session,{}, {cookie:'__session='+cookie+'; __session='+cookie}),req(session,{}, {},'GET')]){assert.ok([401,403].includes((await run(handler,bad)).statusCode));}
 assert.equal(calls,0);
 const first=await run(handler,req(session,{}));assert.equal(first.statusCode,200);assert.match(first.body.csrf,/^[a-f0-9]{64}$/);assert.deepEqual(Object.keys(first.body),['csrf']);
 const csrf=first.body.csrf,save={op:'save',video:input,revision:0},id=youtubeId(input.url);
 assert.equal((await run(handler,req(operate,save))).statusCode,403);
 assert.equal((await run(handler,req(operate,save,{'x-video-csrf':csrf,cookie:'__session='+other}))).statusCode,403);
 assert.equal(f.docs.has(privatePath(f.tenant,id)),false);
 const saved=await run(handler,req(operate,save,{'x-video-csrf':csrf}));assert.equal(saved.statusCode,200);assert.equal(saved.body.row.status,'draft');
 assert.equal((await run(handler,req(operate,save,{'x-video-csrf':csrf}))).statusCode,409);
 assert.equal((await run(handler,req(operate,{op:'publish',id,revision:1},{'x-video-csrf':csrf}))).statusCode,409);
 assert.equal(f.docs.has(publicPath(id)),false);
 revoked=true;assert.equal((await run(handler,req(session,{}))).statusCode,401);
 assert.equal((await run(handler,req(operate,{op:'list'},{'x-video-csrf':csrf}))).statusCode,403);
 revoked=false;f.token.email_verified=false;assert.equal((await run(handler,req(operate,{op:'list'},{'x-video-csrf':csrf}))).statusCode,403);
 assert.equal(f.docs.get(privatePath(f.tenant,id)).revision,1);
});
