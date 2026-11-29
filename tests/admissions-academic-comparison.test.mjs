import test from 'node:test';
import assert from 'node:assert/strict';
import {historicalPublishedMarks,historicalMarksHighlights,published2024Highlights} from '../scripts/admissions-academic-comparison.mjs';
test('all selected score entries counted, exact inclusive thresholds',()=>{
 assert.deepEqual(published2024Highlights(),{count:43,above95:42,above98:34,above99:13});
});
test('historical maxima retain their source and all four streams',()=>{
 assert.deepEqual(historicalPublishedMarks(),[
 {stream:'Junior MPC',score:466,max:470},
 {stream:'Junior BiPC',score:433,max:440},
 {stream:'Senior MPC',score:987,max:1000},
 {stream:'Senior BiPC',score:987,max:1000}
 ]);
});
test('historical markup is positive but does not imply annual trends',()=>{
 const h=historicalMarksHighlights();
 assert.equal((h.match(/class="sr-compare-card"/g)||[]).length,4);
 assert.match(h,/2023 institutional prospectus/);
 assert.match(h,/not a year-on-year comparison/);
 assert.doesNotMatch(h,/<script|<img|hall_ticket|student_name/);
});
