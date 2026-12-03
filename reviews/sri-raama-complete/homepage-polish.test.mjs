import test from 'node:test';
import assert from 'node:assert/strict';
import {compactHomepageGallery,compactHomepageIds,assets,approvedBlobs} from '../../scripts/sri-raama-approved-gallery.mjs';
import {withHomepagePolish} from './homepage-polish.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
test('six original approved panels, right to left rail and no withheld evidence',()=>{
 const html=compactHomepageGallery();assert.equal((html.match(/data-gallery-card/g)||[]).length,6);assert.match(html,/data-reverse="false"/);assert.match(html,/NEET/);assert.doesNotMatch(html,/ipe-2025|eapcet-state-rank-174|extended-gallery/);
 for(const a of assets.filter(a=>compactHomepageIds.includes(a.id))){const bytes=readFileSync(new URL('../../content/sri-raama/approved-gallery/'+a.file,import.meta.url));assert.equal(createHash('sha1').update('blob '+bytes.length+'\\0').update(bytes).digest('hex'),approvedBlobs[a.file]);}
});
test('homepage-only insertion, keeps guides and native contacts',()=>{
 const ext=withHomepagePolish({handle:async()=>false,render:html=>html});
 const html='<html><head></head><body><section id="achievements">Old</section><section id="leadership">Old</section><section id="search-answer">Search answer</section><section id="contact">Contact</section><section id="admissions-enquiry">Enquiry</section></body></html>';
 const out=ext.render(html,'/sri-rama/');assert.match(out,/id="visual-achievements"/);assert.match(out,/academic-director-hari-prasad.webp/);assert.match(out,/id="search-answer"/);assert.match(out,/id="admissions-enquiry"/);assert.equal(ext.render(html,'/sri-rama/programmes/jee/'),html);
});
