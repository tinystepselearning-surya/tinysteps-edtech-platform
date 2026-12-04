// Build-only overlay on exact-head CRM candidate; never calls cloud or deploys.
import assert from 'node:assert/strict';
import {addPlacementSection,allowPlacementDelivery,placementAsset,placementStyle,placementClient,placementCss} from './admissions-video-placement.mjs';
import {readFileSync,writeFileSync,cpSync,rmSync,mkdirSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const source=resolve(root,'release-evidence/admissions-crm-production'),out=resolve(root,'release-evidence/admissions-video-release');
const read=p=>JSON.parse(readFileSync(p,'utf8')),write=(p,x)=>writeFileSync(p,JSON.stringify(x,null,2)+'\n');
const args=process.argv.slice(2);assert.ok(args.length===0||(args.length===1&&args[0]==='--publication-ready'),'Unknown build option');const publicationReady=args.length===1;
const prior=read(resolve(source,'release-review.json'));assert.equal(prior.sourceHead,head);assert.equal(prior.deployAuthorized,false);
const config=read(resolve(source,'firebase-config-proposal.json'));assert.ok(config.hosting.rewrites.some(r=>r.function.functionId==='admissionsCrm'));assert.ok(config.hosting.rewrites.some(r=>r.function.functionId==='admissionsOwnerSession'));
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});cpSync(resolve(source,'site'),resolve(out,'site'),{recursive:true});cpSync(resolve(source,'functions'),resolve(out,'functions'),{recursive:true});
const video=resolve(out,'video-functions');mkdirSync(video);const owner=resolve(root,'infrastructure/admissions/owner-portal/functions');
for(const n of ['package.json','package-lock.json','owner-session.mjs','video-library.mjs'])cpSync(resolve(owner,n),resolve(video,n));
cpSync(resolve(owner,'video-index.mjs'),resolve(video,'index.mjs'));
const rewrite=(source,functionId)=>({source,function:{functionId,region:'asia-south1'}});
config.hosting.rewrites.push(rewrite('/surya/api/videos','admissionsVideoAdmin'),rewrite('/videos/sri-raama','admissionsPublicVideos'),rewrite('/videos/sri-raama/**','admissionsPublicVideos'));
config.functions.push({source:'video-functions',codebase:'admissions-video',runtime:'nodejs22',ignore:['node_modules','.git','.env*','firebase-debug*.log']});
const map=[['','homepage'],...['jee','neet','eapcet','mpc','bipc','mec','cec'].map(x=>['programmes/'+x,x]),['campus-life','campus-life'],['digital-learning','digital-learning'],['about-us','leadership'],['achievements','achievements'],...['kukatpally','nizampet','mehdipatnam','gudimalkapur','miyapur-ac','miyapur-girls'].map(x=>['campuses/'+x,x])];
const linked=[];
if(publicationReady){
 allowPlacementDelivery(config);
 writeFileSync(resolve(out,'site'+placementAsset),placementClient);writeFileSync(resolve(out,'site'+placementStyle),placementCss);
 for(const [route,label] of map){
  const path=resolve(out,'site/sri-raama',route,'index.html');if(!existsSync(path))continue;
  const html=readFileSync(path,'utf8');
  if(!/<meta name="robots" content="index,follow">/.test(html))continue;
  writeFileSync(path,addPlacementSection(html,label));linked.push(route);
 }
 assert.ok(linked.includes(''),'Homepage not mapped');
}
const robots=resolve(out,'site/robots.txt');if(publicationReady)writeFileSync(robots,readFileSync(robots,'utf8').trimEnd()+'\nSitemap: https://admissions.tinystepslearning.com/videos/sri-raama/sitemap.xml\n');
write(resolve(out,'firebase-config-proposal.json'),config);
write(resolve(out,'release-review.json'),{mode:'VIDEO_LIBRARY_CANDIDATE_ONLY',sourceHead:head,project:'tiny-steps-admissions',deployAuthorized:false,publicationEnabled:false,productionAuthorized:false,unifiedProductionVideoNavigation:false,publicationLinksPrepared:publicationReady,linkedRoutes:linked,requires:['exact-head acceptance','reconcile against deployed CRM/Hosting config','integrate authenticated video navigation with production CRM cookie session before any release','provision separate service accounts','verify Firestore and owner authentication','enable admin draft saving independently','verify consent policy and public watch pages before enabling publication']});
console.log('Video library candidate assembled; no deployment.');
