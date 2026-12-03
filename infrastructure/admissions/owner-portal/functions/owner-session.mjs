// Read-only first-release authorization. No business writes or delegated grants here.
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const require=(ok)=>{if(!ok)throw Error('Access unavailable');};
export const origin='https://admissions.tinystepslearning.com';
export const project='tiny-steps-admissions';
export const markerPath='config/admissions-owner-bootstrap-v1';
const links={tenantId:'tenants',organisationId:'organisations',personId:'people',authIdentityId:'authIdentities',organisationMembershipId:'organisationMemberships',tenantMembershipId:'tenantMemberships',grantId:'admissionsAdministrationGrants'};
// Server-only verified owner identity boundary. The callback runs inside the same
// read transaction as the authority checks. This does not grant CRM permissions.
export async function withVerifiedOwnerRead({token,verify,readTransaction},use){
 require(typeof use==='function');
 const t=await verify(token);
 require(t?.aud===project&&t.email_verified===true&&typeof t.uid==='string'&&t.uid.length>0&&t.firebase?.sign_in_provider==='password');
 return readTransaction(async read=>{
  const marker=await read(markerPath);
  require(marker?.configurationEntryId==='admissions-owner-bootstrap-v1'&&marker.configurationKey===marker.configurationEntryId&&marker.scopeType==='platform'&&marker.tenantId===null&&marker.revision===1);
  const v=marker.value;
  require(v&&Object.keys(links).every(k=>uuid(v[k]))&&new Set(Object.keys(links).map(k=>v[k])).size===Object.keys(links).length);
  const records=Object.fromEntries(await Promise.all(Object.entries(links).map(async([id,collection])=>[id,await read(collection+'/'+v[id])])));
  for(const id of Object.keys(links))require(records[id]?.[id]===v[id]);
  const {tenantId:tenant,organisationId:org,personId:person,authIdentityId:identity,organisationMembershipId:mem,tenantMembershipId:tm,grantId:g}=records;
  require(tenant.status==='active'&&org.status==='active'&&org.tenantId===v.tenantId&&org.type==='company'&&person.kind==='adult'&&person.status==='active'&&identity.provider==='firebase'&&identity.providerSubject===t.uid&&identity.personId===v.personId&&identity.status==='active');
  require(mem.personId===v.personId&&mem.organisationId===v.organisationId&&mem.role==='member'&&mem.status==='active'&&mem.effectiveEndAt===null&&tm.personId===v.personId&&tm.tenantId===v.tenantId&&tm.status==='active'&&tm.effectiveEndAt===null);
  require(g.kind==='owner'&&g.permission==='staff-administration'&&g.status==='active'&&g.personId===v.personId&&g.authIdentityId===v.authIdentityId&&g.tenantId===v.tenantId&&g.organisationId===v.organisationId&&Number.isSafeInteger(g.revision)&&g.revision>=1);
  require(typeof person.displayName==='string'&&person.displayName.length>0&&person.displayName.length<=100);
  const principal=Object.freeze({personId:v.personId,authIdentityId:v.authIdentityId,tenantId:v.tenantId,organisationId:v.organisationId,grantId:v.grantId,grantRevision:g.revision,displayName:person.displayName});
  return use(principal,read);
 });
}
export async function authorizeOwner(input){
 return withVerifiedOwnerRead(input,principal=>({displayName:principal.displayName,role:'Platform owner',capabilities:['owner-session'],staffManagementEnabled:false}));
}
export async function handleOwnerSession(req,res,service){
 res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive','Referrer-Policy':'no-referrer'});
 if(req.method!=='POST'||req.get('origin')!==origin||req.path!=='/surya/api/session'){res.status(403).json({error:'Access unavailable'});return;}
 const match=/^Bearer ([A-Za-z0-9_.-]{1,8192})$/.exec(req.get('authorization')??'');
 if(!match){res.status(403).json({error:'Access unavailable'});return;}
 try{res.status(200).json(await service(match[1]));}catch{res.status(403).json({error:'Access unavailable'});}
}
