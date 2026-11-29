import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pages} from '../apps/admissions-review/src/catalogue.ts';
import {buildSeoManifest} from '../apps/admissions-review/src/seo.ts';
const root=new URL('../apps/admissions-review/dist/',import.meta.url);
const m=buildSeoManifest(pages);
const graph=new Map();
for(const p of m.routes){
 const html=readFileSync(new URL(p.path.slice(1)+'index.html',root),'utf8');
 assert.match(html,/<meta name="robots" content="noindex,nofollow">/);
 assert.doesNotMatch(html,/<link[^>]*rel=["']canonical["']/i);
 assert.doesNotMatch(html,/<script[^>]*application\/ld\+json/i);
 const links=[...html.matchAll(/<a\s[^>]*href="([^"]+)"/g)].map(x=>x[1]);
 assert.ok(links.every(x=>m.routes.some(r=>r.path===x)),'Unknown or external link at '+p.path);
 graph.set(p.path,links);
 if(p.path!=='/')assert.match(html,/aria-label="Breadcrumb"/);
}
const reachable=new Set(),queue=['/'];
while(queue.length){const p=queue.shift();if(reachable.has(p))continue;reachable.add(p);queue.push(...graph.get(p));}
assert.equal(reachable.size,m.routes.length,'Orphan route');
assert.ok(!readdirSync(root).some(x=>/^sitemap|^llms\.txt/i.test(x)),'Unexpected public discovery artifact');
const robots=readFileSync(new URL('robots.txt',root),'utf8');assert.match(robots,/Disallow: \//);assert.doesNotMatch(robots,/Sitemap:/i);
const out=new URL('../release-evidence/admissions-review/',import.meta.url);mkdirSync(out,{recursive:true});
writeFileSync(new URL('seo-plan.json',out),JSON.stringify({...m,internalLinkGraph:Object.fromEntries(graph),reachableCount:reachable.size},null,2)+'\n');
console.log('A03: '+m.routes.length+' reachable noindex routes; zero sitemap entries, zero active canonical/schema; internal report generated.');
