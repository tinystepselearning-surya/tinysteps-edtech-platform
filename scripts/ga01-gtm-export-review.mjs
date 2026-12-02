// Local only. Do not commit or upload the raw owner export to GitHub/CI artifacts.
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inspectExport} from '../packages/analytics/ga01-gtm-export-review.mjs';
import {reviewSemantics} from '../packages/analytics/ga01-gtm-semantic-review.mjs';
assert.ok(process.argv.length===4||(process.argv.length===5&&process.argv[4]==='--strict'),'Usage: node scripts/ga01-gtm-export-review.mjs PLATFORM EXPORT_JSON [--strict]');
const [platform,path]=process.argv.slice(2);assert.ok(statSync(path).size<=5*1024*1024,'Export too large');
const bytes=readFileSync(path);const result=(process.argv[4]==='--strict'?reviewSemantics:inspectExport)(platform,JSON.parse(bytes.toString('utf8')));
console.log(JSON.stringify({...result,exportSha256:createHash('sha256').update(bytes).digest('hex')},null,2));

if(process.argv[4]==='--strict'&&!result.staticSemanticsPassed)process.exitCode=1;
