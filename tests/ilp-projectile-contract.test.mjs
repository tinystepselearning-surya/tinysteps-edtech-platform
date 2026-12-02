import test from 'node:test';
import assert from 'node:assert/strict';
import {idealProjectile} from '../packages/interactive-learning/models/projectile.ts';
import {projectile} from '../apps/academy-public/src/stem-models.ts';
import {projectileModel,projectilePoint} from '../packages/academy/content/enrichment-models.ts';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,'Expected '+a+' ≈ '+b);
test('ILP prototype preserves both existing projectile teaching conventions',()=>{
 for(const speed of [10,20,30])for(const angleDegrees of [15,35,45,75])for(const fraction of [0,.25,.5,.75,1]){
  const a=idealProjectile.evaluate({speed,angleDegrees,gravity:9.81,fraction});
  const b=projectile(speed,angleDegrees);
  close(a.flightTime,b.time);close(a.range,b.range);close(a.height,b.height);
  const pt=b.point(b.time*fraction);close(a.point.x,pt.x);close(a.point.y,pt.y);
  const c=idealProjectile.evaluate({speed,angleDegrees,gravity:10,fraction});
  const d=projectileModel(speed,angleDegrees),p=projectilePoint(speed,angleDegrees,fraction);
  close(c.vx,d.vx);close(c.vy,d.vy);close(c.flightTime,d.flight);close(c.range,d.range);close(c.height,d.height);
  close(c.point.time,p.t);close(c.point.x,p.x);close(c.point.y,p.y);
 }
});
test('ILP projectile is deterministic, bounded and explicit about assumptions',()=>{
 const input={speed:20,angleDegrees:45,gravity:9.81,fraction:.5};
 const r=idealProjectile.evaluate(input);
 assert.deepEqual(r,idealProjectile.evaluate(input));close(r.point.y,r.height);
 assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.point)&&Object.isFrozen(idealProjectile.assumptions));
 assert.equal(idealProjectile.evaluate({...input,fraction:1}).point.y,0);
 assert.ok(r.range>idealProjectile.evaluate({...input,angleDegrees:30}).range);
 assert.notEqual(r.range,idealProjectile.evaluate({...input,gravity:10}).range);
 for(const patch of [{speed:NaN},{speed:Infinity},{speed:0},{angleDegrees:90},{fraction:-.1},{fraction:1.1},{gravity:0},{gravity:undefined}])assert.throws(()=>idealProjectile.evaluate({...input,...patch}),RangeError);
});
