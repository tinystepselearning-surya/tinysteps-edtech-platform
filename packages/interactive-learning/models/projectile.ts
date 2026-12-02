import {boundedNumber,type TeachingModel} from '../core/model-contract.ts';
// Pilot only: ideal equal-height launch with explicitly selected existing teaching assumptions.
// Inputs use SI units. The two existing renderers retain their separate defaults.
export type ProjectileInput=Readonly<{speed:number;angleDegrees:number;gravity:9.81|10;fraction:number}>;
export type ProjectileResult=Readonly<{gravity:number;vx:number;vy:number;flightTime:number;range:number;height:number;point:Readonly<{time:number;x:number;y:number}>}>;
export const idealProjectile:TeachingModel<ProjectileInput,ProjectileResult>=Object.freeze({
 id:'physics.ideal-projectile',
 version:1,
 assumptions:Object.freeze(['Equal launch and landing heights','No air resistance','Constant gravity selected explicitly','Forward launch, 10–30 m/s and 15–75 degrees']),
 evaluate(input:ProjectileInput):ProjectileResult{
  const speed=boundedNumber(input.speed,10,30,'Speed');
  const angle=boundedNumber(input.angleDegrees,15,75,'Launch angle')*Math.PI/180;
  const fraction=boundedNumber(input.fraction,0,1,'Flight fraction');
  const g=input.gravity;
  if(g!==9.81&&g!==10)throw new RangeError('Unsupported teaching gravity');
  const vx=speed*Math.cos(angle),vy=speed*Math.sin(angle),flightTime=2*vy/g;
  const time=flightTime*fraction;
  return Object.freeze({gravity:g,vx,vy,flightTime,range:vx*flightTime,height:vy*vy/(2*g),
   point:Object.freeze({time,x:vx*time,y:fraction===0||fraction===1?0:vy*time-g*time*time/2})});
 }
});
