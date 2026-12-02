// DAL04 — official authority directory and date-scoped fact contract.
// A directory entry is not evidence of a specific exam rule or current admission window.
export const checkedOn='2026-12-02';
const row=(name,scope,url,topics,verification)=>Object.freeze({name,scope,url,topics:Object.freeze(topics),verification,checkedOn:verification==='official-page-confirmed'?checkedOn:null});
export const authorities=Object.freeze({
 jeemain:row('National Testing Agency · JEE Main','Exam notices, syllabus and information bulletin','https://jeemain.nta.nic.in/',['jee'],'official-page-confirmed'),
 jeeadv:row('JEE Advanced · organising IIT','Exam notices, eligibility and syllabus','https://jeeadv.ac.in/',['jee'],'official-page-confirmed'),
 josaa:row('Joint Seat Allocation Authority','Engineering seat allocation and counselling','https://josaa.nic.in/josaa/',['jee','career-guidance'],'official-page-confirmed'),
 neet:row('National Testing Agency · NEET UG','Exam notices and information bulletin','https://neet.nta.nic.in/',['neet'],'official-page-confirmed'),
 mcc:row('Medical Counselling Committee','Central undergraduate medical counselling within its notified scope','https://mcc.nic.in/ug-medical-counselling/',['neet','career-guidance'],'official-page-confirmed'),
 tgbie:row('Telangana Board of Intermediate Education','Intermediate board notices, curriculum and examinations','https://tgbie.cgg.gov.in/',['intermediate'],'direct-check-pending'),
 bieap:row('Board of Intermediate Education, Andhra Pradesh','Intermediate board notices, curriculum and examinations','https://bie.ap.gov.in/',['intermediate'],'direct-check-pending'),
 tg:row('TG EAPCET · Telangana Council of Higher Education','State entrance exam notices and syllabus','https://eapcet.tgche.ac.in/',['eapcet'],'direct-check-pending'),
 ap:row('AP EAPCET · Andhra Pradesh State Council of Higher Education','State entrance exam notices and syllabus','https://cets.apsche.ap.gov.in/EAPCET/',['eapcet'],'official-page-confirmed')
});
export const facts=Object.freeze({
 'jee-advanced-2027-exam-date':Object.freeze({authorityId:'jeeadv',exam:'JEE Advanced',year:2027,kind:'schedule',jurisdiction:'India',statement:'JEE Advanced 2027 is scheduled for 23 May 2027, according to the announcement posted on 13 November 2026.',sourceUrl:'https://jeeadv.ac.in/',sourceTitle:'JEE Advanced 2027 · Important Announcements',sourcePublishedAt:'2026-11-13',verifiedAt:'2026-12-02',recheckBy:'2026-12-09',status:'verified'})
});
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
export function usableFact(id,{year,asOf}={}){
 if(!Object.hasOwn(facts,id)||!Number.isInteger(year)||!date(asOf))return null;
 const f=facts[id],a=authorities[f.authorityId];
 if(!a||a.verification!=='official-page-confirmed'||f.status!=='verified'||f.year!==year||!date(f.sourcePublishedAt)||!date(f.verifiedAt)||!date(f.recheckBy)||f.sourcePublishedAt>f.verifiedAt||f.verifiedAt>asOf||asOf>f.recheckBy)return null;
 if(new URL(f.sourceUrl).protocol!=='https:'||new URL(f.sourceUrl).hostname!==new URL(a.url).hostname)return null;
 return f;
}
export function validateFactReferences(ids,year,asOf){
 if(!Array.isArray(ids)||ids.length===0||new Set(ids).size!==ids.length||ids.some(id=>!usableFact(id,{year,asOf})))throw Error('Exam facts missing, stale, unverified or wrong examination year');
 return ids.map(id=>usableFact(id,{year,asOf}));
}

// Public source registry projection for the authenticated editor.
export function editorialFactCatalogue(asOf){
 if(!date(asOf))throw Error('Invalid evidence review date');
 return Object.entries(facts).map(([id,f])=>({id,exam:f.exam,year:f.year,statement:f.statement,sourceUrl:f.sourceUrl,sourceTitle:f.sourceTitle,verifiedAt:f.verifiedAt,recheckBy:f.recheckBy,usable:!!usableFact(id,{year:f.year,asOf})}));
}
