import test from 'node:test';
import assert from 'node:assert/strict';
import {fitViewport,worldToCss,cssToWorld,canvasLimits} from '../packages/interactive-learning/renderers/viewport.ts';
import {createFrameLoop} from '../packages/interactive-learning/renderers/frame-loop.ts';
function harness(){
 let id=0;const queue=new Map(),cancelled=[],frames=[];
 const scheduler={request(fn){queue.set(++id,fn);return id},cancel(key){const fn=queue.get(key);if(fn)cancelled.push(fn);queue.delete(key)}};
 return {queue,cancelled,frames,loop:createFrameLoop(scheduler,f=>frames.push(f)),tick(time){const current=[...queue.values()];queue.clear();for(const fn of current)fn(time);}};
}
test('ILP viewport preserves world geometry, letterbox rejection and backing budget',()=>{
 const v=fitViewport({width:100,height:50},{width:200,height:200},3);
 assert.deepEqual(v.offset,{x:0,y:50});assert.equal(v.scale,2);
 assert.deepEqual(v.backing,{width:400,height:400});
 assert.deepEqual(worldToCss(v,{x:25,y:25}),{x:50,y:100});
 assert.deepEqual(cssToWorld(v,{x:50,y:100}),{x:25,y:25});
 assert.equal(cssToWorld(v,{x:50,y:20}),null);assert.equal(cssToWorld(v,{x:NaN,y:0}),null);
 for(const [width,height] of [[7680,4320],[1000000,1],[1,1000000],[320,844],[390.5,600.2]]){
  const p=fitViewport({width:100,height:50},{width,height},4);
  assert.ok(p.backing.width*p.backing.height<=canvasLimits.maxPixels);
  assert.ok(p.backing.width<=canvasLimits.maxSide&&p.backing.height<=canvasLimits.maxSide);
  const back=cssToWorld(p,worldToCss(p,{x:25,y:20}));assert.ok(back&&Math.abs(back.x-25)<1e-8&&Math.abs(back.y-20)<1e-8);
 }
 for(const size of [{width:0,height:1},{width:NaN,height:1},{width:1,height:Infinity}])assert.throws(()=>fitViewport(size,{width:200,height:200},1),RangeError);
 assert.throws(()=>fitViewport({width:100,height:50},{width:200,height:200},0),RangeError);
});
test('ILP frame loop coalesces invalidation and stops on pause/reset/dispose',()=>{
 const h=harness(),l=h.loop;l.invalidate();l.invalidate();assert.equal(h.queue.size,1);
 h.tick(100);assert.deepEqual(h.frames,[{elapsedMs:0,deltaMs:0}]);assert.equal(h.queue.size,0);
 l.start();l.start();h.tick(200);h.tick(216);h.tick(400);assert.deepEqual(h.frames.at(-1),{elapsedMs:66,deltaMs:50});
 l.pause();h.tick(500);assert.equal(h.frames.at(-1).elapsedMs,66);assert.equal(h.queue.size,0);
 l.reset();h.tick(520);assert.deepEqual(h.frames.at(-1),{elapsedMs:0,deltaMs:0});
 l.start();l.dispose();for(const old of h.cancelled)old(600);assert.equal(h.queue.size,0);
 const count=h.frames.length;l.invalidate();l.start();l.reset();h.tick(700);assert.equal(h.frames.length,count);
});
test('ILP hidden and reduced-motion states cannot run background animation or catch up',()=>{
 const h=harness(),l=h.loop;l.start();h.tick(10);h.tick(26);l.setVisible(false);
 assert.equal(h.queue.size,0);l.invalidate();h.tick(9000);assert.equal(h.frames.at(-1).elapsedMs,16);
 l.setVisible(true);h.tick(9100);assert.equal(h.frames.at(-1).deltaMs,0);
 l.setReducedMotion(true);h.tick(9200);assert.equal(h.frames.at(-1).elapsedMs,16);assert.equal(h.queue.size,0);
 l.invalidate();h.tick(9300);assert.equal(h.queue.size,0);
 l.setReducedMotion(false);h.tick(9400);assert.equal(h.frames.at(-1).deltaMs,0);h.tick(9416);assert.equal(h.frames.at(-1).elapsedMs,32);
 l.dispose();
});
test('ILP failed draw cancels recurring frames',()=>{
 const callbacks=new Map();let id=0;
 const l=createFrameLoop({request(fn){callbacks.set(++id,fn);return id},cancel(n){callbacks.delete(n)}},()=>{throw new Error('draw failed')});
 l.start();const [key,fn]=[...callbacks][0];callbacks.delete(key);assert.throws(()=>fn(10),/draw failed/);assert.equal(callbacks.size,0);l.dispose();
});
