// Deterministic local content audit; no external requests, publication or authorization.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {drafts,base,previewRoutes,renderPreview,esc} from './admissions-dal01-preview.mjs';
import {sources,evidenceByArticle} from './admissions-dal02-evidence.mjs';
import {suggestedEditorialResources,validateEditorialResources} from './admissions-dal-r10d-editorial-resources.mjs';
import {intentReview,reviewedOn} from './admissions-dal-r10e-intent-review.mjs';
const norm=x=>x.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const words=x=>x.trim().split(/\s+/u).length;
const unique=(values,label)=>assert.equal(new Set(values.map(norm)).size,values.length,'Duplicate '+label);
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function auditAcademicContent({articles=drafts,evidence=evidenceByArticle,resourceFor=suggestedEditorialResources,render=renderPreview,review=intentReview}={}){
 assert.equal(articles.length,20);assert.equal(previewRoutes.length,34);
 assert.deepEqual(Object.keys(review).sort(),articles.map(x=>x.slug).sort());
 unique(articles.map(x=>x.title),'article title');unique(articles.map(x=>x.summary),'article summary');
 unique(Object.values(review).map(x=>x.query),'primary search hypothesis');
 const questions=[],answers=[],examples=[],rows=[];
 // Check duplicates before rendering so an inconsistent preview cannot hide the content defect.
 const inventory=articles.flatMap(d=>evidence[d.slug].questions);
 unique(inventory.map(q=>q.q),'question across library');unique(inventory.map(q=>q.a),'answer across library');
 for(const d of articles){
  const e=evidence[d.slug],intent=review[d.slug],links=validateEditorialResources(resourceFor(d.slug));
  assert.equal(d.status,'draft');assert.equal(d.authorId,null);assert.equal(d.approvedAt,null);
  assert.ok(words(d.sections.flat().join(' '))>=220,d.slug+' thin core text');
  assert.ok(e.answer.trim()&&e.application.trim()&&e.limitations.trim(),d.slug+' missing evidence fields');
  assert.ok(e.sourceIds.length&&e.sourceIds.every(id=>Object.hasOwn(sources,id)),d.slug+' unresolved research');
  assert.equal(e.questions.length,10,d.slug);assert.ok(e.questions.every(q=>q.q.trim().endsWith('?')&&q.a.trim()));
  questions.push(...e.questions.map(q=>q.q));answers.push(...e.questions.map(q=>q.a));
  const example=d.sections.at(-1);assert.match(example[0],/^Worked/);assert.ok(words(example[1])>=30);examples.push(example[1]);
  assert.ok(links.length&&links.every(x=>x.reason.trim()),d.slug+' missing application link');
  assert.ok(intent.query.trim()&&intent.purpose.trim()&&intent.academicNote.trim()&&intent.overlap!==d.slug&&Object.hasOwn(review,intent.overlap));
  assert.equal(intent.measuredVolume,null);assert.equal(intent.searchDemandVerified,false);assert.equal(intent.facultyApproved,false);
  const path=base+d.topic+'/'+d.slug+'/',html=render(path,{asOf:reviewedOn});
  assert.equal((html.match(/<h1>/g)||[]).length,1,path);assert.match(html,/noindex,nofollow,noarchive/);
  assert.doesNotMatch(html,/rel="canonical"|application\/ld\+json|<script\b/);
  assert.ok(html.includes('<meta name="description" content="'+esc(d.summary)+'"')&&html.includes('<h1>'+esc(d.title)+'</h1>'));
  assert.ok(html.includes(esc(e.answer))&&html.includes(esc(example[1])));
  for(const q of e.questions){assert.ok(html.includes('<summary>'+esc(q.q)+'</summary>'));assert.ok(html.includes(esc(q.a)));}
  for(const l of links){assert.ok(html.includes('href="'+esc(l.url)+'"'));assert.ok(html.includes(esc(l.reason)));}
  rows.push({slug:d.slug,path,title:d.title,topic:d.topic,questions:e.questions.length,coreWords:words(d.sections.flat().join(' ')),sourceIds:e.sourceIds,resourceCount:links.length,resourceIds:links.map(x=>x.id),contentDigest:digest([d,e,links]),intent});
 }
 unique(questions,'question across library');unique(answers,'answer across library');unique(examples,'worked application');
 const totalLinks=rows.reduce((n,x)=>n+x.resourceCount,0);
 assert.equal(questions.length,200);assert.equal(examples.length,20);assert.equal(totalLinks,37);
 return {mode:'EDITORIAL_DRAFT_STRUCTURAL_AUDIT_ONLY',reviewedOn,articleCount:rows.length,questionCount:questions.length,workedApplications:examples.length,resourceMappings:totalLinks,exactDuplicateQuestions:0,exactDuplicateAnswers:0,semanticReview:'editorial notes only; independent faculty review pending',actualSearchDemandVerified:false,liveResourceReachabilityVerified:false,publicationAuthorized:false,deployAuthorized:false,rows};
}
