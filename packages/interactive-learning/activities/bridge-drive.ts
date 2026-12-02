// Deterministic 2D bridge test: river tiles are deck surfaces, bank tiles are obstacles.
// This is a route/coverage model, not a rigid-body, friction, or structural simulation.
import {blockAt,type Board,type Cell} from '../workspace/board.ts';
export const roverStartX=.5;
export const roverFinishX=9.5;
export const roverRow=3;
export type DrivePlan=Readonly<{kind:'gap'|'obstacle'|'complete';stopX:number;cell:Cell|null}>;
export function planRoverDrive(board:Board):DrivePlan{
 if(board.columns!==10||board.rows!==7)throw new RangeError('Bridge drive requires the 10 × 7 mission board');
 for(let x=0;x<10;x++){
  const cell={x,y:roverRow},covered=!!blockAt(board,{x:x+.5,y:roverRow+.5});
  const water=x>=2&&x<=7;
  if(water&&!covered||!water&&covered)return Object.freeze({kind:water?'gap':'obstacle',stopX:Math.max(roverStartX,x-.43),cell:Object.freeze(cell)});
 }
 return Object.freeze({kind:'complete',stopX:roverFinishX,cell:null});
}
export function drivePosition(start:number,plan:DrivePlan,elapsedMs:number):number{
 if(!Number.isFinite(start)||!Number.isFinite(elapsedMs)||elapsedMs<0)throw new RangeError('Invalid drive position or elapsed time');
 const from=Math.max(roverStartX,Math.min(plan.stopX,start));
 return Math.min(plan.stopX,from+elapsedMs*.0032);
}
export function resumablePosition(previous:number,plan:DrivePlan):number{
 // If an edit removed support behind the rover or blocked its starting route, start again.
 return Number.isFinite(previous)&&previous>=roverStartX&&previous<=plan.stopX?previous:roverStartX;
}
export function driveFeedback(plan:DrivePlan):string{
 return plan.kind==='complete'?'The rover reached the other side!':
 plan.kind==='gap'?'The rover stopped at a gap. Add a piece across the missing space, then continue.':
 plan.cell?.x===0?'A block is covering the starting space. Move it away before driving.':'The rover bumped into a block on the riverbank. Move that block out of its way, then continue.';
}

export const roverHintDelayMs=2500;
export function roverHelp(plan:DrivePlan):string|null{
 if(plan.kind==='gap')return 'Can you place a piece in the highlighted gap? I can drive farther when it is covered.';
 if(plan.kind==='obstacle')return 'A block is in my way! Move it off the road or remove it.';
 return null;
}

export type RoverSuggestion=Readonly<{kind:'piece';shape:'beam'|'square'}>|Readonly<{kind:'obstacle';id:string}>|null;
export function roverSuggestion(board:Board,plan:DrivePlan):RoverSuggestion{
 const p=plan.cell;
 if(!p||plan.kind==='complete')return null;
 if(plan.kind==='obstacle'){
  const b=blockAt(board,{x:p.x+.5,y:p.y+.5});
  return b?{kind:'obstacle',id:b.id}:null;
 }
 if(blockAt(board,{x:p.x+.5,y:p.y+.5}))return null;
 // Use a beam only when two adjacent deck cells are free; never suggest extending onto a bank.
 return {kind:'piece',shape:p.x<7&&!blockAt(board,{x:p.x+1.5,y:p.y+.5})?'beam':'square'};
}
