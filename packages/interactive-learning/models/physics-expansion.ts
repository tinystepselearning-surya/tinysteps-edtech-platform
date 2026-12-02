import {boundedNumber as bound} from '../core/model-contract.ts';
// Signed mean emf for prescribed linear change in per-turn magnetic flux.
export function induction(turns:number,start:number,end:number,seconds:number){
 bound(turns,10,100,'Turns');if(!Number.isInteger(turns))throw new RangeError('Turns must be integer');
 bound(start,-.04,.04,'Initial flux');bound(end,-.04,.04,'Final flux');bound(seconds,.1,2,'Time');
 const change=end-start,emf=change===0?0:-turns*change/seconds;
 return {change,emf,direction:change>0?'Opposes positive flux increase':change<0?'Opposes negative flux change':'No induced emf'};
}
// Series steady-state sinusoidal RLC with RMS voltage and ideal L/C.
export function seriesRlc(r:number,l:number,cMicro:number,f:number){
 bound(r,10,100,'Resistance');bound(l,.05,.2,'Inductance');bound(cMicro,20,100,'Capacitance');bound(f,10,300,'Frequency');
 const c=cMicro*1e-6,w=2*Math.PI*f,xl=w*l,xc=1/(w*c),z=Math.hypot(r,xl-xc),phase=Math.atan2(xl-xc,r)*180/Math.PI;
 return {xl,xc,z,phase,current:10/z,resonance:1/(2*Math.PI*Math.sqrt(l*c)),powerFactor:r/z};
}
// Water, equal elevation, steady incompressible inviscid flow; static pressure uses a separate depth probe.
export function fluidFlow(depth:number,a1:number,a2:number,v1:number){
 bound(depth,0,5,'Depth');bound(a1,2,8,'Inlet area');bound(a2,2,8,'Outlet area');bound(v1,.5,2,'Inlet speed');
 const v2=a1*v1/a2,flow=a1*1e-4*v1,pressureChange=500*(v1*v1-v2*v2);
 return {hydrostatic:1000*9.81*depth,v2,flow,pressureChange};
}
// Reversible ideal-gas process from 100 kPa, 2 L; gamma=1.4. Work by gas positive.
export function gasProcess(ratio:number,adiabatic:boolean){
 bound(ratio,.5,2,'Volume ratio');const gamma=1.4,p0=100,v0=2;
 const pressure=p0*ratio**(adiabatic?-gamma:-1),volume=v0*ratio,temperatureRatio=adiabatic?ratio**(1-gamma):1;
 const work=adiabatic?p0*v0*(1-ratio**(1-gamma))/(gamma-1):p0*v0*Math.log(ratio);
 return {pressure,volume,temperatureRatio,work,heat:adiabatic?0:work};
}
// Photon energy in eV; frequency in 10^14 Hz. Relative saturated signal is qualitative only.
export function photoelectric(frequency:number,workFunction:number,intensity:number){
 bound(frequency,2,15,'Frequency');bound(workFunction,1,4,'Work function');bound(intensity,0,100,'Intensity');
 const photon=0.4135667696*frequency,excess=photon-workFunction,allowed=excess>=0;
 return {photon,threshold:workFunction/.4135667696,allowed,kinetic:allowed?excess:null,stopping:allowed?excess:null,signal:allowed?intensity:0};
}
