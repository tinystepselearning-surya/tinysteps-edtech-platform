import type {Programme,ExamLab} from './exam-practice.ts';
import type {MathLab} from './math-scenarios.ts';
import type {PhysicsLab} from './physics-scenarios.ts';
import type {CompletionPhysicsLab} from './physics-completion-scenarios.ts';
import type {ExpansionPhysicsLab} from './physics-expansion-scenarios.ts';
import type {FieldLab} from './field-scenarios.ts';
import type {ChemistryLab} from './chemistry-scenarios.ts';
import type {PhysicalLab} from './physical-scenarios.ts';
import type {BiologyLab} from './neet-scenarios.ts';
type Scenario={focus:Record<Exclude<ExamLab,BiologyLab|MathLab|PhysicsLab|FieldLab|ChemistryLab|PhysicalLab|ExpansionPhysicsLab|CompletionPhysicsLab>,string>;quadratic:readonly [number,number,number];projectile:readonly [number,number];dilution:readonly [number,number];force:number;energy:readonly [number,number];collision:readonly [number,number,number,number,number];circuit:readonly ['series'|'parallel',number]};
export const programmeFocus:Record<Programme,string>={
 'JEE Main':'Connect concepts, formulas and numerical application.',
 'JEE Advanced':'Explore linked conditions, compare cases and justify reasoning.',
 'TG EAPCET':'Practise direct concept recognition and formula application.',
 'AP EAPCET':'Apply concepts to distinct numerical cases and check results.'
};
export const examScenarios:Record<Programme,Scenario>={
 'JEE Main':{focus:{math:'Find when two real roots become equal.',physics:'Find the launch angle for maximum range.',chemistry:'Dilute 100 mL of 1 M solution to 250 mL.',friction:'Compare the static limit and acceleration after breakaway.',energy:'Compare height and final speed.',collision:'Observe equal-mass elastic velocity exchange.',circuit:'Compare series and parallel current.'},quadratic:[1,-4,3],projectile:[30,20],dilution:[100,1],force:16,energy:[2,3],collision:[2,2,4,0,1],circuit:['series',6]},
 'JEE Advanced':{focus:{math:'Find the interval of c giving two positive distinct roots.',physics:'Compare heights at 30° and 60° with equal range.',chemistry:'Track solute conservation through a two-step calculation.',friction:'Relate acceleration, displacement and work by friction.',energy:'Compare kinetic energy at intermediate heights.',collision:'Apply momentum and restitution together.',circuit:'Compare power at fixed voltage across two topologies.'},quadratic:[1,-4,5],projectile:[60,20],dilution:[200,2],force:40,energy:[3,4],collision:[2,2,4,-2,.5],circuit:['series',3]},
 'TG EAPCET':{focus:{math:'Identify a repeated root using the discriminant.',physics:'Calculate time of flight from vertical velocity.',chemistry:'Find molarity after dilution to 400 mL.',friction:'Find actual static friction below its limit.',energy:'Calculate gravitational potential energy.',collision:'Calculate signed linear momentum.',circuit:'Add resistances in series.'},quadratic:[2,-4,2],projectile:[30,20],dilution:[100,2],force:16,energy:[2,3],collision:[3,2,2,0,1],circuit:['series',2]},
 'AP EAPCET':{focus:{math:'Verify the sum of roots from coefficients.',physics:'Calculate range at a 45° launch.',chemistry:'Convert volume and molarity into moles.',friction:'Calculate acceleration with kinetic friction.',energy:'Find final speed after a 2 m descent.',collision:'Find the common velocity of sticking carts.',circuit:'Calculate total current for unequal parallel branches.'},quadratic:[1,-6,5],projectile:[45,20],dilution:[200,1.5],force:32,energy:[2,2],collision:[2,2,4,0,0],circuit:['parallel',12]}
};
