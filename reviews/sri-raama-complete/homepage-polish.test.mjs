import test from 'node:test';
import assert from 'node:assert/strict';
import {compactHomepageGallery,compactHomepageIds,assets,approvedBlobs} from '../../scripts/sri-raama-approved-gallery.mjs';
import {withHomepagePolish} from './homepage-polish.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';
import {valuesClient,valuesCss,valuesIntegrity} from './values-carousel.mjs';
test('six original approved panels, right to left rail and no withheld evidence',()=>{
 const html=compactHomepageGallery();assert.equal((html.match(/data-gallery-card/g)||[]).length,6);assert.match(html,/data-reverse="false"/);assert.match(html,/NEET/);assert.doesNotMatch(html,/ipe-2025|eapcet-state-rank-174|extended-gallery/);
 for(const a of assets.filter(a=>compactHomepageIds.includes(a.id))){const bytes=readFileSync(new URL('../../content/sri-raama/approved-gallery/'+a.file,import.meta.url));assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),approvedBlobs[a.file]);}
});
test('homepage-only insertion, keeps guides and native contacts',()=>{
 const ext=withHomepagePolish({handle:async()=>false,render:html=>html});
 const html='<html><head></head><body><section id="achievements">Old</section><section id="leadership">Old</section><section id="search-answer">Search answer</section><section id="contact">Contact</section><section id="admissions-enquiry">Enquiry</section></body></html>';
 const out=ext.render(html,'/sri-rama/');assert.match(out,/id="visual-achievements"/);assert.match(out,/academic-director-hari-prasad.webp/);assert.match(out,/id="search-answer"/);assert.match(out,/id="admissions-enquiry"/);assert.equal(ext.render(html,'/sri-rama/programmes/jee/'),html);
});

test('aesthetic pass retains one native six-value rail and hides only the homepage breadcrumb',()=>{
 const ext=withHomepagePolish({handle:async()=>false,render:html=>html});
 const html='<html><head></head><body><nav class="breadcrumbs" aria-label="Breadcrumb"><ol><li>Admissions</li></ol></nav><section id="achievements">Results</section><section id="leadership">Leaders</section><section id="whole-student-life"><div class="sr-experience-grid sr-values-grid sr-values-gallery">'+Array.from({length:6},(_,i)=>'<article class="sr-value-card" id="sr-value-'+(i+1)+'">Value</article>').join('')+'</div></section><section id="admissions-enquiry">Enquiry</section></body></html>';
 const out=ext.render(html,'/sri-rama/');assert.doesNotMatch(out,/class="breadcrumbs"/);assert.equal((out.match(/class="sr-value-card"/g)||[]).length,6);assert.match(out,/data-values-pause/);assert.match(out,/owner-values.js/);assert.match(out,/id="admissions-enquiry"/);assert.equal(ext.render(html,'/sri-rama/programmes/jee/'),html);assert.doesNotThrow(()=>new Script(valuesClient));assert.equal(valuesIntegrity,'sha256-'+createHash('sha256').update(valuesClient).digest('base64'));assert.match(valuesCss,/flex:0 0 calc\(\(100% - 24px\)\/3\)/);
});

test('compact carousel removes duplicate navigation and collapses campus notes and general FAQs',()=>{
 const ext=withHomepagePolish({handle:async()=>false,render:html=>html});
 const html='<html><head></head><body><section id="achievements">Results</section><section id="leadership">Leaders</section><section id="whole-student-life"><nav class="sr-value-jumps"><a>Academic</a></nav><p class="sr-illustrative-caption">AI disclosure</p><div class="sr-values-hint">Swipe</div><div class="sr-experience-grid sr-values-grid sr-values-gallery">'+Array.from({length:6},(_,i)=>'<article class="sr-value-card" id="sr-value-'+(i+1)+'"><div class="sr-value-visual">Image</div>Value</article>').join('')+'</div><p>Activities and schedules vary by campus and study format. Speak with our campus team about current arrangements.</p></section><section id="institution-faq"><div class="w77-faq"><details><summary>Question?</summary><p>Answer.</p></details></div></section></body></html>';
 const out=ext.render(html,'/sri-rama/');assert.doesNotMatch(out,/sr-value-jumps|sr-values-hint/);assert.match(out,/class="sr-values-shell"/);assert.match(out,/class="sr-values-note"/);assert.match(out,/class="sr-owner-faq"/);assert.match(out,/AI disclosure/);assert.match(out,/Answer\./);assert.equal((out.match(/class="sr-value-card"/g)||[]).length,6);
});
