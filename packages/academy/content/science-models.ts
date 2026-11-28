// Bounded teaching demonstrations; exact model assumptions are part of the UI.
function bound(v:number,min:number,max:number){if(!Number.isFinite(v)||v<min||v>max)throw Error('Value outside teaching model');}
export function integralArea(b:number){bound(b,0,3);return b*b*b/3;}
export function isothermalExpansion(v:number){bound(v,1,4);return {volume:v,pressure:100/v,work:100*Math.log(v)};}
export function reactionConcentration(t:number){bound(t,0,40);return {zero:Math.max(0,1-0.05*t),first:Math.pow(2,-t/10)};}
export type ConicKind='circle'|'ellipse'|'parabola'|'hyperbola';
export function conicModel(kind:ConicKind,a:number){
 bound(a,1,3);
 const b=a*0.6;
 switch(kind){
 case 'circle':return {kind,a,b:a,c:0,eccentricity:0,equation:'x² + y² = a²'};
 case 'ellipse':{const c=Math.sqrt(a*a-b*b);return {kind,a,b,c,eccentricity:c/a,equation:'x²/a² + y²/b² = 1'};}
 case 'parabola':return {kind,a,b:0,c:a,eccentricity:1,equation:'y² = 4ax'};
 case 'hyperbola':{const c=Math.sqrt(a*a+b*b);return {kind,a,b,c,eccentricity:c/a,equation:'x²/a² − y²/b² = 1'};}
 default:throw Error('Unknown conic model');
 }
}
export const additionalVisuals=[
 {id:'integral-area',unitId:'jm26-mathematics-08',lessonId:'lesson-integral-definite-area'},
 {id:'isothermal',unitId:'jm26-physics-08',lessonId:'lesson-thermo-gas-processes'},
 {id:'kinetics',unitId:'jm26-chemistry-08',lessonId:'lesson-kinetics-integrated'},
 {id:'conics',unitId:'jm26-mathematics-10',lessonId:'lesson-coordinate-conics'}
] as const;
