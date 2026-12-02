// Independent preview journeys: preserve failures and collect both reports.
import {spawnSync} from 'node:child_process';
let failed=false;
for(const script of ['scripts/ilp-exam-studio-smoke.mjs','scripts/ilp-block-builder-smoke.mjs']){
 const result=spawnSync(process.execPath,[script],{stdio:'inherit',env:process.env});
 if(result.status!==0||result.error){failed=true;console.error(script+' failed: '+(result.error??result.signal??result.status));}
}
if(failed)process.exitCode=1;
