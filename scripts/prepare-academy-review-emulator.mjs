import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {validateReviewTarget} from './academy-review-plan.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const config=read('firebase.academy-review.json');
validateReviewTarget('tiny-steps-academy-7a886','academy-review',config,read('firebase.academy.json'));
const project='demo-edx-academy-review';
writeFileSync('.edx-emulator-academy-review.json',JSON.stringify({hosting:{...config.hosting,site:project},emulators:{hosting:{host:'127.0.0.1',port:5093},ui:{enabled:false},singleProjectMode:true}},null,2)+'\n');
