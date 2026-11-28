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
// Slope-intercept or vertical lines with exact binary-representable teaching parameters.
export type TeachingLine={slope:number|'vertical';intercept:number};
export type PlanePoint={x:number;y:number};
export const lineSlopes=[-2,-1,-0.5,0,0.5,1,2,'vertical'] as const;
function lineNormal(l:TeachingLine){
 if(!(lineSlopes as readonly unknown[]).includes(l.slope))throw Error('Unsupported teaching slope');
 bound(l.intercept,-3,3);
 if(!Number.isInteger(l.intercept))throw Error('Integer intercept required');
 return l.slope==='vertical'?{A:1,B:0,C:-l.intercept}:{A:l.slope,B:-1,C:l.intercept};
}
export function straightLineModel(first:TeachingLine,second:TeachingLine,point:PlanePoint){
 const u=lineNormal(first),v=lineNormal(second);
 bound(point.x,-3,3);bound(point.y,-3,3);
 const det=u.A*v.B-v.A*u.B;
 const coincident=det===0&&u.A*v.C===v.A*u.C&&u.B*v.C===v.B*u.C;
 const relation=det===0?(coincident?'coincident':'parallel'):(u.A*v.A+u.B*v.B===0?'perpendicular':'intersecting');
 const intersection=det===0?null:{x:(u.B*v.C-v.B*u.C)/det,y:(u.C*v.A-v.C*u.A)/det};
 const signed=u.A*point.x+u.B*point.y+u.C,norm2=u.A*u.A+u.B*u.B;
 return {relation,intersection,distance:Math.abs(signed)/Math.sqrt(norm2),foot:{x:point.x-u.A*signed/norm2,y:point.y-u.B*signed/norm2}};
}
export const additionalVisuals=[
 {id:'integral-area',unitId:'jm26-mathematics-08',lessonId:'lesson-integral-definite-area'},
 {id:'isothermal',unitId:'jm26-physics-08',lessonId:'lesson-thermo-gas-processes'},
 {id:'kinetics',unitId:'jm26-chemistry-08',lessonId:'lesson-kinetics-integrated'},
 {id:'conics',unitId:'jm26-mathematics-10',lessonId:'lesson-coordinate-conics'},
 {id:'straight-lines',unitId:'jm26-mathematics-10',lessonId:'lesson-coordinate-lines'}
] as const;

// Chapter views show all associated models; a lesson view selects only its own model.
export function modelsFor(unitId?:string,lessonId?:string){
 return additionalVisuals.filter(v=>lessonId!==undefined?v.lessonId===lessonId:unitId!==undefined&&v.unitId===unitId);
}
