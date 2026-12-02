import {boundedNumber as bound} from '../core/model-contract.ts';
const phase=(f:number)=>2*Math.PI*bound(f,0,1,'Cycle fraction');
export function circularMotion(r:number,v:number,f:number){
 bound(r,1,4,'Radius');bound(v,1,6,'Speed');const angle=phase(f),omega=v/r,period=2*Math.PI/omega;
 return {r,v,angle,omega,period,acceleration:v*v/r,time:f*period,x:r*Math.cos(angle),y:r*Math.sin(angle),vx:-v*Math.sin(angle),vy:v*Math.cos(angle)};
}
export function circularOrbit(mu:number,r:number,f:number){
 bound(mu,100,400,'Gravitational parameter');bound(r,2,6,'Orbital radius');const angle=phase(f),v=Math.sqrt(mu/r),period=2*Math.PI*r/v;
 return {angle,v,period,acceleration:mu/(r*r),time:f*period,x:r*Math.cos(angle),y:r*Math.sin(angle)};
}
export function rotationalMotion(force:number,arm:number,inertia:number,f:number){
 bound(force,2,10,'Force');bound(arm,.5,2,'Lever arm');bound(inertia,1,5,'Moment of inertia');const t=.5*bound(f,0,1,'Trial fraction'),torque=force*arm,alpha=torque/inertia;
 return {torque,alpha,t,angle:alpha*t*t/2,omega:alpha*t};
}
export function smallPendulum(length:number,g:number,f:number){
 bound(length,1,4,'Length');bound(g,5,10,'Gravity');const angle=phase(f),omega=Math.sqrt(g/length),period=2*Math.PI/omega,theta=Math.PI/18*Math.cos(angle);
 return {theta,period,omega,time:f*period,angularVelocity:-Math.PI/18*omega*Math.sin(angle)};
}
export function springMotion(amplitude:number,k:number,f:number){
 bound(amplitude,1,3,'Amplitude in cm');bound(k,10,40,'Spring constant');const angle=phase(f),a=amplitude/100,omega=Math.sqrt(k),period=2*Math.PI/omega,x=a*Math.cos(angle),v=-a*omega*Math.sin(angle);
 return {x,v,acceleration:-k*x,period,omega,time:f*period,kinetic:v*v/2,potential:k*x*x/2,total:k*a*a/2};
}
