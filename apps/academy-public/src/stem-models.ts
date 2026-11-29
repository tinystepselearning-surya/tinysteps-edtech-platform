// Idealised, deterministic educational models; all inputs are controlled locally.
export function quadratic(x:number,a:number){return a*x*x;}
export function projectile(speed:number,angle:number,g=9.81){
 const radians=angle*Math.PI/180, vx=speed*Math.cos(radians),vy=speed*Math.sin(radians);
 const time=2*vy/g;
 return {time,range:vx*time,height:vy*vy/(2*g),point:(t:number)=>({x:vx*t,y:vy*t-g*t*t/2})};
}
export function dilution(initialVolume:number,addedVolume:number,initialConcentration:number){
 return initialVolume*initialConcentration/(initialVolume+addedVolume);
}
