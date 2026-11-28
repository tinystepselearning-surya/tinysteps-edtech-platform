// W06a — local request-boundary experiment. No network listener, real PII, production token,
// Firebase, canonical identifier allocation or authentication. Reuses G2a's single writer.
import {IntakeExperiment} from './intake-experiment.ts';

const ORIGIN='http://127.0.0.1:4176';
const PATH='/__review/inquiry';
const MAX_BYTES=1024;
const MAX_GRANTS=25;
const reference=(v:unknown,kind:string):v is string=>typeof v==='string'&&new RegExp('^sample-'+kind+'-[a-z0-9]{1,24}$').test(v);
const instant=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
export type Grant={reference:string;submission:string;key:string;interest:string;consentReference:string;actorId:string;membershipRevision:number;expiresAt:string};
type Payload={version:1;grantReference:string;submissionReference:string;idempotencyKey:string;interestReference:string;consentReference:string};
function parse(value:unknown):Payload|null{
 if(value===null||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return null;
 const v=value as Record<string,unknown>,keys=['version','grantReference','submissionReference','idempotencyKey','interestReference','consentReference'];
 if(Object.keys(v).length!==keys.length||!keys.every(k=>Object.hasOwn(v,k))||v.version!==1)return null;
 for(const [key,kind] of [['grantReference','grant'],['submissionReference','submission'],['idempotencyKey','request'],['interestReference','interest'],['consentReference','consent']])if(!reference(v[key],kind))return null;
 return v as Payload;
}
const response=(status:number,code:string)=>new Response(JSON.stringify({code,productionAuthorized:false}),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function readBounded(request:Request):Promise<string|null>{
 const length=request.headers.get('content-length');
 if(length!==null&&(!/^\d{1,4}$/.test(length)||Number(length)>MAX_BYTES))return null;
 if(!request.body)return null;
 const reader=request.body.getReader();const parts:Uint8Array[]=[];let size=0;
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BYTES){void reader.cancel().catch(()=>{});return null;}parts.push(value);}
  if(length!==null&&size!==Number(length))return null;
  const bytes=new Uint8Array(size);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.byteLength;}
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
 }catch{return null;}finally{reader.releaseLock();}
}
// The fixture issuer is intentionally outside this boundary. No public token minting or client-selected scope.
// A grant binds one synthetic submission, request key, interest, consent placeholder and trusted actor.
// The caller supplies the clock as a harness dependency, not a browser field.
export function createInquiryBoundary(lab:IntakeExperiment,grants:readonly Grant[],clock:()=>string,reviewConsent?: (grant:Readonly<Grant>,now:string)=>boolean){
 if(grants.length>MAX_GRANTS||new Set(grants.map(g=>g.reference)).size!==grants.length||new Set(grants.map(g=>g.submission)).size!==grants.length||new Set(grants.map(g=>g.key)).size!==grants.length||!grants.every(g=>reference(g.reference,'grant')&&reference(g.submission,'submission')&&reference(g.key,'request')&&reference(g.interest,'interest')&&reference(g.consentReference,'consent')&&reference(g.actorId,'actor')&&Number.isSafeInteger(g.membershipRevision)&&g.membershipRevision>=1&&instant(g.expiresAt)))throw Error('Invalid fixture grants');
 const byReference=new Map(structuredClone([...grants]).map(g=>[g.reference,g]));
 return async(request:Request):Promise<Response>=>{
  const url=new URL(request.url);
  if(url.origin!==ORIGIN||url.pathname!==PATH||url.search||url.hash)return response(404,'not-found');
  if(request.method!=='POST')return response(405,'method-not-allowed');
  if(request.headers.get('origin')!==ORIGIN)return response(403,'request-denied');
  if(request.headers.get('content-type')?.toLowerCase()!=='application/json'||request.headers.has('content-encoding'))return response(415,'unsupported-content');
  const text=await readBounded(request);if(text===null)return response(400,'invalid-request');
  // All accepted fields are simple ASCII references and one integer; reject noncanonical JSON
  // to avoid duplicate keys, escaped representations and conflicting parser interpretations.
  let input:Payload|null;
  try{const raw=JSON.parse(text);input=parse(raw);if(!input||JSON.stringify(input)!==text)return response(400,'invalid-request');}catch{return response(400,'invalid-request');}
  const g=byReference.get(input.grantReference),now=clock();
  if(!instant(now)||!g||now>=g.expiresAt||input.submissionReference!==g.submission||input.idempotencyKey!==g.key||input.interestReference!==g.interest||input.consentReference!==g.consentReference)return response(403,'request-denied');
  try{
   if(reviewConsent&&reviewConsent(Object.freeze({...g}),now)!==true)return response(403,'request-denied');
   // Acquisition identity, time and scope come from fixture context. No existing-lead linking via this boundary.
   lab.submit(g.actorId,g.membershipRevision,now,{version:1,key:g.key,submission:g.submission,leadId:null,expectedRevision:null,interest:g.interest,campaignId:null,source:'direct'});
   // Identical first/replay response; no lead/inquiry IDs, existence or record data returned.
   return response(202,'review-accepted');
  }catch{return response(409,'request-unavailable');}
 };
}
