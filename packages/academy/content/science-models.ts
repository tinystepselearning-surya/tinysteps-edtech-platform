// Bounded teaching demonstrations; exact model assumptions are part of the UI.
function bound(v:number,min:number,max:number){if(!Number.isFinite(v)||v<min||v>max)throw Error('Value outside teaching model');}
export function integralArea(b:number){bound(b,0,3);return b*b*b/3;}
export function isothermalExpansion(v:number){bound(v,1,4);return {volume:v,pressure:100/v,work:100*Math.log(v)};}
export function reactionConcentration(t:number){bound(t,0,40);return {zero:Math.max(0,1-0.05*t),first:Math.pow(2,-t/10)};}
export const additionalVisuals=[
 {id:'integral-area',unitId:'jm26-mathematics-08',lessonId:'lesson-integral-definite-area'},
 {id:'isothermal',unitId:'jm26-physics-08',lessonId:'lesson-thermo-gas-processes'},
 {id:'kinetics',unitId:'jm26-chemistry-08',lessonId:'lesson-kinetics-integrated'}
] as const;
