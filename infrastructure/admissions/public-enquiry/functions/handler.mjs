// Express-compatible HTTPS adapter. Verify App Check before processing contacts.
import {academyOrigin,campusOrigin,EnquiryError} from './contract.mjs';
const maxBytes=4096;
export const canonicalIntakeRequestTarget='/api/public-enquiry';
export const canonicalCampusIntakeRequestTarget='/api/campus-enquiry';
export function createEnquiryHandler({enabled=false,submit,verifyClient,channel='online'}={}){
 if(!['online','physical'].includes(channel))throw Error('Invalid intake channel');
 const target=channel==='physical'?canonicalCampusIntakeRequestTarget:canonicalIntakeRequestTarget,allowedOrigin=channel==='physical'?campusOrigin:academyOrigin;
 return async(req,res)=>{
  res.set('Cache-Control','no-store');
  res.set('X-Content-Type-Options','nosniff');
  res.set('X-Robots-Tag','noindex, nofollow');
  res.set('Vary','Origin');
  const reply=(status,error)=>res.status(status).json({error});
  // Hosting may match a slash alias. Reject noncanonical original targets before CORS, tokens or writes; never trust forwarding headers.
  if(req.originalUrl!==target)return reply(404,'PATH_DENIED');
  const origin=req.get('Origin');
  if(origin!==allowedOrigin)return reply(403,'ORIGIN_DENIED');
  res.set('Access-Control-Allow-Origin',allowedOrigin);
  res.set('Access-Control-Allow-Methods','POST, OPTIONS');
  res.set('Access-Control-Allow-Headers','Content-Type, X-Firebase-AppCheck');
  if(req.method==='OPTIONS')return res.status(204).end();
  if(req.method!=='POST')return reply(405,'METHOD_DENIED');
  if(enabled!==true||typeof submit!=='function'||typeof verifyClient!=='function')return reply(503,'INTAKE_UNAVAILABLE');
  if(!/^application\/json(?:\s*;|$)/i.test(req.get('Content-Type')??''))return reply(415,'CONTENT_TYPE_DENIED');
  if(!Buffer.isBuffer(req.rawBody)||req.rawBody.length>maxBytes)return reply(413,'REQUEST_TOO_LARGE');
  const token=req.get('X-Firebase-AppCheck');
  if(typeof token!=='string'||token.length>4096||!token)return reply(403,'VERIFICATION_REQUIRED');
  let client;
  try{client=await verifyClient(token,req);}catch{return reply(403,'VERIFICATION_REQUIRED');}
  if(!client||client.verified!==true)return reply(403,'VERIFICATION_REQUIRED');
  let data;try{data=JSON.parse(req.rawBody.toString('utf8'));}catch{return reply(400,'INVALID_ENQUIRY');}
  try{const result=await submit(data,client);return res.status(201).json(result);}
  catch(e){if(e instanceof EnquiryError)return reply(e.status,e.code);return reply(503,'INTAKE_UNAVAILABLE');}
 };
}
