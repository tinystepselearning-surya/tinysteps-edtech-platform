// Read-only inventory reconciliation. No candidate execution, Firebase write,
// or release authorization. Firebase API hashes are not local file SHA-256.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const sites={academy:'tiny-steps-academy-7a886',admissions:'tiny-steps-admissions'};
const digest=b=>createHash('sha256').update(b).digest('hex');
const keyPath=p=>/^[a-f0-9]{64}\.txt$/.test(p);
const safePath=p=>typeof p==='string'&&p.length>0&&p.length<=1024&&!/[\\\x00-\x1f\x7f]/.test(p)&&p.split('/').every(x=>x&&x!=='.'&&x!=='..');
const displayPath=p=>keyPath(p)?'[IndexNow key file]':/^[A-Za-z0-9_./%-]+$/.test(p)?p:'[path sha256:'+digest(p)+']';
function paths(values){
 assert.ok(Array.isArray(values)&&values.length>0,'Missing inventory');
 assert.ok(values.every(safePath),'Invalid inventory path');
 assert.equal(new Set(values).size,values.length,'Duplicate inventory path');
 return new Set(values);
}
function selector(r){
 const keys=['source','glob','regex'].filter(k=>typeof r[k]==='string');
 assert.equal(keys.length,1,'Unknown or ambiguous rewrite selector');
 const k=keys[0],v=r[k];
 assert.ok(v.length&&v.length<=1024&&!/[\x00-\x1f\x7f]/.test(v),'Invalid rewrite selector');
 return [k==='regex'?'regex':'glob',v];
}
function functionRewrites(config){
 assert.ok(config&&typeof config==='object'&&!Array.isArray(config),'Missing serving configuration');
 const rules=config.rewrites??[];
 assert.ok(Array.isArray(rules),'Invalid rewrite rules');
 return rules.flatMap(r=>{
  if(!r.function)return [];
  const [kind,pattern]=selector(r);
  const fn=typeof r.function==='string'?r.function:r.function.functionId;
  const region=typeof r.function==='string'?(r.functionRegion??null):(r.function.region??null);
  assert.match(fn??'',/^[A-Za-z][A-Za-z0-9_-]{0,127}$/,'Invalid function identity');
  assert.ok(region===null||/^[a-z0-9-]{1,63}$/.test(region),'Invalid function region');
  return [{kind,pattern,functionId:fn,region}];
 });
}
const ruleKey=r=>JSON.stringify([r.kind,r.pattern,r.functionId,r.region]);
function summaries(c){
 return Object.fromEntries(['rewrites','redirects','headers'].map(k=>{
  const arr=c[k]??[];assert.ok(Array.isArray(arr));return [k,arr.length];
 }));
}
export function buildHostingReconciliation({site,head,version,liveFiles,liveConfig,manifest,config}){
 assert.ok(Object.hasOwn(sites,site));
 assert.match(head??'',/^[a-f0-9]{40}$/);
 assert.ok(typeof version==='string'&&version.startsWith('sites/'+sites[site]+'/versions/')&&/^[A-Za-z0-9_-]+$/.test(version.split('/').at(-1)));
 assert.equal(manifest.sourceHead,head,'Candidate source mismatch');
 assert.equal(manifest.deployAuthorized,false,'Unexpected candidate authority');
 assert.deepEqual(Object.keys(config),['hosting'],'Hosting only');
 assert.equal(config.hosting.site,sites[site],'Wrong candidate site');
 if(site==='academy'){
  assert.equal(manifest.providerStage?.whatsappFallbackPreserved,true);
  assert.equal(manifest.providerStage?.contactCollectionEnabled,false);
 }else assert.equal(manifest.mode,'INFORMATIONAL_HOSTING_CANDIDATE_ONLY');
 assert.ok(Array.isArray(manifest.files)&&manifest.files.every(f=>f&&/^[a-f0-9]{64}$/.test(f.sha256??'')),'Invalid candidate manifest');
 const live=paths(liveFiles),candidate=paths(manifest.files.map(f=>f.path));
 const missing=[...live].filter(p=>!candidate.has(p)),added=[...candidate].filter(p=>!live.has(p));
 const liveRules=functionRewrites(liveConfig),candidateRules=functionRewrites(config.hosting);
 const nextKeys=new Set(candidateRules.map(ruleKey)),liveKeys=new Set(liveRules.map(ruleKey));
 const missingRules=liveRules.filter(r=>!nextKeys.has(ruleKey(r)));
 const addedRules=candidateRules.filter(r=>!liveKeys.has(ruleKey(r)));
 // Only public static paths and function routing metadata; no header values,
 // live response bodies, secrets, customer records or IndexNow key strings.
 return {schema:1,mode:'READ_ONLY_HOSTING_RECONCILIATION',site,sourceHead:head,liveVersion:version,
  productionAuthorized:false,deployAuthorized:false,stagingAuthorized:false,
  candidateType:site==='academy'?'provider-stage (contact disabled)':'informational only',
  inventory:{live:live.size,candidate:candidate.size,shared:live.size-missing.length,
   missing:missing.length,added:added.length,missingPaths:missing.sort().map(displayPath),
   addedPaths:added.sort().map(displayPath),liveIndexNowKeys:[...live].filter(keyPath).length,
   candidateIndexNowKeys:[...candidate].filter(keyPath).length},
  serving:{liveRuleCounts:summaries(liveConfig),candidateRuleCounts:summaries(config.hosting),
   liveOnlyFunctionRewrites:missingRules,candidateOnlyFunctionRewrites:addedRules},
  limitations:['Manifest inventory only; no byte-for-byte live comparison','Non-function rewrites, ordered rules, headers, CSP and behavior require separate review','Hashed asset rotation and IndexNow file preservation must be reviewed','Not staging or production approval']};
}
// Exact archive digest is from the successful GitHub Actions run. Read only
// two bounded JSON files; never extract or execute candidate-supplied code.
export function readVerifiedJsonArchive({archive,artifactDigest,names}){
 assert.ok(Buffer.isBuffer(archive));
 assert.ok(Array.isArray(names)&&names.length>0&&names.length<=2&&names.every(n=>/^[a-zA-Z0-9_.-]+\.json$/.test(n)));
 assert.ok(archive.length>0&&archive.length<=32*1024*1024,'Invalid archive size');
 assert.equal('sha256:'+digest(archive),artifactDigest,'Artifact digest mismatch');
 const code=[
  'import io,json,sys,zipfile,stat',
  'with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as z:',
  '  result=[]',
  '  for name in sys.argv[1:]:',
  '    entries=[i for i in z.infolist() if i.filename==name]',
  '    assert len(entries)==1, "Missing or duplicate candidate metadata"',
  '    i=entries[0]',
  '    assert not i.is_dir() and not stat.S_ISLNK(i.external_attr >> 16) and i.file_size <= 4*1024*1024',
  '    result.append(json.loads(z.read(i)))',
  '  print(json.dumps(result))'
 ].join('\n');
 return JSON.parse(execFileSync('python3',['-c',code,...names],{input:archive,encoding:'utf8',timeout:30000,maxBuffer:12*1024*1024}));
}
export function readReconciliationCandidate({site,archive,artifactDigest}){
 assert.ok(Object.hasOwn(sites,site));
 const configName=site==='academy'?'firebase.provider-stage.review.json':'hosting-config.json';
 const [manifest,config]=readVerifiedJsonArchive({archive,artifactDigest,names:['manifest.json',configName]});
 return {manifest,config};
}

// Source synchronization evidence only. No backend requests or credentials on
// public GETs; raw response bodies, secret values and key filenames stay private.
const origins={academy:'https://academy.tinystepslearning.com',admissions:'https://admissions.tinystepslearning.com'};
const adminStatic=['surya/index.html','surya/portal.css','surya/portal.js','surya/crm/index.html','surya/crm/crm.css','surya/crm/crm.js'];
const initStatic=['__/firebase/init.js','__/firebase/init.json'];
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const fingerprint=v=>digest(JSON.stringify(canonical(v)));
export function servingEvidence(live,candidate){
 const fields=['rewrites','redirects','headers','cleanUrls','trailingSlash','i18n','appAssociation'];
 const representations=fields.map(field=>{
  const empty=['rewrites','redirects','headers'].includes(field)?[]:null;
  const a=live[field]??empty,b=candidate[field]??empty;
  const liveFingerprint=fingerprint(a),candidateFingerprint=fingerprint(b);
  return {field,liveFingerprint,candidateFingerprint,exactRepresentationMatch:liveFingerprint===candidateFingerprint};
 });
 const rewriteTypes=(config)=>(config.rewrites??[]).map(r=>{
  const [kind,pattern]=selector(r);
  const target=r.function?'function':r.run?'cloud-run':r.dynamicLinks?'dynamic-links':r.path||r.destination?'static':'other';
  return {kind,pattern,target};
 });
 return {representations,liveRewriteOrder:rewriteTypes(live),candidateRewriteOrder:rewriteTypes(candidate),
  extraLiveFields:Object.keys(live).filter(k=>!fields.includes(k)).sort(),
  semanticEquivalenceEstablished:false};
}
function publicPath(path){return path.endsWith('/index.html')?'/'+path.slice(0,-10):'/'+path;}
async function fetchStatic(site,path,fetcher){
 const allowed=[...initStatic,...(site==='admissions'?adminStatic:[])];
 assert.ok(allowed.includes(path)||keyPath(path),'Not an allowed static probe');
 const url=origins[site]+publicPath(path);
 try{
  const response=await fetcher(url,{method:'GET',redirect:'manual',credentials:'omit',cache:'no-store',headers:{'Cache-Control':'no-cache','Accept-Encoding':'identity'},signal:AbortSignal.timeout(15000)});
  if(response.status!==200)return {status:'http-error',httpStatus:response.status};
  const contentType=(response.headers.get('content-type')??'').split(';')[0].trim().toLowerCase();
  const typeOk=path.endsWith('.js')?/^(application|text)\/(javascript|ecmascript|x-javascript)$/.test(contentType):path.endsWith('.json')?contentType==='application/json':path.endsWith('.css')?contentType==='text/css':path.endsWith('.html')?contentType==='text/html':contentType==='text/plain';
  if(!typeOk)return {status:'unexpected-content-type'};
  const reader=response.body?.getReader();
  if(!reader)return {status:'missing-body'};
  const chunks=[];let total=0;
  try{
   while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>2*1024*1024){await reader.cancel();return {status:'body-limit'};}chunks.push(Buffer.from(value));}
  }finally{reader.releaseLock();}
  if(!total)return {status:'empty-body'};
  return {status:'ok',bytes:Buffer.concat(chunks)};
 }catch{return {status:'unavailable'};}
}
export async function readProtectedStaticEvidence({site,liveFiles,manifest,indexNowKey,fetcher=fetch}){
 assert.ok(Object.hasOwn(sites,site));
 const inventory=paths(liveFiles),candidate=new Map(manifest.files.map(f=>[f.path,f.sha256]));
 const selected=[...initStatic,...(site==='admissions'?adminStatic:[])];
 const files=await Promise.all(selected.map(async path=>{
  if(!inventory.has(path))return {path,status:'not-in-live-inventory'};
  const r=await fetchStatic(site,path,fetcher);
  if(r.status!=='ok')return {path,status:r.status,...(r.httpStatus?{httpStatus:r.httpStatus}:{})};
  const hash=digest(r.bytes);
  let projectIdMatches;
  if(path==='__/firebase/init.json'){try{projectIdMatches=JSON.parse(r.bytes.toString('utf8')).projectId===sites[site];}catch{projectIdMatches=false;}}
  return {path,status:'ok',bytes:r.bytes.length,sha256:hash,
   candidateMatch:candidate.has(path)?candidate.get(path)===hash:null,
   ...(projectIdMatches!==undefined?{projectIdMatches}:{})};
 }));
 const keys=[...inventory].filter(keyPath),configured=/^[a-f0-9]{64}$/.test(indexNowKey??'');
 let keyContentMatches=null;
 const configuredMatchesInventory=configured&&keys.length===1&&keys[0]===indexNowKey+'.txt';
 // Never return the URL, key, raw body or key digest. Probe only an already
 // inventoried key matching the existing configured secret.
 if(configuredMatchesInventory){
  const r=await fetchStatic(site,keys[0],fetcher);
  keyContentMatches=r.status==='ok'&&r.bytes.equals(Buffer.from(indexNowKey));
 }
 return {files,indexNow:{liveKeyCount:keys.length,configured,configuredMatchesInventory,keyContentMatches},
  sourceReconciled:false,deployAuthorized:false,
  limitations:['Public raw response SHA-256 only, not Firebase compressed storage hash','Static GETs cannot establish authenticated backend behavior','Firebase init metadata does not prove how the deployment generated the files','No automatic asset deletion or replacement']};
}
