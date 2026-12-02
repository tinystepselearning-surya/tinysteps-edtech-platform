import test from 'node:test';
import assert from 'node:assert/strict';
import {createBoard} from '../packages/interactive-learning/workspace/board.ts';
import {replay} from '../packages/interactive-learning/workspace/history.ts';
import {planRoverDrive,drivePosition,resumablePosition,driveFeedback,roverHelp,roverHintDelayMs,roverSuggestion,roverStartX,roverFinishX} from '../packages/interactive-learning/activities/bridge-drive.ts';
import {checkConstruction} from '../packages/interactive-learning/activities/construction.ts';
const add=(x,y,shape='beam',rotation=0)=>({type:'add',shape,rotation,colour:'amber',at:{x,y}});
const board=(...commands)=>replay(createBoard(),commands).present;
test('rover stops before first uncovered river cell, then advances as deck is added',()=>{
 const empty=planRoverDrive(createBoard());assert.equal(empty.kind,'gap');assert.deepEqual(empty.cell,{x:2,y:3});
 assert.ok(empty.stopX<2);assert.equal(drivePosition(roverStartX,empty,999999),empty.stopX);
 const first=planRoverDrive(board(add(2,3)));assert.deepEqual(first.cell,{x:4,y:3});assert.ok(first.stopX<4);
 assert.equal(resumablePosition(empty.stopX,first),empty.stopX);
 assert.ok(drivePosition(empty.stopX,first,100)>empty.stopX);
 const gap=planRoverDrive(board(add(2,3),add(6,3)));assert.deepEqual(gap.cell,{x:4,y:3});
 const complete=planRoverDrive(board(add(2,3),add(4,3),add(6,3)));assert.equal(complete.kind,'complete');
 assert.equal(drivePosition(first.stopX,complete,999999),roverFinishX);
 assert.equal(resumablePosition(first.stopX,empty),roverStartX);
 assert.throws(()=>drivePosition(roverStartX,complete,NaN),RangeError);
});
test('bank blocks are obstacles and only continuous supported paths can reach finish',()=>{
 const route=[add(2,3),add(4,3),add(6,3)];
 const start=planRoverDrive(board(...route,add(0,3,'square')));assert.equal(start.kind,'obstacle');assert.equal(start.stopX,roverStartX);
 const bank=planRoverDrive(board(...route,add(8,3,'square')));assert.equal(bank.kind,'obstacle');assert.deepEqual(bank.cell,{x:8,y:3});assert.ok(bank.stopX<8);
 assert.match(driveFeedback(bank),/bumped into a block/);
 assert.equal(planRoverDrive(board(...route,add(8,2,'square'))).kind,'complete');
});
test('route experiment and exact three-beam objective are independent',()=>{
 const squares=board(...Array.from({length:6},(_,i)=>add(i+2,3,'square')));
 assert.equal(planRoverDrive(squares).kind,'complete');assert.equal(checkConstruction('bridge-path',squares).kind,'retry');
 const solution=board(add(2,3),add(4,3),add(6,3));assert.equal(planRoverDrive(solution).kind,'complete');assert.equal(checkConstruction('bridge-path',solution).kind,'success');
 assert.throws(()=>planRoverDrive(createBoard(5,5)),RangeError);
});

test('delayed rover guidance reflects the actual obstruction rather than a generic answer',()=>{
 assert.equal(roverHintDelayMs,2500);
 assert.match(roverHelp(planRoverDrive(createBoard())),/highlighted gap/);
 assert.match(roverHelp(planRoverDrive(board(add(1,3,'square')))),/block is in my way/);
 assert.equal(roverHelp(planRoverDrive(board(add(2,3),add(4,3),add(6,3)))),null);
});

test('interactive hint selects a fitting piece or the actual obstacle without changing the board',()=>{
 const empty=createBoard();assert.deepEqual(roverSuggestion(empty,planRoverDrive(empty)),{kind:'piece',shape:'beam'});
 const single=board(add(3,3,'square'));assert.deepEqual(roverSuggestion(single,planRoverDrive(single)),{kind:'piece',shape:'square'});
 const last=board(add(2,3),add(4,3),add(6,3,'square'));assert.deepEqual(roverSuggestion(last,planRoverDrive(last)),{kind:'piece',shape:'square'});
 const obstacle=board(add(1,3,'square'));assert.deepEqual(roverSuggestion(obstacle,planRoverDrive(obstacle)),{kind:'obstacle',id:'b1'});
 const full=board(add(2,3),add(4,3),add(6,3));assert.equal(roverSuggestion(full,planRoverDrive(full)),null);
 assert.equal(empty.blocks.length,0);
});
