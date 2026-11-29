// Produce an isolated local-only composite of the existing certified site and approved facts.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,realpathSync,existsSync} from 'node:fs';
import {resolve,relative,isAbsolute,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {integrationPlan,enrichExisting,knowledgeCandidate,detailPages} from './admissions-academic-distribution.mjs';
import {css,root} from './admissions-academic-knowledge.mjs';
import {readApprovedCatalogue,publicBrochureDataset} from './admissions-academic-catalogue.mjs';
const [input,output,...rest]=process.argv.slice(2);
if(!input||!output||rest.length)throw Error('Usage: node scripts/build-admissions-academic-integrated-review.mjs /absolute/private-packet.json /absolute/new-private-review');
const repo=realpathSync(fileURLToPath(new URL('../',import.meta.url)));
const outside=p=>{const r=relative(repo,p);return r==='..'||r.startsWith('..'+(process.platform==='win32'?'\\':'/'))||isAbsolute(r);};
const src=input==='--git-catalogue'?null:realpathSync(input),dest=join(realpathSync(dirname(resolve(output))),resolve(output).split(/[\\/]/).at(-1));
if((src&&!outside(src))||!outside(dest)||existsSync(dest))throw Error('Private input and new output directory must be outside repository');
const p=integrationPlan(src?JSON.parse(readFileSync(src,'utf8')):readApprovedCatalogue());
for(const script of ['build-admissions-public.mjs','verify-admissions-public.mjs'])execFileSync(process.execPath,[join(repo,'scripts',script)],{cwd:repo,stdio:'inherit'});
const original=join(repo,'release-evidence/admissions-public/site'),site=join(dest,'site');
mkdirSync(dest,{mode:0o700});
const write=(path,data)=>{mkdirSync(dirname(path),{recursive:true,mode:0o700});writeFileSync(path,data,{mode:0o600,flag:'wx'});};
let rootSeen=false;
function copy(dir,prefix=''){
 for(const n of readdirSync(dir)){const rel=prefix+n,path=join(dir,n),st=lstatSync(path);
  if(st.isSymbolicLink())throw Error('Unexpected symlink');
  if(st.isDirectory()){copy(path,rel+'/');continue;}
  if(!st.isFile())throw Error('Unexpected file type');
  if(['sitemap.xml','robots.txt'].includes(rel))continue;
  const bytes=readFileSync(path);
  if(rel.endsWith('index.html')){const route='/'+rel.slice(0,-'index.html'.length);if(route===root)rootSeen=true;write(join(site,rel),enrichExisting(p,route,bytes.toString('utf8')));}
  else if(rel.endsWith('.html')){write(join(site,rel),enrichExisting(p,'/404.html',bytes.toString('utf8')));}
  else write(join(site,rel),bytes);
 }
}
copy(original);if(!rootSeen)throw Error('Existing achievements page missing');
for(const r of detailPages(p))write(join(site,r.path.slice(1),'index.html'),r.html);
if(p.approvedCount)write(join(site,'assets/results.css'),css);
write(join(site,'robots.txt'),'User-agent: *\nDisallow: /\n');
write(join(dest,'PUBLIC-BROCHURE-DATASET-CANDIDATE.json'),JSON.stringify(publicBrochureDataset(),null,2)+'\n');
write(join(dest,'PRIVATE-knowledge-candidate.json'),JSON.stringify(knowledgeCandidate(p),null,2)+'\n');
console.log(JSON.stringify({mode:'PRIVATE_REVIEW_ONLY',existingAchievements:root,approvedCount:p.approvedCount,detailPages:p.routes.length-1,publicationEnabled:false}));
