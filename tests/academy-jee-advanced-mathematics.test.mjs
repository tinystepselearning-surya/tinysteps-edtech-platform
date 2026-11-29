import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditMathematics} from '../packages/academy/advanced/mathematics-audit.mjs';
import {scoreAdvanced} from '../packages/academy/advanced/scoring.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../packages/academy/advanced/'+p,import.meta.url),'utf8'));
const batch=load('mathematics-drafts.json'),registry=load('syllabus-registry-2026.json');
const fac=n=>n<2?1:n*fac(n-1),C=(n,k)=>k<0||k>n?0:fac(n)/(fac(k)*fac(n-k));
test('all 20 chapter divisions contain structured draft resources and practice',()=>{
 const a=auditMathematics(batch,registry);assert.equal(a.chapterCount,20);assert.equal(a.lessons,20);assert.equal(a.questions,52);assert.equal(a.challenge,12);
 assert.equal(a.objectiveCount+a.unlinkedObjectives.length,59);assert.equal(a.publicationReady,false);
});
test('rejects broken mappings, incomplete records and false approval',()=>{
 for(const mutate of [b=>b.lessons.pop(),b=>b.questions[0].conceptIds=['ja26-physics-rotation-01'],b=>b.lessons[0].sourcePages=[16],b=>b.publicationReady=true,b=>b.questions[0].review='approved',b=>b.questions[1].stem=b.questions[0].stem,b=>delete b.questions.find(q=>q.id.endsWith('-challenge')).alternativeSolution]){
 const b=structuredClone(batch);mutate(b);assert.throws(()=>auditMathematics(b,registry));}
});
test('recompute all 32 numerical answers from their problem parameters',()=>{
 const values=[1,3,5,7],mean=values.reduce((s,x)=>s+x,0)/values.length;
 const n={'sets-functions':5-8,complex:5**2-(-1)**2,quadratics:10**2+7**2-2*10+1,progressions:12*(1-12/48)**3*16,logarithms:Math.sqrt(2**5+4),counting:fac(7)-2*fac(6),binomial:C(6,5)+3*C(6,3)+3*C(6,1),matrices:2-1,probability:3*(.4*.75)/(.4*.75+.6*.25),statistics:4*values.reduce((s,x)=>s+(x-mean)**2,0)/values.length,trigonometry:2+2,lines:(6**2+8**2)/4,circles:2*Math.sqrt(25-4**2),conics:3*2*(-1)+3*(2-1),spatial:Math.abs(2*2-(-1)+2*4-4)/3,limits:3,differential:((-2)**3-12*(-2)+1)-(2**3-12*2+1),integral:12*2*(1/2-1/4),ode:3-2/4,vectors:1+2*6};
 const extra={'sets-functions':new Set([1,3,5,6,4,2]).size,complex:(4+2)**2,quadratics:Math.sqrt(31+18),counting:2*(fac(7)-2*fac(6)),binomial:C(5,4)-3*C(5,3)+3*C(5,2)-C(5,1),matrices:1+2*2,probability:C(3,2),conics:(4/2)**2-4*(-6/2),spatial:(-1-2+3)**2/3,differential:[-2,1+Math.sqrt(6),1-Math.sqrt(6)].filter(x=>Math.abs(x**3-9*x-10)<1e-9).length,integral:30*2*(1/3-1/5),ode:3*(3+1)};
 const all=[...Object.entries(n).map(([k,v])=>['ja-m-'+k+'-numeric',v]),...Object.entries(extra).map(([k,v])=>['ja-m-'+k+'-challenge',v])];
 assert.equal(all.length,batch.questions.filter(q=>q.format==='numeric').length);
 for(const [id,v] of all){const q=batch.questions.find(q=>q.id===id);assert.ok(q,id);assert.ok(Math.abs(Number(q.correct)-v)<1e-8,id);}
});
test('multiple-correct scoring, cardinality and key-position diversity',()=>{
 const multi=batch.questions.filter(q=>q.format==='multiple-correct'),rule={full:4,wrong:-2,blank:0,partialPerCorrect:1};
 assert.deepEqual([...new Set(multi.map(q=>q.correct.length))].sort(),[2,3]);assert.ok(new Set(multi.map(q=>q.correct.join(''))).size>=6);
 for(const q of multi){assert.equal(scoreAdvanced(q,q.correct,rule).points,4);assert.equal(scoreAdvanced(q,null,rule).points,0);assert.equal(scoreAdvanced(q,[q.correct[0]],rule).points,1);const wrong=q.options.find(o=>!q.correct.includes(o.id));assert.ok(wrong);assert.equal(scoreAdvanced(q,[wrong.id],rule).points,-2);}
});
