import test from 'node:test';
import assert from 'node:assert/strict';
import {sources,evidenceByArticle,publicationMetadata} from '../scripts/admissions-dal02-evidence.mjs';
import {drafts,base,renderPreview,previewCss} from '../scripts/admissions-dal01-preview.mjs';
const draft=drafts[0],ev=evidenceByArticle[draft.slug],clock='2026-12-02';
const author={id:'test-author',name:'Synthetic Test Author',designation:'Test designation',bio:'Synthetic test fixture only.',slug:'test-author',approved:true,approvedAt:clock};
const approved={...draft,status:'published',authorId:author.id,reviewerId:'test-reviewer',approvedAt:clock,publishedAt:clock,modifiedAt:clock};
test('visible research sources and answer-first structure remain non-indexable',()=>{
 const html=renderPreview(base+draft.topic+'/'+draft.slug+'/');
 for(const s of ev.sourceIds.map(id=>sources[id]))assert.ok(html.includes(s.url)&&html.includes(s.checkedOn));
 for(const label of ['In brief','What the research says','Limits of the evidence','Common questions'])assert.ok(html.includes(label));
 assert.match(html,/noindex,nofollow,noarchive/);assert.doesNotMatch(html,/application\/ld\+json|rel="canonical"/);
 assert.match(previewCss,/prefers-reduced-motion/);
});
test('publication metadata fails closed for invalid inputs',()=>{
 assert.throws(()=>publicationMetadata(draft,author,ev,clock),/Not published/);
 assert.throws(()=>publicationMetadata(approved,{...author,approved:false},ev,clock),/Author not approved/);
 assert.throws(()=>publicationMetadata(approved,author,{...ev,sourceIds:['unknown']},clock),/Unresolved evidence/);
 assert.throws(()=>publicationMetadata({...approved,modifiedAt:'2026-02-30'},author,ev,clock),/Invalid approval/);
 assert.throws(()=>publicationMetadata({...approved,slug:'../bad'},author,ev,clock),/Incomplete article/);
});
test('synthetic approved record produces linked article and profile schema',()=>{
 const m=publicationMetadata(approved,author,ev,clock),[a,p,b]=m.schema['@graph'];
 assert.equal(m.canonical,'https://admissions.tinystepslearning.com/sri-raama/insights/jee/weekly-error-review/');
 assert.equal(a['@type'],'BlogPosting');assert.equal(a.author['@id'],p['@id']);assert.equal(a.citation.length,2);
 assert.equal(m.authorProfileSchema.mainEntity['@id'],p['@id']);assert.equal(b.itemListElement.at(-1).item,m.canonical);
});
