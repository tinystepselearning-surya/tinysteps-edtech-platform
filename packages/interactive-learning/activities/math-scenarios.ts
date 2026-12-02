import type {Programme,Question} from './exam-practice.ts';
import {calculusScenarios,calculusHints,type CalculusLab} from './calculus-scenarios.ts';
import {expansionMathScenarios,expansionMathHints,type ExpansionMathLab} from './math-expansion-scenarios.ts';
export type MathLab=ExpansionMathLab|CalculusLab|'vectors'|'trigonometry'|'straight-lines'|'circles'|'conics';
export const mathLabs=[
 {id:'vectors',title:'Vector addition',subject:'Mathematics',topic:'Vectors'},
 {id:'trigonometry',title:'Unit circle and trigonometry',subject:'Mathematics',topic:'Trigonometric functions'},
 {id:'straight-lines',title:'Straight lines',subject:'Mathematics',topic:'Coordinate geometry'},
 {id:'circles',title:'Circle geometry',subject:'Mathematics',topic:'Circles'},
 {id:'conics',title:'Conic sections',subject:'Mathematics',topic:'Conic sections'}
] as const;
const q=(question:string,options:string[],answer:number,explanation:string):Question=>({question,options,answer,explanation});
type Entry={focus:string;values:readonly number[];question:Question};
export const mathScenarios:Record<Programme,Record<MathLab,Entry>>={
 'JEE Main':{
 ...calculusScenarios['JEE Main'],...expansionMathScenarios['JEE Main'],
 vectors:{focus:'Construct the resultant of perpendicular vectors.',values:[3,0,0,2],question:q('A = (3,0), B = (0,2). What is |A + B|?',['5','√13','√5'],1,'A + B = (3,2), so its magnitude is √(9+4) = √13.')},
 trigonometry:{focus:'Relate the unit-circle point to sine and cosine.',values:[30],question:q('At θ = 30°, what is sin θ?',['1/2','√3/2','1'],0,'The vertical coordinate of the unit-circle point is sin 30° = 1/2.')},
 'straight-lines':{focus:'Calculate slope and intercept from two points.',values:[-2,2],question:q('Find the slope of the line through (−4,−2) and (4,2).',['2','1/2','−1/2'],1,'Slope = (2 − (−2))/(4 − (−4)) = 4/8 = 1/2.')},
 circles:{focus:'Translate a circle and identify its equation.',values:[1,-1,2],question:q('Which equation represents centre (1,−1) and radius 2?',['(x+1)²+(y−1)²=4','(x−1)²+(y+1)²=4','(x−1)²+(y+1)²=2'],1,'Use (x−h)²+(y−k)²=r² with h=1, k=−1, r=2.')},
 conics:{focus:'Compare foci and eccentricity of ellipse, hyperbola and parabola.',values:[4,3],question:q('For x²/16 + y²/9 = 1, what is the focal distance from the centre?',['5','√7','7'],1,'For a horizontal ellipse c²=a²−b²=16−9=7, hence c=√7.')}
 },
 'JEE Advanced':{
 ...calculusScenarios['JEE Advanced'],...expansionMathScenarios['JEE Advanced'],
 vectors:{focus:'Change vectors to investigate orthogonality and dot product.',values:[2,1,-1,2],question:q('A=(2,1), B=(−1,2). Which statement is true?',['A·B=0 and |A|=|B|','A·B=5','A and B are parallel'],0,'Dot product = −2+2=0; both magnitudes are √5. They are perpendicular.')},
 trigonometry:{focus:'Compare signs and ratios across quadrants.',values:[150],question:q('For θ=150°, which pair (sin θ, cos θ) is correct?',['(−1/2, √3/2)','(1/2, −√3/2)','(−1/2, −√3/2)'],1,'150° is in quadrant II, with reference angle 30°; sine is positive, cosine negative.')},
 'straight-lines':{focus:'Connect slope to perpendicular-line conditions.',values:[-1,3],question:q('The line through (−4,−1) and (4,3) is perpendicular to a line with slope:',['2','−2','−1/2'],1,'Original slope is 4/8=1/2. The perpendicular slope is its negative reciprocal, −2.')},
 circles:{focus:'Relate centre distance and radius to the origin.',values:[3,0,3],question:q('A circle has centre (3,0), radius 3. Which is true?',['Origin is strictly inside','Origin lies on the circle','Origin is outside'],1,'Distance from centre to origin equals 3, exactly the radius.')},
 conics:{focus:'Compare eccentricity using focal and semi-axis relations.',values:[3,2],question:q('For an ellipse with a=3 and b=2, what is e²?',['4/9','5/9','13/9'],1,'e²=(a²−b²)/a²=(9−4)/9=5/9.')}
 },
 'TG EAPCET':{
 ...calculusScenarios['TG EAPCET'],...expansionMathScenarios['TG EAPCET'],
 vectors:{focus:'Read vector components and calculate magnitude.',values:[3,0,0,0],question:q('What is the magnitude of (3,0)?',['0','3','9'],1,'Magnitude = √(3²+0²)=3.')},
 trigonometry:{focus:'Read standard trigonometric values.',values:[60],question:q('What is cos 60°?',['1','√3/2','1/2'],2,'The horizontal unit-circle coordinate at 60° is 1/2.')},
 'straight-lines':{focus:'Recognise the y-intercept of a line.',values:[1,3],question:q('What is the y-intercept of the line through (−4,1) and (4,3)?',['1','2','3'],1,'At x=0 the ordinate is the average of 1 and 3, which is 2.')},
 circles:{focus:'Read radius and calculate area.',values:[0,0,2],question:q('What is the area of a circle of radius 2?',['2π','4π','8π'],1,'Area = πr² = 4π.')},
 conics:{focus:'Identify the eccentricity of a parabola.',values:[2,1],question:q('What is the eccentricity of a parabola?',['0','1','2'],1,'A parabola has eccentricity 1. Select Parabola in the lab.')}
 },
 'AP EAPCET':{
 ...calculusScenarios['AP EAPCET'],...expansionMathScenarios['AP EAPCET'],
 vectors:{focus:'Calculate a dot product from components.',values:[1,2,2,1],question:q('Find (1,2)·(2,1).',['3','4','5'],1,'Dot product = 1×2 + 2×1 = 4.')},
 trigonometry:{focus:'Investigate tangent as a ratio.',values:[45],question:q('What is tan 45°?',['0','1','√3'],1,'sin 45° and cos 45° are equal and nonzero, so their ratio is 1.')},
 'straight-lines':{focus:'Calculate the x-intercept from slope and intercept.',values:[-1,3],question:q('What is the x-intercept of y=x/2+1?',['−2','1','2'],0,'Set y=0: x/2=−1, hence x=−2.')},
 circles:{focus:'Find circumference from radius.',values:[-2,1,3],question:q('What is the circumference of a circle with radius 3?',['3π','6π','9π'],1,'Circumference = 2πr = 6π.')},
 conics:{focus:'Relate the parabola parameter to its latus rectum.',values:[2,2],question:q('What is the length of the latus rectum of y²=8x?',['2','4','8'],2,'Compare y²=4ax: a=2. The latus rectum length is 4a=8.')}
 }
};
export const mathHints:Record<MathLab,string>={...calculusHints,...expansionMathHints,vectors:'Add corresponding components; use the dot product to relate directions.',trigonometry:'The unit-circle point is (cos θ, sin θ). Consider the quadrant.', 'straight-lines':'Use rise over run; set x or y to zero for intercepts.',circles:'Use the centre-radius equation and distinguish radius from diameter.',conics:'Compare the standard equation with its semi-axis or focal parameter.'};
