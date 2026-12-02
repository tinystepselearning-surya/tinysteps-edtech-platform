import type {Programme,Question} from './exam-practice.ts';
export type PhysicsLab='circular-motion'|'gravitation'|'rotation'|'pendulum'|'shm';
export const physicsLabs=[
 {id:'circular-motion',title:'Uniform circular motion',subject:'Physics',topic:'Circular motion'},
 {id:'gravitation',title:'Gravitation and circular orbits',subject:'Physics',topic:'Gravitation'},
 {id:'rotation',title:'Torque and rotational motion',subject:'Physics',topic:'Rotational dynamics'},
 {id:'pendulum',title:'Simple pendulum',subject:'Physics',topic:'Oscillations'},
 {id:'shm',title:'Spring simple harmonic motion',subject:'Physics',topic:'Oscillations'}
] as const;
const q=(question:string,options:string[],answer:number,explanation:string):Question=>({question,options,answer,explanation});
type Entry={focus:string;values:readonly number[];question:Question};
export const physicsScenarios:Record<Programme,Record<PhysicsLab,Entry>>={
 'JEE Main':{
 'circular-motion':{focus:'Relate speed and radius to centripetal acceleration.',values:[2,4],question:q('At r=2 m and v=4 m/s, what is the centripetal acceleration?',['2 m/s²','8 m/s²','16 m/s²'],1,'a=v²/r=16/2=8 m/s², directed inward.')},
 gravitation:{focus:'Compare orbital speed and radius for fixed central mass.',values:[100,4],question:q('For a circular orbit, μ=100 m³/s² and r=4 m. Find the speed.',['5 m/s','25 m/s','10 m/s'],0,'Equate μ/r² with v²/r, so v=√(100/4)=5 m/s.')},
 rotation:{focus:'Connect perpendicular force, torque and angular acceleration.',values:[6,1,2],question:q('A perpendicular 6 N force acts at 1 m from an axis with I=2 kg·m². Find angular acceleration.',['12 rad/s²','6 rad/s²','3 rad/s²'],2,'τ=6×1=6 N·m; α=τ/I=3 rad/s².')},
 pendulum:{focus:'Observe how changing length changes period.',values:[1,10],question:q('If pendulum length becomes four times larger at fixed g, its small-angle period becomes:',['Twice as large','Four times as large','Half as large'],0,'T=2π√(L/g), so quadrupling L doubles T.')},
 shm:{focus:'Compare displacement, velocity and energy in a spring oscillator.',values:[2,20],question:q('For an ideal 1 kg mass and k=20 N/m, at maximum displacement its speed is:',['Maximum','Zero','20 m/s'],1,'At either turning point speed is zero and energy is entirely elastic potential.')}
 },
 'JEE Advanced':{
 'circular-motion':{focus:'Compare acceleration at fixed angular speed as radius changes.',values:[3,6],question:q('At fixed angular speed, doubling circular radius changes centripetal acceleration by:',['Factor 1/2','Factor 4','Factor 2'],2,'a=ω²r; doubling r at fixed ω doubles a.')},
 gravitation:{focus:'Relate orbital periods using the radius power law.',values:[200,6],question:q('At fixed central mass, doubling circular orbital radius changes period by:',['√2','2√2','4'],1,'T=2π√(r³/μ), so the ratio is 2^(3/2)=2√2.')},
 rotation:{focus:'Relate torque, inertia and angle from rest.',values:[8,1.5,3],question:q('For τ=12 N·m and I=3 kg·m², starting from rest, angle after 0.5 s is:',['0.5 rad','1 rad','2 rad'],0,'α=4 rad/s²; θ=½αt²=½×4×0.25=0.5 rad.')},
 pendulum:{focus:'Compare compensating changes in gravity and length.',values:[2,5],question:q('If both length and gravitational acceleration double, the small-angle period:',['Doubles','Stays unchanged','Halves'],1,'The ratio L/g is unchanged, so T is unchanged.')},
 shm:{focus:'Relate energy partition and displacement.',values:[3,40],question:q('For spring SHM at x=A/2, what fraction of total energy is kinetic?',['1/4','1/2','3/4'],2,'U/E=x²/A²=1/4; K/E=1−1/4=3/4.')}
 },
 'TG EAPCET':{
 'circular-motion':{focus:'Calculate angular speed from linear speed.',values:[2,6],question:q('For v=6 m/s and r=2 m, angular speed is:',['3 rad/s','12 rad/s','2 rad/s'],0,'ω=v/r=6/2=3 rad/s.')},
 gravitation:{focus:'Calculate gravitational acceleration in the ideal central field.',values:[100,5],question:q('For μ=100 m³/s² at r=5 m, gravitational acceleration is:',['20 m/s²','4 m/s²','5 m/s²'],1,'g=μ/r²=100/25=4 m/s².')},
 rotation:{focus:'Calculate torque from perpendicular force and lever arm.',values:[10,2,4],question:q('A 10 N perpendicular force acts at radius 2 m. What is torque?',['5 N·m','12 N·m','20 N·m'],2,'τ=Fr=10×2=20 N·m.')},
 pendulum:{focus:'Identify the period formula.',values:[4,10],question:q('Which expression is the small-angle pendulum period?',['2π√(L/g)','2π√(g/L)','Lg'],0,'The restoring angular acceleration is approximately −(g/L)θ, giving T=2π√(L/g).')},
 shm:{focus:'Calculate angular frequency for a 1 kg oscillator.',values:[1,40],question:q('For m=1 kg and k=40 N/m, angular frequency is:',['40 rad/s','√40 rad/s','1/40 rad/s'],1,'ω=√(k/m)=√40 rad/s.')}
 },
 'AP EAPCET':{
 'circular-motion':{focus:'Calculate time for one revolution.',values:[3,3],question:q('A particle moves at 3 m/s around radius 3 m. What is its period?',['π s','2π s','6π s'],1,'T=2πr/v=2π×3/3=2π s.')},
 gravitation:{focus:'Apply inverse-square acceleration to two radii.',values:[400,4],question:q('At fixed central mass, if radius doubles, gravitational acceleration becomes:',['One quarter','Half','Twice'],0,'g=μ/r², so doubling r divides g by 4.')},
 rotation:{focus:'Calculate angular speed after a constant torque trial.',values:[4,2,2],question:q('A rotor starts from rest with τ=8 N·m, I=2 kg·m². Its speed after 0.5 s is:',['4 rad/s','2 rad/s','8 rad/s'],1,'α=τ/I=4 rad/s²; ω=αt=2 rad/s.')},
 pendulum:{focus:'Compare periods under different gravitational acceleration.',values:[3,5],question:q('For fixed length, reducing g to one quarter changes the small-angle period to:',['Half','Four times','Twice'],2,'T∝1/√g, so reducing g to a quarter doubles the period.')},
 shm:{focus:'Calculate spring energy using SI displacement.',values:[2,30],question:q('For amplitude 2 cm and k=30 N/m, total SHM energy is:',['0.006 J','0.06 J','6 J'],0,'A=0.02 m; E=½kA²=0.5×30×0.0004=0.006 J.')}
 }
};
export const physicsHints:Record<PhysicsLab,string>={
 'circular-motion':'Use v=ωr, a=v²/r and T=2πr/v. Acceleration points to the centre.',
 gravitation:'Use μ=GM. Circular orbital speed is √(μ/r); acceleration is μ/r².',
 rotation:'For perpendicular force, τ=Fr and α=τ/I; start from rest.',
 pendulum:'In the small-angle approximation T=2π√(L/g).',
 shm:'For a 1 kg spring oscillator, ω=√k and total energy is ½kA². Convert cm to m.'
};
