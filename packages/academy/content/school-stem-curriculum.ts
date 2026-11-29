// EDX 23B.2: chapter-level planning registry; topics are Academy labels, not verbatim textbook contents.
import type {Lesson,Question} from './school-stem.ts';
import {gapLinks} from './school-stem-gap-closure.ts';
import {additionalDepthLinks,additionalDepthPrerequisites} from './school-stem-assessment-depth.ts';
import {deeperLinks,deeperPrerequisites} from './school-stem-advanced-depth.ts';
import {completionLinks,completionPrerequisites} from './school-stem-completion-depth.ts';
import {qualityLinks,qualityPrerequisites} from './school-stem-quality-depth.ts';
import {revisionDepthLinks,revisionDepthPrerequisites} from './school-stem-revision-depth.ts';
import {grade6Closure} from './school-stem-closure-grade6.ts';
import {grade7Closure} from './school-stem-closure-grade7.ts';
type BookId='g6-math'|'g6-science'|'g7-math-1'|'g7-math-2'|'g7-science';
type Book={id:BookId;grade:6|7;title:string;source:string;corroboration:string;edition:string;topics:readonly string[];officialChapterNumbers:readonly number[]};
export const books:readonly Book[]=[
 {id:'g6-math',grade:6,title:'Ganita Prakash',source:'https://ciet.ncert.gov.in/activity/grade6',corroboration:'https://ncert.ai/book/ganita-prakash-6/',edition:'2026–27 catalogue; direct prelims unavailable',topics:['Patterns','Lines and angles','Number puzzles','Data displays','Factors and primes','Perimeter and area','Fractions','Geometric construction','Symmetry','Integers'],officialChapterNumbers:[1,2,3,4,5,6,7,8,10]},
 {id:'g6-science',grade:6,title:'Curiosity',source:'https://ciet.ncert.gov.in/activity/grade6',corroboration:'https://ncert.ai/book/curiosity-6/',edition:'2026–27 catalogue; direct prelims unavailable',topics:['Scientific inquiry','Diversity of life','Food and nutrition','Magnets','Length and motion','Material properties','Temperature','Water states','Separating mixtures','Characteristics of life','Natural resources','Space and astronomy'],officialChapterNumbers:[2,3,4,5,6,7,8,9,10,11]},
 {id:'g7-math-1',grade:7,title:'Ganita Prakash Part I',source:'https://ncert.nic.in/textbook/pdf/gegp1ps.pdf',corroboration:'https://ciet.ncert.gov.in/activity/grade7?lang=en',edition:'First edition April 2025; reprint January 2026',topics:['Large numbers','Arithmetic expressions','Decimal place value and operations','Algebraic expressions','Parallel and intersecting lines','Number puzzles','Triangle properties','Fraction operations'],officialChapterNumbers:[1,2,3,4,5,6,7,8]},
 {id:'g7-math-2',grade:7,title:'Ganita Prakash Part II',source:'https://ciet.ncert.gov.in/audio-book/137',corroboration:'https://ncert.philoid.app/book/gegp2',edition:'Official seven-chapter audio listing; chapter topics corroborated by independent 2026–27 catalogues; print edition pending',topics:['Geometric congruence','Integer operations','Common factors and multiples','Further decimal operations','Data and averages','Constructions and tilings','Finding unknown quantities'],officialChapterNumbers:[]},
 {id:'g7-science',grade:7,title:'Curiosity',source:'https://ciet.ncert.gov.in/activity/grade7?lang=en',corroboration:'https://ncert.ai/book/curiosity-7/',edition:'2026–27 catalogue; direct prelims unavailable',topics:['Scientific inquiry','Acids and bases','Electric circuits','Metals and non-metals','Physical and chemical changes','Adolescent development','Heat transfer','Time and motion','Animal life processes','Plant life processes','Light and shadows','Earth, Moon and Sun'],officialChapterNumbers:[2,3,4,5,7,8,9,10]}
];
export const chapters=books.flatMap(b=>b.topics.map((topic,i)=>({id:b.id+'-'+(i+1),bookId:b.id,grade:b.grade,sequence:i+1,topic,source:b.source,sourceStatus:b.officialChapterNumbers.includes(i+1)?'official-topic-checked' as const:'catalogue-provisional' as const})));
export const links:readonly {chapterId:string;lessonId:string;kind:'selected-concept'|'extension'}[]=[
 {chapterId:'g6-math-1',lessonId:'stem-patterns',kind:'selected-concept'},
 {chapterId:'g6-math-6',lessonId:'stem-area',kind:'selected-concept'},
 {chapterId:'g6-math-7',lessonId:'stem-fractions',kind:'selected-concept'},
 {chapterId:'g6-science-1',lessonId:'stem-fair-tests',kind:'selected-concept'},
 {chapterId:'g6-science-2',lessonId:'stem-habitats',kind:'selected-concept'},
 {chapterId:'g6-science-2',lessonId:'stem-germination',kind:'selected-concept'},
 {chapterId:'g6-science-4',lessonId:'stem-magnets',kind:'selected-concept'},
 {chapterId:'g6-science-5',lessonId:'stem-motion',kind:'selected-concept'},
 {chapterId:'g6-science-8',lessonId:'stem-water',kind:'selected-concept'},
 {chapterId:'g6-science-9',lessonId:'stem-mixtures',kind:'selected-concept'},
 {chapterId:'g7-math-1-3',lessonId:'stem-decimals',kind:'selected-concept'},
 {chapterId:'g7-math-1-7',lessonId:'stem-triangle-reasoning',kind:'selected-concept'},
 {chapterId:'g7-science-1',lessonId:'stem-repeat-measurements',kind:'selected-concept'},
 {chapterId:'g7-science-2',lessonId:'stem-indicators',kind:'selected-concept'},
 {chapterId:'g7-science-3',lessonId:'stem-circuit',kind:'selected-concept'},
 {chapterId:'g7-science-10',lessonId:'stem-plant-food',kind:'selected-concept'},
 {chapterId:'g6-math-2',lessonId:'stem-angle-turn',kind:'selected-concept'},
 {chapterId:'g6-math-5',lessonId:'stem-prime-factors',kind:'selected-concept'},
 {chapterId:'g6-science-7',lessonId:'stem-temperature',kind:'selected-concept'},
 {chapterId:'g7-math-1-4',lessonId:'stem-expression',kind:'selected-concept'},
 {chapterId:'g7-science-7',lessonId:'stem-heat',kind:'selected-concept'},
 {chapterId:'g7-science-9',lessonId:'stem-breathing',kind:'selected-concept'},
 ...gapLinks,...additionalDepthLinks,...deeperLinks,...completionLinks,...qualityLinks,...revisionDepthLinks,...grade6Closure.links,...grade7Closure.links
];
export const prerequisites:readonly {lessonId:string;requires:readonly string[]}[]=[
 {lessonId:'stem-decimals',requires:['stem-fractions']},
 {lessonId:'stem-triangle-reasoning',requires:['stem-angle-turn']},
 {lessonId:'stem-expression',requires:['stem-patterns']},
 {lessonId:'stem-heat',requires:['stem-temperature']},
 {lessonId:'stem-repeat-measurements',requires:['stem-fair-tests','stem-motion']},
 {lessonId:'stem-breathing',requires:['stem-habitats']},
 {lessonId:'stem-plant-food',requires:['stem-germination']},
 {lessonId:'stem-gap-integer-products',requires:['stem-gap-signed-number-line']},
 {lessonId:'stem-gap-common-factors',requires:['stem-prime-factors']},
 {lessonId:'stem-gap-decimal-division',requires:['stem-decimals']},
 {lessonId:'stem-gap-data-centre',requires:['stem-gap-data-bars']},
 {lessonId:'stem-gap-balance-equation',requires:['stem-expression']},
 {lessonId:'stem-gap-light-reflection',requires:['stem-angle-turn']},
 {lessonId:'stem-gap-fraction-product',requires:['stem-fractions']},
 ...additionalDepthPrerequisites,...deeperPrerequisites,...completionPrerequisites,...qualityPrerequisites,...revisionDepthPrerequisites,...grade6Closure.prerequisites,...grade7Closure.prerequisites
];
export function chapterInventory(grade:6|7){
 return chapters.filter(c=>c.grade===grade).map(c=>({...c,lessonIds:links.filter(l=>l.chapterId===c.id&&l.kind==='selected-concept').map(l=>l.lessonId),extensionIds:links.filter(l=>l.chapterId===c.id&&l.kind==='extension').map(l=>l.lessonId)}));
}
const q=(id:string,prompt:string,choices:readonly string[],correct:number,explanation:string,level:Question['level']):Question=>({id,prompt,choices,correct,explanation,level});
export const depthLessons:readonly Lesson[]=[
 {id:'stem-angle-turn',pathwayId:'stem-g6-1',title:'Measure angles as turns',explanation:'An angle measures the turn between two rays with a common starting point. A quarter-turn is 90 degrees, a half-turn 180 degrees and a full turn 360 degrees. Ray length does not determine the angle.',example:'A clock hand turning from 12 to 3 makes a clockwise quarter-turn, or 90 degrees.',investigate:'Turn the virtual ray to 45, 90 and 135 degrees. Compare the opening with a right angle.',misconception:'Longer arms do not make an angle larger if their directions stay the same.',model:'angle-turn',questions:[
 q('stem-angle-1','How many degrees are in a half-turn?',['90','180','45','360'],1,'Two quarter-turns make 180 degrees.','understand'),
 q('stem-angle-2','A ray turns from 0 to 120 degrees. What kind of angle is formed?',['Acute','Right','Obtuse','Straight'],2,'120 lies strictly between 90 and 180 degrees.','apply'),
 q('stem-angle-3','Two equal angles are drawn with different arm lengths. Which is greater?',['Neither, their turn is equal','The longer arms','The shorter arms','Cannot decide without measuring length'],0,'The angle depends on directions, not length.','reason')]},
 {id:'stem-prime-factors',pathwayId:'stem-g6-1',title:'Build numbers from factors',explanation:'A factor divides a positive whole number exactly. A prime number has exactly two positive factors, 1 and itself. A composite number greater than 1 has more than two. The number 1 is neither.',example:'12 has factors 1, 2, 3, 4, 6 and 12. Its prime factorisation is 2 × 2 × 3.',investigate:'Arrange 13 and 15 counters into equal rectangular rows. Compare the possible row sizes.',misconception:'Odd numbers are not always prime: 9 has factor 3.',questions:[
 q('stem-prime-1','Which number is prime?',['1','9','15','13'],3,'13 has no positive factors other than 1 and 13.','understand'),
 q('stem-prime-2','Which is a prime factorisation of 18?',['2 × 3 × 3','2 × 9','1 × 18','3 × 6'],0,'2 and 3 are prime and their product is 18.','apply'),
 q('stem-prime-3','Why is 21 a counterexample to all odd numbers being prime?',['21 is even','21 has factors 3 and 7','21 is less than 1','21 has exactly two factors'],1,'21 is odd but composite because 3 × 7 = 21.','reason')]},
 {id:'stem-temperature',pathwayId:'stem-g6-2',title:'Compare temperature using a scale',explanation:'Temperature describes how hot or cold a system is. A thermometer measures temperature using a scale. Compare readings in the same unit and read the instrument at the correct position.',example:'Water at 28 °C is 8 Celsius degrees warmer than water at 20 °C.',investigate:'Compare two sample thermometer readings on paper. Explain why equal-sized scale divisions matter.',misconception:'A larger amount of warm water need not have a higher temperature than a smaller amount.',questions:[
 q('stem-temp-1','Which instrument measures temperature?',['Ruler','Balance','Thermometer','Stopwatch'],2,'A thermometer measures temperature.','understand'),
 q('stem-temp-2','How much higher is 34 °C than 26 °C?',['60 degrees','4 degrees','6 degrees','8 degrees'],3,'34 − 26 = 8 Celsius degrees.','apply'),
 q('stem-temp-3','Two cups of water have the same temperature but different volumes. What follows?',['Their temperatures match, even if the amounts differ','The larger cup must be hotter','The smaller cup must be hotter','Their temperatures cannot match'],0,'Temperature and amount of material are different quantities.','reason')]},
 {id:'stem-expression',pathwayId:'stem-g7-1',title:'Use letters to express a rule',explanation:'A letter can stand for an unknown or varying number. An expression describes a value or calculation without asserting equality. An equation uses an equals sign to relate two expressions.',example:'A notebook costs n rupees. Three notebooks and a ₹5 pen cost 3n + 5 rupees. For n = 20 the total is ₹65.',investigate:'Write rules for the cost of two, three and four identical pencils plus a fixed ₹10 notebook.',misconception:'3n means 3 times n, not 3 plus n.',questions:[
 q('stem-expr-1','What does 4x mean?',['4 + x','4 multiplied by x','4 divided by x','x minus 4'],1,'A number directly beside a variable denotes multiplication.','understand'),
 q('stem-expr-2','Evaluate 2a + 3 for a = 5.',['10','8','13','16'],2,'2 × 5 + 3 = 13.','apply'),
 q('stem-expr-3','Why does 3n + 5 describe many possible totals?',['n can vary','The number 5 varies','It is always equal to 8','Letters cannot stand for numbers'],0,'Different values of n produce different totals.','reason')]},
 {id:'stem-heat',pathwayId:'stem-g7-2',title:'How thermal energy moves',explanation:'Net thermal energy transfers spontaneously from a hotter region to a colder one. Conduction occurs through interactions within materials; convection involves moving fluid; radiation can transfer energy without matter between objects.',example:'A metal spoon in warm soup warms by conduction; moving warm water can carry energy by convection.',investigate:'Compare sketches of a spoon warming and sunshine reaching Earth. Identify the mode of transfer. Do not handle hot liquids.',misconception:'Heat transfer by radiation does not require air or another material medium.',questions:[
 q('stem-heat-1','Which mode can transfer energy through a vacuum?',['Conduction','Convection','Evaporation','Radiation'],3,'Thermal radiation travels as electromagnetic waves.','understand'),
 q('stem-heat-2','A metal spoon warms along its length in soup. What is the main mode along the solid spoon?',['Conduction','Convection','Freezing','Condensation'],0,'Energy transfers through the solid by conduction.','apply'),
 q('stem-heat-3','Why is convection not the main mode inside a stationary solid?',['Solids have no energy','Convection requires bulk movement of fluid','Convection requires sunlight','Solids never warm'],1,'Convection transfers energy via moving fluid, unlike conduction through a solid.','reason')]},
 {id:'stem-breathing',pathwayId:'stem-g7-4',title:'Distinguish breathing and cellular respiration',explanation:'Breathing moves air into and out of the lungs. Gas exchange brings oxygen into the blood and removes carbon dioxide. Cellular respiration releases usable energy from nutrients inside cells; breathing helps supply oxygen for aerobic respiration.',example:'During ordinary activity, muscles need energy; breathing and circulation help supply oxygen and carry away carbon dioxide.',investigate:'Use a labelled diagram to trace air from the nose through the windpipe to lungs. Explain why oxygen must reach cells.',misconception:'Breathing and cellular respiration are related but are not the same process.',model:'breathing-diagram',questions:[
 q('stem-breath-1','Where does breathing move air?',['Into and out of the lungs','Into bones','Into stomach only','Into hair'],0,'The respiratory system moves air into and out of lungs.','understand'),
 q('stem-breath-2','Which gas is taken into blood at the lungs for aerobic respiration?',['Nitrogen only','Carbon dioxide only','Oxygen','Helium'],2,'Oxygen enters blood and is transported to cells.','apply'),
 q('stem-breath-3','Which statement distinguishes cellular respiration from breathing?',['They are identical','Respiration occurs only in the nose','Breathing makes food','Cells release usable energy from nutrients during respiration'],3,'Breathing moves air; cellular respiration releases energy from nutrients.','reason')]}
];
export function angleTurn(degrees:number){
 if(!Number.isInteger(degrees)||degrees<0||degrees>180)throw Error('Angle outside model');
 return {degrees,x:150+105*Math.cos(degrees*Math.PI/180),y:135-105*Math.sin(degrees*Math.PI/180),kind:degrees===0?'zero':degrees<90?'acute':degrees===90?'right':degrees<180?'obtuse':'straight'};
}
