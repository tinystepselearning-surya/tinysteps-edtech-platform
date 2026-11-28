import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pages} from '../apps/admissions-review/src/catalogue.ts';
const root=new URL('../apps/admissions-review/dist/',import.meta.url);
for(const p of pages.filter(x=>['campus','programme','institution'].includes(x.kind))){
 const html=readFileSync(new URL(p.path.slice(1)+'index.html',root),'utf8');assert.match(html,/What matters beyond choosing a course/);assert.match(html,/guidance, not verified features/);assert.match(html,/noindex,nofollow/);
 if(p.kind==='programme'){for(const s of ['What students typically study','A suggested learning approach','Questions to confirm with admissions','Related academic pathways','General academic orientation'])assert.ok(html.includes(s),p.path+' '+s);}
}
console.log('W03: campus, institution and five academic guides verified in prerendered output.');
