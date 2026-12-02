import test from 'node:test';
import assert from 'node:assert/strict';
import {defineActivities,publicActivities} from '../packages/interactive-learning/activities/registry.ts';
import {constructionActivities,checkConstruction} from '../packages/interactive-learning/activities/construction.ts';
import {constructionGuidance} from '../packages/interactive-learning/activities/construction-guidance.ts';
import {createBoard} from '../packages/interactive-learning/workspace/board.ts';
import {replay} from '../packages/interactive-learning/workspace/history.ts';
const add=(x,y,shape='square',rotation=0)=>({type:'add',shape,rotation,colour:'blue',at:{x,y}});
const board=(commands)=>replay(createBoard(),commands).present;
test('ILP activities are unique, age bounded and unpublished by default',()=>{
 assert.equal(constructionActivities.length,4);assert.deepEqual(publicActivities(constructionActivities),[]);
 const a=constructionActivities[0];assert.throws(()=>defineActivities([a,a]),/identity/);
 assert.throws(()=>defineActivities([{...a,ageMin:2}]),/age/);
 assert.throws(()=>defineActivities([{...a,publication:'public'}]),/approval/);
 assert.throws(()=>defineActivities([{...a,review:'approved',publication:'public'}]),/approval/);
 assert.equal(publicActivities(defineActivities([{...a,review:'approved',publication:'public',reviewEvidence:'review reference'}])).length,1);
});
test('row challenge accepts translated rows, rejects gaps, wrong shapes and extra blocks',()=>{
 for(const [x,y] of [[0,0],[4,4],[7,6]])assert.equal(checkConstruction('three-square-row',board([add(x,y),add(x+1,y),add(x+2,y)])).kind,'success');
 for(const c of [[add(0,0),add(2,0),add(3,0)],[add(0,0),add(0,1),add(0,2)],[add(0,0,'beam'),add(2,0),add(3,0)],[add(0,0),add(1,0),add(2,0),add(3,0)]])assert.equal(checkConstruction('three-square-row',board(c)).kind,'retry');
});
test('square composition accepts horizontal and vertical beams and rejects wrong outlines',()=>{
 assert.equal(checkConstruction('build-a-big-square',board([add(1,1,'beam'),add(1,2),add(2,2)])).kind,'success');
 assert.equal(checkConstruction('build-a-big-square',board([add(5,3,'beam',90),add(6,3),add(6,4)])).kind,'success');
 assert.equal(checkConstruction('build-a-big-square',board([add(0,0,'beam'),add(2,0),add(3,0)])).kind,'retry');
 assert.equal(checkConstruction('build-a-big-square',board([add(0,0,'plate')])).kind,'retry');
 assert.equal(checkConstruction('block-builder-free',createBoard()).kind,'explore');
 assert.throws(()=>checkConstruction('unknown',createBoard()),/Unknown/);
});

test('bridge mission requires exactly three beams covering the marked river path',()=>{
 assert.equal(checkConstruction('bridge-path',board([add(2,3,'beam'),add(4,3,'beam'),add(6,3,'beam')])).kind,'success');
 assert.equal(checkConstruction('bridge-path',board([add(1,3,'beam'),add(3,3,'beam'),add(5,3,'beam')])).kind,'retry');
 assert.equal(checkConstruction('bridge-path',board([add(2,3,'beam',90),add(4,3,'beam'),add(6,3,'beam')])).kind,'retry');
});

test('bridge hints distinguish full coverage from valid composition and highlight next empty pair',()=>{
 const empty=constructionGuidance('bridge-path',createBoard(),2);assert.deepEqual(empty.highlight,[{x:2,y:3},{x:3,y:3}]);
 const partial=constructionGuidance('bridge-path',board([add(2,3,'beam')]),3);assert.deepEqual(partial.highlight,[{x:4,y:3},{x:5,y:3}]);
 const wrong=constructionGuidance('bridge-path',board([add(2,3,'plate'),add(4,3,'beam'),add(6,3,'beam')]),2);
 assert.equal(wrong.goals[1].met,true);assert.equal(wrong.goals[2].met,false);assert.match(wrong.hint,/remove the extra square/);
 const valid=constructionGuidance('bridge-path',board([add(2,3,'beam'),add(4,3,'beam'),add(6,3,'beam')]),3);assert.ok(valid.goals.every(g=>g.met));assert.deepEqual(valid.highlight,[]);
});
test('other missions expose accurate piece and shape goals without fixed-position requirements',()=>{
 const row=constructionGuidance('three-square-row',board([add(4,2),add(5,2),add(6,2)]),3);assert.ok(row.goals.every(g=>g.met));
 const square=constructionGuidance('build-a-big-square',board([add(5,3,'beam',90),add(6,3),add(6,4)]),3);assert.ok(square.goals.every(g=>g.met));
 assert.equal(constructionGuidance('block-builder-free',createBoard(),1).goals.length,0);
});
