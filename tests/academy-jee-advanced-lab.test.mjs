import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {models,impact,resonance,orbit,rc,relay,crystal,oxygen,precipThreshold,ligand,adsorption,rootCount,tangentIntersection,planeDistance,areaPower} from '../packages/academy/advanced/lab-models.ts';
const load=p=>JSON.parse(readFileSync(new URL('../packages/academy/advanced/'+p,import.meta.url),'utf8'));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' != '+b);
test('15 models linked to exact integrated PCM draft lesson and practice IDs',()=>{
 const registry=load('syllabus-registry-2026.json');const batches=Object.fromEntries(['physics','chemistry','mathematics'].map(s=>[s,load(s+'-drafts.json')]));
 assert.equal(models.length,15);assert.equal(new Set(models.map(m=>m.id)).size,15);
 for(const [s,b] of Object.entries(batches)){assert.equal(models.filter(m=>m.subject===s).length,5);assert.equal(b.publicationReady,false);}
 assert.equal(Object.values(batches).reduce((n,b)=>n+b.lessons.length,0),79);assert.equal(Object.values(batches).reduce((n,b)=>n+b.questions.length,0)+load('pilot-drafts.json').length,192);
 for(const m of models){const b=batches[m.subject],l=b.lessons.find(l=>l.id===m.lessonId);assert.ok(l,m.lessonId);assert.equal(l.chapterId,m.chapterId);assert.ok(registry.chapters.some(c=>c.id===m.chapterId&&c.subject===m.subject));assert.ok(m.practiceIds.every(id=>l.practiceIds.includes(id)&&b.questions.some(q=>q.id===id&&q.review==='pending')));assert.equal(l.review,'pending');}
});
test('physics anchors and invariants',()=>{
 const q=impact(1,12);close(q.w,3);close(q.initial,72);close(q.final,36);close(q.loss,36);close(q.L,q.I*q.w);
 close(resonance(1,2,16,8,4),1);close(orbit(4).speed,.5);close(orbit(4).period,8);close(rc(2,2,1).voltage,12*(1-Math.exp(-1)));close(rc(0,2,1).current,6);close(relay(15).v1,30);close(relay(15).v2,20);close(relay(15).mag,2);
});
test('chemistry anchors and boundaries',()=>{
 close(crystal(0,1),1);close(crystal(2,1),.98);assert.ok(crystal(10,1.05)<crystal(10,1));assert.deepEqual(oxygen(-1),{bondOrder:2.5,unpaired:1});assert.deepEqual(oxygen(2),{bondOrder:1,unpaired:0});close(precipThreshold(1e-8,.01),1e-6);assert.equal(ligand(0).mu2,0);assert.equal(ligand(1).mu2,24);close(adsorption(9,.5),3);
});
test('mathematics anchors and exact critical boundary',()=>{
 assert.equal(rootCount(0),3);assert.equal(rootCount(1),2);assert.equal(rootCount(-1),2);assert.equal(rootCount(1.25),1);assert.deepEqual(tangentIntersection(2,1,-1),{x:-2,y:0});close(planeDistance(2,-1,4,4),3);close(areaPower(1),4/15);close(areaPower(0),0);
});
test('all allowed control grid combinations produce finite plots and metrics',()=>{
 const grid=c=>Array.from({length:Math.round((c.max-c.min)/c.step)+1},(_,i)=>Number((c.min+i*c.step).toFixed(8)));
 for(const m of models){assert.ok(m.formula&&m.assumptions&&m.prompt);for(const a of grid(m.controls[0]))for(const b of m.controls[1]?grid(m.controls[1]):[0]){const result=m.evaluate(a,b);assert.ok(result.metrics.length>0&&result.metrics.every(x=>x.value&&!/NaN|Infinity/.test(x.value)),m.id);assert.ok(result.plot.x[1]>result.plot.x[0]&&result.plot.y[1]>result.plot.y[0]);for(const s of result.plot.series){assert.ok(s.points.length>0);assert.ok(s.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)),m.id);}}}
});
test('preview is explicitly development gated and does not import draft answer banks into the browser',()=>{
 const home=readFileSync(new URL('../apps/academy-public/src/AcademyHome.tsx',import.meta.url),'utf8'),gate=readFileSync(new URL('../apps/academy-public/src/AdvancedLabPreview.tsx',import.meta.url),'utf8'),view=readFileSync(new URL('../apps/academy-public/src/AdvancedLab.tsx',import.meta.url),'utf8');
 const jee=readFileSync(new URL('../apps/academy-public/src/JeeProgramme.tsx',import.meta.url),'utf8');
 const homeView=home.slice(home.indexOf('export function AcademyHome('),home.indexOf('export function JeeStudyWorkspace('));
 assert.ok(homeView.includes('<DiscoveryLab/>'));assert.ok(!homeView.includes('<InteractiveLab go={go}/>'));
 assert.ok(jee.includes('<InteractiveLab go={go}/>')&&jee.includes('<JeeStudyWorkspace go={go}/>'));
 assert.ok(home.includes('import.meta.env.DEV&&<><AdvancedLabPreview/>'));assert.ok(gate.includes('import.meta.env.DEV')&&gate.includes("get('advancedLab')==='1'"));assert.ok(!view.includes('-drafts.json'));
});
