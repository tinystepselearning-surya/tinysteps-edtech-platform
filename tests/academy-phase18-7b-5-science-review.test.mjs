import test from 'node:test';
import assert from 'node:assert/strict';
import {chapterPages} from '../packages/academy/site/knowledge-pages.ts';
import {formulaDirectory} from '../packages/academy/resources/revision.ts';
import {additionalVisuals,integralArea,isothermalExpansion,reactionConcentration,conicModel,straightLineModel,shmModel,travellingWave,standingWave} from '../packages/academy/content/science-models.ts';
import {advancedVisuals,complexPlane,capacitors,acidBaseTitration} from '../packages/academy/content/advanced-visuals.ts';
import {vectorProjection,projectileModel,projectilePoint,frictionModel,parallelCircuit,dilutionModel,gibbsModel} from '../packages/academy/content/enrichment-models.ts';
import {mainGroupAtom,pBlockGroup,molecularGeometry} from '../packages/academy/content/chemistry-models.ts';
import {matrixTransform,circularOrbit,molecularOrbitals,equilibriumMixture} from '../packages/academy/content/deep-visual-models.ts';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
const near=(actual,expected,tol=1e-9)=>assert.ok(Math.abs(actual-expected)<=tol,actual+' != '+expected);
const checks={
 'integral-area':()=>{for(const b of [0,1,2,3])near(integralArea(b),b**3/3);},
 isothermal:()=>{for(const v of [1,2,3,4]){const m=isothermalExpansion(v);near(m.pressure*v,100);near(m.work,100*Math.log(v));}},
 kinetics:()=>{for(const t of [0,10,20,40]){const m=reactionConcentration(t);near(m.zero,Math.max(0,1-t/20));near(m.first,Math.exp(-Math.log(2)*t/10));}},
 conics:()=>{for(const a of [1,2,3]){const e=conicModel('ellipse',a),h=conicModel('hyperbola',a);near(e.c**2+e.b**2,a**2);near(h.c**2-h.b**2,a**2);near(conicModel('parabola',a).eccentricity,1);near(conicModel('circle',a).eccentricity,0);}},
 'straight-lines':()=>{const m=straightLineModel({slope:2,intercept:1},{slope:-.5,intercept:1},{x:0,y:0});assert.equal(m.relation,'perpendicular');near(m.intersection.x,0);near(m.intersection.y,1);near(m.distance,1/Math.sqrt(5));near(2*m.foot.x-m.foot.y+1,0);},
 shm:()=>{for(const time of [0,.125,.25,.5,1]){const m=shmModel({amplitude:.2,frequency:1,phaseDegrees:0,time});near(m.kinetic+m.potential,m.total);near(m.acceleration,-4*Math.PI**2*m.displacement);near(m.period,1);}},
 waves:()=>{const w=travellingWave({amplitude:.1,wavelength:1,frequency:2,phaseDegrees:180,time:.2,position:.7});near(w.resultant,0);near(w.speed,2);const s=standingWave(.1,3,0,1/3);near(s.displacement,.1);near(s.frequency,1.5);assert.equal(s.nodes.length,4);for(const x of s.nodes)near(standingWave(.1,3,.4,x).displacement,0);},
 vsepr:()=>{for(const [id,domains,shape,polar] of [['co2',2,'Linear',false],['bf3',3,'Trigonal planar',false],['ch4',4,'Tetrahedral',false],['nh3',4,'Trigonal pyramidal',true],['h2o',4,'Bent',true]]){const m=molecularGeometry(id);assert.equal(m.domains,domains);assert.equal(m.shape,shape);assert.equal(m.polar,polar);}},
 'periodic-trends':()=>{for(const [symbol,z,energy] of [['Li',3,5.39],['Be',4,9.32],['B',5,8.30],['C',6,11.26],['N',7,14.53],['O',8,13.62],['F',9,17.42],['Ne',10,21.56],['Na',11,5.14],['Mg',12,7.65],['Al',13,5.99],['Si',14,8.15],['P',15,10.49],['S',16,10.36],['Cl',17,12.97],['Ar',18,15.76]]){const m=mainGroupAtom(symbol);assert.equal(m.z,z);near(m.ionisation,energy);assert.equal(m.pBoxes.reduce((a,b)=>a+b,0),m.pElectrons);}},
 'p-block':()=>{for(let g=13;g<=18;g++){const m=pBlockGroup(g);assert.equal(m.valence,g-10);assert.equal(m.pElectrons,g-12);assert.equal(m.period2.group,g);assert.equal(m.period3.group,g);}},
 'vector-projection':()=>{const m=vectorProjection(120);near(m.dot,-3);near(m.projection,-1);near(Math.hypot(m.bx,m.by),2);},
 projectile:()=>{const p=projectileModel(20,30);near(p.flight,2);near(p.height,5);near(p.range,20*Math.sqrt(3));near(projectilePoint(20,30,.5).y,5);near(projectilePoint(20,30,1).y,0);},
 friction:()=>{near(frictionModel(20).net,0);const m=frictionModel(28);near(m.friction,12);near(m.acceleration,4);},
 'parallel-circuit':()=>{const m=parallelCircuit(3);near(m.i1,2);near(m.i2,4);near(m.equivalent,2);near(m.total,6);},
 dilution:()=>{for(const v of [.2,.5,1])near(dilutionModel(v).molarity*v,.2);},
 gibbs:()=>{for(const t of [100,300,500])near(gibbsModel(t).gibbs,30-.1*t);assert.equal(gibbsModel(300).direction,'equilibrium');},
 argand:()=>{const m=complexPlane(-3,4);near(m.modulus,5);near(m.argument,180-Math.atan(4/3)*180/Math.PI);assert.equal(complexPlane(-1,-0).argument,180);assert.equal(complexPlane(0,0).argument,null);},
 'capacitor-network':()=>{for(const [type,eq,energy] of [['series',3,600],['parallel',16,3200]]){const m=capacitors(4,12,20,type);near(m.equivalent,eq);near(m.energy,energy);if(type==='series'){near(m.q1,m.q2);near(m.v1+m.v2,20);}else{near(m.v1,20);near(m.v2,20);}}},
 titration:()=>{const a=acidBaseTitration(.1,10),b=acidBaseTitration(.1,25),c=acidBaseTitration(.1,40);near(a.acidExcess,1.5);assert.equal(b.state,'equivalence');near(c.baseExcess,1.5);near(b.equivalenceVolume,25);},
 'matrix-transform':()=>{const m=matrixTransform(1,2,2,1);near(m.determinant,-3);near(m.area,3);assert.equal(m.orientation,'reversed');assert.equal(matrixTransform(1,1,1,1).orientation,'collapsed');},
 'circular-orbit':()=>{const m=circularOrbit(4);near(m.speedRatio,.5);near(m.periodRatio,8);near(m.accelerationRatio,1/16);near(m.energyRatio,.25);},
 'molecular-orbitals':()=>{for(const [id,e,order,unpaired] of [['B₂',6,1,2],['C₂',8,2,0],['N₂',10,3,0],['N₂⁺',9,2.5,1],['O₂',12,2,2],['O₂⁺',11,2.5,1],['O₂⁻',13,1.5,1],['F₂',14,1,0]]){const m=molecularOrbitals(id);assert.equal(m.electronCount,e);assert.equal(m.bonding+m.antibonding,e);near(m.bondOrder,order);assert.equal(m.unpaired,unpaired);}},
 'equilibrium-mixture':()=>{for(const [b,k] of [[.2,3],[.75,3],[.9,3]]){const m=equilibriumMixture(b,k);near(m.aFraction+m.bFraction,1);near(m.targetB/m.targetA,k);near(m.q,b/(1-b));}assert.match(equilibriumMixture(.2,3).direction,/Forward/);assert.match(equilibriumMixture(.9,3).direction,/Reverse/);}
};
test('each registered model has a scientific reference-case check and a valid historical lesson link',()=>{
 const models=[...additionalVisuals,...advancedVisuals];assert.equal(models.length,23);assert.deepEqual(models.map(m=>m.id).sort(),Object.keys(checks).sort());
 for(const m of models){checks[m.id]();const lesson=allDrafts.find(d=>d.id===m.lessonId);assert.equal(lesson.body.kind,'lesson');assert.ok(lesson.conceptIds.some(c=>academicReference.mappings.some(x=>x.unitId===m.unitId&&x.conceptId===c)),m.id);}
});
test('243 formula entries retain stable IDs and clarified scientific assumptions',()=>{
 const rows=formulaDirectory(chapterPages),byId=id=>rows.find(r=>r.id===id);assert.equal(rows.length,243);assert.equal(new Set(rows.map(r=>r.id)).size,243);assert.equal(new Set(rows.map(r=>r.unitId)).size,54);
 for(const [id,pattern] of [['jm26-mathematics-02:0',/Real a and b/],['jm26-mathematics-04:0',/without replacement/],['jm26-mathematics-04:1',/without replacement/],['jm26-physics-02:2',/Origin at launch/],['jm26-physics-06:0',/direction is inward/],['jm26-physics-08:0',/Closed system/],['jm26-physics-08:1',/Reversible pressure-volume work/],['jm26-physics-12:0',/number density/],['jm26-physics-12:5',/DC or instantaneous power/],['jm26-physics-17:4',/strictly positive/],['jm26-chemistry-02:1',/Nonzero momentum/],['jm26-chemistry-08:1',/constant rate coefficient/],['jm26-chemistry-20:0',/positive theoretical yield/]])assert.match(byId(id).condition,pattern,id);
 assert.equal(byId('jm26-chemistry-08:3').expression,'k=A exp(−Ea/(RT))');
});
