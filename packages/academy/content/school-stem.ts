// EDX 23A–B. Academy-authored scope; chapter references are partial, not faculty approval.
import {expansionLessons} from './school-stem-expansion.ts';
import {depthLessons} from './school-stem-curriculum.ts';
import {gapLessons} from './school-stem-gap-closure.ts';
import {additionalDepthLessons} from './school-stem-assessment-depth.ts';
import {deeperLessons} from './school-stem-advanced-depth.ts';
import {completionLessons} from './school-stem-completion-depth.ts';
import {qualityLessons} from './school-stem-quality-depth.ts';
import {revisionDepthLessons} from './school-stem-revision-depth.ts';
import {grade6Closure} from './school-stem-closure-grade6.ts';
import {grade7Closure} from './school-stem-closure-grade7.ts';
export const grades=[6,7,8,9,10] as const;
export type Grade=typeof grades[number];
export const subjects=['Mathematics','Physics','Chemistry','Biology','Scientific Reasoning','Logical Thinking'] as const;
export type Subject=typeof subjects[number];
export const curriculumSources=[
 {id:'ncert',url:'https://www.ncert.nic.in/',scope:'NCF-SE 2023 and current textbook notices; verify edition and chapter before claiming alignment'},
 {id:'ncert-6-math',url:'https://ncert.nic.in/textbook.php?fegp1=4-10',scope:'Grade 6 Ganita Prakash textbook listing'},
 {id:'ncert-7-math',url:'https://ncert.nic.in/textbook.php?gegp1=0-11',scope:'Grade 7 Ganita Prakash textbook listing'},
 {id:'ncert-8-math',url:'https://ncert.nic.in/textbook.php?hegp1=4-7',scope:'Grade 8 Ganita Prakash textbook listing'},
 {id:'cbse-2026-27',url:'https://cbseacademic.nic.in/curriculum_2027.html',scope:'Separate Class IX and X mathematics and science curricula for 2026–27'}
] as const;
const themes:Record<Grade,readonly string[]>={
 6:['Number sense, fractions, patterns and measurement','Measuring motion, temperature and magnets','Materials, mixtures and changes','Living things, habitats and food','Observation, prediction and fair comparisons','Patterns, classification and explaining rules'],
 7:['Decimals, fractions, expressions and geometry','Motion, heat and simple circuits','Acids, bases, materials and chemical changes','Plant nutrition, respiration and ecosystems','Variables, repeat measurements and evidence','Sequences, constraints and multiple strategies'],
 8:['Rational numbers, proportional reasoning, algebra and data','Force, pressure, sound and electricity','Particles, solutions and material properties','Cells, microbes and interdependence','Graph interpretation and model limitations','Deduction, counterexamples and systematic search'],
 9:['Number systems, algebra, geometry and statistics','Motion, forces, energy and waves','Matter, atoms and chemical representations','Cells, tissues and diversity','Measurement uncertainty, graphs and causal claims','Proof, estimation and multi-step reasoning'],
 10:['Algebra, coordinate geometry, trigonometry and probability','Light, electricity and magnetism','Chemical reactions, acids and bases, materials','Life processes, inheritance and ecosystems','Experimental design and evaluating claims','Transfer, proof and comparing solution paths']
};
export const pathways=grades.flatMap(grade=>subjects.map((subject,i)=>({id:'stem-g'+grade+'-'+(i+1),grade,subject,theme:themes[grade][i],mappingStatus:'proposed' as const,sourceId:grade>=9?'cbse-2026-27':'ncert',role:i>=4?'academy-enrichment':'school-concept'})));
export type Question={id:string;prompt:string;choices:readonly string[];correct:number;explanation:string;level:'understand'|'apply'|'reason'};
export type Lesson={id:string;pathwayId:string;title:string;explanation:string;example:string;investigate:string;misconception:string;questions:readonly Question[];model?:'fraction-strip'|'simple-circuit'|'angle-turn'|'breathing-diagram'|'equation-balance'|'reflection-ray'|'rectangle-grid'|'speed-journey'|'number-line-moves'|'data-outlier'|'fraction-product-grid'|'ruler-offset'|'shadow-geometry'|'distance-time-graph'|'factor-array'|'magnetic-poles'|'water-budget'|'litmus-reference'|'moon-phase'|'triangle-sum'|'thermal-equilibrium'};
const q=(id:string,prompt:string,choices:readonly string[],correct:number,explanation:string,level:Question['level']):Question=>({id,prompt,choices,correct,explanation,level});
export const lessons:readonly Lesson[]=[
 {id:'stem-fractions',pathwayId:'stem-g6-1',title:'Fractions of the same whole',explanation:'A fraction describes equal parts of a whole. The denominator tells how many equal parts make the whole; the numerator tells how many are selected.',example:'If a strip has 8 equal sections and 3 are coloured, the coloured fraction is 3/8. Each section is 1/8 of the same strip.',investigate:'Make two equal paper strips. Fold one into halves and the other into quarters. Compare one half with two quarters.',misconception:'A larger denominator does not always mean a larger fraction. For the same whole, one eighth is smaller than one fourth.',model:'fraction-strip',questions:[
 q('stem-fractions-1','A strip is divided into 6 equal sections. Four are shaded. Which fraction describes the shaded part?',['4/6','6/4','2/6','4/10'],0,'Four selected parts out of six equal parts gives 4/6.','understand'),
 q('stem-fractions-2','Two equal-sized cakes are cut into 4 and 8 equal slices. Which portions have equal size?',['1/4 and 1/8','2/4 and 4/8','3/4 and 3/8','1/4 and 4/8'],1,'Two fourths and four eighths each cover half of the same-sized whole.','apply'),
 q('stem-fractions-3','Mira ate half of a small apple. Dev ate half of a large apple. Must they have eaten equal amounts?',['Yes, always','Yes, if both are apples','No, the wholes have different sizes','No, halves are never equal'],2,'Fractions can match even when the actual amounts differ, because the wholes differ in size.','reason')]},
 {id:'stem-motion',pathwayId:'stem-g6-2',title:'Measuring movement fairly',explanation:'Distance tells how much ground an object covers. To compare movement, use a consistent unit and account for the time taken.',example:'A toy car travels 60 cm in 3 seconds. A second travels 40 cm in 3 seconds. The first covers more distance in the same time.',investigate:'Roll a toy car across a clear floor twice. Mark the start and finish and measure both runs with the same ruler.',misconception:'The car travelling farthest is not necessarily fastest if the travel times differ.',questions:[
 q('stem-motion-1','Which tool measures the distance a toy car travels?',['Thermometer','Ruler','Clock','Balance'],1,'A ruler measures length; a clock measures time.','understand'),
 q('stem-motion-2','A moves 80 cm and B moves 50 cm in the same time. Which covers more distance per second?',['B','Both equal','A','Impossible to compare'],2,'Equal times allow direct comparison of distances.','apply'),
 q('stem-motion-3','Why record travel time as well as distance?',['To change the unit of length','To find the colour','To make distance larger','To compare how quickly objects move'],3,'Distance alone cannot establish how quickly a journey occurred.','reason')]},
 {id:'stem-mixtures',pathwayId:'stem-g6-3',title:'Choosing a way to separate a mixture',explanation:'Mixtures can often be separated using differences in the properties of their components, such as size or attraction to a magnet.',example:'A sieve can separate large pebbles from fine sand if its holes allow the sand through but retain the pebbles.',investigate:'Use dry rice and large clean pebbles with a suitable sieve, or sort them by hand. Do not taste the mixture.',misconception:'A sieve cannot separate dissolved salt from water just because salt began as solid grains.',questions:[
 q('stem-mixtures-1','Which property does a sieve mainly use?',['Colour','Temperature','Particle size','Smell'],2,'Particles smaller than the holes may pass through while larger ones are retained.','understand'),
 q('stem-mixtures-2','Which method can separate iron paper clips from dry sand?',['A paper towel','A thermometer','A clock','A magnet'],3,'Iron clips are attracted to a magnet; ordinary sand usually is not strongly attracted.','apply'),
 q('stem-mixtures-3','Why does sieving not remove dissolved salt from water?',['Dissolved particles pass with the water through the sieve','Salt becomes a magnet','Water becomes solid','Salt always floats'],0,'Dissolved salt is distributed in the water at a scale much smaller than sieve holes.','reason')]},
 {id:'stem-habitats',pathwayId:'stem-g6-4',title:'Living things and their needs',explanation:'A habitat is the place where an organism lives. Different living things have different needs and features that help them survive in their surroundings.',example:'A cactus stores water in its thick stem and has features that reduce water loss, useful in dry habitats.',investigate:'Observe two local plants without damaging them. Compare leaf size and where each grows; suggest a question to investigate.',misconception:'Not every plant needs the same amount of water, but all plants need suitable conditions to survive.',questions:[
 q('stem-habitats-1','What is a habitat?',['Only a nest','The place where an organism lives','A type of leaf','A kind of food'],1,'A habitat includes the surroundings in which an organism lives.','understand'),
 q('stem-habitats-2','Which feature helps a cactus store water?',['A thick stem','Long feathers','Gills','A shell'],0,'A thick succulent stem can store water for dry periods.','apply'),
 q('stem-habitats-3','Two plants grow in different spots. Can location alone prove why their leaves differ?',['Yes, always','Yes, if one is taller','No, species and other conditions may differ','No, leaves never differ'],2,'A comparison alone does not isolate a cause; species and conditions can both affect leaves.','reason')]},
 {id:'stem-fair-tests',pathwayId:'stem-g6-5',title:'Make a fair comparison',explanation:'A fair test changes one chosen factor and keeps other relevant conditions as similar as possible. Repeat observations to check consistency.',example:'To compare how quickly two identical paper boats absorb water, use the same water depth and compare them over the same time.',investigate:'Predict which of two paper shapes will fall more slowly. Use equal paper sheets and release from the same height without pushing; repeat.',misconception:'One surprising result is not enough to conclude that a prediction is always correct.',questions:[
 q('stem-fair-1','What should you change when testing the effect of paper shape?',['Paper shape','Every condition','Only the observer','Nothing'],0,'Change the factor under investigation: shape.','understand'),
 q('stem-fair-2','Which condition should be kept the same for a paper drop comparison?',['The result','Release height','The chosen shape','The prediction'],1,'Using the same height helps isolate the effect of the shape.','apply'),
 q('stem-fair-3','Why repeat the drop several times?',['To guarantee the prediction','To eliminate every possible error','To check whether results are consistent','To change the material'],2,'Repeats help reveal variability and whether an observation is consistent.','reason')]},
 {id:'stem-patterns',pathwayId:'stem-g6-6',title:'Find and explain a pattern',explanation:'A pattern has a rule that relates its parts. More than one rule may fit a short sequence; explain your proposed rule and check it against every given term.',example:'In 3, 6, 9, 12, one simple rule is to add 3 each time. That rule predicts 15 next.',investigate:'Make a row of dots with 2, 4, 6 and 8 dots. Draw the next row and describe the rule in words.',misconception:'Finding a plausible next term does not prove that no other rule can fit the sequence.',questions:[
 q('stem-patterns-1','Using the rule add 4, what follows 4, 8, 12?',['13','14','15','16'],3,'12 plus 4 gives 16.','understand'),
 q('stem-patterns-2','A pattern starts at 20 and subtracts 3 each time. What is its third term?',['14','17','11','23'],0,'20, 17, 14: subtract 3 twice.','apply'),
 q('stem-patterns-3','Why explain the rule rather than only state the next term?',['Because a term has no value','Because the rule shows your reasoning and can be checked','Because all patterns have one rule','Because checking is unnecessary'],1,'A proposed rule can be tested against the given terms and used for predictions.','reason')]}
 ,...expansionLessons,...depthLessons,...gapLessons,...additionalDepthLessons,...deeperLessons,...completionLessons,...qualityLessons,...revisionDepthLessons,...grade6Closure.lessons,...grade7Closure.lessons
];
export function fractionStrip(parts:number,selected:number){
 if(!Number.isInteger(parts)||parts<2||parts>12||!Number.isInteger(selected)||selected<0||selected>parts)throw Error('Invalid equal-part model input');
 return {parts,selected,cells:Array.from({length:parts},(_,i)=>i<selected),proportion:selected/parts};
}
export function lessonsFor(grade:Grade){return lessons.filter(l=>pathways.some(p=>p.id===l.pathwayId&&p.grade===grade));}
