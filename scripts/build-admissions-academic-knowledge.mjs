// Local preview only. Output must be a newly created directory outside the repository.
import {readFileSync,mkdirSync,writeFileSync,realpathSync} from 'node:fs';
import {resolve,dirname,relative,isAbsolute,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {plan,renderCandidate,manifest,css} from './admissions-academic-knowledge.mjs';
const [input,output,...rest]=process.argv.slice(2);
if(!input||!output||rest.length)throw Error('Usage: node scripts/build-admissions-academic-knowledge.mjs /absolute/private-packet.json /absolute/new-private-preview');
const repo=realpathSync(fileURLToPath(new URL('../',import.meta.url)));
const outside=p=>{const r=relative(repo,p);return r==='..'||r.startsWith('../')||isAbsolute(r);};
const src=realpathSync(input),dest=join(realpathSync(dirname(resolve(output))),resolve(output).split('/').at(-1));
if(!outside(src)||!outside(dest))throw Error('Private input and preview must be outside repository');
const p=plan(JSON.parse(readFileSync(src,'utf8')));
mkdirSync(dest,{mode:0o700}); // fail if directory exists; never overwrite
const write=(path,data)=>{const target=join(dest,path);mkdirSync(dirname(target),{recursive:true,mode:0o700});writeFileSync(target,data,{mode:0o600,flag:'wx'});};
for(const r of p.routes)write(r.path.slice(1)+'index.html',renderCandidate(r,p.routes));
write('assets/results.css',css);
write('robots.txt','User-agent: *\nDisallow: /\n');
write('review-manifest.json',JSON.stringify(manifest(p),null,2)+'\n');
console.log(JSON.stringify({mode:'LOCAL_REVIEW_ONLY',sourceCount:p.sourceCount,approvedCount:p.approvedCount,routeCount:p.routes.length,holds:p.holds}));
