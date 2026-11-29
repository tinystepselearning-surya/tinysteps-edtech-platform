// AR13: positive, source-labelled academic highlights, not a year-on-year trend.
import assert from 'node:assert/strict';
import {brochureFacts} from './admissions-academic-catalogue.mjs';

export function historicalPublishedMarks(groups=brochureFacts.ipeResults){
 const source=groups.find(g=>g.edition===2023);
 assert.equal(source.year,'2023 brochure');
 return source.rows.map(([stream,score,max])=>{
  assert.ok([score,max].every(Number.isInteger)&&max>0&&score>=0&&score<=max);
  return {stream,score,max};
 });
}
export function published2024Highlights(facts=brochureFacts){
 const group=facts.displayedScores.find(g=>g.edition===2025);
 const reference=facts.ipeResults.find(g=>g.edition===2025);
 assert.equal(reference.year,'2024 IPE');
 const scores=group.rows.flatMap(([stream,values])=>{
  const row=reference.rows.find(r=>r[0]===stream);assert.ok(row);
  const max=row[2];assert.ok(Number.isInteger(max)&&max>0);
  const entries=values.split('; ').flatMap(v=>{const match=v.match(/^(\d+)(?: × (\d+))?$/);assert.ok(match);const score=Number(match[1]),count=Number(match[2]||1);assert.ok(score<=max&&count>0);return Array(count).fill({score,max});});
  assert.equal(Math.max(...entries.map(e=>e.score)),row[1]);
  return entries;
 });
 assert.equal(scores.length,facts.resultPanels.find(g=>g.edition===2025).ipe);
 return {count:scores.length,above95:scores.filter(e=>100*e.score>=95*e.max).length,above98:scores.filter(e=>100*e.score>=98*e.max).length,above99:scores.filter(e=>100*e.score>=99*e.max).length};
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function historicalMarksHighlights(){
 const rows=historicalPublishedMarks();
 return '<div class="sr-compare-intro"><h3>Selected highest marks in the 2023 prospectus</h3><p>Earlier published academic achievements across MPC and BiPC, alongside the separately dated 2024 IPE results.</p></div><div class="sr-compare-grid">'+rows.map(({stream,score,max})=>'<article class="sr-compare-card"><h4>'+esc(stream)+'</h4><dl><div><dt>Highest shown</dt><dd>'+score+'<span> / '+max+'</span></dd></div><div><dt>Percentage marks</dt><dd>'+((100*score/max).toFixed(2).replace(/\.?0+$/,''))+'%</dd></div></dl></article>').join('')+'</div><p class="source-note">Source: 2023 institutional prospectus. Examination years are not established for every entry; these are historical examples, not a year-on-year comparison.</p>';
}
