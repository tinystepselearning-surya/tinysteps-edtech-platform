// AR13: compare selected published maxima, not cohorts or annual success rates.
import assert from 'node:assert/strict';
import {brochureFacts} from './admissions-academic-catalogue.mjs';

export function comparablePublishedMarks(groups=brochureFacts.ipeResults){
 const earlier=groups.find(g=>g.edition===2023);
 const later=groups.find(g=>g.edition===2025);
 assert.equal(earlier.year,'2023 brochure');
 assert.equal(later.year,'2024 IPE');
 const rows=[];
 for(const [stream,previous,max] of earlier.rows){
  const match=later.rows.find(r=>r[0]===stream);
  if(!match||match[2]!==max)continue;
  const current=match[1];
  assert.ok([previous,current,max].every(Number.isInteger)&&max>0&&previous>=0&&current>=0&&previous<=max&&current<=max);
  rows.push({stream,previous,current,max});
 }
 return rows;
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function publishedMarksComparison(){
 const rows=comparablePublishedMarks();
 return '<div class="sr-compare-intro"><h3>Selected highest marks across two publications</h3><p>Compare the highest displayed marks for the same stream and maximum marks. The earlier examples are from the 2023 brochure; their examination year is not established for every entry. The later examples are from the 2024 IPE panel in the 2025 brochure.</p></div><div class="sr-compare-grid">'+rows.map(({stream,previous,current,max})=>'<article class="sr-compare-card"><h4>'+esc(stream)+'</h4><dl><div><dt>2023 brochure</dt><dd>'+previous+'<span> / '+max+'</span></dd></div><div><dt>2024 IPE</dt><dd>'+current+'<span> / '+max+'</span></dd></div></dl></article>').join('')+'</div><p class="source-note">These are selected highest marks from different publications, not matched cohorts, annual trends, pass rates or evidence of improvement across all students. MEC and CEC are not compared because the earlier publication does not provide matching score examples.</p>';
}
