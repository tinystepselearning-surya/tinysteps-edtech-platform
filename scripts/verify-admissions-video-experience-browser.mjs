// Synthetic-only browser acceptance. No Firebase, actual students, or external requests.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
import {addPlacementSection,placementAsset,placementStyle,placementClient,placementCss,placementIntegrity} from './admissions-video-placement.mjs';
import {renderLibrary,renderWatch,videoCss,libraryFilters,timestampOffset} from '../infrastructure/admissions/owner-portal/functions/video-library.mjs';
const root='/videos/sri-raama/';
const rows=Array.from({length:6},(_,i)=>({id:String(i+1).padStart(11,'0'),url:'https://www.youtube.com/watch?v='+String(i+1).padStart(11,'0'),title:'Synthetic '+(i%2?'NEET':'JEE')+' video '+i,summary:'Synthetic example for local test only.',category:'Student testimonial',tags:[i%2?'NEET':'JEE'],placements:['homepage','jee'],publishedAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-02T00:00:00Z',durationSeconds:135,language:i%2?'te':'en',speakerLabel:'',transcript:'Synthetic transcript',metadataLanguage:'en',chapters:[{startSeconds:25,endSeconds:80,title:'Reviewed synthetic chapter'}],translations:[],featured:i===0,priority:i+1}));
const page=addPlacementSection('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Synthetic carousel</title></head><body><main><section id="voices-of-sri-raama"><h1>Student experiences</h1></section></main></body></html>','homepage');
let feedMode='normal',requests=0;
const server=createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),path=u.pathname;
 const send=(type,body,status=200)=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body)};
 if(path==='/'){res.setHeader('Content-Security-Policy',"default-src 'none'; script-src '"+placementIntegrity+"'; style-src 'self'; img-src https://i.ytimg.com; connect-src 'self'");return send('text/html',page);}
 if(path===placementAsset)return send('application/javascript',placementClient);
 if(path===placementStyle)return send('text/css',placementCss);
 if(path===root+'feed.json'){requests++;return send('application/json',JSON.stringify({placement:'homepage',cards:feedMode==='empty'?[]:rows}),feedMode==='error'?503:200);}
 if(path===root+'style.css')return send('text/css',videoCss);
 if(path===root){res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'self'; img-src https://i.ytimg.com; form-action 'self'");return send('text/html',renderLibrary(rows,null,libraryFilters(Object.fromEntries(u.searchParams))).replaceAll('https://admissions.tinystepslearning.com/videos/sri-raama/','/videos/sri-raama/'));}
 if(path===root+rows[0].id+'/'){res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'self'; frame-src https://www.youtube.com; img-src https://i.ytimg.com");return send('text/html',renderWatch(rows[0],timestampOffset(u.searchParams.get('t')??undefined,rows[0].durationSeconds)).replaceAll('https://admissions.tinystepslearning.com/videos/sri-raama/','/videos/sri-raama/'));}
 send('text/plain','Not found',404);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
  const ctx=await browser.newContext({viewport,reducedMotion:'reduce'});
  await ctx.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/');await p.waitForFunction(()=>document.querySelectorAll('.sr-video-card').length===6);
  const rail=p.locator('.sr-video-placement-rail');
  assert.equal(await p.locator('iframe').count(),0);
  assert.equal(await p.locator('[data-video-pause]').isVisible(),false);
  await p.locator('[data-video-next]').click();await p.waitForFunction(()=>document.querySelector('.sr-video-placement-rail').scrollLeft>0);
  await p.locator('[data-video-prev]').click();await p.waitForFunction(()=>document.querySelector('.sr-video-placement-rail').scrollLeft<=2);
  assert.ok(await rail.evaluate(el=>el.scrollWidth>el.clientWidth));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.goto(base+root);await p.locator('input[name=q]').fill('JEE');await p.locator('select[name=language]').selectOption('en');await p.getByRole('button',{name:'Find videos'}).click();
  await p.waitForURL(url=>url.searchParams.get('q')==='JEE');
  assert.equal(await p.locator('.video-library-card').count(),3);assert.match(await p.locator('.video-count').textContent(),/3 videos found/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.locator('.video-library-card a').first().click();await p.waitForURL('**/'+rows[0].id+'/');
  assert.equal(await p.locator('.video-player iframe').count(),1);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.getByText('Read the video transcript',{exact:true}).click();assert.equal(await p.locator('.video-transcript').getAttribute('open'),'');
  await p.getByRole('link',{name:'0:25 Reviewed synthetic chapter'}).click();await p.waitForURL(url=>url.searchParams.get('t')==='25');assert.match(await p.locator('.video-player iframe').getAttribute('src'),/\?start=25$/);
  assert.deepEqual(errors,[]);await ctx.close();
 }
 const ctx=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'no-preference'});
 await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
 const p=await ctx.newPage();await p.goto(base+'/');await p.waitForFunction(()=>document.querySelectorAll('.sr-video-card').length===6);
 await p.mouse.move(1,1);await p.waitForFunction(()=>document.querySelector('.sr-video-placement-rail').scrollLeft>5,{},{timeout:9000});
 await p.locator('[data-video-pause]').click();assert.equal(await p.locator('[data-video-pause]').textContent(),'Play');
 for(const mode of ['empty','error']){feedMode=mode;const n=requests;await p.goto(base+'/');await p.waitForFunction(()=>document.querySelector('.sr-video-placement-rail').hidden);await p.waitForTimeout(350);assert.ok(requests>n);assert.equal(await p.locator('.sr-video-card').count(),0);assert.equal(await p.locator('.sr-video-placement-link').isVisible(),true);}
 await ctx.close();console.log('VL-03 synthetic desktop/mobile browser acceptance passed.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
