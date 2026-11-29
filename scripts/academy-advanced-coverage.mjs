import {readFileSync} from 'node:fs';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {buildAdvancedCoverage} from '../packages/academy/advanced/coverage.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../packages/academy/'+p,import.meta.url),'utf8'));
const result=buildAdvancedCoverage(load('advanced/syllabus-registry-2026.json'),load('knowledge/jee-main-2026-reference.json'),allDrafts,load('advanced/reference.json'),load('advanced/pilot-drafts.json'));
process.stdout.write(JSON.stringify(result,null,2)+'\n');
