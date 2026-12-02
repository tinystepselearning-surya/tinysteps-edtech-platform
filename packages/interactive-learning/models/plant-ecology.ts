import {boundedNumber as bound} from '../core/model-contract.ts';
export function photosynthesis(light:number,carbon:number){
 bound(light,0,100,'Light index');bound(carbon,0,100,'Carbon dioxide index');
 const lightCapacity=light/(light+25),carbonCapacity=carbon/(carbon+25),rate=Math.min(lightCapacity,carbonCapacity);
 return {rate,lightCapacity,carbonCapacity,limiting:light===carbon?'Co-limited in model':light<carbon?'Light':'Carbon dioxide'};
}
export function transpiration(open:number,humidity:number){
 bound(open,0,100,'Stomatal opening');bound(humidity,0,100,'Relative humidity');
 return {rate:open/100*(1-humidity/100),gradient:1-humidity/100};
}
export const transportRoutes={
 xylem:[{name:'Root uptake',note:'Water enters roots from soil along water-potential gradients.'},{name:'Stem xylem',note:'Cohesion and transpiration tension support upward water movement.'},{name:'Leaf',note:'Water supplies leaf tissues and can evaporate at mesophyll surfaces.'}],
 phloem:[{name:'Source leaf',note:'Sucrose loading at a source increases solute concentration in phloem.'},{name:'Stem phloem',note:'Pressure differences drive bulk flow through sieve tubes.'},{name:'Sink root',note:'Sucrose is unloaded at a sink for use or storage.'}]
} as const;
export type TransportKind=keyof typeof transportRoutes;
export function plantTransport(kind:TransportKind,step:number){if(kind!=='xylem'&&kind!=='phloem')throw new RangeError('Unknown transport');bound(step,0,2,'Route step');if(!Number.isInteger(step))throw new RangeError('Noninteger route step');return transportRoutes[kind][step];}
export function population(n0:number,k:number,r:number,time:number){
 bound(n0,10,100,'Initial population');bound(k,100,500,'Carrying capacity');bound(r,.1,.5,'Growth rate');bound(time,0,20,'Time');
 const at=(t:number)=>k/(1+(k/n0-1)*Math.exp(-r*t)),n=at(time);
 return {n,at,growth:r*n*(1-n/k),fraction:n/k};
}
export function selection(p:number,fitness:number,generations:number){
 bound(p,0,1,'Initial type A frequency');bound(fitness,.5,2,'Relative fitness A');bound(generations,0,10,'Generations');if(!Number.isInteger(generations))throw new RangeError('Generations must be integral');
 const at=(g:number)=>{const a=p*Math.pow(fitness,g);return a/(a+1-p);},frequency=at(generations);
 return {frequency,other:1-frequency,at};
}
