import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Top 10 student question standard is present in permanent guidance and PR checklist',()=>{
 for(const path of ['AGENTS.md','docs/architecture/EDX_ENGINEERING_SEARCH_PUBLICATION_STANDARD.md','.github/pull_request_template.md']) assert.match(read(path),/Top 10 student question/i,path);
});
test('Learning Lab contains ten distinct static question-answer sections with real tool links and recorded selection basis',()=>{
 const html=read('apps/ilp-public/index.html'),evidence=read('docs/architecture/ILP_TOP10_SELECTION.md');
 const rows=[...html.matchAll(/<article data-student-question="([a-z-]+)">([\s\S]*?)<\/article>/g)];
 assert.equal(rows.length,10);assert.equal(new Set(rows.map(r=>r[1])).size,10);
 for(const [,id,body] of rows){
  assert.match(body,/<h3>[^<]+\?<\/h3><p>[^<]+<\/p>/);
  assert.match(body,/href="\/learning-lab\/\?lab=(exam|builder)"/);
  assert.ok(evidence.includes('| '+id+' |'),id+' missing selection evidence');
 }
 assert.match(evidence,/No Search Console, keyword-volume or competitor query data was retrieved/);
});
