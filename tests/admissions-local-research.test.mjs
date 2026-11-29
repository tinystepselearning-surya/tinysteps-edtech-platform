import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {partners,pages} from '../apps/admissions-review/src/catalogue.ts';
import {verifyLocalResearch} from '../scripts/verify-admissions-local-research.mjs';
const m=JSON.parse(readFileSync(new URL('../docs/architecture/EDX_ADMISSIONS_W02_LOCAL_RESEARCH.json',import.meta.url),'utf8'));
test('all nine profiles have unique research targets, sourced benchmarks and held metrics',()=>{assert.deepEqual(verifyLocalResearch(m,partners[0],pages),{profiles:9,terms:33,sources:10,indexEligible:0});});
test('reject invented volume, duplicate target, invalid route/source or early publication',()=>{for(const edit of [x=>x.campuses[0].volume=100,x=>x.campuses[1].primary=x.campuses[0].primary,x=>x.campuses[0].path='/other/',x=>x.campuses[0].benchmarkSourceIds=['unknown'],x=>x.campuses[0].indexEligible=true,x=>x.sharedGroup.gbpDecision='approved',x=>x.publicIndexing=true]){const copy=structuredClone(m);edit(copy);assert.throws(()=>verifyLocalResearch(copy,partners[0],pages));}});
