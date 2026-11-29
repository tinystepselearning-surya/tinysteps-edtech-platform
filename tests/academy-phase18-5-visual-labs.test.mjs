import test from 'node:test';
import assert from 'node:assert/strict';
import {matrixTransform,circularOrbit,molecularOrbitals,equilibriumMixture,species} from '../packages/academy/content/deep-visual-models.ts';
import {advancedModelsFor,advancedVisuals} from '../packages/academy/content/advanced-visuals.ts';
import {additionalVisuals} from '../packages/academy/content/science-models.ts';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
import {auditAcademic} from '../scripts/academy-academic-inventory.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' != '+b);
test('matrix images, determinant, area and collapse match independent polygon geometry across bounded integer grid',()=>{
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++)for(let d=-2;d<=2;d++){
  const m=matrixTransform(a,b,c,d),v=m.vertices;
  assert.deepEqual(v,[{x:0,y:0},{x:a,y:c},{x:a+b,y:c+d},{x:b,y:d}]);
  const area=v.reduce((n,p,i)=>n+p.x*v[(i+1)%4].y-p.y*v[(i+1)%4].x,0)/2;
  assert.equal(m.determinant,area===0?0:area);assert.equal(m.area,Math.abs(area));assert.equal(m.orientation,area===0?'collapsed':area>0?'preserved':'reversed');
 }
 assert.throws(()=>matrixTransform(3,0,0,1));assert.throws(()=>matrixTransform(NaN,0,0,1));
});
test('circular orbit obeys gravitational acceleration, period, velocity and energy ratios',()=>{
 for(let r=1;r<=4;r+=.5){const m=circularOrbit(r);near(m.speedRatio**2*r,1);near(m.periodRatio*m.speedRatio,r);near(m.accelerationRatio,m.speedRatio**2/r);near(m.energyRatio,m.speedRatio**2);}
 const m=circularOrbit(4);near(m.speedRatio,.5);near(m.periodRatio,8);near(m.accelerationRatio,1/16);near(m.energyRatio,.25);
 assert.throws(()=>circularOrbit(0));assert.throws(()=>circularOrbit(Infinity));
});
test('molecular orbital occupancy conserves valence electrons and follows Hund ordering and expected ground-state values',()=>{
 const expected={'B₂':[6,1,2],'C₂':[8,2,0],'N₂':[10,3,0],'N₂⁺':[9,2.5,1],'O₂':[12,2,2],'O₂⁺':[11,2.5,1],'O₂⁻':[13,1.5,1],'F₂':[14,1,0]};
 for(const s of species){const m=molecularOrbitals(s);assert.deepEqual([m.electronCount,m.bondOrder,m.unpaired],expected[s]);assert.equal(m.levels.flatMap(l=>l.occupancy).reduce((a,b)=>a+b,0),m.electronCount);assert.equal(m.bonding+m.antibonding,m.electronCount);assert.equal(m.magnetism,m.unpaired?'Paramagnetic':'Diamagnetic');assert.ok(m.levels.every(l=>l.occupancy.every(n=>[0,1,2].includes(n))));}
 assert.ok(molecularOrbitals('N₂').levels.findIndex(l=>l.label==='π2p')<molecularOrbitals('N₂').levels.findIndex(l=>l.label==='σ2p'));
 assert.ok(molecularOrbitals('O₂').levels.findIndex(l=>l.label==='π2p')>molecularOrbitals('O₂').levels.findIndex(l=>l.label==='σ2p'));
 assert.throws(()=>molecularOrbitals('unknown'));
});
test('ideal equilibrium conserves total composition and identifies forward, reverse and equality',()=>{
 for(const k of [.5,1,2,3,4]){const m=equilibriumMixture(.2,k);near(m.aFraction+m.bFraction,1);near(m.targetA+m.targetB,1);near(m.targetB/m.targetA,k);assert.equal(equilibriumMixture(m.targetB,k).direction,'At equilibrium');}
 near(equilibriumMixture(.2,3).q,.25);near(equilibriumMixture(.2,3).targetB,.75);assert.equal(equilibriumMixture(.2,3).direction,'Forward (towards B)');assert.equal(equilibriumMixture(.9,3).direction,'Reverse (towards A)');assert.throws(()=>equilibriumMixture(1,3));
});
test('four new laboratories use existing unit and lesson mappings and appear in the academic inventory',()=>{
 const ids=['matrix-transform','circular-orbit','molecular-orbitals','equilibrium-mixture'];
 const combined=[...additionalVisuals,...advancedVisuals];assert.equal(new Set(combined.map(m=>m.id)).size,combined.length);
 const report=auditAcademic();assert.equal(report.summary.models,combined.length);assert.equal(report.summary.unitsWithRegisteredModels,new Set(combined.map(m=>m.unitId)).size);
 assert.equal(report.summary.lessons,180);assert.equal(report.summary.questions,471);
 for(const id of ids){const m=advancedVisuals.find(m=>m.id===id);assert.ok(m);const l=allDrafts.find(d=>d.id===m.lessonId);assert.equal(l.body.kind,'lesson');assert.ok(l.conceptIds.every(c=>academicReference.mappings.some(x=>x.unitId===m.unitId&&x.conceptId===c)));assert.ok(advancedModelsFor(m.unitId).some(v=>v.id===id));assert.ok(advancedModelsFor(undefined,m.lessonId).some(v=>v.id===id));assert.ok(report.units.find(u=>u.id===m.unitId).modelIds.includes(id));}
});
