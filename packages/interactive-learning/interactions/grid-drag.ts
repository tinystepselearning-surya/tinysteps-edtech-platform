import {blockAt,placementIssue,type Board,type Block,type Cell,type Command} from '../workspace/board.ts';
export type Drag=Readonly<{board:Board;block:Block;offset:Cell}>;
export type DragPreview=Readonly<{block:Block;valid:boolean;reason:string|null}>;
export function beginDrag(board:Board,point:Cell):Drag|null{
 const b=blockAt(board,point);
 return b?Object.freeze({board,block:b,offset:Object.freeze({x:point.x-b.x,y:point.y-b.y})}):null;
}
export function previewDrag(board:Board,drag:Drag,point:Cell|null):DragPreview|null{
 if(board!==drag.board||!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return null;
 const block:Block={...drag.block,x:Math.round(point.x-drag.offset.x),y:Math.round(point.y-drag.offset.y)};
 const reason=placementIssue(board,block);
 return {block,valid:reason===null,reason};
}
export function dropCommand(board:Board,drag:Drag,point:Cell|null):Command|null{
 const p=previewDrag(board,drag,point);
 return p?.valid?{type:'move',id:p.block.id,at:{x:p.block.x,y:p.block.y}}:null;
}
