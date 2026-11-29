// Independent AI re-solve of the 25 mathematics starter chapters, based on question prompts.
import {chapterBankItems} from './school-stem-chapter-bank.ts';
type Ref=[answer:string,reason:string];
type Row=[chapterId:string,Ref,Ref,Ref];
const rows:Row[]=[
['g6-math-1',['Add 3','Each adjacent difference is 3.'],['17','2+5×3=17.'],['The terms are successive square numbers','The listed terms are 1² through 4²; the proposed continuation is 5².']],
['g6-math-2',['One endpoint and an unbounded direction','A ray has an origin and extends without a second endpoint.'],['90°','35+55=90.'],['Obtuse','40+65=105, strictly between 90 and 180.']],
['g6-math-3',['727','Its reversed digits are 727.'],['1,300','49 below 1349 versus 51 above.'],['353','First and last digits match, middle differs.']],
['g6-math-4',['How often each value or category occurs','Frequency counts occurrences.'],['16','7+5+4=16.'],['The numerical scale before comparing bar heights','Truncation changes the apparent bar-length ratio.']],
['g6-math-5',['35','35=5×7.'],['75','75=3×25=5×15.'],['Both primes are odd; odd plus odd is even','All primes above 2 are odd, and (2a+1)+(2b+1)=2(a+b+1).']],
['g6-math-6',['Area of a floor','Area has units of length squared.'],['36 m²','9×4=36.'],['The square','36 versus 20 square units, perimeters both 24.']],
['g6-math-7',['7/7','Seven of seven equal parts make one.'],['12','18/3×2=12.'],['The first','2/5=4/10 > 3/10.']],
['g6-math-8',['Distance from the centre','A fixed radius defines the locus.'],['7 cm','14/2=7.'],['Points may have different distances from the centre','A variable radius violates the fixed-distance condition.']],
['g6-math-9',['A','For the specified conventional symmetric block shape, A reflects vertically.'],['3 cm right','Reflection reverses signed perpendicular displacement.'],['A square has equal adjacent sides','A diagonal reflection swaps adjacent sides; unequal lengths cannot coincide.']],
['g6-math-10',['−1','−1 lies to the right of −4.'],['4','−2+6=4.'],['5°C','2−(−3)=5.']],
['g7-math-1-1',['10,000,000','1 crore=100 lakh=100×100,000.'],['30','3,000,000/100,000=30.'],['They are equal','Removing commas gives 250000 in both.']],
['g7-math-1-2',['Division','Division has precedence over addition.'],['11','20−9=11.'],['7 × 4 + 7 × 2','7×6=42 and 28+14=42; distributivity.']],
['g7-math-1-3',['Eight hundredths','2.083=2+8/100+3/1000.'],['0.48','12/10×4/10=48/100.'],['It is one fifth of 3.5','0.2=1/5.']],
['g7-math-1-4',['2n − 5','Double n then subtract five.'],['22','4×6−2=24−2=22.'],['3a + 6','Multiply each term by three.']],
['g7-math-1-5',['Parallel','Distinct coplanar lines with no intersection are parallel.'],['68°','180−112=68.'],['47°','Corresponding angles match on parallel lines.']],
['g7-math-1-6',['Equal row, column and main-diagonal sums','This is the standard magic-square line constraint.'],['9','34−12−5−8=9.'],['It fails the standard magic-square condition','A main diagonal is a required line.']],
['g7-math-1-7',['Three','There are three vertices.'],['65°','180−45−70=65.'],['They are equal','An isosceles triangle has equal base angles.']],
['g7-math-1-8',['7/3','The product with 3/7 is one.'],['1/4','15/60=1/4.'],['Two groups of one third fit in two thirds','(2/3)/(1/3)=2.']],
['g7-math-2-1',['Rotation','Rotation preserves all distances.'],['SSS','Both unordered side sets are 5,5,8.'],['No, corresponding side lengths differ','4,4,4 and 3,4,5 have distinct side multisets.']],
['g7-math-2-2',['Negative','Opposite nonzero signs give a negative quotient.'],['8','−56/−7=8.'],['24','−12×−2=24.']],
['g7-math-2-3',['24','24=6×4=8×3.'],['10','20=2²×5, 30=2×3×5; shared product is 10.'],['36 is their least positive common multiple','LCM(9,12)=2²×3²=36.']],
['g7-math-2-4',['Multiply both by the same nonzero number','(ka)/(kb)=a/b for nonzero k,b.'],['7','63/9=7.'],['8 pieces','48/6=8.']],
['g7-math-2-5',['Mode','Mode identifies a most frequent value.'],['5','Ordered values 1,4,6,9 have middle mean (4+6)/2.'],['It is less affected by the unusually high value','Median is 11 and does not change if 57 increases.']],
['g7-math-2-6',['Square','Four right angles fill a vertex and equal square edges tile the plane.'],['6','360/60=6.'],['Their curved boundaries cannot meet edge-to-edge over a region','Equal nonoverlapping circular discs leave interstitial gaps.']],
['g7-math-2-7',['They have the same value','Equality compares values rather than notation.'],['7','(18−4)/2=7.'],['x = 6','15−9=6.']]
];
export const mcqReferenceReviews=rows.flatMap(([chapterId,...refs])=>refs.map(([answer,reason],i)=>({itemId:'stem-bank-'+chapterId+'-'+(i+1),chapterId,answer,reason})));
export function starterMathAudit(){return mcqReferenceReviews.map(ref=>{const q=chapterBankItems.find(x=>x.id===ref.itemId);return {...ref,stored:q?.choices[q.correct],match:q?.choices[q.correct]===ref.answer,uniqueChoice:q?.choices.filter(c=>c===ref.answer).length===1};});}
