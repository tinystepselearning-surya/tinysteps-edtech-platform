import test from 'node:test';
import assert from 'node:assert/strict';
import {createBoard} from '../packages/interactive-learning/workspace/board.ts';
import {replay} from '../packages/interactive-learning/workspace/history.ts';
import {shapeCoach} from '../packages/interactive-learning/activities/shape-coach.ts';
import {checkConstruction} from '../packages/interactive-learning/activities/construction.ts';
const add=(x,y,shape='square',rotation=0)=>({type:'add',shape,rotation,colour:'green',at:{x,y}});
const board=(...commands)=>replay(createBoard(),commands).present;
test('coach recognises a correct row inside a larger board without awarding exact mission credit',()=>{
 const b=board(add(2,2),add(3,2),add(4,2),add(6,4,'beam'));
 const c=shapeCoach('three-square-row',b);assert.equal(c.completeShape,true);assert.equal(c.exact,false);assert.deepEqual(c.extra,['b4']);assert.deepEqual(c.matched,['b1','b2','b3']);
 assert.equal(checkConstruction('three-square-row',b).kind,'retry');
});
test('coach recognises rotated square composition and identifies unrelated pieces',()=>{
 const b=board(add(0,0,'plate'),add(5,3,'beam',90),add(6,3),add(6,4));
 const c=shapeCoach('build-a-big-square',b);assert.equal(c.completeShape,true);assert.deepEqual(c.extra,['b1']);assert.equal(c.exact,false);
 const exact=board(add(5,3,'beam',90),add(6,3),add(6,4));assert.equal(shapeCoach('build-a-big-square',exact).exact,true);
});
test('partial shapes suggest missing cells and distinguish beams from squares',()=>{
 const b=board(add(7,6),add(8,6));const c=shapeCoach('three-square-row',b);
 assert.equal(c.matched.length,2);assert.equal(c.missing.length,1);assert.equal(c.missing[0].shape,'square');
 assert.equal(shapeCoach('three-square-row',board(add(0,0,'beam'))).matched.length,0);
 const s=shapeCoach('build-a-big-square',board(add(4,3,'beam')));assert.equal(s.matched.length,1);assert.equal(s.missing.length,2);assert.ok(s.missing.every(x=>x.shape==='square'));
 assert.equal(shapeCoach('build-a-big-square',createBoard()).exact,false);
});
