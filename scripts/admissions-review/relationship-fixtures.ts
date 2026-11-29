// Bounded G1e synthetic relationship validation. Not a canonical schema or persistence adapter.
// Deliberately omits unresolved external identity, consent, offering and referral bindings.
export type Fixture={
 tenants:readonly {id:string}[];
 organisations:readonly {id:string;tenantId:string}[];
 campuses:readonly {id:string;tenantId:string;organisationId:string}[];
 leads:readonly {id:string;tenantId:string}[];
 campaigns:readonly {id:string;tenantId:string}[];
 inquiries:readonly {id:string;tenantId:string;leadId:string;campaignId:string|null}[];
 cases:readonly {id:string;tenantId:string;leadId:string;learnerProfileId:null}[];
};
type Row={id:string;tenantId?:string};
const fail=(msg:string):never=>{throw Error(msg);};
function index<T extends Row>(rows:readonly T[],kind:string,fields:readonly string[]):Map<string,T>{
 if(!Array.isArray(rows)||rows.length>25)fail('Invalid bounded fixture');
 const map=new Map<string,T>();
 for(const row of rows){if(!row||typeof row!=='object'||Object.keys(row).length!==fields.length||!fields.every(k=>Object.hasOwn(row,k)))fail('Invalid fixture shape');
  if(typeof row.id!=='string'||!new RegExp('^sample-'+kind+'-[a-z0-9]{1,24}$').test(row.id)||map.has(row.id))fail('Invalid or duplicate fixture id');
  map.set(row.id,row);}
 return map;
}
function linked<T extends Row>(rows:Map<string,T>,id:unknown,tenant?:string){if(typeof id!=='string')return fail('Invalid reference');const row=rows.get(id);if(!row||tenant!==undefined&&row.tenantId!==tenant)return fail('Missing or foreign reference');return row;}
export function reviewRelationships(f:Fixture){
 if(!f||typeof f!=='object'||Object.keys(f).length!==7||!['tenants','organisations','campuses','leads','campaigns','inquiries','cases'].every(k=>Object.hasOwn(f,k)))fail('Invalid fixture root');
 const t=index(f.tenants,'tenant',['id']),o=index(f.organisations,'org',['id','tenantId']),c=index(f.campuses,'campus',['id','tenantId','organisationId']),l=index(f.leads,'lead',['id','tenantId']),p=index(f.campaigns,'campaign',['id','tenantId']),i=index(f.inquiries,'inquiry',['id','tenantId','leadId','campaignId']),a=index(f.cases,'case',['id','tenantId','leadId','learnerProfileId']);
 for(const row of [...o.values(),...c.values(),...l.values(),...p.values(),...i.values(),...a.values()])linked(t,row.tenantId);
 for(const row of c.values())linked(o,row.organisationId,row.tenantId);
 for(const row of i.values()){linked(l,row.leadId,row.tenantId);if(row.campaignId!==null)linked(p,row.campaignId,row.tenantId);}
 for(const row of a.values()){linked(l,row.leadId,row.tenantId);if(row.learnerProfileId!==null)fail('External learner binding held');}
 return {candidate:true as const,productionAuthorized:false as const,counts:{tenants:t.size,organisations:o.size,campuses:c.size,leads:l.size,campaigns:p.size,inquiries:i.size,cases:a.size}};
}
