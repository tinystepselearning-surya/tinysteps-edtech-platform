import type {Programme,Question} from './exam-practice.ts';
export type CalculusLab='functions'|'limits'|'differentiation'|'integration'|'complex';
export const calculusLabs=[
 {id:'functions',title:'Function transformations',subject:'Mathematics',topic:'Functions'},
 {id:'limits',title:'Limits and continuity',subject:'Mathematics',topic:'Limits and continuity'},
 {id:'differentiation',title:'Tangents and differentiation',subject:'Mathematics',topic:'Differential calculus'},
 {id:'integration',title:'Definite integration',subject:'Mathematics',topic:'Integral calculus'},
 {id:'complex',title:'Complex number plane',subject:'Mathematics',topic:'Complex numbers'}
] as const;
const q=(question:string,options:string[],answer:number,explanation:string):Question=>({question,options,answer,explanation});
type Entry={focus:string;values:readonly number[];question:Question};
export const calculusScenarios:Record<Programme,Record<CalculusLab,Entry>>={
 'JEE Main':{
 functions:{focus:'Translate and stretch an absolute-value graph.',values:[1,1,-1],question:q('Where is the vertex of y=|x−1|−1?',['(−1,1)','(1,−1)','(1,1)'],1,'The vertex of a|x−h|+k is (h,k), here (1,−1).')},
 limits:{focus:'Approach a removable hole from both sides.',values:[0,1,1,1],question:q('For f(x)=x+1 when x≠1, what is the limit as x approaches 1?',['Undefined','1','2'],2,'Both sides approach 2 even though f(1) is not defined.')},
 differentiation:{focus:'Compare secant and tangent slopes as separation decreases.',values:[1,1],question:q('For f(x)=x²/2, what is the tangent slope at x=1?',['0.5','1','2'],1,'f′(x)=x, so f′(1)=1.')},
 integration:{focus:'Compare midpoint rectangles with exact area under x².',values:[0,0,2,4],question:q('Evaluate the definite integral of x² from 0 to 2.',['4','8/3','2'],1,'The antiderivative is x³/3, giving (8−0)/3=8/3.')},
 complex:{focus:'Plot real and imaginary parts and measure modulus.',values:[3,2],question:q('What is |3+2i|?',['5','√13','13'],1,'The modulus is √(3²+2²)=√13.')}
 },
 'JEE Advanced':{
 functions:{focus:'Relate reflection and translation to the range.',values:[-2,1,2],question:q('What is the range of y=−2|x−1|+2?',['y≥2','All real y','y≤2'],2,'The absolute value is nonnegative, so −2|x−1|≤0. The maximum is 2.')},
 limits:{focus:'Compare unequal one-sided limits at a jump.',values:[1,0,1,1],question:q('At x=0, a function approaches 1 from the left and 2 from the right. Does its two-sided limit exist?',['Yes, 1','No','Yes, 1.5'],1,'A finite two-sided limit requires equal one-sided limits.')},
 differentiation:{focus:'Derive the exact secant error for a quadratic.',values:[-1,2],question:q('For f(x)=x²/2, a forward secant from x to x+h has slope:',['x+h','x+h/2','2x+h'],1,'The quotient ((x+h)²−x²)/(2h) simplifies to x+h/2.')},
 integration:{focus:'Distinguish signed integral from total geometric area.',values:[1,-2,2,6],question:q('For y=x on [−2,2], what are the signed integral and geometric area?',['0 and 4','4 and 0','0 and 0'],0,'The negative and positive triangular signed areas cancel, while their magnitudes sum to 4.')},
 complex:{focus:'Relate multiplication by i to rotation and modulus.',values:[2,-3],question:q('If z=2−3i, what is iz?',['−3+2i','3+2i','2+3i'],1,'i(2−3i)=2i−3i²=3+2i, a 90° counterclockwise rotation.')}
 },
 'TG EAPCET':{
 functions:{focus:'Recognise horizontal and vertical shifts.',values:[1,-2,1],question:q('The vertex of y=|x+2|+1 is:',['(2,1)','(−2,1)','(−2,−1)'],1,'Write x+2 as x−(−2), so h=−2 and k=1.')},
 limits:{focus:'Read a common limit from the two sides.',values:[0,-1,.5,.5],question:q('What is the limit of x+1 as x approaches −1?',['0','1','−2'],0,'A linear expression is continuous, so substitute −1 to get 0.')},
 differentiation:{focus:'Read the derivative at a negative x-coordinate.',values:[-2,1],question:q('If y=x²/2, what is dy/dx at x=−2?',['2','−2','0'],1,'dy/dx=x, hence −2.')},
 integration:{focus:'Calculate area under a simple positive function.',values:[0,0,1,3],question:q('Evaluate the integral of x² from 0 to 1.',['1','1/2','1/3'],2,'The antiderivative x³/3 gives 1/3.')},
 complex:{focus:'Identify the conjugate of a plotted number.',values:[1,3],question:q('The conjugate of 1+3i is:',['−1+3i','1−3i','−1−3i'],1,'Conjugation preserves the real part and reverses the imaginary part.')}
 },
 'AP EAPCET':{
 functions:{focus:'Evaluate a transformed absolute-value function.',values:[2,0,-2],question:q('For f(x)=2|x|−2, what is f(−2)?',['−6','2','6'],1,'|−2|=2, so f(−2)=4−2=2.')},
 limits:{focus:'Distinguish one-sided limits at a discontinuity.',values:[1,1,.5,1],question:q('For f(x)=x+1 left of 1 and x+2 right of 1, the right-hand limit at 1 is:',['1','2','3'],2,'Use the right-side branch x+2, which approaches 3.')},
 differentiation:{focus:'Compare horizontal tangent and forward secant.',values:[0,2],question:q('For f(x)=x²/2, what is the tangent slope at x=0?',['0','1','2'],0,'f′(x)=x, so the tangent at the origin is horizontal.')},
 integration:{focus:'Calculate signed area of a linear function.',values:[1,-2,1,4],question:q('Evaluate the integral of x from −2 to 1.',['3/2','−3/2','5/2'],1,'Use x²/2 at the endpoints: 1/2−2=−3/2.')},
 complex:{focus:'Connect modulus and principal argument.',values:[0,2],question:q('What is the principal argument of 2i?',['0°','90°','180°'],1,'The number lies on the positive imaginary axis, at 90° from the positive real axis.')}
 }
};
export const calculusHints:Record<CalculusLab,string>={functions:'Read h and k from a|x−h|+k; the sign of a determines the opening direction.',limits:'Compare the two one-sided limits, not the value at the approach point.',differentiation:'For x²/2, the tangent slope is x and the forward secant slope is x+h/2.',integration:'Use the antiderivative for signed area; for geometric area count both sides positively.',complex:'Plot real part horizontally and imaginary part vertically. Multiplication by i rotates 90° counterclockwise.'};
