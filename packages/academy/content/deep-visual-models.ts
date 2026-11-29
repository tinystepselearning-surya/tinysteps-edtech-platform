// Bounded, pure educational models; no external services or device APIs.
function finiteRange(n:number,min:number,max:number){if(!Number.isFinite(n)||n<min||n>max)throw Error('Input outside model bounds');}
export function matrixTransform(a:number,b:number,c:number,d:number){
 for(const n of [a,b,c,d])finiteRange(n,-2,2);
 const map=(x:number,y:number)=>({x:(a*x+b*y)||0,y:(c*x+d*y)||0});
 const determinant=(a*d-b*c)||0;
 return {determinant,area:Math.abs(determinant),orientation:determinant===0?'collapsed':determinant>0?'preserved':'reversed',vertices:[map(0,0),map(1,0),map(1,1),map(0,1)],basisX:map(1,0),basisY:map(0,1)};
}
// Relative to circular radius R around the same dominant central mass.
export function circularOrbit(radiusRatio:number){
 finiteRange(radiusRatio,1,4);
 return {radiusRatio,speedRatio:1/Math.sqrt(radiusRatio),periodRatio:radiusRatio**1.5,accelerationRatio:1/radiusRatio**2,energyRatio:1/radiusRatio};
}
export const species=['B₂','C₂','N₂','N₂⁺','O₂','O₂⁺','O₂⁻','F₂'] as const;
type Species=typeof species[number];
const electronCounts:Record<Species,number>={'B₂':6,'C₂':8,'N₂':10,'N₂⁺':9,'O₂':12,'O₂⁺':11,'O₂⁻':13,'F₂':14};
type Level={label:string;antibonding:boolean;orbitals:number};
const sigma2s:Level={label:'σ2s',antibonding:false,orbitals:1},sigmaStar2s:Level={label:'σ*2s',antibonding:true,orbitals:1},pi:Level={label:'π2p',antibonding:false,orbitals:2},sigma:Level={label:'σ2p',antibonding:false,orbitals:1},piStar:Level={label:'π*2p',antibonding:true,orbitals:2},sigmaStar:Level={label:'σ*2p',antibonding:true,orbitals:1};
export function molecularOrbitals(speciesId:Species){
 if(!species.includes(speciesId))throw Error('Unsupported molecular species');
 const electronCount=electronCounts[speciesId],early=['B₂','C₂','N₂','N₂⁺'].includes(speciesId);
 let left=electronCount,bonding=0,antibonding=0,unpaired=0;
 const levels=[sigma2s,sigmaStar2s,...(early?[pi,sigma]:[sigma,pi]),piStar,sigmaStar].map(level=>{
  const n=Math.min(left,level.orbitals*2);left-=n;
  const occupancy=Array.from({length:level.orbitals},(_,i)=>Number(i<n)+Number(i+level.orbitals<n));
  if(level.antibonding)antibonding+=n;else bonding+=n;
  unpaired+=occupancy.filter(n=>n===1).length;
  return {...level,occupancy};
 });
 return {species:speciesId,electronCount,levels,bonding,antibonding,unpaired,bondOrder:(bonding-antibonding)/2,magnetism:unpaired?'Paramagnetic':'Diamagnetic'};
}
// Ideal A ⇌ B, fixed total concentration and temperature for each selected K.
export function equilibriumMixture(bFraction:number,k:number){
 finiteRange(bFraction,.1,.9);finiteRange(k,.5,4);
 const q=bFraction/(1-bFraction),targetB=k/(1+k);
 const direction=Math.abs(q-k)<1e-9?'At equilibrium':q<k?'Forward (towards B)':'Reverse (towards A)';
 return {aFraction:1-bFraction,bFraction,q,k,targetB,targetA:1-targetB,direction};
}
