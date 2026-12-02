// Recognise the intended composition separately from the whole-board assessment.
import {dimensions,type Board,type Block,type Cell,type Shape} from '../workspace/board.ts';
export type ShapeMission='three-square-row'|'build-a-big-square';
export type Slot=Readonly<{x:number;y:number;shape:Shape;width:number;height:number}>;
export type ShapeCoach=Readonly<{matched:readonly string[];extra:readonly string[];missing:readonly Slot[];target:readonly Cell[];completeShape:boolean;exact:boolean;message:string}>;
export function isShapeMission(id:string):id is ShapeMission{return id==='three-square-row'||id==='build-a-big-square';}
const slot=(x:number,y:number,shape:Shape,width=1,height=1):Slot=>({x,y,shape,width,height});
function patterns(id:ShapeMission,board:Board):Slot[][]{
 const result:Slot[][]=[];
 for(let y=0;y<board.rows;y++)for(let x=0;x<board.columns;x++){
  if(id==='three-square-row'){
   if(x+2<board.columns)result.push([slot(x,y,'square'),slot(x+1,y,'square'),slot(x+2,y,'square')]);
  }else if(x+1<board.columns&&y+1<board.rows){
   result.push([slot(x,y,'beam',2,1),slot(x,y+1,'square'),slot(x+1,y+1,'square')],
    [slot(x,y+1,'beam',2,1),slot(x,y,'square'),slot(x+1,y,'square')],
    [slot(x,y,'beam',1,2),slot(x+1,y,'square'),slot(x+1,y+1,'square')],
    [slot(x+1,y,'beam',1,2),slot(x,y,'square'),slot(x,y+1,'square')]);
  }
 }
 return result;
}
const matches=(b:Block,s:Slot)=>{const d=dimensions(b);return b.x===s.x&&b.y===s.y&&b.shape===s.shape&&d.width===s.width&&d.height===s.height;};
export function shapeCoach(id:ShapeMission,board:Board):ShapeCoach{
 let best:Slot[]=[],matched:string[]=[],score=-1;
 // Prefer more matching pieces, then the least obstruction. Ties are stable.
 for(const candidate of patterns(id,board)){
  const ids=candidate.flatMap(s=>{const b=board.blocks.find(b=>matches(b,s));return b?[b.id]:[];});
  const conflicts=board.blocks.filter(b=>!ids.includes(b.id)&&candidate.some(s=>{const d=dimensions(b);return b.x<s.x+s.width&&b.x+d.width>s.x&&b.y<s.y+s.height&&b.y+d.height>s.y;})).length;
  const rank=ids.length*1000-conflicts;
  if(rank>score||score===-1&&best.length===0){score=rank;best=candidate;matched=ids;}
 }
 const extra=board.blocks.filter(b=>!matched.includes(b.id)).map(b=>b.id);
 const missing=best.filter(s=>!board.blocks.some(b=>matches(b,s)));
 const completeShape=best.length===3&&missing.length===0,exact=completeShape&&extra.length===0;
 const target=best.flatMap(s=>Array.from({length:s.width*s.height},(_,i)=>({x:s.x+i%s.width,y:s.y+Math.floor(i/s.width)})));
 let message:string;
 if(exact)message=id==='three-square-row'?'Three squares in a row! You did it.':'You made a bigger square! Two rows, two spaces in each.';
 else if(completeShape)message='You found the correct shape! Keep the three highlighted pieces and remove the '+extra.length+' extra '+(extra.length===1?'piece.':'pieces.');
 else if(!board.blocks.length)message=id==='three-square-row'?'Start with a small square. Put two more beside it.':'Start with a beam. Add two small squares to make a bigger square.';
 else if(extra.length)message=matched.length?'Keep the matching pieces. Move or remove the outlined '+(extra.length===1?'extra piece.':'extra pieces.'):'Try moving or removing the outlined pieces to make the shape in the mission.';
 else message=missing[0]?.shape==='beam'?'Add a beam to fill the outlined spaces. Turn it if needed.':'Add a small square in an outlined space.';
 return {matched,extra,missing,target,completeShape,exact,message};
}
