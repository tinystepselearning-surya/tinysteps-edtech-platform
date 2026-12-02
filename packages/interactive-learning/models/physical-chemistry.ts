import {boundedNumber as bound} from '../core/model-contract.ts';
export function equilibrium(a:number,b:number,k:number){
 bound(a,1,5,'Initial A');bound(b,1,5,'Initial B');bound(k,1,4,'Equilibrium constant');
 const total=a+b,eqA=total/(1+k),eqB=total-eqA,q=b/a;
 return {total,eqA,eqB,q,extent:eqB-b,direction:Math.abs(q-k)<1e-12?'At equilibrium':q<k?'Forward':'Reverse'};
}
export function neutralization(acid:number,base:number){
 bound(acid,20,100,'Acid volume');bound(base,0,120,'Base volume');
 const excess=.1*(acid-base)/(acid+base),kw=1e-14;
 const h=excess>=0?(excess+Math.sqrt(excess*excess+4*kw))/2:2*kw/(Math.sqrt(excess*excess+4*kw)-excess);
 return {ph:-Math.log10(h),acidMmol:.1*acid,baseMmol:.1*base,excessMmol:.1*(acid-base),volume:acid+base,kind:acid===base?'Neutral':acid>base?'Acidic':'Basic'};
}
export function firstOrder(c:number,temp:number,time:number){
 bound(c,.5,2,'Initial concentration');bound(temp,280,320,'Temperature');bound(time,0,120,'Time');
 const k=.02*Math.exp(40000/8.314*(1/300-1/temp)),at=(t:number)=>c*Math.exp(-k*t);
 return {k,concentration:at(time),initialRate:k*c,rate:k*at(time),halfLife:Math.log(2)/k,at};
}
export function daniellCell(zn:number,cu:number){
 bound(zn,.1,1,'Zinc ion concentration');bound(cu,.1,1,'Copper ion concentration');
 const q=zn/cu,e=1.10-8.314462618*298.15/(2*96485.33212)*Math.log(q);
 return {q,e,deltaG:-2*96485.33212*e/1000};
}
export function waterMix(coldMass:number,hotMass:number,coldTemp:number,hotTemp:number){
 bound(coldMass,50,200,'Cold mass');bound(hotMass,50,200,'Hot mass');bound(coldTemp,10,30,'Cold temperature');bound(hotTemp,40,80,'Hot temperature');
 const final=(coldMass*coldTemp+hotMass*hotTemp)/(coldMass+hotMass),coldHeat=4.184*coldMass*(final-coldTemp),hotHeat=4.184*hotMass*(final-hotTemp);
 return {final,coldHeat,hotHeat,totalHeat:coldHeat+hotHeat};
}
