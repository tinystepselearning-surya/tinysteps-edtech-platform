// A separate owner-review artifact. Never deploy this directory to the live site.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync,cpSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {resolve,join,relative,sep,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {build} from 'vite';
import {ilpPublicBundleGuard} from './ilp-public-bundle-guard.mjs';
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const scan=root=>{const files=[];function walk(dir){for(const name of readdirSync(dir).sort()){const p=join(dir,name),s=lstatSync(p);assert.ok(!s.isSymbolicLink(),'Symlink in candidate');if(s.isDirectory())walk(p);else{assert.ok(s.isFile());files.push({path:relative(root,p).split(sep).join('/'),sha256:hash(p)});}}}walk(root);return files;};
const entries=[
 ['JEE Main','/jee/','Concept learning, scientific models and practice tests'],
 ['JEE Advanced','/jee-advanced/','Advanced reasoning, chapter exploration and assessments'],
 ['NEET UG','/neet/','Biology library, scientific models and available draft practice'],
 ['TG EAPCET','/tg-eapcet/','Visual learning and revision'],
 ['AP EAPCET','/ap-eapcet/practice/','Practice, recall and historical-format mock tests'],
 ['School STEM','/classes-6-10/','Concept learning for Classes 6–7; Classes 8–10 planned']
];
const hubNav='<nav aria-label="Academy owner review" class="owner-review-nav"><a href="/owner-review/">All six programme previews</a> · <a href="/tg-eapcet/test-centre/">TG EAPCET test centre</a> · Review build — not for production</nav>';
const css='.owner-review-nav{padding:12px 18px;background:#132d43;color:white;font:14px/1.5 system-ui}.owner-review-nav a{color:#d6f7f3;text-decoration:underline}';
const head=(title)=>'<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>'+title+'</title></head>';
const safeMarkup=h=>{
 let s=h.replace(/<meta\b[^>]*name=["']robots["'][^>]*>/gi,'').replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi,'').replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,'');
 assert.ok(s.includes('</head>')&&s.includes('</body>'));
 s=s.replace('</head>','<meta name="robots" content="noindex,nofollow,noarchive"><meta name="academy-owner-preview" content="true"><link rel="stylesheet" href="/owner-review/review.css"></head>').replace('</body>',hubNav+'</body>');
 return s;
};
// Student release changes only presentation labels, never questions, marking rules or academic status.
function studentCopyPlugin(){
 const edits={
 // Advanced public copy is now authored directly in the component. Keep only the student not-found metadata transformation.
 'apps/academy-public/src/AdvancedProgramme.tsx':[
 ['Advanced preview not found','Advanced page not found'],
 ['Unknown development preview route.','Unknown learning resource.']],
 'apps/tg-eapcet-academy/src/main.tsx':[
 ['>Internal review<','>Self-study<'],
 ['Draft academic resources · Not for public release · No payment or account required','Free self-study · No account required'],
 ['Internal development preview','Independent self-study']],
 'apps/tg-eapcet-test-centre/src/Workspace.tsx':[
 ['TG EAPCET · Internal review','TG EAPCET · Free practice'],
 [' · Not for public release',''],
 ['No payment, login or public release.','No payment or login required.'],
 ['Single-tab draft review.','Single-tab independent practice.']],
 'apps/tg-eapcet-lab/src/Workspace.tsx':[
 ['TG EAPCET · Phase 22A.3C · Local review','TG EAPCET · Visual learning'],
 [' · Not for public release.','.'],
 ['Independent academic review preview','Independent academic practice']],
 'apps/master-data-lab/src/SchoolStemReview.tsx':[
 ['SCHOOL STEM · DEVELOPMENT REVIEW','SCHOOL STEM · INDEPENDENT LEARNING'],
 ['Curriculum & review','Curriculum & sources'],
 ['Full review catalogue — for inspecting all resources.','Full learning catalogue — explore all available resources.'],
 ['Open full review catalogue','Open full learning catalogue']],
 'apps/neet-lab/programme.mjs':[
 ['inspect shared Physics and Chemistry candidates','practise shared Physics and Chemistry questions'],
 ['Physics resource review','Physics practice'],
 ['Chemistry resource review','Chemistry practice'],
 ["e('p','Review queue: '+u.reviewQueue)","e('p','Historical scope; independent review pending')"]]
 };
 return {name:'student-release-copy',enforce:'pre',transform(s,id){const key=Object.keys(edits).find(k=>id.endsWith('/'+k));if(!key)return;if(key==='apps/academy-public/src/AdvancedProgramme.tsx'){assert.ok(s.includes('academy-public-indexing')&&s.includes('academy-owner-preview')&&s.includes('!publicRelease&&<div className="ja-disclosure">'),'Advanced public/review disclosure guard missing');assert.doesNotMatch(s,/ACADEMIC DEVELOPMENT PREVIEW|Development only · no indexing|no production release/,'Obsolete Advanced public copy');}for(const [from,to] of edits[key]){if(!s.includes(from))throw Error('Student copy drift: '+key+' '+from);s=s.replaceAll(from,to);}return s;},transformIndexHtml(h){return h.replaceAll('NEET UG · LOCAL REVIEW','NEET UG · SELF-STUDY').replaceAll('Local review · historical','Independent self-study · historical').replaceAll('Educational review only.','Educational self-study.').replaceAll('This local interactive review requires JavaScript.','This interactive learning workspace requires JavaScript.').replaceAll('NEET UG review experience','NEET UG self-study experience').replaceAll(' · Internal review','').replaceAll(' — review</title>','</title>').replaceAll(' · Draft Test Centre',' · Free Test Centre');}};
}

export async function buildProgrammeSubtrees({root,out,student=false}){
 const apps=join(root,'apps'),temp=mkdtempSync(join(apps,'owner-preview-generated-'));
 const buildApp=async(app,namespace,plugins=[])=>{
  const dest=join(out,namespace);assert.ok(!existsSync(dest),'Review namespace collision: '+namespace);
  await build({root:app,configFile:false,publicDir:false,base:'/'+namespace+'/',mode:'production',esbuild:{jsx:'automatic'},logLevel:'warn',plugins:student?[ilpPublicBundleGuard(),studentCopyPlugin(),...plugins]:plugins,build:{outDir:dest,emptyOutDir:true,sourcemap:false}});
  assert.ok(existsSync(join(dest,'index.html')));
 };
 const makeEntry=(name,source,title)=>{
  const dir=join(temp,name);mkdirSync(dir,{recursive:true});
  writeFileSync(join(dir,'index.html'),head(title)+'<body><div id="root"></div><script type="module" src="./main.tsx"></script></body></html>');
  writeFileSync(join(dir,'main.tsx'),source);return dir;
 };
 try{
  const advanced=makeEntry('advanced',"import {createRoot} from 'react-dom/client';\nimport {AdvancedProgramme} from '../../academy-public/src/AdvancedProgramme';\nfunction mount(){const root=createRoot(document.getElementById('root')!);root.render(<AdvancedProgramme path={location.pathname}/>);return ()=>root.unmount();} const shell=(window as any).__academyShell;if(shell)shell.register('jee-advanced',mount);else mount();",student?'JEE Advanced | Tiny Steps Academy':'JEE Advanced — owner review');
  await buildApp(advanced,'jee-advanced');
  const {candidateRoutes}=await import(pathToFileURL(join(root,'packages/academy/advanced/programme-routes.ts')).href);
  assert.equal(candidateRoutes.length,326);
  const advancedHtml=readFileSync(join(out,'jee-advanced/index.html'),'utf8');
  for(const r of candidateRoutes){assert.match(r.path,/^\/jee-advanced\/(?:[a-z0-9-]+\/)*$/);const dest=join(out,r.path.slice(1),'index.html');mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,advancedHtml);}
  // Preserve student practice; omit the internal capacity inspector from the preview.
  let neetStripped=false;
  await buildApp(join(apps,'neet-lab'),'neet',[{name:'neet-owner-student-only',enforce:'pre',transform(s,id){
   if(!id.endsWith('/apps/neet-lab/academic-depth.mjs'))return;
   const marker="const auditBox=e('section'";assert.ok(s.includes(marker));neetStripped=true;
   return s.slice(0,s.indexOf(marker)).replace('finalTargetAudit,','');
  }},...(student?[{name:'neet-student-mount-lifecycle',enforce:'pre',transformIndexHtml:{order:'pre',handler(h){const library='<script type="module" src="./library.mjs"></script>',test='<script type="module" src="./test-centre.mjs"></script>';assert.ok(h.includes(library)&&h.includes(test),'NEET lazy entry drift');return h.replace(library,'<script type="module" src="./deferred-learning.mjs"></script>').replace(test,'');}},transform(s,id){const name=id.match(/\/apps\/neet-lab\/(main|library|test-centre|programme|academic-depth)\.mjs$/)?.[1];if(!name)return;const imports=[];const body=s.replace(/^import [^\n]+;\s*$/gm,line=>{imports.push(line.trim());return '';});assert.ok(imports.length,'NEET mount imports '+name);const lazy=name==='library'||name==='test-centre';return imports.join('\n')+'\n'+(lazy?'export ':'')+'function mount(){\n'+body+'\n'+(name==='test-centre'?'return ()=>stop();':'')+'\n}\n'+(lazy?'':'if(window.__academyShell)window.__academyShell.register(\"neet\",mount);else mount();');}}]:[])]);assert.ok(neetStripped);
  await buildApp(join(apps,student?'tg-eapcet-academy':'tg-eapcet-lab'),'tg-eapcet');
  await buildApp(join(apps,'tg-eapcet-test-centre'),'tg-eapcet/test-centre');
  const stem=makeEntry('stem',"import {createRoot} from 'react-dom/client';\nimport '../../../packages/design-system/academy-tokens.css';\nimport '../../master-data-lab/src/lab.css';\nimport '../../master-data-lab/src/institutional.css';\nimport {SchoolStemReview} from '../../master-data-lab/src/SchoolStemReview';\nfunction mount(){const root=createRoot(document.getElementById('root')!);root.render(<main><SchoolStemReview/></main>);return ()=>root.unmount();} const shell=(window as any).__academyShell;if(shell)shell.register('school-stem',mount);else mount();",student?'School STEM foundations | Tiny Steps Academy':'School STEM — owner review');
  let stemStripped=false;const virtual='\0owner-review-stem-no-faculty';
  await buildApp(stem,'classes-6-10',[{name:'stem-owner-student-only',enforce:'pre',resolveId(id,importer){
   if(id==='./SchoolStemQualityReview'&&importer?.endsWith('/SchoolStemReview.tsx')){stemStripped=true;return virtual;}
  },load(id){if(id===virtual)return 'export function SchoolStemQualityReview(){return null}';}}]);assert.ok(stemStripped);
 }finally{rmSync(temp,{recursive:true,force:true});}

}

export async function buildOwnerPreview({root,releaseDir,candidate}){
 const base=join(releaseDir,'combined'),out=join(releaseDir,'owner-review');
 assert.equal(candidate.mode,'INTEGRATED_CANDIDATE_NO_DEPLOYMENT');
 assert.equal(candidate.deployAuthorized,false);assert.equal(candidate.routes,321);
 assert.deepEqual(scan(base),candidate.files);
 assert.ok(!existsSync(out));cpSync(base,out,{recursive:true,errorOnExist:true,force:false});
 await buildProgrammeSubtrees({root,out});
 const hub=join(out,'owner-review');mkdirSync(hub);
 const style=css+'body.owner-hub{margin:0;background:#edf3f7;color:#132d43;font:16px/1.5 system-ui}main.owner-main{max-width:1100px;padding:32px 20px;margin:auto}.owner-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}.owner-grid article{background:white;border:1px solid #d2dce5;border-radius:12px;padding:18px}.owner-grid a{color:#006f70}h1{line-height:1.2}';
 writeFileSync(join(hub,'review.css'),style);
 writeFileSync(join(hub,'index.html'),head('Tiny Steps Academy — six-programme owner review')+'<body class="owner-hub"><main class="owner-main"><p>TINY STEPS / ACADEMY</p><h1>Academy development review</h1><p>Six programme workspaces for review. Original draft resources, historical examination scope and unverified faculty approval. This build is not the production website. Preview links are not access controls.</p><div class="owner-grid">'+entries.map(([name,path,desc])=>'<article><h2><a href="'+path+'">'+name+'</a></h2><p>'+desc+'</p>'+(name==='TG EAPCET'?'<p><a href="/tg-eapcet/test-centre/">Free test centre preview</a></p>':'')+'</article>').join('')+'</div></main></body></html>');
 rmSync(join(out,'sitemap.xml'),{force:true});writeFileSync(join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
 for(const f of scan(out).filter(f=>f.path.endsWith('.html'))){const p=join(out,f.path);writeFileSync(p,safeMarkup(readFileSync(p,'utf8')));}
 const files=scan(out),paths=new Set(files.map(f=>f.path));
 for(const [,p] of entries)assert.ok(paths.has(p.slice(1)+'index.html'),p);
 assert.ok(paths.has('tg-eapcet/test-centre/index.html')&&!paths.has('sitemap.xml'));
 for(const f of files){
  assert.doesNotMatch(f.path,/(?:^|\/)(?:faculty|review\/academic|release-evidence|content-studio)(?:\/|$)|\.map$/i);
  if(f.path.endsWith('.js'))assert.doesNotMatch(readFileSync(join(out,f.path),'utf8'),/Inspect expanded academic review|Inspect structural capacity|assistant-rederivation-not-independent-faculty|Faculty authoring · simulation|Master data management|HISTORICAL_NEET_COHORT_RECONCILIATION/,'Internal workbench/evidence leaked: '+f.path);
  if(f.path.endsWith('.html')){const h=readFileSync(join(out,f.path),'utf8');assert.match(h,/name="robots" content="noindex,nofollow,noarchive"/);assert.doesNotMatch(h,/rel=["']canonical["']|application\/ld\+json/);}
 }
 const config={hosting:{site:'tiny-steps-academy-7a886',public:'owner-review',ignore:['firebase.json','**/.*','**/node_modules/**'],headers:[{source:'**',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow, noarchive'},{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'no-referrer'},{key:'Content-Security-Policy',value:"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},{key:'Cache-Control',value:'no-store'}]}]}};
 writeFileSync(join(releaseDir,'firebase.owner-review-preview.json'),JSON.stringify(config,null,2)+'\n');
 const {site,...hosting}=config.hosting;
 writeFileSync(join(releaseDir,'firebase.owner-review-emulator.json'),JSON.stringify({hosting,emulators:{hosting:{host:'127.0.0.1',port:5096},ui:{enabled:false}}},null,2)+'\n');
 const manifest={mode:'OWNER_REVIEW_PREVIEW_ONLY',sourceTree:candidate.reconciledTree,sourceHead:candidate.syntheticSourceHead,programmes:entries.map(([name,path])=>({name,path})),routes:files.filter(f=>f.path.endsWith('index.html')).length,files,facultyWorkspaceIncluded:false,indexable:false,deployAuthorized:false};
 writeFileSync(join(releaseDir,'owner-review-manifest.json'),JSON.stringify(manifest,null,2)+'\n');console.log('Owner review artifact: '+manifest.routes+' pages; six programme entry points; no production deployment.');
 return manifest;
}
