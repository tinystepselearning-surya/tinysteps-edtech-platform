import test from 'node:test';
import assert from 'node:assert/strict';
import {searchStemLessons} from '../packages/academy/content/school-stem-student-navigation.ts';
import {lessonsFor} from '../packages/academy/content/school-stem.ts';
import {links} from '../packages/academy/content/school-stem-curriculum.ts';
const all={strand:'all',chapter:'all',query:''};
test('student search preserves grade isolation and existing default lesson order',()=>{
 for(const grade of [6,7])assert.deepEqual(searchStemLessons(grade,all),lessonsFor(grade));
 for(const grade of [8,9,10])assert.deepEqual(searchStemLessons(grade,all),[]);
 assert.equal(searchStemLessons(6,{...all,query:'  FRACTIONS  '}).some(l=>l.id==='stem-fractions'),true);
 assert.deepEqual(searchStemLessons(6,{...all,query:'zzzz-no-matching-concept'}),[]);
});
test('chapter, strand and search filters combine without leaking other grades or unrelated chapters',()=>{
 const matches=searchStemLessons(6,{strand:'stem-g6-1',chapter:'g6-math-7',query:'fraction'});
 assert.ok(matches.length>=2);
 for(const l of matches){assert.equal(l.pathwayId,'stem-g6-1');assert.ok(links.some(m=>m.chapterId==='g6-math-7'&&m.lessonId===l.id));}
 assert.deepEqual(searchStemLessons(7,{...all,chapter:'g6-math-7'}),[]);
});
