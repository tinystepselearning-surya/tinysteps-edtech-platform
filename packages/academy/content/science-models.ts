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
// Ideal undamped horizontal spring, fixed mass 1 kg; SI units throughout.
export type ShmInput={amplitude:number;frequency:number;phaseDegrees:number;time:number};
export function shmModel({amplitude:A,frequency:f,phaseDegrees:phase,time:t}:ShmInput){
 bound(A,0.05,0.25);bound(f,0.5,2);bound(phase,0,360);bound(t,0,4);
 const mass=1,omega=2*Math.PI*f,period=1/f,k=mass*omega*omega,theta=omega*t+phase*Math.PI/180;
 const displacement=A*Math.cos(theta),velocity=-A*omega*Math.sin(theta),acceleration=-omega*omega*displacement;
 const kinetic=mass*velocity*velocity/2,potential=k*displacement*displacement/2,total=k*A*A/2;
 return {mass,omega,period,k,displacement,velocity,acceleration,kinetic,potential,total,maxSpeed:A*omega,maxAcceleration:A*omega*omega};
}
// Ideal linear sinusoidal waves; lengths, time and displacement in SI units.
export type WaveInput={amplitude:number;wavelength:number;frequency:number;phaseDegrees:number;time:number;position:number};
export function travellingWave({amplitude:A,wavelength:lambda,frequency:f,phaseDegrees:phase,time:t,position:x}:WaveInput){
 bound(A,.05,.2);bound(lambda,.5,2);bound(f,.5,2);bound(phase,0,360);bound(t,0,2);bound(x,0,4);
 const k=2*Math.PI/lambda,omega=2*Math.PI*f,theta=k*x-omega*t,delta=phase*Math.PI/180;
 const first=A*Math.sin(theta),second=A*Math.sin(theta+delta);
 return {first,second,resultant:first+second,resultantAmplitude:2*A*Math.abs(Math.cos(delta/2)),speed:f*lambda,k,omega,period:1/f};
}
// Ideal string of length 2 m with wave speed 2 m/s, fixed at both ends.
// A is peak antinode displacement, not individual travelling-wave amplitude.
export function standingWave(amplitude:number,harmonic:number,time:number,position:number){
 bound(amplitude,.05,.2);bound(harmonic,1,4);bound(time,0,2);bound(position,0,2);
 if(!Number.isInteger(harmonic))throw Error('Integer harmonic required');
 const length=2,speed=2,wavelength=2*length/harmonic,frequency=speed/wavelength;
 const envelope=amplitude*Math.sin(harmonic*Math.PI*position/length);
 return {displacement:envelope*Math.cos(2*Math.PI*frequency*time),envelope,length,speed,wavelength,frequency,
 nodes:Array.from({length:harmonic+1},(_,i)=>i*length/harmonic),
 antinodes:Array.from({length:harmonic},(_,i)=>(i+.5)*length/harmonic)};
}
export const additionalVisuals=[
 {id:'integral-area',unitId:'jm26-mathematics-08',lessonId:'lesson-integral-definite-area'},
 {id:'isothermal',unitId:'jm26-physics-08',lessonId:'lesson-thermo-gas-processes'},
 {id:'kinetics',unitId:'jm26-chemistry-08',lessonId:'lesson-kinetics-integrated'},
 {id:'conics',unitId:'jm26-mathematics-10',lessonId:'lesson-coordinate-conics'},
 {id:'straight-lines',unitId:'jm26-mathematics-10',lessonId:'lesson-coordinate-lines'},
 {id:'shm',unitId:'jm26-physics-10',lessonId:'lesson-shm-motion'},
 {id:'waves',unitId:'jm26-physics-10',lessonId:'lesson-waves-boundaries'},
 {id:'vsepr',unitId:'jm26-chemistry-03',lessonId:'lesson-vsepr-polarity'},
 {id:'periodic-trends',unitId:'jm26-chemistry-09',lessonId:'lesson-periodic-size-ionization'},
 {id:'p-block',unitId:'jm26-chemistry-10',lessonId:'lesson-pblock-configurations'},
 {id:'vector-projection',unitId:'jm26-mathematics-12',lessonId:'lesson-vector-dot'},
 {id:'projectile',unitId:'jm26-physics-02',lessonId:'lesson-projectile-components'},
 {id:'friction',unitId:'jm26-physics-03',lessonId:'lesson-friction-model'},
 {id:'parallel-circuit',unitId:'jm26-physics-12',lessonId:'lesson-dc-networks'},
 {id:'dilution',unitId:'jm26-chemistry-05',lessonId:'lesson-solution-concentration'},
 {id:'gibbs',unitId:'jm26-chemistry-04',lessonId:'lesson-entropy-gibbs'}
] as const;

// Chapter views show all associated models; a lesson view selects only its own model.
export function modelsFor(unitId?:string,lessonId?:string){
 return additionalVisuals.filter(v=>lessonId!==undefined?v.lessonId===lessonId:unitId!==undefined&&v.unitId===unitId);
}
