import {applyCommand,createBoard,parseBoard,serializeBoard,type Board,type Command,type Outcome} from './board.ts';
export const historyLimit=64;
export type History=Readonly<{past:readonly Board[];present:Board;future:readonly Board[]}>;
function history(past:readonly Board[],present:Board,future:readonly Board[]):History{return Object.freeze({past:Object.freeze([...past]),present,future:Object.freeze([...future])});}
export function createHistory(initial:Board=createBoard()):History{return history([],parseBoard(serializeBoard(initial)),[]);}
export function dispatch(h:History,command:Command):Readonly<{history:History;outcome:Outcome}>{
 const outcome=applyCommand(h.present,command);
 if(!outcome.ok||outcome.board===h.present)return {history:h,outcome};
 return {history:history([...h.past,h.present].slice(-historyLimit),outcome.board,[]),outcome};
}
export function undo(h:History):History{
 if(!h.past.length)return h;
 return history(h.past.slice(0,-1),h.past[h.past.length-1],[h.present,...h.future].slice(0,historyLimit));
}
export function redo(h:History):History{
 if(!h.future.length)return h;
 return history([...h.past,h.present].slice(-historyLimit),h.future[0],h.future.slice(1));
}
// Import never trusts previous history; reset starts a new empty workspace with same dimensions.
export function importHistory(serialized:string):History{return history([],parseBoard(serialized),[]);}
export function resetHistory(h:History):History{return createHistory(createBoard(h.present.columns,h.present.rows));}
export function replay(initial:Board,commands:readonly Command[]):History{
 if(commands.length>1024)throw new RangeError('Replay limit exceeded');
 let h=createHistory(initial);
 for(const command of commands){const next=dispatch(h,command);if(!next.outcome.ok)throw new Error('Replay rejected: '+next.outcome.reason);h=next.history;}
 return h;
}
