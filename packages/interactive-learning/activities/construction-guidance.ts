import {dimensions,type Board,type Cell,type Block} from '../workspace/board.ts';
import {bridgeCells,checkConstruction} from './construction.ts';
export type Goal=Readonly<{label:string;value:string;met:boolean}>;
export type Guidance=Readonly<{goals:readonly Goal[];hint:string;highlight:readonly Cell[]}>;
const covers=(b:Block,p:Cell)=>{const d=dimensions(b);return p.x>=b.x&&p.x<b.x+d.width&&p.y>=b.y&&p.y<b.y+d.height;};
const occupied=(board:Board,p:Cell)=>board.blocks.some(b=>covers(b,p));
export function constructionGuidance(id:string,board:Board,level:number):Guidance{
 const blocks=board.blocks,beams=blocks.filter(b=>b.shape==='beam'),squares=blocks.filter(b=>b.shape==='square');
 const success=checkConstruction(id,board).kind==='success';
 const step=Math.max(1,Math.min(3,Math.floor(level)||1));
 if(id==='bridge-path'){
  const covered=bridgeCells.filter(p=>occupied(board,p)).length;
  const onPath=(b:Block)=>b.shape==='beam'&&dimensions(b).width===2&&b.y===3&&b.x>=2&&b.x<=6&&(b.x-2)%2===0;
  const wrong=blocks.filter(b=>!onPath(b));
  const goals=[{label:'Horizontal beams',value:beams.filter(b=>dimensions(b).width===2).length+' / 3',met:beams.length===3&&beams.every(b=>dimensions(b).width===2)},{label:'Marked spaces covered',value:covered+' / 6',met:covered===6},{label:'Only the three beams on the path',value:wrong.length?wrong.length+' to fix':'No extra pieces',met:blocks.length===3&&wrong.length===0}];
  if(success)return {goals,hint:'Your path is complete. Watch the rover cross, or use Drive to test it again!',highlight:[]};
  if(wrong.length){
   const b=wrong[0],d=dimensions(b);
   const hint=b.shape!=='beam'?'This mission needs beams, not square blocks. Select and remove the extra square.':d.width!==2?'A beam needs to lie across the river. Select it and turn it.':'Move the highlighted beam onto the marked path, or remove it if it is extra.';
   return {goals,hint,highlight:step>=2?Array.from({length:d.width*d.height},(_,i)=>({x:b.x+i%d.width,y:b.y+Math.floor(i/d.width)})):[]};
  }
  const next=[2,4,6].find(x=>!occupied(board,{x,y:3})&&!occupied(board,{x:x+1,y:3}));
  return {goals,hint:step===1?'A beam covers two spaces. How many beams cover six spaces?':step===2?'Look for two empty spaces next to each other on the marked path.':'Pick a beam and place it across the two highlighted spaces.',highlight:step>=2&&next!==undefined?[{x:next,y:3},{x:next+1,y:3}]:[]};
 }
 if(id==='three-square-row'){
  const goals=[{label:'Small squares',value:squares.length+' / 3',met:squares.length===3&&blocks.length===3},{label:'One row with no gaps',value:success?'Ready':'Keep arranging',met:success}];
  const ordered=[...squares].sort((a,b)=>a.x-b.x);
  const hint=success?'Your row is ready. Check your build!':blocks.some(b=>b.shape!=='square')||squares.length>3?'Use only three small squares. Remove any extra pieces.':squares.length<3?(step===1?'Choose square blocks, not beams or plates.':'Place the next square beside another square, in the same row.'):'Keep the squares in the same row with no gaps.';
  // A relative example only: never force a particular board coordinate.
  const anchor=ordered[0];
  const target=anchor&&anchor.x+2<board.columns?Array.from({length:3},(_,i)=>({x:anchor.x+i,y:anchor.y})):[];
  return {goals,hint,highlight:step>=3&&!success?target:[]};
 }
 if(id==='build-a-big-square'){
  const goals=[{label:'Beam',value:beams.length+' / 1',met:beams.length===1},{label:'Small squares',value:squares.length+' / 2',met:squares.length===2},{label:'Filled 2 × 2 square',value:success?'Ready':'Keep arranging',met:success}];
  const hint=success?'You have made a bigger square. Check your build!':blocks.some(b=>b.shape==='plate')||beams.length>1||squares.length>2?'Use one beam and two small squares. Remove the extra pieces.':step===1?'A beam covers two spaces. Two small squares cover two more.':step===2?'Make two rows with two spaces in each row.':'Try the example beside the mission. You can also turn the whole design.';
  return {goals,hint,highlight:[]};
 }
 return {goals:[],hint:step===1?'Try making a little house from squares and beams.':step===2?'Can you make a staircase that gets one space taller each time?':'Try building the same outline with different pieces. What stays the same?',highlight:[]};
}
