import {defineActivities} from './registry.ts';
import {dimensions,type Board} from '../workspace/board.ts';
const common={version:1,domain:'construction',renderer:'grid',review:'pending',publication:'preview',assumptions:'Flat grid with symbolic shapes. No gravity, strength or real-world stability is simulated.'} as const;
export const constructionActivities=defineActivities([
 {...common,id:'bridge-path',title:'Bridge the river',ageMin:5,ageMax:8,objective:'Compose a six-cell horizontal path from three two-cell pieces.',instructions:'Help the little rover cross the river! Use exactly three beams to cover the six marked spaces.',hints:['A beam covers two spaces. How many beams cover six spaces?','Turn beams horizontally and fill the six marked spaces without gaps.'],explain:'How many spaces did three beams cover? Could six small squares cover the same path?'},
 {...common,id:'block-builder-free',title:'Free building',ageMin:4,ageMax:8,objective:'Explore how shapes occupy space and fit together.',instructions:'Choose a block and place it anywhere it fits. Move, turn and combine blocks to create something of your own.',hints:['Try turning a beam. What space does it need now?','Build the same outline using different blocks.'],explain:'What did you build? Which shapes did you use?'},
 {...common,id:'three-square-row',title:'Make a row',ageMin:4,ageMax:6,objective:'Recognise adjacent objects and a horizontal row of three equal squares.',instructions:'Use exactly three square blocks. Put them side by side in one horizontal row.',hints:['Choose square blocks, not beams or plates.','Keep the squares in the same row with no gaps.'],explain:'How do you know the three squares make one row?'},
 {...common,id:'build-a-big-square',title:'Build a bigger square',ageMin:6,ageMax:8,objective:'Compose a 2 × 2 square using different rectangular pieces.',instructions:'Use one beam and two small squares to make a filled 2 × 2 square. You can turn the beam.',hints:['A beam covers two cells. Two small squares cover two more.','Try placing the two small squares alongside the beam to complete the outline.'],explain:'Why is the whole shape a square? Could you turn your design and still make a square?'}
]);
// Fixed target cells for the visual bridge puzzle, independent of colour or block ID.
export const bridgeCells=Object.freeze(Array.from({length:6},(_,i)=>Object.freeze({x:i+2,y:3})));
export type Check=Readonly<{kind:'explore'|'retry'|'success';feedback:string}>;
export function checkConstruction(id:string,board:Board):Check{
 if(id==='bridge-path'){
  if(board.blocks.length!==3||board.blocks.some(b=>b.shape!=='beam'))return {kind:'retry',feedback:'Choose three beams to span the river.'};
  const occupied=new Set<string>();
  for(const b of board.blocks){const d=dimensions(b);for(let x=0;x<d.width;x++)for(let y=0;y<d.height;y++)occupied.add((b.x+x)+','+(b.y+y));}
  return occupied.size===6&&bridgeCells.every(p=>occupied.has(p.x+','+p.y))?{kind:'success',feedback:'You connected the banks! Three beams cover six spaces.'}:{kind:'retry',feedback:'Cover all six marked spaces in one line, without gaps.'};
 }
 if(id==='block-builder-free')return {kind:'explore',feedback:'Explore your design. Explain what you made and what you could change.'};
 if(id==='three-square-row'){
  if(board.blocks.length!==3||board.blocks.some(b=>b.shape!=='square'))return {kind:'retry',feedback:'Use exactly three small square blocks.'};
  const b=[...board.blocks].sort((a,b)=>a.x-b.x);
  if(b.every((v,i)=>v.y===b[0].y&&v.x===b[0].x+i))return {kind:'success',feedback:'You made a row of three touching squares with no gaps.'};
  return {kind:'retry',feedback:'Move the squares into the same row with no gaps.'};
 }
 if(id==='build-a-big-square'){
  if(board.blocks.length!==3||board.blocks.filter(b=>b.shape==='beam').length!==1||board.blocks.filter(b=>b.shape==='square').length!==2)return {kind:'retry',feedback:'Use one beam and two small squares.'};
  const minX=Math.min(...board.blocks.map(b=>b.x)),minY=Math.min(...board.blocks.map(b=>b.y));
  const cells=new Set<string>();
  for(const b of board.blocks){const d=dimensions(b);for(let x=0;x<d.width;x++)for(let y=0;y<d.height;y++)cells.add((b.x+x)+','+(b.y+y));}
  if(cells.size===4&&[0,1].every(x=>[0,1].every(y=>cells.has((minX+x)+','+(minY+y)))))return {kind:'success',feedback:'Your three pieces fill a square with two cells on each side.'};
  return {kind:'retry',feedback:'Arrange the pieces so they fill two rows and two columns, without gaps.'};
 }
 throw new Error('Unknown construction activity');
}
