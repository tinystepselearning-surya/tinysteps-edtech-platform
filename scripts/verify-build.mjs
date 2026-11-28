import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {plan} from './release-plan.mjs';
const targets=JSON.parse(readFileSync(new URL('../infrastructure/targets.json',import.meta.url),'utf8'));
for(const name of ['academy','admissions']){
 const dir=new URL('../apps/'+name+'/dist/',import.meta.url);
 const html=readFileSync(new URL('index.html',dir),'utf8');
 assert.match(html,/noindex,nofollow/);
 assert.match(html,/Development preview/);
 assert.match(html,/<div id="root"><main/);
 assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1);
 assert.match(html,name==='academy'?/Build stronger academic foundations/:/Find the right academic pathway/);
 assert.match(readFileSync(new URL('404.html',dir),'utf8'),/Page not found/);
 assert.match(readFileSync(new URL('robots.txt',dir),'utf8'),/Disallow: \//);
 assert.doesNotMatch(html,/tinysteps-react-v1|sri-rama-digital-demo/);
 plan(name,targets[name].projectId,targets[name].siteId);
 console.log(name+': rendered preview and release-plan checks PASS');
}
