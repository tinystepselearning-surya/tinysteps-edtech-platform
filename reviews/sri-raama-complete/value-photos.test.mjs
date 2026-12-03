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
 try{assert.equal(withValuePhotos(ext,dir).render(html,'/sri-rama/'),html);writeFileSync(join(dir,'academic.webp'),'synthetic');const review=withValuePhotos(ext,dir),out=review.render(html,'/sri-rama/');assert.equal(review.photoCount,1);assert.match(out,/\/__owner-values\/academic.webp/);assert.doesNotMatch(out,/\/__owner-values\/sports.webp/);assert.match(out,/AI-generated illustrative imagery/);}finally{rmSync(dir,{recursive:true,force:true});}
});
