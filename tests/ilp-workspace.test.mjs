import test from 'node:test';
import assert from 'node:assert/strict';
import {createBoard,applyCommand,serializeBoard,parseBoard,dimensions,boardLimits} from '../packages/interactive-learning/workspace/board.ts';
import {createHistory,dispatch,undo,redo,resetHistory,importHistory,replay,historyLimit} from '../packages/interactive-learning/workspace/history.ts';
import {beginDrag,previewDrag,dropCommand} from '../packages/interactive-learning/interactions/grid-drag.ts';
const add=(x,y,shape='square',colour='blue')=>({type:'add',shape,colour,at:{x,y}});
const step=(b,c)=>{const r=applyCommand(b,c);assert.equal(r.ok,true,JSON.stringify(r));return r.board;};
test('ILP grid validates bounds, occupancy and rotation without mutating state',()=>{
 const empty=createBoard(5,5),b=step(empty,add(1,1,'beam'));
 assert.equal(empty.blocks.length,0);assert.ok(Object.isFrozen(b.blocks[0]));
 const rotated=step(b,{type:'rotate',id:'b1'});assert.deepEqual(dimensions(rotated.blocks[0]),{width:1,height:2});
 for(const c of [add(1,1),add(-1,0),add(4,4,'plate'),add(NaN,0),add(2,2,'bad'),{type:'move',id:'missing',at:{x:0,y:0}}]){
  const r=applyCommand(rotated,c);assert.equal(r.ok,false);assert.equal(r.board,rotated);
 }
 const blocked=step(rotated,add(2,1));assert.equal(applyCommand(blocked,{type:'rotate',id:'b1'}).reason,'occupied');
 assert.equal(applyCommand(blocked,{type:'move',id:'b1',at:{x:1,y:1}}).board,blocked);
});
test('ILP edge connections reject corners and detach on separation; undo restores joints',()=>{
 let h=createHistory(createBoard(5,5));
 for(const c of [add(0,0),add(1,0),add(2,1),{type:'connect',a:'b2',b:'b1'}])h=dispatch(h,c).history;
 assert.deepEqual(h.present.joints,[{a:'b1',b:'b2'}]);
 assert.equal(dispatch(h,{type:'connect',a:'b2',b:'b3'}).outcome.reason,'not-adjacent');
 const moved=dispatch(h,{type:'move',id:'b2',at:{x:3,y:0}});
 assert.equal(moved.outcome.detached,1);assert.equal(moved.history.present.joints.length,0);
 assert.deepEqual(undo(moved.history).present,h.present);
 const disconnected=dispatch(h,{type:'disconnect',a:'b1',b:'b2'}).history;assert.equal(disconnected.present.joints.length,0);
 assert.equal(step(h.present,{type:'remove',id:'b1'}).joints.length,0);
});
test('ILP bounded history supports undo redo branch reset and deterministic replay',()=>{
 const initial=createBoard(),commands=[add(0,0,'beam'),add(2,0),{type:'connect',a:'b1',b:'b2'},{type:'rotate',id:'b1'}];
 const h=replay(initial,commands);assert.deepEqual(h,replay(initial,commands));
 const prev=undo(h);assert.deepEqual(redo(prev).present,h.present);
 const branched=dispatch(prev,{type:'move',id:'b2',at:{x:3,y:0}}).history;assert.equal(branched.future.length,0);
 assert.equal(dispatch(h,add(0,0)).history,h);assert.equal(dispatch(h,{type:'move',id:'b1',at:{x:0,y:0}}).history,h);
 let many=createHistory();many=dispatch(many,add(0,0)).history;
 for(let i=0;i<100;i++)many=dispatch(many,{type:'rotate',id:'b1'}).history;
 assert.equal(many.past.length,historyLimit);assert.equal(resetHistory(many).present.blocks.length,0);
 assert.equal(resetHistory(many).past.length,0);assert.throws(()=>replay(initial,[add(0,0),add(0,0)]),/Replay rejected/);
});
test('ILP versioned import validates bounds identities joints and resource limits',()=>{
 const b=replay(createBoard(),[add(0,0),add(1,0),{type:'connect',a:'b1',b:'b2'}]).present;
 assert.deepEqual(parseBoard(serializeBoard(b)),b);assert.deepEqual(importHistory(serializeBoard(b)).present,b);
 for(const r of [{...b,version:2},{...b,nextId:1},{...b,columns:0},{...b,blocks:[...b.blocks,b.blocks[0]]},{...b,blocks:[b.blocks[0],{...b.blocks[1],x:0}]},{...b,joints:[{a:'b1',b:'b999'}]},{...b,joints:[{a:'b2',b:'b1'}]},{...b,blocks:[{...b.blocks[0],rotation:45}]}])assert.throws(()=>parseBoard(JSON.stringify(r)));
 assert.throws(()=>parseBoard(' '.repeat(boardLimits.serializedChars+1)),RangeError);
 let full=createBoard(16,16);for(let i=0;i<64;i++)full=step(full,add(i%16,Math.floor(i/16)));
 assert.equal(applyCommand(full,add(0,8)).reason,'limit');
});
test('ILP drag snaps from grab offset, previews without mutation and rejects stale/invalid drops',()=>{
 let b=step(createBoard(),add(1,1,'beam'));b=step(b,add(4,1));
 const drag=beginDrag(b,{x:1.6,y:1.4});assert.ok(drag);
 assert.equal(previewDrag(b,drag,{x:3.6,y:1.4}).valid,false);
 assert.equal(dropCommand(b,drag,{x:3.6,y:1.4}),null);
 const command=dropCommand(b,drag,{x:2.7,y:3.4});assert.deepEqual(command,{type:'move',id:'b1',at:{x:2,y:3}});
 assert.equal(b.blocks[0].x,1);assert.equal(step(b,command).blocks[0].y,3);
 assert.equal(dropCommand(step(b,add(8,5)),drag,{x:2.7,y:3.4}),null);
 assert.equal(dropCommand(b,drag,null),null);assert.equal(beginDrag(b,{x:9,y:6}),null);
});
