import type {Registry} from '../master-data/registry';
// Dormant contract: academic programme != sellable offering != scheduled cohort.
export type Format='annual'|'crash'|'test-series';
export type Audience={kind:'school';grade:6|7|8|9|10}|{kind:'intermediate';year:1|2}|{kind:'entrance';exam:'jee'|'jee-main'|'jee-advanced'|'neet'|'eapcet'};
export type OfferingDraft={id:string;programmeId:string;title:string;audience:Audience;format:Format;delivery:'online';academicYear:string;price?:{currency:'INR';amountPaise:number};status:'draft';revision:1};
const id=/^[a-z][a-z0-9-]{2,63}$/;
function require(ok:unknown,message:string):asserts ok{if(!ok)throw new Error(message);}
function object(x:unknown,keys:string[]):Record<string,unknown>{require(x&&typeof x==='object'&&!Array.isArray(x),'Object required');const r=x as Record<string,unknown>;require(Object.keys(r).every(k=>keys.includes(k)),'Unknown field');return r;}
function audienceOf(value:unknown):Audience{
 const x=object(value,['kind','grade','year','exam']);
 if(x.kind==='school'){require(Object.keys(x).length===2&&typeof x.grade==='number'&&[6,7,8,9,10].includes(x.grade),'Invalid school grade');return {kind:'school',grade:x.grade as 6|7|8|9|10};}
 if(x.kind==='intermediate'){require(Object.keys(x).length===2&&(x.year===1||x.year===2),'Invalid intermediate year');return {kind:'intermediate',year:x.year};}
 require(x.kind==='entrance'&&Object.keys(x).length===2&&(x.exam==='jee'||x.exam==='jee-main'||x.exam==='jee-advanced'||x.exam==='neet'||x.exam==='eapcet'),'Invalid entrance exam');return {kind:'entrance',exam:x.exam};
}
export function createOfferingDraft(input:unknown,registry:Registry):OfferingDraft{
 const x=object(input,['id','programmeId','title','audience','format','delivery','academicYear','price']);
 require(typeof x.id==='string'&&id.test(x.id)&&typeof x.programmeId==='string'&&id.test(x.programmeId),'Invalid identifier');
 require(typeof x.title==='string'&&x.title.length<=120&&x.title.trim()===x.title&&x.title.length>0&&!/[<>\u0000-\u001f]/.test(x.title),'Invalid title');
 require(x.delivery==='online','Online delivery only');
 require(x.format==='annual'||x.format==='crash'||x.format==='test-series','Invalid format');
 require(typeof x.academicYear==='string'&&/^20\d\d-20\d\d$/.test(x.academicYear)&&Number(x.academicYear.slice(5))===Number(x.academicYear.slice(0,4))+1,'Invalid academic year');
 const audience=audienceOf(x.audience);
 const p=registry.candidatePublicFacts(x.programmeId);
 require(p.kind==='programme','Approved academic programme required');
 require(audience.kind==='school'?p.category==='school-stem':audience.kind==='intermediate'?p.category==='intermediate-mpc'||p.category==='intermediate-bipc':p.category===audience.exam,'Audience does not match programme');
 let price:OfferingDraft['price'];
 if(x.price!==undefined){const v=object(x.price,['currency','amountPaise']);require(v.currency==='INR'&&typeof v.amountPaise==='number'&&Number.isSafeInteger(v.amountPaise)&&v.amountPaise>=0,'Invalid price');price={currency:'INR',amountPaise:v.amountPaise};}
 return {id:x.id,programmeId:x.programmeId,title:x.title,audience,format:x.format,delivery:'online',academicYear:x.academicYear,...(price?{price}:{}),status:'draft',revision:1};
}
