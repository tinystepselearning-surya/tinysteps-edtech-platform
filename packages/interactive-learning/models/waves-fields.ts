import {boundedNumber as bound} from '../core/model-contract.ts';
export function travellingWave(amplitude:number,wavelength:number,frequency:number,fraction:number){
 bound(amplitude,1,3,'Amplitude (cm)');bound(wavelength,.5,2,'Wavelength (m)');bound(frequency,1,4,'Frequency (Hz)');bound(fraction,0,1,'Period fraction');
 const period=1/frequency,time=fraction*period;
 return {period,time,speed:frequency*wavelength,angularFrequency:2*Math.PI*frequency,displacement:(x:number)=>amplitude*Math.sin(2*Math.PI*(x/wavelength-fraction))};
}
export function convergingLens(f:number,u:number){
 bound(f,2,4,'Focal length (cm)');bound(u,1,8,'Object distance (cm)');
 if(u===f)return {kind:'At infinity' as const,imageDistance:null,magnification:null,imageHeight:null};
 const v=f*u/(u-f),m=-v/u;
 return {kind:v>0?'Real' as const:'Virtual' as const,imageDistance:v,magnification:m,imageHeight:m};
}
export const COULOMB_K=9e9;
export function chargePair(q1:number,q2:number,d:number){
 bound(q1,-3,3,'Charge 1 (µC)');bound(q2,-3,3,'Charge 2 (µC)');bound(d,.2,.6,'Separation (m)');
 const force=COULOMB_K*q1*q2*1e-12/(d*d),field=COULOMB_K*(q1-q2)*1e-6/((d/2)**2);
 return {forceOnRight:force,forceOnLeft:-force,magnitude:Math.abs(force),midpointField:field,interaction:force>0?'Repel':force<0?'Attract':'No mutual force'};
}
export function magneticMotion(v:number,b:number,sign:number,fraction:number){
 bound(v,1,4,'Speed');bound(b,1,4,'Field');if(sign!==1&&sign!==-1)throw new RangeError('Charge sign must be ±1');bound(fraction,0,1,'Cycle fraction');
 // Teaching particle: m=1 kg, q=±1 C, uniform B out of plane.
 const radius=v/b,period=2*Math.PI/b,angle=-sign*2*Math.PI*fraction;
 return {radius,period,time:period*fraction,force:v*b,angle,x:radius*Math.cos(angle),y:radius*Math.sin(angle),direction:sign===1?'Clockwise':'Counterclockwise'};
}
export type CapacitorMode='voltage'|'charge';
export function plateCapacitor(gap:number,mode:CapacitorMode,setting:number){
 bound(gap,1,5,'Plate separation (mm)');if(mode!=='voltage'&&mode!=='charge')throw new RangeError('Unknown capacitor mode');
 bound(setting,mode==='voltage'?6:50,mode==='voltage'?18:200,'Electrical setting');
 // A=0.02 m², vacuum permittivity; return pF, pC, pJ.
 const capacitance=8.8541878128e-12*.02/(gap/1000)*1e12;
 const voltage=mode==='voltage'?setting:setting/capacitance,charge=capacitance*voltage;
 return {capacitance,voltage,charge,energy:.5*capacitance*voltage*voltage,field:voltage/(gap/1000)};
}
