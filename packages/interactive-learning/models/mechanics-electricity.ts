import {boundedNumber} from '../core/model-contract.ts';
import {frictionModel,parallelCircuit} from '../../academy/content/enrichment-models.ts';
export function frictionExperiment(force:number,time:number){
 boundedNumber(time,0,2,'Time');
 const p=frictionModel(force);
 return {...p,time,velocity:p.acceleration*time,distance:.5*p.acceleration*time*time};
}
// Frictionless straight ramp at 30 degrees, starts from rest, g=10.
export function rampEnergy(mass:number,height:number,fraction:number){
 boundedNumber(mass,1,5,'Mass');boundedNumber(height,1,5,'Height');boundedNumber(fraction,0,1,'Travel fraction');
 const g=10,angle=30,length=2*height,acceleration=g/2;
 const duration=Math.sqrt(2*length/acceleration),time=Math.sqrt(fraction)*duration;
 const remainingHeight=height*(1-fraction),velocity=acceleration*time;
 const potential=mass*g*remainingHeight,kinetic=mass*g*height*fraction;
 return {g,angle,length,acceleration,duration,time,remainingHeight,velocity,potential,kinetic,total:mass*g*height};
}
// Isolated one-dimensional collision, approaching masses, restitution in [0,1].
export function collisionExperiment(m1:number,m2:number,u1:number,u2:number,e:number){
 boundedNumber(m1,1,5,'Mass 1');boundedNumber(m2,1,5,'Mass 2');boundedNumber(u1,1,5,'Velocity 1');boundedNumber(u2,-3,0,'Velocity 2');boundedNumber(e,0,1,'Restitution');
 const momentum=m1*u1+m2*u2,relative=e*(u1-u2);
 const v1=(momentum-m2*relative)/(m1+m2),v2=v1+relative;
 const initialKE=.5*(m1*u1*u1+m2*u2*u2),finalKE=.5*(m1*v1*v1+m2*v2*v2);
 return {v1,v2,momentum,finalMomentum:m1*v1+m2*v2,initialKE,finalKE,loss:Math.max(0,initialKE-finalKE)};
}
export function circuitExperiment(topology:'series'|'parallel',r2:number,closed:boolean){
 boundedNumber(r2,2,12,'Resistance');if(topology!=='series'&&topology!=='parallel')throw new RangeError('Invalid topology');
 const p=parallelCircuit(r2),equivalent=topology==='series'?p.r1+p.r2:p.equivalent;
 const total=closed?p.voltage/equivalent:0;
 const i1=closed?(topology==='series'?total:p.i1):0,i2=closed?(topology==='series'?total:p.i2):0;
 const v1=i1*p.r1,v2=i2*p.r2;
 return {...p,equivalent,total,i1,i2,v1,v2,power:p.voltage*total};
}
