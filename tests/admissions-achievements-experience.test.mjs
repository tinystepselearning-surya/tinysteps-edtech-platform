import test from 'node:test';
import assert from 'node:assert/strict';
import {scoreCurve,journeyHero,excellenceTiers,pathwayCards,redesignAchievements,achievementCss,achievementHighlights} from '../scripts/admissions-achievements-experience.mjs';
test('exact cross-sectional score thresholds, not annual growth',()=>{const c=scoreCurve();assert.equal(c.total,43);assert.deepEqual(c.thresholds.map(x=>x.percent),[95,96,97,98,99]);assert.ok(c.thresholds.every((v,i,a)=>v.count<=c.total&&(i===0||v.count<=a[i-1].count)));assert.deepEqual(c.thresholds.map(x=>x.count),[42,40,38,34,13]);const html=excellenceTiers();assert.match(html,/2024 IPE/);assert.match(html,/Higher thresholds are included/);assert.equal((html.match(/class="sra-tier sra-tier-/g)||[]).length,5);assert.doesNotMatch(html,/<polyline|<polygon/);assert.match(journeyHero(),/Illustrative learning pathway/);assert.match(pathwayCards(),/learning-methodology/);});
test('gallery moves forward, anchors and main remain intact',()=>{const base='<main><div class="hero-grid"><div class="hero-copy"><div class="hero-actions"><a href="/sri-rama/programmes/">Explore programmes</a></div></div><aside class="sr-editorial-panel sr-results-hero">old</aside></div><div class="section-links"></div><section class="content-section sr-results-section" id="section-2">scores</section><section id="section-3"><article><h3>IITs &amp; NIT</h3></article><article><h3>Medical college destinations</h3></article></section><div class="wrap content"><section class="srvg" id="visual-achievements">nine</section></div></main>';const html=redesignAchievements(base);assert.doesNotMatch(html,/>old</);assert.ok(html.indexOf('id="visual-achievements"')<html.indexOf('id="section-2"'));assert.equal(html.split('id="visual-achievements"').length,2);assert.equal(html.split('</main>').length,2);assert.match(html,/href="#academic-growth"/);assert.match(html,/<div class="hero-actions">[\s\S]*?<\/div><nav class="sra-hero-highlights"[\s\S]*?<\/nav><\/div><aside/);for(const id of ["engineering-destinations","medical-destinations","score-curve"]){assert.equal(html.split(`id="${id}"`).length,2);assert.ok(html.includes(`href="#${id}"`));}});

test('achievements hero uses scoped desktop 40:60 top alignment and mobile stacking',()=>{
 assert.match(achievementCss,/\.sr-inner-achievements \.hero-grid\{grid-template-columns:minmax\(0,2fr\) minmax\(0,3fr\);align-items:start/);
 assert.match(achievementCss,/@media\(max-width:760px\)\{\s*\.sr-inner-achievements \.hero\{[^}]+\}\s*\.sr-inner-achievements \.hero-grid\{grid-template-columns:minmax\(0,1fr\)/);
 assert.match(achievementCss,/\.sr-inner-achievements \.sra-hero \.sr-editorial-panel-links a\{min-height:44px/);
 assert.match(journeyHero(),/href="#visual-achievements"/);
 assert.match(journeyHero(),/href="#section-3"/);
});

test('three semantic achievement tiles have unique real anchors and accessible icons',()=>{
 const html=achievementHighlights();
 assert.equal((html.match(/class="sra-highlight sra-highlight-/g)||[]).length,3);
 for(const label of ['Engineering','Medicine','Intermediate'])assert.ok(html.includes('>'+label+'</strong>'));
 assert.equal((html.match(/aria-hidden="true" focusable="false"/g)||[]).length,3);
 assert.match(achievementCss,/\.sra-highlight:focus-visible\{outline:3px/);
 assert.match(achievementCss,/@media\(prefers-reduced-motion:no-preference\)\{\.sra-highlight\{transition:/);
});
