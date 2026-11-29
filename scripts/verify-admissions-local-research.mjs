import assert from 'node:assert/strict';
export function verifyLocalResearch(m,partner,pages){
 assert.equal(m.status,'research-only');assert.equal(m.publicIndexing,false);assert.equal(m.country,'IN');assert.equal(m.metrics.status,'unavailable');assert.equal(m.metrics.difficulty,null);
 assert.equal(m.campuses.length,partner.campuses.length);assert.equal(new Set(m.campuses.map(x=>x.slug)).size,m.campuses.length);
 const sources=new Map(m.sources.map(x=>[x.id,x]));assert.equal(sources.size,m.sources.length);for(const s of m.sources){assert.match(s.url,/^https:\/\//);assert.ok(s.observation);}
 const terms=new Set();
 for(const row of m.campuses){assert.ok(partner.campuses.some(c=>c.slug===row.slug));assert.ok(pages.some(p=>p.path===row.path&&p.campus?.slug===row.slug&&p.partner?.id===partner.id));assert.equal(row.volume,null);assert.equal(row.difficulty,null);assert.equal(row.indexEligible,false);assert.ok(row.publicationHold&&row.contentPriority);assert.ok(row.benchmarkSourceIds.length&&row.benchmarkSourceIds.every(id=>sources.get(id)?.kind.startsWith('competitor')));for(const term of [row.primary,row.branded,...row.secondary]){assert.ok(term&&!terms.has(term));terms.add(term);}}
 const shared=m.campuses.filter(x=>x.locationGroup==='gokul-shared');assert.equal(shared.length,3);assert.ok(shared.every(x=>x.slug.startsWith('gokul-')&&x.publicationHold.includes('Shared physical identity')));assert.equal(m.sharedGroup.canonicalDecision,'held');assert.equal(m.sharedGroup.gbpDecision,'held');assert.ok(!terms.has(m.sharedGroup.candidatePrimary));
 return {profiles:m.campuses.length,terms:terms.size,sources:sources.size,indexEligible:0};
}
