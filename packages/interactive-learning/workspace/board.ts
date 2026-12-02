// ILP03/04 pilot: immutable grid construction model; no DOM, storage or physical claims.
export const shapes=Object.freeze({square:Object.freeze({width:1,height:1}),beam:Object.freeze({width:2,height:1}),plate:Object.freeze({width:2,height:2})});
export const colours=['blue','green','amber','purple','red'] as const;
export type Shape=keyof typeof shapes;
export type Colour=typeof colours[number];
export type Rotation=0|90|180|270;
export type Cell=Readonly<{x:number;y:number}>;
export type Block=Readonly<{id:string;shape:Shape;colour:Colour;x:number;y:number;rotation:Rotation}>;
export type Joint=Readonly<{a:string;b:string}>;
export type Board=Readonly<{version:1;columns:number;rows:number;nextId:number;blocks:readonly Block[];joints:readonly Joint[]}>;
export type Command=
 | Readonly<{type:'add';shape:Shape;colour:Colour;at:Cell;rotation?:Rotation}>
 | Readonly<{type:'move';id:string;at:Cell}>
 | Readonly<{type:'rotate';id:string}>
 | Readonly<{type:'remove';id:string}>
 | Readonly<{type:'connect'|'disconnect';a:string;b:string}>
 | Readonly<{type:'clear'}>;
export type Outcome=Readonly<{ok:true;board:Board;detached:number}>|Readonly<{ok:false;reason:'invalid'|'missing'|'occupied'|'outside'|'limit'|'not-adjacent';board:Board}>;
export const boardLimits=Object.freeze({side:16,blocks:64,joints:128,serializedChars:32768,nextId:1000000});
const integer=(n:unknown,min:number,max:number):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=min&&n<=max;
const validShape=(s:unknown):s is Shape=>typeof s==='string'&&Object.prototype.hasOwnProperty.call(shapes,s);
const validColour=(c:unknown):c is Colour=>colours.includes(c as Colour);
const validRotation=(r:unknown):r is Rotation=>r===0||r===90||r===180||r===270;
const validCell=(p:unknown):p is Cell=>!!p&&typeof p==='object'&&Number.isSafeInteger((p as Cell).x)&&Number.isSafeInteger((p as Cell).y);
export function dimensions(b:Pick<Block,'shape'|'rotation'>){const s=shapes[b.shape];return b.rotation===90||b.rotation===270?{width:s.height,height:s.width}:s;}
const freezeBoard=(b:Board):Board=>Object.freeze({...b,blocks:Object.freeze(b.blocks.map(x=>Object.freeze({...x}))),joints:Object.freeze(b.joints.map(x=>Object.freeze({...x})))});
export function createBoard(columns=10,rows=7):Board{
 if(!integer(columns,1,boardLimits.side)||!integer(rows,1,boardLimits.side))throw new RangeError('Invalid grid size');
 return freezeBoard({version:1,columns,rows,nextId:1,blocks:[],joints:[]});
}
export function overlaps(a:Block,b:Block){const A=dimensions(a),B=dimensions(b);return a.x<b.x+B.width&&a.x+A.width>b.x&&a.y<b.y+B.height&&a.y+A.height>b.y;}
export function adjacent(a:Block,b:Block){
 const A=dimensions(a),B=dimensions(b);
 const vertical=(a.x+A.width===b.x||b.x+B.width===a.x)&&Math.max(a.y,b.y)<Math.min(a.y+A.height,b.y+B.height);
 const horizontal=(a.y+A.height===b.y||b.y+B.height===a.y)&&Math.max(a.x,b.x)<Math.min(a.x+A.width,b.x+B.width);
 return vertical||horizontal;
}
export function blockAt(board:Board,p:Cell):Block|undefined{
 if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return undefined;
 return board.blocks.find(b=>{const d=dimensions(b);return p.x>=b.x&&p.x<b.x+d.width&&p.y>=b.y&&p.y<b.y+d.height;});
}
export function placementIssue(board:Board,b:Block):'invalid'|'outside'|'occupied'|null{
 if(!validShape(b.shape)||!validColour(b.colour)||!validRotation(b.rotation)||!validCell(b))return 'invalid';
 const d=dimensions(b);
 if(b.x<0||b.y<0||b.x+d.width>board.columns||b.y+d.height>board.rows)return 'outside';
 if(board.blocks.some(o=>o.id!==b.id&&overlaps(o,b)))return 'occupied';
 return null;
}
const jointKey=(a:string,b:string):Joint=>a<b?{a,b}:{a:b,b:a};
const sameJoint=(a:Joint,b:Joint)=>a.a===b.a&&a.b===b.b;
export function applyCommand(board:Board,command:Command):Outcome{
 const fail=(reason:Extract<Outcome,{ok:false}>['reason']):Outcome=>({ok:false,reason,board});
 const done=(next:Board,detached=0):Outcome=>({ok:true,board:next===board?board:freezeBoard(next),detached});
 if(!command||typeof command!=='object')return fail('invalid');
 switch(command.type){
  case 'add':{
   if(board.blocks.length>=boardLimits.blocks||board.nextId>=boardLimits.nextId)return fail('limit');
   if(!validCell(command.at)||!validShape(command.shape)||!validColour(command.colour)||!validRotation(command.rotation??0))return fail('invalid');
   const b:Block={id:'b'+board.nextId,shape:command.shape,colour:command.colour,x:command.at.x,y:command.at.y,rotation:command.rotation??0};
   const problem=placementIssue(board,b);if(problem)return fail(problem);
   return done({...board,nextId:board.nextId+1,blocks:[...board.blocks,b]});
  }
  case 'move':case 'rotate':case 'remove':{
   const old=board.blocks.find(b=>b.id===command.id);if(!old)return fail('missing');
   if(command.type==='remove')return done({...board,blocks:board.blocks.filter(b=>b.id!==old.id),joints:board.joints.filter(j=>j.a!==old.id&&j.b!==old.id)},board.joints.filter(j=>j.a===old.id||j.b===old.id).length);
   if(command.type==='move'&&!validCell(command.at))return fail('invalid');
   const next:Block=command.type==='move'?{...old,x:command.at.x,y:command.at.y}:{...old,rotation:((old.rotation+90)%360) as Rotation};
   if(next.x===old.x&&next.y===old.y&&next.rotation===old.rotation)return done(board);
   const problem=placementIssue(board,next);if(problem)return fail(problem);
   const blocks=board.blocks.map(b=>b.id===next.id?next:b);
   // Joints are symbolic edge connections, not rigid bodies; moving apart detaches them.
   const joints=board.joints.filter(j=>adjacent(blocks.find(b=>b.id===j.a)!,blocks.find(b=>b.id===j.b)!));
   return done({...board,blocks,joints},board.joints.length-joints.length);
  }
  case 'connect':case 'disconnect':{
   if(typeof command.a!=='string'||typeof command.b!=='string'||command.a===command.b)return fail('invalid');
   const a=board.blocks.find(b=>b.id===command.a),b=board.blocks.find(b=>b.id===command.b);
   if(!a||!b)return fail('missing');
   const j=jointKey(a.id,b.id),exists=board.joints.some(x=>sameJoint(x,j));
   if(command.type==='disconnect')return exists?done({...board,joints:board.joints.filter(x=>!sameJoint(x,j))}):done(board);
   if(exists)return done(board);
   if(!adjacent(a,b))return fail('not-adjacent');
   if(board.joints.length>=boardLimits.joints)return fail('limit');
   return done({...board,joints:[...board.joints,j]});
  }
  case 'clear':return board.blocks.length?done({...board,blocks:[],joints:[]},board.joints.length):done(board);
  default:return fail('invalid');
 }
}
// Serializes only the bounded board, not history, identity or host state.
export function serializeBoard(board:Board):string{return JSON.stringify(board);}
export function parseBoard(text:string):Board{
 if(typeof text!=='string'||text.length>boardLimits.serializedChars)throw new RangeError('Invalid workspace size');
 const raw:unknown=JSON.parse(text);
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('Invalid workspace');
 const r=raw as Board;
 if(r.version!==1||!integer(r.nextId,1,boardLimits.nextId)||!Array.isArray(r.blocks)||!Array.isArray(r.joints)||r.blocks.length>boardLimits.blocks||r.joints.length>boardLimits.joints)throw new TypeError('Unsupported or invalid workspace');
 const empty=createBoard(r.columns,r.rows);
 const blocks:Block[]=[],joints:Joint[]=[];
 for(const b of r.blocks){
  if(!b||typeof b!=='object'||typeof b.id!=='string'||!/^b[1-9][0-9]{0,5}$/.test(b.id)||Number(b.id.slice(1))>=r.nextId||blocks.some(o=>o.id===b.id))throw new TypeError('Invalid block identity');
  const next:Block={id:b.id,shape:b.shape,colour:b.colour,x:b.x,y:b.y,rotation:b.rotation};
  if(placementIssue({...empty,blocks},next))throw new TypeError('Invalid block placement');
  blocks.push(next);
 }
 for(const j of r.joints){
  if(!j||typeof j!=='object'||typeof j.a!=='string'||typeof j.b!=='string'||j.a>=j.b||joints.some(o=>sameJoint(o,j)))throw new TypeError('Invalid joint');
  const a=blocks.find(b=>b.id===j.a),b=blocks.find(b=>b.id===j.b);
  if(!a||!b||!adjacent(a,b))throw new TypeError('Invalid joint endpoints');
  joints.push({a:j.a,b:j.b});
 }
 return freezeBoard({...empty,nextId:r.nextId,blocks,joints});
}
