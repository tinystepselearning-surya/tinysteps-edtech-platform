// Non-deployable CF-R13 routing proposal. Production configuration is deliberately untouched.
import {canonicalEnquiryEntries,coachingRedirects,renderCanonicalEnquiry} from './canonical-enquiry-experience.mjs';
import {enquiryEndpoint} from './online-enquiry-firebase-bootstrap.mjs';
const endpoint=new URL(enquiryEndpoint),source=endpoint.pathname;
const cspKey='content-security-policy';
export function planOnlineEnquiryRouting(academy,admissions){
 const a=academy?.hosting,d=admissions?.hosting;
 if(a?.site!=='tiny-steps-academy-7a886'||d?.site!=='tiny-steps-admissions')throw Error('Unexpected Hosting targets');
 if(a.rewrites?.length||a.redirects!==undefined&&(!Array.isArray(a.redirects)||a.redirects.length!==coachingRedirects.length||!a.redirects.every((r,i)=>Object.keys(r).length===3&&r.source===coachingRedirects[i].source&&r.destination===coachingRedirects[i].destination&&r.type===301)))throw Error('Academy routing changed; review required');
 const rewrites=d.rewrites;
 if(!Array.isArray(rewrites)||rewrites.length!==1||rewrites[0]?.source!=='/surya/api/session'||rewrites[0]?.function?.functionId!=='admissionsOwnerSession'||rewrites[0]?.function?.region!=='asia-south1')throw Error('Admissions rewrite precedence changed; review required');
 if(!Array.isArray(d.redirects))throw Error('Admissions redirects unavailable');
 for(const redirect of d.redirects){
  // Reject unsupported matching syntax; do not assume a redirect cannot shadow the API.
  if(typeof redirect.regex!=='string'||redirect.source!==undefined)throw Error('Unsupported redirect; review required');
  const re=new RegExp(redirect.regex);
  if(re.test(source)||re.test(source+'/'))throw Error('API path shadowed by redirect');
 }
 const policies=(a.headers??[]).flatMap(rule=>(rule.headers??[]).filter(h=>h.key.toLowerCase()===cspKey).map(h=>({source:rule.source,value:h.value})));
 if(policies.length!==1||policies[0].source!=='**')throw Error('Academy CSP changed; review required');
 const base=policies[0].value;
 const directives=base.split(';').map(x=>x.trim()).filter(Boolean);
 const connection=directives.filter(x=>x.startsWith('connect-src '));
 if(connection.length!==1||connection[0]!=="connect-src 'none'"||!directives.includes("form-action 'none'")||!directives.includes("script-src 'self'")||!directives.includes("frame-ancestors 'none'"))throw Error('Unexpected baseline browser policy');
 const apiOnlyCsp=directives.map(x=>x===connection[0]?'connect-src '+endpoint.origin:x).join('; ');
 return {mode:'NON_DEPLOYABLE_ROUTING_PROPOSAL',productionAuthorized:false,publicIntakeEnabled:false,academy:{scope:[...canonicalEnquiryEntries],baselineCsp:base,apiOnlyCsp,providerCspVerified:false},admissions:{proposedExactRewrite:{source,function:{functionId:'admissionsPublicEnquiry',region:'asia-south1'}},preserveOwnerRewrite:structuredClone(rewrites[0]),trailingSlashRequiresLiveVerification:d.trailingSlash===true},unresolved:['static API path collision check','Firebase Hosting exact rewrite and slash behavior','App Check provider CSP','trusted ingress and effective IAM','approved privacy notice and customer TTL']};
}

// Stage an exact rewrite only from the verified static-file inventory. The
// existing production config and Academy browser policy are not mutated.
export function stageDisabledEnquiryRouting(academy,admissions,files){
 const plan=planOnlineEnquiryRouting(academy,admissions);
 if(!Array.isArray(files)||!files.length||files.some(f=>typeof f.path!=='string'||!f.path||f.path.includes('\\')||f.path.split('/').some(x=>!x||x==='.'||x==='..')))throw Error('Verified artifact inventory required');
 const reserved=source.slice(1).toLowerCase();
 if(files.some(f=>{const p=f.path.toLowerCase();return p===reserved||p===reserved+'.html'||p.startsWith(reserved+'/')||reserved.startsWith(p+'/');}))throw Error('Static API path collision');
 const config=structuredClone(admissions);
 if(Object.keys(config).length!==1||!config.hosting||config.hosting.predeploy||config.hosting.postdeploy||config.hosting.i18n||config.hosting.cleanUrls===true)throw Error('Unexpected Hosting release configuration');
 config.hosting.rewrites=[...config.hosting.rewrites,plan.admissions.proposedExactRewrite];
 return {mode:'DISABLED_INTAKE_ROUTING_STAGE',config,publicIntakeEnabled:false,productionAuthorized:false,requiresLiveVerification:true};
}

// Static Hosting cannot use fresh per-request script nonces. Propose only the
// documented reCAPTCHA paths and Firebase App Check exchange endpoint.
// This is a candidate policy, not evidence that the live provider works.
// The shared same-document shell may traverse canonical routes from other
// learning routes; a single policy keeps the document's CSP consistent.
export const familyProviderSources=Object.freeze({
 script:Object.freeze(['https://www.google.com/recaptcha/','https://www.gstatic.com/recaptcha/']),
 frame:Object.freeze(['https://www.google.com/recaptcha/','https://recaptcha.google.com/recaptcha/']),
 connect:Object.freeze(['https://www.google.com/recaptcha/','https://firebaseappcheck.googleapis.com/','https://content-firebaseappcheck.googleapis.com/'])
});
// Keep the owner probe network boundary derived from the explicit CSP provider sources.
export function isFamilyProviderProbeDestination(u){
 if(!(u instanceof URL)||u.protocol!=='https:'||u.username||u.password)return false;
 if(u.href===endpoint.href)return true;
 return Object.values(familyProviderSources).flat().some(source=>{
  const allowed=new URL(source);
  return u.origin===allowed.origin&&u.pathname.startsWith(allowed.pathname);
 });
}
export function planFamilyIntakeBrowserPolicy(academy,admissions){
 const baseline=planOnlineEnquiryRouting(academy,admissions).academy.baselineCsp;
 const expected="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
 if(baseline!==expected)throw Error('Baseline CSP drift; independent review required');
 const providerCsp=baseline.replace("script-src 'self'","script-src 'self' "+familyProviderSources.script.join(' ')).replace("connect-src 'none'",'connect-src '+endpoint.origin+source+' '+familyProviderSources.connect.join(' '))+'; frame-src '+familyProviderSources.frame.join(' ');
 const config=structuredClone(academy);
 if(Object.keys(config).length!==1||config.hosting.public!=='site'||config.hosting.predeploy||config.hosting.postdeploy||config.hosting.rewrites||!Array.isArray(config.hosting.redirects)||config.hosting.redirects.length!==coachingRedirects.length)throw Error('Exact unified Academy Hosting artifact required');
 config.hosting.headers[0].headers.find(h=>h.key.toLowerCase()===cspKey).value=providerCsp;
 return {mode:'FAMILY_INTAKE_BROWSER_POLICY_REVIEW',config,providerCsp,baselineCsp:baseline,scope:'shared-academy-document-policy',providerCspVerified:false,productionAuthorized:false,deployAuthorized:false};
}
// The full release review may change only canonical HTML, their same-document
// payloads, the isolated SDK modules and the deliberately excluded IndexNow key.
export function compareFamilyIntakeInventory(normal,family,sdk){
 if(normal?.mode!=='UNIFIED_STUDENT_PUBLIC_CANDIDATE_NO_DEPLOYMENT'||family?.mode!=='FAMILY_INTAKE_REHEARSAL_NO_DEPLOYMENT'||sdk?.mode!=='ISOLATED_BROWSER_SDK_CANDIDATE'||!normal.sourceHead||normal.sourceHead!==family.sourceHead||normal.sourceHead!==sdk.sourceHead||normal.deployAuthorized!==false||family.deployAuthorized!==false||sdk.productionAuthorized!==false)throw Error('Exact-source candidate manifests required');
 if(normal.routes!==family.routes||normal.indexable!==family.indexable||normal.held!==family.held||normal.routes!==normal.indexable||normal.onlineEnquiryCta?.mode!=='CANONICAL_WHATSAPP_SINGLE_SCREEN'||family.onlineEnquiryCta?.mode!=='CANONICAL_FAMILY_FORM_REHEARSAL'||family.onlineEnquiryCta?.secureAdapterIncluded!==true||family.onlineEnquiryCta?.productionAuthorized!==false||family.indexNowKeyFile!==null||sdk.firebaseVersion!=='13.4.0'||sdk.liveAppCheckVerified!==false)throw Error('Unexpected family release baseline');
 const map=files=>{const result=new Map();for(const f of files??[]){if(typeof f.path!=='string'||!f.path||f.path.includes('\\')||f.path.split('/').some(x=>!x||x==='.'||x==='..')||!/^[a-f0-9]{64}$/.test(f.sha256)||result.has(f.path))throw Error('Invalid artifact inventory');result.set(f.path,f.sha256);}return result;};
 const base=map(normal.files),candidate=map(family.files),sdkFiles=map(sdk.files);
 const allowed=new Set(canonicalEnquiryEntries.flatMap(p=>[p==='/'?'index.html':p.slice(1)+'index.html','academy-shell-routes/'+(p==='/'?'home':p.slice(1,-1))+'.js']));
 const key=normal.indexNowKeyFile?.path;if(key&&(!/^[a-f0-9]{64}\.txt$/.test(key)||base.get(key)!==normal.indexNowKeyFile.sha256||candidate.has(key)))throw Error('IndexNow inventory mismatch');
 if(sdkFiles.size<2||!sdkFiles.has('online-enquiry-firebase.mjs'))throw Error('Incomplete SDK inventory');
 for(const [p,h] of sdkFiles){if(!/^(?:online-enquiry-firebase|sdk-[A-Za-z0-9_-]+)\.mjs$/.test(p)||candidate.get('academy-enquiry/'+p)!==h||base.has('academy-enquiry/'+p))throw Error('SDK inventory mismatch');}
 for(const [p,h] of base){if(p===key)continue;if(!candidate.has(p)||!allowed.has(p)&&candidate.get(p)!==h)throw Error('Unrelated artifact drift: '+p);}
 for(const p of candidate.keys()){if(!base.has(p)&&!sdkFiles.has(p.replace(/^academy-enquiry\//,'')))throw Error('Unexpected candidate file: '+p);if(!base.has(p)&&!p.startsWith('academy-enquiry/'))throw Error('Unexpected SDK location');}
 for(const p of allowed){if(!base.has(p)||!candidate.has(p)||base.get(p)===candidate.get(p))throw Error('Missing family entry change: '+p);}
 for(const p of ['sitemap.xml','robots.txt'])if(!base.has(p)||candidate.get(p)!==base.get(p))throw Error('Search inventory changed');
 return {canonicalDocuments:canonicalEnquiryEntries.length,canonicalPayloads:canonicalEnquiryEntries.length,sdkFiles:sdkFiles.size,unchangedPublicInventory:true,indexNowKeyRestored:!!key};
}

// CF-R28: overlay the identical tested enquiry dialog onto the full-learning
// candidate without re-rendering any learning page, question section or router.
export function overlayFamilyIntakeDialog(path,source,{payload=false}={}){
 if(!canonicalEnquiryEntries.includes(path)||typeof source!=='string')throw Error('Canonical enquiry entry required');
 const normal=renderCanonicalEnquiry(path),family=renderCanonicalEnquiry(path,{familyIntakeCandidate:true});
 if(normal.band!==family.band||normal.dialog===family.dialog)throw Error('Unexpected enquiry renderer change');
 const replace=html=>{
  if(typeof html!=='string'||html.split(normal.dialog).length!==2||html.includes(family.dialog))throw Error('Exact single public dialog required: '+path);
  return html.replace(normal.dialog,family.dialog);
 };
 if(!payload)return replace(source);
 if(!source.startsWith('export default ')||!source.endsWith(';\n'))throw Error('Invalid shell payload');
 const data=JSON.parse(source.slice('export default '.length,-2));
 if(data.path!==path)throw Error('Shell payload route mismatch');
 data.body=replace(data.body);
 return 'export default '+JSON.stringify(data)+';\n';
}
