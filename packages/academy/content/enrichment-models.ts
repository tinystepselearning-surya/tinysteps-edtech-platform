// Exact, deliberately bounded classroom models. All values use SI unless labelled otherwise.
function range(value:number,min:number,max:number){if(!Number.isFinite(value)||value<min||value>max)throw Error('Value outside teaching model');}
export function vectorProjection(angle:number){
 range(angle,0,180);const a=3,b=2,theta=angle*Math.PI/180;
 const bx=Math.abs(angle-90)<1e-10?0:b*Math.cos(theta),by=angle===0||angle===180?0:b*Math.sin(theta);
 return {a,b,bx,by,dot:a*bx,projection:bx};
}
export function projectileModel(speed:number,angle:number){
 range(speed,10,30);range(angle,15,75);
 const g=10,theta=angle*Math.PI/180,vx=speed*Math.cos(theta),vy=speed*Math.sin(theta),flight=2*vy/g;
 return {g,vx,vy,flight,range:vx*flight,height:vy*vy/(2*g)};
}
export function projectilePoint(speed:number,angle:number,fraction:number){
 range(fraction,0,1);const p=projectileModel(speed,angle),t=p.flight*fraction;
 return {t,x:p.vx*t,y:fraction===0||fraction===1?0:p.vy*t-p.g*t*t/2};
}
// Block initially at rest. After breakaway, positive force is held constant.
// Static threshold 20 N and kinetic friction 12 N, normal force 40 N.
export function frictionModel(force:number){
 range(force,0,40);const mass=4,normal=40,staticLimit=20,kinetic=12;
 const sliding=force>staticLimit,friction=sliding?kinetic:force,net=force-friction;
 return {mass,normal,staticLimit,kinetic,sliding,friction,net,acceleration:net/mass};
}
export function parallelCircuit(r2:number){
 range(r2,2,12);const voltage=12,r1=6,i1=voltage/r1,i2=voltage/r2,total=i1+i2;
 return {voltage,r1,r2,i1,i2,total,equivalent:voltage/total};
}
// Fixed 0.2 mol solute; solution volume in litres (not volume of added solvent).
export function dilutionModel(volume:number){
 range(volume,.2,1);const moles=.2;return {moles,volume,molarity:moles/volume};
}
// Illustrative reaction with constant positive enthalpy and entropy.
export function gibbsModel(temperature:number){
 range(temperature,100,500);const enthalpy=30,entropy=.1,threshold=enthalpy/entropy;
 const gibbs=enthalpy-temperature*entropy;
 return {enthalpy,entropy,threshold,gibbs,direction:Math.abs(gibbs)<1e-10?'equilibrium':gibbs<0?'forward-favourable':'forward-unfavourable'};
}
