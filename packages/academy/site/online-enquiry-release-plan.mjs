// Non-deployable CF-R13 routing proposal. Production configuration is deliberately untouched.
import {canonicalEnquiryEntries,coachingRedirects} from './canonical-enquiry-experience.mjs';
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
