import test from 'node:test';
import assert from 'node:assert/strict';
import {partners,pages} from '../apps/admissions-review/src/catalogue.ts';
import {campusBrief,campusGroups} from '../apps/admissions-review/src/campus-content.ts';
const p=partners[0];
test('all nine campus routes have distinct editorial and local search briefs, no asserted availability',()=>{const b=p.campuses.map(c=>campusBrief(p,c));assert.equal(b.length,9);assert.ok(b.every(x=>x&&x.questions.length===3&&x.terms.length===3&&x.intro&&x.focus));for(const field of ['intro','focus'])assert.equal(new Set(b.map(x=>x[field])).size,9);assert.equal(new Set(b.flatMap(x=>x.questions)).size,27);assert.equal(new Set(b.flatMap(x=>x.terms)).size,27);assert.equal(pages.filter(x=>x.kind==='campus').length,9);});
test('co-located records remain grouped without losing any dedicated routes',()=>{const g=campusGroups(p);assert.equal(g.length,7);assert.equal(g.flatMap(x=>x.campuses).length,9);const shared=g.filter(x=>x.sharedAddress);assert.equal(shared.length,1);assert.equal(shared[0].campuses.length,3);assert.ok(shared[0].campuses.every(c=>c.slug.startsWith('gokul-')));});
test('future institution does not inherit Sri Rama editorial content; returned brief is independent',()=>{const c=p.campuses[0],other={...p,id:'partner-other',slug:'other'};assert.equal(campusBrief(other,c),null);assert.equal(campusBrief(p,{...c,address:'different'}),null);const b=campusBrief(p,c);b.terms.push('tampered');assert.equal(campusBrief(p,c).terms.length,3);});
