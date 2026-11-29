import test from 'node:test';
import assert from 'node:assert/strict';
import {comparablePublishedMarks,publishedMarksComparison} from '../scripts/admissions-academic-comparison.mjs';
test('only matching streams and denominators from the two published sources',()=>{
 assert.deepEqual(comparablePublishedMarks(),[
 {stream:'Junior MPC',previous:466,current:467,max:470},
 {stream:'Junior BiPC',previous:433,current:437,max:440},
 {stream:'Senior MPC',previous:987,current:990,max:1000},
 {stream:'Senior BiPC',previous:987,current:987,max:1000}
 ]);
});
test('mismatched denominator is never compared',()=>{
 assert.deepEqual(comparablePublishedMarks([{edition:2023,year:'2023 brochure',rows:[['MPC',90,100]]},{edition:2025,year:'2024 IPE',rows:[['MPC',95,110]]}]),[]);
});
test('comparison is static, source labelled and does not infer cohort outcomes',()=>{
 const h=publishedMarksComparison();
 assert.equal((h.match(/class="sr-compare-card"/g)||[]).length,4);
 assert.match(h,/2023 brochure/);assert.match(h,/2024 IPE/);
 assert.match(h,/examination year is not established/);
 assert.match(h,/not matched cohorts, annual trends, pass rates/);
 assert.doesNotMatch(h,/<script|<img|hall_ticket|student_name/);
});
