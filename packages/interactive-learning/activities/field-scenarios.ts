import type {Programme,Question} from './exam-practice.ts';
export type FieldLab='waves'|'ray-optics'|'electrostatics'|'magnetic-motion'|'capacitors';
export const fieldLabs=[
 {id:'waves',title:'Travelling waves',subject:'Physics',topic:'Waves'},
 {id:'ray-optics',title:'Thin lens and image formation',subject:'Physics',topic:'Ray optics'},
 {id:'electrostatics',title:'Coulomb force and electric field',subject:'Physics',topic:'Electrostatics'},
 {id:'magnetic-motion',title:'Magnetic force and charge motion',subject:'Physics',topic:'Moving charges and magnetism'},
 {id:'capacitors',title:'Parallel plate capacitors',subject:'Physics',topic:'Capacitance'}
] as const;
const q=(question:string,options:string[],answer:number,explanation:string):Question=>({question,options,answer,explanation});
type Entry={focus:string;values:readonly number[];question:Question};
export const fieldScenarios:Record<Programme,Record<FieldLab,Entry>>={
 'JEE Main':{
 waves:{focus:'Link frequency, wavelength and speed.',values:[2,1,2],question:q('A wave has wavelength 1 m and frequency 2 Hz. Find its speed.',['0.5 m/s','2 m/s','4 m/s'],1,'v=fλ=2×1=2 m/s.')},
 'ray-optics':{focus:'Locate a real image using the thin lens equation.',values:[3,6],question:q('A converging lens has f=3 cm and a real object 6 cm away. Where is the image?',['6 cm on the opposite side','3 cm on the object side','At infinity'],0,'1/v=1/f−1/u=1/3−1/6=1/6. The image is real at v=6 cm.')},
 electrostatics:{focus:'Distinguish attraction and repulsion and use the inverse-square law.',values:[2,-2,.4],question:q('Two equal positive point charges are separated by r. If r doubles, the mutual force becomes:',['Twice as large','Half as large','One quarter as large'],2,'The magnitude is k|q₁q₂|/r², so doubling r divides it by four.')},
 'magnetic-motion':{focus:'Relate perpendicular magnetic force to speed and field.',values:[3,2,1],question:q('A +1 C teaching particle moves at 3 m/s perpendicular to a 2 T field. Find force magnitude.',['1.5 N','6 N','5 N'],1,'F=|q|vB=1×3×2=6 N for perpendicular motion.')},
 capacitors:{focus:'Compare capacitance at different plate separations.',values:[2,0,12],question:q('For an ideal parallel-plate capacitor, doubling plate spacing at fixed area changes capacitance to:',['Half','Double','The same'],0,'C=ε₀A/d, so doubling d halves capacitance.')}
 },
 'JEE Advanced':{
 waves:{focus:'Separate phase motion from particle displacement.',values:[3,2,1],question:q('For a right-travelling wave y=A sin(kx−ωt), what is the phase difference between points λ/4 apart at fixed time?',['π','π/2','2π'],1,'Δφ=kΔx=(2π/λ)(λ/4)=π/2.')},
 'ray-optics':{focus:'Investigate virtual magnification inside the focal length.',values:[3,2],question:q('For f=3 cm and real object distance u=2 cm, what is the signed image distance v?',['−6 cm','+6 cm','−1 cm'],0,'v=fu/(u−f)=6/(−1)=−6 cm. Negative v denotes a virtual image on the object side.')},
 electrostatics:{focus:'Use signed contributions to determine midpoint field.',values:[2,-2,.6],question:q('Equal and opposite point charges are placed on a line. What is the electric field at the midpoint?',['Zero','Toward the positive charge','Toward the negative charge'],2,'The field points away from the positive charge and toward the negative charge; the two contributions add.')},
 'magnetic-motion':{focus:'Compare radius and period when speed changes.',values:[4,1,-1],question:q('At fixed perpendicular B and fixed particle mass and charge, doubling speed changes radius and period how?',['Radius doubles; period unchanged','Both double','Radius unchanged; period halves'],0,'r=mv/(|q|B) is proportional to v, while T=2πm/(|q|B) is independent of v.')},
 capacitors:{focus:'Compare energy at fixed charge as separation changes.',values:[3,1,100],question:q('An isolated charged ideal capacitor retains its charge. Doubling plate separation changes stored energy to:',['Half','Double','Unchanged'],1,'C halves; U=Q²/(2C) therefore doubles.')}
 },
 'TG EAPCET':{
 waves:{focus:'Compute the period from frequency.',values:[1,.5,4],question:q('What is the period of a 4 Hz wave?',['0.25 s','4 s','2 s'],0,'T=1/f=1/4=0.25 s.')},
 'ray-optics':{focus:'Identify the focal-point limiting case.',values:[3,3],question:q('A point object at the focal point of an ideal converging lens produces rays that emerge:',['Converging at 2f','Parallel to one another','Returning to the object'],1,'At u=f, 1/v=0; the image is at infinity and rays from a point emerge parallel.')},
 electrostatics:{focus:'Recognise the force direction for unlike charges.',values:[1,-3,.3],question:q('Two stationary point charges have opposite signs. The electrostatic forces on them are:',['Both to the right','Repulsive','Attractive'],2,'Opposite signs attract; each force points toward the other charge.')},
 'magnetic-motion':{focus:'Calculate radius from speed and perpendicular field.',values:[2,2,1],question:q('For m=1 kg, |q|=1 C, v=2 m/s and B=2 T perpendicular to v, find orbit radius.',['1 m','2 m','4 m'],0,'r=mv/(|q|B)=2/2=1 m.')},
 capacitors:{focus:'Recall the capacitor charge-voltage relation.',values:[1,0,6],question:q('Which equation relates capacitance C, charge Q and voltage V?',['Q=V/C','Q=CV','Q=C/V'],1,'Capacitance is charge magnitude per potential difference: C=Q/V.')}
 },
 'AP EAPCET':{
 waves:{focus:'Calculate wavelength from speed and frequency.',values:[2,1.5,3],question:q('A travelling wave has speed 4.5 m/s and frequency 3 Hz. Find wavelength.',['13.5 m','0.667 m','1.5 m'],2,'λ=v/f=4.5/3=1.5 m.')},
 'ray-optics':{focus:'Calculate real image magnification.',values:[2,6],question:q('A converging lens with f=2 cm has a real object 6 cm away. Find signed magnification.',['−0.5','+0.5','−2'],0,'v=2×6/(6−2)=3 cm, and m=−v/u=−3/6=−0.5.')},
 electrostatics:{focus:'Use Coulomb force in SI units.',values:[1,2,.3],question:q('With k=9×10⁹, charges +1 µC and +2 µC are 0.3 m apart. Find force magnitude.',['0.02 N','0.2 N','2 N'],1,'F=9×10⁹×2×10⁻¹²/0.09=0.2 N.')},
 'magnetic-motion':{focus:'Connect field strength and cyclotron period.',values:[1,4,-1],question:q('For a fixed mass and charge, doubling the uniform perpendicular magnetic field changes the orbit period to:',['Double','Unchanged','Half'],2,'T=2πm/(|q|B), so doubling B halves T.')},
 capacitors:{focus:'Calculate energy at fixed voltage when capacitance changes.',values:[4,0,18],question:q('At fixed battery voltage, halving capacitance changes stored energy to:',['Half','Double','Four times'],0,'U=½CV²; at constant V, energy is proportional to C.')}
 }
};
export const fieldHints:Record<FieldLab,string>={
 waves:'Use v=fλ and T=1/f. The phase changes by 2π per wavelength.',
 'ray-optics':'For a real object use 1/f=1/u+1/v and m=−v/u; negative v is virtual.',
 electrostatics:'Convert µC to C. Force varies as 1/r²; like signs repel, unlike signs attract.',
 'magnetic-motion':'For perpendicular motion use F=|q|vB, r=mv/(|q|B), T=2πm/(|q|B).',
 capacitors:'C=ε₀A/d, Q=CV; choose U=½CV² or U=Q²/(2C) depending on what stays fixed.'
};
