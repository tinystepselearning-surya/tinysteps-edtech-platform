// Exact, bounded educational models. Inputs are finite and chosen by the UI.
function bounded(value:number,min:number,max:number){if(!Number.isFinite(value)||value<min||value>max)throw Error('Input outside model bounds');}
export function complexPlane(real:number,imaginary:number){
 bounded(real,-4,4);bounded(imaginary,-4,4);
 const modulus=Math.hypot(real,imaginary);
 const angle=Math.atan2(imaginary,real)*180/Math.PI;
 return {modulus,argument:modulus===0?null:angle===-180?180:angle===0?0:angle,conjugate:{real,imaginary:-imaginary}};
}
export function capacitors(c1:number,c2:number,voltage:number,connection:'series'|'parallel'){
 bounded(c1,1,12);bounded(c2,1,12);bounded(voltage,5,20);
 if(connection!=='series'&&connection!=='parallel')throw Error('Unknown connection');
 const equivalent=connection==='series'?c1*c2/(c1+c2):c1+c2;
 const charge=equivalent*voltage;
 const v1=connection==='series'?charge/c1:voltage,v2=connection==='series'?charge/c2:voltage;
 return {equivalent,charge,v1,v2,q1:c1*v1,q2:c2*v2,energy:equivalent*voltage*voltage/2};
}
export function acidBaseTitration(acidConcentration:number,baseVolume:number){
 bounded(acidConcentration,.05,.2);bounded(baseVolume,0,50);
 // 25 mL HCl + 0.100 M NaOH; quantities expressed in mmol.
 const acid=25*acidConcentration,base=.1*baseVolume;
 const equivalenceVolume=acid/.1,remaining=acid-base;
 return {acid,base,equivalenceVolume,acidExcess:Math.max(0,remaining),baseExcess:Math.max(0,-remaining),state:Math.abs(remaining)<1e-9?'equivalence':remaining>0?'acid excess':'base excess'};
}
export const advancedVisuals=[
 {id:'argand',unitId:'jm26-mathematics-02',lessonId:'lesson-complex-plane-polar'},
 {id:'capacitor-network',unitId:'jm26-physics-11',lessonId:'lesson-capacitor-energy'},
 {id:'titration',unitId:'jm26-chemistry-20',lessonId:'lesson-practical-titration-stoichiometry'},
 {id:'matrix-transform',unitId:'jm26-mathematics-03',lessonId:'lesson-matrix-products'},
 {id:'circular-orbit',unitId:'jm26-physics-06',lessonId:'lesson-gravity-orbits'},
 {id:'molecular-orbitals',unitId:'jm26-chemistry-03',lessonId:'lesson-orbital-interactions'},
 {id:'equilibrium-mixture',unitId:'jm26-chemistry-06',lessonId:'lesson-equilibrium-quotient'}
] as const;
export function advancedModelsFor(unitId?:string,lessonId?:string){return advancedVisuals.filter(m=>lessonId!==undefined?m.lessonId===lessonId:unitId!==undefined&&m.unitId===unitId);}
