import {boundedNumber as bound} from '../core/model-contract.ts';
export const symbols=['','H','He','Li','Be','B','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar'] as const;
function integer(n:number,min:number,max:number,label:string){bound(n,min,max,label);if(!Number.isInteger(n))throw new RangeError(label+' must be integral');return n;}
export function atom(z:number,n:number,e:number){
 integer(z,1,18,'Protons');integer(n,0,24,'Neutrons');integer(e,0,18,'Electrons');
 return {symbol:symbols[z],massNumber:z+n,charge:z-e,shells:[Math.min(e,2),Math.min(8,Math.max(0,e-2)),Math.max(0,e-10)]};
}
export const orbitalGroups=[{label:'1s',slots:[0]},{label:'2s',slots:[1]},{label:'2p',slots:[2,3,4]},{label:'3s',slots:[5]},{label:'3p',slots:[6,7,8]}] as const;
export function nextOrbitals(slots:readonly number[],target:number):number[]{
 integer(target,1,18,'Target electrons');if(slots.length!==9||slots.some(n=>!Number.isInteger(n)||n<0||n>2))throw new RangeError('Invalid orbital occupancy');
 if(slots.reduce((a,b)=>a+b,0)>=target)return [];
 for(const g of orbitalGroups){const minimum=Math.min(...g.slots.map(i=>slots[i]));if(minimum<2)return g.slots.filter(i=>slots[i]===minimum);}
 return [];
}
export function groundOrbitals(e:number){integer(e,0,18,'Electrons');const slots=Array(9).fill(0) as number[];for(let i=0;i<e;i++)slots[nextOrbitals(slots,e)[0]]++;return slots;}
export function orbitalSummary(slots:readonly number[]){return {electrons:slots.reduce((a,b)=>a+b,0),unpaired:slots.filter(n=>n===1).length,configuration:orbitalGroups.map(g=>({label:g.label,n:g.slots.reduce<number>((s,i)=>s+slots[i],0)})).filter(g=>g.n).map(g=>g.label+'^'+g.n).join(' ')};}
const ieOrders=[[3,5,4,6,8,7,9,10],[11,13,12,14,16,15,17,18]] as const;
export function periodProperties(z:number){
 integer(z,3,18,'Element');const period=z<=10?2:3,index=z-(period===2?3:11),group=index<2?index+1:index+11;
 return {symbol:symbols[z],period,group,valence:index+1,ieRank:ieOrders[period-2].indexOf(z as never)+1};
}
export const bondExamples=[
 {formula:'NaCl',kind:'ionic',left:'Na',right:'Cl',leftValence:1,rightValence:7,steps:1},
 {formula:'MgO',kind:'ionic',left:'Mg',right:'O',leftValence:2,rightValence:6,steps:2},
 {formula:'H₂',kind:'covalent',left:'H',right:'H',leftValence:1,rightValence:1,steps:1},
 {formula:'O₂',kind:'covalent',left:'O',right:'O',leftValence:6,rightValence:6,steps:2}
] as const;
export function bondState(example:number,steps:number){
 integer(example,0,3,'Bond example');const b=bondExamples[example];integer(steps,0,b.steps,'Bond progress');const ionic=b.kind==='ionic';
 return {...b,progress:steps,leftRemaining:b.leftValence-steps,rightRemaining:b.rightValence+(ionic?steps:-steps),leftCharge:ionic?steps:0,rightCharge:ionic?-steps:0,shared:ionic?0:steps*2,complete:steps===b.steps};
}
export type Vec=readonly [number,number,number];
const rad=(d:number)=>d*Math.PI/180;
const ring=(count:number,polar:number):Vec[]=>Array.from({length:count},(_,i)=>[Math.sin(rad(polar))*Math.cos(i*2*Math.PI/count),Math.sin(rad(polar))*Math.sin(i*2*Math.PI/count),Math.cos(rad(polar))]);
const tetra=Math.acos(-1/3)*180/Math.PI;
export const molecules=[
 {formula:'CO₂',centre:'C',outer:'O',shape:'Linear',domains:2,lone:0,angle:180,vectors:[[0,0,1],[0,0,-1]] as Vec[]},
 {formula:'BF₃',centre:'B',outer:'F',shape:'Trigonal planar',domains:3,lone:0,angle:120,vectors:ring(3,90)},
 {formula:'CH₄',centre:'C',outer:'H',shape:'Tetrahedral',domains:4,lone:0,angle:tetra,vectors:[[0,0,1] as Vec,...ring(3,tetra)]},
 {formula:'NH₃',centre:'N',outer:'H',shape:'Trigonal pyramidal',domains:4,lone:1,angle:107,vectors:ring(3,Math.acos(-Math.sqrt((Math.cos(rad(107))+.5)/1.5))*180/Math.PI)},
 {formula:'H₂O',centre:'O',outer:'H',shape:'Bent',domains:4,lone:2,angle:104.5,vectors:[[Math.sin(rad(52.25)),0,-Math.cos(rad(52.25))],[-Math.sin(rad(52.25)),0,-Math.cos(rad(52.25))]] as Vec[]}
] as const;
export function moleculeProjection(index:number,yaw:number,pitch:number){
 integer(index,0,4,'Molecule');bound(yaw,-180,180,'Yaw');bound(pitch,-90,90,'Pitch');const m=molecules[index],a=rad(yaw),b=rad(pitch);
 const points=m.vectors.map(([x,y,z],i)=>{const X=x*Math.cos(a)+z*Math.sin(a),Z=-x*Math.sin(a)+z*Math.cos(a);return {i,x:X,y:y*Math.cos(b)-Z*Math.sin(b),depth:y*Math.sin(b)+Z*Math.cos(b)};}).sort((a,b)=>a.depth-b.depth);
 return {...m,points};
}
