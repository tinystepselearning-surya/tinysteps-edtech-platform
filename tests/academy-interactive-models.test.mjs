import test from 'node:test';
import assert from 'node:assert/strict';
import {quadratic,projectile,dilution} from '../apps/academy-public/src/stem-models.ts';
test('quadratic sign and zero',()=>{assert.equal(quadratic(2,-2),-8);assert.equal(quadratic(2,0),0);assert.equal(quadratic(-2,1),4);});
test('ideal projectile returns to ground and complementary angles have equal range',()=>{const p=projectile(20,45),q=projectile(20,30),r=projectile(20,60);assert.ok(Math.abs(p.point(p.time).y)<1e-10);assert.ok(Math.abs(p.point(p.time/2).y-p.height)<1e-10);assert.ok(Math.abs(q.range-r.range)<1e-10);assert.ok(p.range>q.range);});
test('dilution conserves amount of solute',()=>{assert.equal(dilution(100,0,1),1);assert.equal(dilution(100,100,1),.5);assert.ok(Math.abs(dilution(100,200,1)*.3-.1)<1e-10);});
