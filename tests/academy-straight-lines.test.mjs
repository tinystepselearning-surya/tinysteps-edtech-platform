import test from 'node:test';import assert from 'node:assert/strict';
import {straightLineModel,modelsFor,lineSlopes} from '../packages/academy/content/science-models.ts';
const line=(slope,intercept=0)=>({slope,intercept}),p={x:2,y:0};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);
test('line classification includes perpendicular, parallel, coincident, intersecting and vertical',()=>{
 let m=straightLineModel(line(1),line(-1,2),p);assert.equal(m.relation,'perpendicular');near(m.intersection.x,1);near(m.intersection.y,1);
 assert.equal(straightLineModel(line(1),line(1,2),p).relation,'parallel');
 assert.equal(straightLineModel(line(1),line(1),p).relation,'coincident');
 assert.equal(straightLineModel(line('vertical'),line('vertical',1),p).relation,'parallel');
 assert.equal(straightLineModel(line('vertical'),line('vertical'),p).relation,'coincident');
 m=straightLineModel(line('vertical',1),line(0,2),p);assert.equal(m.relation,'perpendicular');near(m.intersection.x,1);near(m.intersection.y,2);near(m.distance,1);
 assert.equal(straightLineModel(line(2),line(-0.5),p).relation,'perpendicular');
 assert.equal(straightLineModel(line(1),line(2),p).relation,'intersecting');
});
test('every supported slope and intercept gives a valid projection and intersection',()=>{
 const residual=(l,p)=>l.slope==='vertical'?p.x-l.intercept:l.slope*p.x-p.y+l.intercept;
 for(const a of lineSlopes)for(const b of lineSlopes)for(const i of [-3,0,3])for(const j of [-3,0,3]){
  const u=line(a,i),v=line(b,j),m=straightLineModel(u,v,p);
  near(residual(u,m.foot),0);near(m.distance,Math.hypot(p.x-m.foot.x,p.y-m.foot.y));
  if(m.intersection){near(residual(u,m.intersection),0);near(residual(v,m.intersection),0);}else assert.ok(['parallel','coincident'].includes(m.relation));
 }
});
test('bounded teaching inputs and chapter/lesson model selection',()=>{
 for(const l of [line(NaN),line(3),line(0,4),line(1,0.1)])assert.throws(()=>straightLineModel(l,line(0),p));
 assert.throws(()=>straightLineModel(line(0),line(1),{x:Infinity,y:0}));
 assert.deepEqual(modelsFor('jm26-mathematics-10').map(v=>v.id),['conics','straight-lines']);
 assert.deepEqual(modelsFor('jm26-mathematics-10','lesson-coordinate-lines').map(v=>v.id),['straight-lines']);
 assert.deepEqual(modelsFor(undefined,'lesson-coordinate-conics').map(v=>v.id),['conics']);
 assert.deepEqual(modelsFor('jm26-mathematics-10','unknown'),[]);
 assert.deepEqual(modelsFor(),[]);
});
