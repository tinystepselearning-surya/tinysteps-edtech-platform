import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {withValuePhotos} from './value-photos.mjs';
test('only installed local illustrations are inserted; no broken images',()=>{
 const dir=mkdtempSync(join(tmpdir(),'sr-photos-'));
 const ext={handle:async()=>false,render:html=>html};
 const html='<div class="sr-values-hint"></div><div class="sr-values-gallery"><div class="sr-value-visual" data-value-photo="academic" aria-hidden="true"></div><div class="sr-value-visual" data-value-photo="sports" aria-hidden="true"></div></div>';
 try{assert.equal(withValuePhotos(ext,dir).render(html,'/sri-rama/'),html);writeFileSync(join(dir,'academic.webp'),'synthetic');const review=withValuePhotos(ext,dir),out=review.render(html,'/sri-rama/');assert.equal(review.photoCount,1);assert.match(out,/\/__owner-values\/academic.webp/);assert.doesNotMatch(out,/\/__owner-values\/sports.webp/);assert.doesNotMatch(out,/sr-illustrative-caption|AI-generated illustrative imagery/);}finally{rmSync(dir,{recursive:true,force:true});}
});

test('repository illustrations load all six mapped photos and serve WebP bytes',async()=>{
 const ext={handle:async()=>false,render:html=>html};
 const review=withValuePhotos(ext);
 assert.equal(review.photoCount,6);
 const names=['academic','wellbeing','sports','character','digital','confidence'];
 const html='<div class="sr-values-hint"></div><div class="sr-values-gallery">'+names.map(name=>'<div class="sr-value-visual" data-value-photo="'+name+'" aria-hidden="true"></div>').join('')+'</div>';
 const out=review.render(html,'/sri-rama/');
 assert.doesNotMatch(out,/sr-illustrative-caption|AI-generated illustrative imagery/);
 const sizes=[67508,64628,76424,72576,63264,69146];
 for(const [i,name] of names.entries()){
  assert.ok(out.includes('src="/__owner-values/'+name+'.webp"'));
  let status,headers,body;
  const res={writeHead:(s,h)=>{status=s;headers=h;},end:b=>{body=b;}};
  assert.equal(await review.handle({url:'/__owner-values/'+name+'.webp',method:'GET'},res,{}),true);
  assert.equal(status,200);assert.equal(headers['Content-Type'],'image/webp');
  assert.equal(body.length,sizes[i]);assert.equal(body.toString('ascii',0,4),'RIFF');assert.equal(body.toString('ascii',8,12),'WEBP');
  await review.handle({url:'/__owner-values/'+name+'.webp',method:'HEAD'},res,{});
  assert.equal(status,200);assert.equal(body,undefined);
 }
});
