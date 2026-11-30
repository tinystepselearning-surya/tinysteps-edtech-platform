// Fixed, versioned search observations. No external requests, automated scraping or private data.
import assert from 'node:assert/strict';
import {retiredCampusSlugs,publicPartner,heldLocations,pages} from './admissions-public-content.mjs';
const base='https://admissions.tinystepslearning.com/sri-rama/';
const academy='https://academy.tinystepslearning.com/';
const entry=(id,query,market,target,intent)=>Object.freeze({id,query,market,target,intent});
const statewide=[
 entry('tg-01','Which residential junior colleges in Hyderabad should Telangana students compare after class 10?','Telangana',base+'campus-life/','residential'),
 entry('tg-02','Intermediate colleges with boys hostel in Hyderabad','Telangana',base+'campus-life/','residential'),
 entry('tg-03','Girls residential junior colleges in Hyderabad for NEET preparation','Telangana',base+'campus-life/','residential'),
 entry('tg-04','MPC with IIT JEE coaching and hostel in Hyderabad','Telangana',base+'programmes/jee/','engineering'),
 entry('tg-05','BiPC with NEET coaching and hostel in Hyderabad','Telangana',base+'programmes/neet/','medical'),
 entry('tg-06','Residential junior college in Hyderabad for students from Warangal','Telangana',base+'campus-life/','residential'),
 entry('tg-07','Intermediate college admissions after SSC in Telangana','Telangana',base+'apply/','admissions'),
 entry('tg-08','EAMCET integrated coaching in Hyderabad junior colleges','Telangana',base+'programmes/tg-eapcet/','engineering'),
 entry('tg-09','How to choose MPC or BiPC after class 10 in Telangana','Telangana',base+'programmes/','guidance'),
 entry('tg-10','Sri Raama Educational Institutions residential campuses and results','Telangana',base,'branded'),
 entry('ap-01','Residential intermediate college in Hyderabad for students from Vijayawada','Andhra Pradesh',base+'campus-life/','residential'),
 entry('ap-02','Hostel college in Hyderabad for students from Kurnool preparing for JEE','Andhra Pradesh',base+'campus-life/','residential'),
 entry('on-01','Online JEE Main practice and mock tests in India','India',academy,'online'),
 entry('on-02','Online NEET UG study resources and practice questions','India',academy,'online'),
 entry('on-03','Online EAMCET preparation and mock tests','India',academy,'online'),
 entry('on-04','Tiny Steps Academy competitive exam preparation','India',academy,'branded')
];
const local=publicPartner.campuses.filter(c=>!heldLocations.includes(c.slug)).flatMap(c=>{
 const locality={kukatpally:'Kukatpally',nizampet:'Nizampet',mehdipatnam:'Mehdipatnam',gudimalkapur:'Gudimalkapur'}[c.slug];
 assert.ok(locality);
 return ['junior colleges in ','intermediate college admissions in ','integrated IIT JEE and NEET college options near '].map((q,i)=>entry('local-'+c.slug+'-'+i,q+locality+' Hyderabad','Hyderabad',base+'campuses/'+c.slug+'/','local'));
});
export const prompts=Object.freeze([...statewide,...local]);
export const surfaces=Object.freeze(['google-organic','bing-organic','google-maps','chatgpt-search','gemini','claude-search','perplexity']);
export const states=Object.freeze(['OBSERVED_PRESENT','OBSERVED_ABSENT','UNAVAILABLE','NOT_RUN']);
// Owner-supplied dashboard screenshots, not proof of ownership or physical location.
// No profile IDs, account details, coordinates, or external mutations are inferred.
const dashboardEvidence=Object.freeze({
 kukatpally:{listingStatus:'DASHBOARD_VERIFICATION_REQUIRED',addressAlignment:'BROAD_MATCH',nextAction:'REVERIFY_AND_CONFIRM_ADDRESS'},
 'miyapur-ac':{listingStatus:'DASHBOARD_VERIFIED',addressAlignment:'BROAD_MATCH_SHARED_MAP_LINK',nextAction:'CONFIRM_DISTINCT_MAP_DESTINATION'},
 'miyapur-girls':{listingStatus:'DASHBOARD_VERIFIED',addressAlignment:'ADDRESS_CONFLICT',nextAction:'RECONCILE_PHYSICAL_ADDRESS'},
 mehdipatnam:{listingStatus:'DASHBOARD_VERIFIED',addressAlignment:'ADDRESS_CONFLICT',nextAction:'RECONCILE_PHYSICAL_ADDRESS'},
 nizampet:{listingStatus:'DASHBOARD_VERIFIED',addressAlignment:'BROAD_MATCH',nextAction:'CONFIRM_DIRECT_LISTING_URL'},
 gudimalkapur:{listingStatus:'NOT_SHOWN_IN_SUPPLIED_DASHBOARD',addressAlignment:'UNKNOWN',nextAction:'CHECK_EXISTING_LISTINGS'}
});
export const competitorCandidates=Object.freeze(["Resonance","Aakash","Rankridge","Vignan","Excellencia","Royal Junior College","DR Academy","VR Junior College","Nine Education","Ignite","Akshara MediIT","Vinjee","Kaizen","Sri Amogha","Pragathi Academy","Trividyaa"]);
export function observationPlan(){
 const active=publicPartner.campuses.map(c=>{
  const evidence=dashboardEvidence[c.slug];assert.ok(evidence,c.slug);
  return {slug:c.slug,locationHold:heldLocations.includes(c.slug),...evidence,evidenceDate:'2026-11-30',evidenceSource:'OWNER_SUPPLIED_DASHBOARD_SCREENSHOTS',listingMutationAuthorized:false,profileId:null,verifiedOwner:null};
 });
 const targets=new Set(pages.map(p=>'https://admissions.tinystepslearning.com'+p.path));
 for(const p of prompts){assert.ok(p.target===academy||targets.has(p.target));assert.ok(!retiredCampusSlugs.some(slug=>p.target.includes(slug)));}
 assert.equal(active.length,6);assert.equal(new Set(prompts.map(p=>p.id)).size,prompts.length);
 return {version:1,kind:'SEARCH_OBSERVATION_PLAN',prompts,surfaces,states,activeCampusListingInventory:active,competitorCandidates,limitations:['Candidates are not measured demand or current rankings','Use comparable date, locale, device, signed-in state and query; record actual platform and result depth','AI answer citation and brand mention are separate; not observed is not universal absence','Maps ranking depends on location; keep map pack and organic ranks separate','Dashboard verification is not confirmation of physical address, ownership or map pin; unresolved discrepancies must be reconciled before release','Never include personal data, raw user queries, tokens or private results in source control']};
}
const key=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(a=>Object.hasOwn(x,a));
const aiSurfaces=new Set(['chatgpt-search','gemini','claude-search','perplexity']);
const officialHost=url=>{try{const u=new URL(url);return u.protocol==='https:'&&['academy.tinystepslearning.com','admissions.tinystepslearning.com'].includes(u.hostname)&&!u.username&&!u.password&&!u.search&&!u.hash;}catch{return false;}};
export function validateObservation(row){
 assert.ok(key(row,['promptId','surface','observedAt','market','device','sessionMode','status','resultDepth','rank','brandMention','officialCitation','citationUrl']),'Invalid observation shape');
 assert.ok(prompts.some(p=>p.id===row.promptId)&&surfaces.includes(row.surface)&&states.includes(row.status));
 assert.ok(typeof row.observedAt==='string'&&Number.isFinite(Date.parse(row.observedAt))&&new Date(row.observedAt).toISOString()===row.observedAt);
 assert.ok(['Hyderabad','Telangana','Andhra Pradesh','India'].includes(row.market)&&['desktop','mobile'].includes(row.device)&&['signed-out','signed-in','unknown'].includes(row.sessionMode));
 const observed=row.status.startsWith('OBSERVED_'),ai=aiSurfaces.has(row.surface);
 if(!observed){assert.ok([row.resultDepth,row.rank,row.brandMention,row.officialCitation,row.citationUrl].every(v=>v===null),'Unobserved results cannot contain metrics');return row;}
 if(ai){
  assert.equal(row.resultDepth,null);assert.equal(row.rank,null);
  assert.ok(typeof row.brandMention==='boolean'&&typeof row.officialCitation==='boolean');
  assert.equal(row.status==='OBSERVED_PRESENT',row.brandMention||row.officialCitation);
  if(row.officialCitation)assert.ok(officialHost(row.citationUrl),'Citation must be a clean official subdomain URL');else assert.equal(row.citationUrl,null);
 }else{
  assert.ok(Number.isInteger(row.resultDepth)&&row.resultDepth>=1&&row.resultDepth<=100);
  if(row.status==='OBSERVED_PRESENT')assert.ok(Number.isInteger(row.rank)&&row.rank>=1&&row.rank<=row.resultDepth);else assert.equal(row.rank,null);
  assert.equal(row.brandMention,null);assert.equal(row.officialCitation,null);assert.equal(row.citationUrl,null);
 }
 return row;
}

// LS29: an owner-local, manually observed round. Never fetch, persist or publish results.
export function summariseVisibilityRound(round){
 assert.ok(key(round,['version','kind','surface','market','device','sessionMode','from','to','rows']));
 assert.equal(round.version,1);assert.equal(round.kind,'VISIBILITY_ROUND');
 assert.ok(surfaces.includes(round.surface));
 assert.ok(['Hyderabad','Telangana','Andhra Pradesh','India'].includes(round.market));
 assert.ok(['desktop','mobile'].includes(round.device)&&['signed-out','signed-in','unknown'].includes(round.sessionMode));
 const day=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 assert.ok(day(round.from)&&day(round.to)&&round.from<=round.to);
 const planned=prompts.filter(p=>p.market===round.market);
 assert.ok(planned.length&&Array.isArray(round.rows));
 const ids=new Set(),observed=[],competitorCounts=new Map();
 for(const item of round.rows){
  assert.ok(key(item,['observation','competitors']));
  const r=validateObservation(item.observation);
  assert.ok(planned.some(p=>p.id===r.promptId)&&!ids.has(r.promptId),'Wrong market or duplicate prompt');
  ids.add(r.promptId);
  for(const k of ['surface','market','device','sessionMode'])assert.equal(r[k],round[k],k+' mismatch');
  assert.ok(r.observedAt.slice(0,10)>=round.from&&r.observedAt.slice(0,10)<=round.to,'Outside round');
  const complete=r.status.startsWith('OBSERVED_'),ai=aiSurfaces.has(r.surface);
  if(!complete){assert.equal(item.competitors,null);continue;}
  // Null means competitors were not systematically recorded, not that none appeared.
  if(item.competitors!==null){
   assert.ok(Array.isArray(item.competitors));const names=new Set(),positions=new Set(r.rank===null?[]:[r.rank]);
   for(const competitor of item.competitors){
    assert.ok(key(competitor,['name','rank'])&&competitorCandidates.includes(competitor.name)&&!names.has(competitor.name));
    names.add(competitor.name);
    if(ai)assert.equal(competitor.rank,null);
    else{assert.ok(Number.isInteger(competitor.rank)&&competitor.rank>=1&&competitor.rank<=r.resultDepth&&!positions.has(competitor.rank));positions.add(competitor.rank);}
    competitorCounts.set(competitor.name,(competitorCounts.get(competitor.name)??0)+1);
   }
  }
  observed.push(item);
 }
 const ai=aiSurfaces.has(round.surface),n=observed.length;
 const rate=(count,denominator)=>denominator?count/denominator:null;
 const present=observed.filter(x=>x.observation.status==='OBSERVED_PRESENT').length;
 const mentions=ai?observed.filter(x=>x.observation.brandMention).length:null;
 const citations=ai?observed.filter(x=>x.observation.officialCitation).length:null;
 const competitorsObserved=observed.filter(x=>x.competitors!==null).length;
 const ranks=observed.map(x=>x.observation.rank).filter(x=>x!==null);
 return {surface:round.surface,market:round.market,planned:planned.length,observed:n,unavailable:round.rows.filter(x=>x.observation.status==='UNAVAILABLE').length,notRun:planned.length-n-round.rows.filter(x=>x.observation.status==='UNAVAILABLE').length,coverage:rate(n,planned.length),present,presenceRate:rate(present,n),brandMentionRate:ai?rate(mentions,n):null,officialCitationRate:ai?rate(citations,n):null,averageObservedRank:ranks.length?ranks.reduce((a,b)=>a+b,0)/ranks.length:null,rankedObservations:ranks.length,competitorRecordedObservations:competitorsObserved,competitors:competitorCandidates.map(name=>({name,observedCount:competitorsObserved?competitorCounts.get(name)??0:null,appearanceRate:competitorsObserved?rate(competitorCounts.get(name)??0,competitorsObserved):null})),limitations:['Rates apply only to observed prompts on one surface and comparable settings.','Rank averages include present results only; result depths can differ.','No AI rank, universal market share, traffic estimate or automated scraping.','Competitor absence is meaningful only when competitor recording was complete for that observation.']};
}
