import {completionPhysicsScenarios} from './physics-completion-scenarios.ts';
import {expansionBiologyScenarios,type ExpansionBiologyLab} from './biology-expansion-scenarios.ts';
import {expansionChemistryScenarios} from './chemistry-expansion-scenarios.ts';
import {expansionPhysicsScenarios} from './physics-expansion-scenarios.ts';
import type {Question} from './exam-practice.ts';
export type PhysiologyLab='circulation'|'respiration'|'digestion'|'excretion'|'neural-coordination';
export const physiologyLabs=[
{id:'circulation',title:'Heart and double circulation',subject:'Biology',topic:'Body fluids and circulation'},
{id:'respiration',title:'Breathing mechanics and pressure',subject:'Biology',topic:'Breathing and exchange of gases'},
{id:'digestion',title:'Digestive tract and nutrient processing',subject:'Biology',topic:'Digestion and absorption'},
{id:'excretion',title:'Nephron filtration and reabsorption',subject:'Biology',topic:'Excretory products and elimination'},
{id:'neural-coordination',title:'Neural impulse and membrane potential',subject:'Biology',topic:'Neural control and coordination'}
] as const;
export type PlantEcologyLab='photosynthesis'|'transpiration'|'plant-transport'|'population-ecology'|'natural-selection';
export const plantEcologyLabs=[
{id:'photosynthesis',title:'Photosynthesis and limiting factors',subject:'Biology',topic:'Photosynthesis in higher plants'},
{id:'transpiration',title:'Stomata and transpiration',subject:'Biology',topic:'Plant water relations'},
{id:'plant-transport',title:'Xylem and phloem transport',subject:'Biology',topic:'Transport in plants'},
{id:'population-ecology',title:'Population growth and carrying capacity',subject:'Biology',topic:'Organisms and populations'},
{id:'natural-selection',title:'Natural selection and trait frequency',subject:'Biology',topic:'Evolution'}
] as const;
export type BiologyLab=ExpansionBiologyLab|PlantEcologyLab|PhysiologyLab|'cell-structure'|'membrane-transport'|'mitosis'|'meiosis'|'mendelian-genetics';
export const biologyLabs=[
{id:'cell-structure',title:'Plant and animal cell structure',subject:'Biology',topic:'Cell: the unit of life'},
{id:'membrane-transport',title:'Membrane transport and diffusion',subject:'Biology',topic:'Cell membrane'},
{id:'mitosis',title:'Mitosis and cell cycle',subject:'Biology',topic:'Cell cycle and cell division'},
{id:'meiosis',title:'Meiosis and chromosome number',subject:'Biology',topic:'Cell division'},
{id:'mendelian-genetics',title:'Mendelian monohybrid inheritance',subject:'Biology',topic:'Principles of inheritance'}
] as const;
type Item={focus:string;question:Question;hint:string};
const q=(focus:string,question:string,options:string[],answer:number,explanation:string,hint:string):Item=>({focus,question:{question,options,answer,explanation},hint});
export const neetScenarios={
 ...expansionPhysicsScenarios['NEET UG'],...expansionChemistryScenarios['NEET UG'],...expansionBiologyScenarios,...completionPhysicsScenarios['NEET UG'],
'physics':q('Resolve velocity at the highest point of a projectile.','Ignoring air resistance, which component of projectile velocity is zero at maximum height?',['Horizontal','Vertical','Both'],1,'Vertical velocity becomes zero at the turning point; horizontal velocity stays constant.','Separate horizontal and vertical components.'),
'chemistry':q('Conserve solute amount during dilution.','50 mL of 2 M solution is diluted to 200 mL. Final molarity?',['0.5 M','1 M','4 M'],0,'M₁V₁=M₂V₂ gives 2×50/200=0.5 M.','Use the initial and final volumes in the same units.'),
'friction':q('Distinguish maximum static friction from actual static friction.','A block remains at rest under a 10 N horizontal force. Its static friction magnitude is:',['0 N','10 N','Always the maximum'],1,'Static friction balances the applied force until the limiting value is exceeded.','At rest the net horizontal force is zero.'),
'energy':q('Connect kinetic energy with speed.','If speed of a constant-mass body doubles, kinetic energy becomes:',['Twice','Four times','Half'],1,'K=½mv², so doubling v multiplies K by four.','Energy depends on speed squared.'),
'collision':q('Identify the conserved quantity in isolated collisions.','In an isolated perfectly inelastic collision, which is conserved?',['Kinetic energy','Total linear momentum','Speed of each body'],1,'Total momentum is conserved when external impulse is zero; kinetic energy need not be conserved.','Distinguish momentum from mechanical energy.'),
'circuit':q('Compare equivalent resistance in parallel.','Two 6 Ω resistors are connected in parallel. Equivalent resistance?',['12 Ω','6 Ω','3 Ω'],2,'1/R=1/6+1/6, giving 3 Ω.','Add reciprocal resistances.'),
'circular-motion':q('Identify centripetal force direction.','In uniform circular motion, centripetal acceleration points:',['Tangentially','Toward the centre','Away from the centre'],1,'The inward acceleration changes the velocity direction.','The velocity is tangent; acceleration is perpendicular to it.'),
'gravitation':q('Apply the inverse-square gravitational law.','At twice the distance from a point mass, gravitational field magnitude is:',['One quarter','One half','Four times'],0,'g=GM/r², so doubling r divides g by four.','Use the square of the distance ratio.'),
'rotation':q('Use the perpendicular-force torque relation.','A 5 N perpendicular force acts at 2 m from an axis. Torque magnitude?',['2.5 N·m','7 N·m','10 N·m'],2,'Torque is rF for perpendicular force, giving 10 N·m.','Multiply force by perpendicular lever arm.'),
'pendulum':q('Identify factors affecting small-angle period.','Which change leaves the ideal small-angle pendulum period unchanged?',['Increasing bob mass','Increasing length','Reducing gravity'],0,'T=2π√(L/g) does not depend on bob mass.','The formula contains length and g, not mass.'),
'shm':q('Compare velocity and acceleration at equilibrium.','At the equilibrium position of ideal spring SHM, acceleration magnitude is:',['Maximum','Zero','Always g'],1,'a=−ω²x; at x=0, acceleration is zero.','Restoring force is proportional to displacement.'),
'waves':q('Use the wave speed relationship.','A wave of frequency 5 Hz has speed 10 m/s. Wavelength?',['0.5 m','2 m','50 m'],1,'λ=v/f=10/5=2 m.','Divide speed by frequency.'),
'ray-optics':q('Identify a converging lens image at twice focal length.','An object at 2f from a converging lens forms an image that is:',['Real, inverted, same size','Virtual, upright, enlarged','Real, upright, diminished'],0,'At u=2f, v=2f and m=−1.','Use the thin lens equation and magnification.'),
'electrostatics':q('Use superposition at the midpoint.','Two equal positive point charges are fixed apart. The electric field at their midpoint is:',['Zero','Toward the left charge','Twice the field of either charge in one direction'],0,'Equal and opposite field vectors cancel.','Electric field is a vector.'),
'magnetic-motion':q('Identify magnetic force work.','A magnetic field alone acts on a moving point charge. Its kinetic energy:',['Increases','Decreases','Stays constant'],2,'Magnetic force is perpendicular to velocity and does no work.','Work depends on the force component along displacement.'),
'capacitors':q('Connect plate area to capacitance.','For a vacuum parallel-plate capacitor, doubling plate area at fixed gap changes capacitance to:',['Half','Double','Unchanged'],1,'C=ε₀A/d, proportional to area.','Hold plate separation fixed.'),
'atom-builder':q('Distinguish isotopes of one element.','Isotopes of the same element have equal numbers of:',['Neutrons','Protons','Nucleons'],1,'Atomic number is proton number; isotopes differ in neutrons.','Identify the count that defines the element.'),
'electron-orbitals':q('Recognize the capacity of a p subshell.','Maximum electrons in a p subshell?',['2','6','10'],1,'Three p orbitals hold at most two electrons each.','Count the orbitals and their capacities.'),
'periodic-properties':q('Read the valence shell of a main-group element.','Which listed element has eight valence electrons in its neutral ground state?',['Na','Mg','Ne'],2,'Ne has 2s²2p⁶, a filled valence shell.','Use the outermost occupied shell.'),
'chemical-bonding':q('Recognize shared-pair Lewis bonding.','In a Lewis structure, one covalent single bond represents:',['One shared electron pair','Two transferred protons','Two shared electron pairs'],0,'A single covalent bond is represented by a shared pair.','A pair contains two electrons.'),
'molecular-geometry':q('Explain bent geometry using electron domains.','Water has which molecular shape?',['Linear','Bent','Trigonal planar'],1,'Two bonds and two lone pairs give bent molecular geometry.','Name positions of bonded atoms, not all domains.'),
'chemical-equilibrium':q('Compare reaction quotient and equilibrium constant.','For a reversible reaction at equilibrium, Q is:',['Less than K','Greater than K','Equal to K'],2,'The reaction quotient equals K at equilibrium.','Compare the same expression at equilibrium.'),
'acid-base':q('Relate hydrogen ion concentration and pH.','At 25°C, an ideal solution with [H⁺]=10⁻³ M has pH:',['3','7','11'],0,'pH=−log₁₀(10⁻³)=3.','Take the negative base-ten logarithm.'),
'chemical-kinetics':q('Read the first-order half-life relationship.','For a first-order reaction, half-life at fixed temperature depends on:',['Initial concentration only','Rate constant','Initial volume only'],1,'t½=ln2/k.','Identify the quantity in the denominator.'),
'electrochemistry':q('Identify reduction in a galvanic cell.','Reduction takes place at the:',['Anode','Cathode','Salt bridge'],1,'Reduction is electron gain at the cathode.','Oxidation and reduction occur at distinct electrodes.'),
'thermodynamics':q('Identify the sign of heat gained by a sample.','With the system defined as cold water being warmed, its heat q is:',['Positive','Negative','Zero'],0,'Heat enters the defined system, so q>0.','Use the system perspective.'),
'cell-structure':q('Relate organelles to function in eukaryotic cells.','Which organelle is a major site of aerobic ATP production?',['Mitochondrion','Cell wall','Ribosome'],0,'Mitochondria contain the machinery for oxidative phosphorylation.','Identify the organelle involved in aerobic respiration.'),
'membrane-transport':q('Identify the direction of net passive diffusion.','Across a permeable membrane, a solute initially diffuses net from:',['Lower to higher concentration','Higher to lower concentration','Only when ATP is supplied'],1,'Passive diffusion is driven by the concentration gradient.','Compare concentration on both sides of the membrane.'),
'mitosis':q('Distinguish chromosome count from DNA replication.','A diploid cell has 2n=4. At mitotic metaphase it has:',['8 chromosomes, 8 chromatids','4 chromosomes, 8 chromatids','4 chromosomes, 4 chromatids'],1,'Each of four chromosomes consists of two sister chromatids after S phase.','Count centromeres before sister separation.'),
'meiosis':q('Identify reduction division and its products.','A 2n=4 cell has completed meiosis I. Each daughter has:',['4 unreplicated chromosomes','2 duplicated chromosomes','4 duplicated chromosomes'],1,'Homologues separate at meiosis I; sister chromatids remain together.','Meiosis I separates homologues, not sisters.'),
'mendelian-genetics':q('Predict the monohybrid genotype and phenotype ratios.','In Aa × Aa, assuming complete dominance, the probability of recessive phenotype is:',['1/4','1/2','3/4'],0,'Only aa is recessive, one of four equally likely allele combinations.','Make a 2×2 Punnett square.')
,
'circulation':q('Trace pulmonary and systemic circulation and calculate cardiac output.','At a heart rate of 75 beats/min and stroke volume of 80 mL, cardiac output is:',['6 L/min','0.6 L/min','60 L/min'],0,'Cardiac output = heart rate × stroke volume = 6000 mL/min = 6 L/min.','Multiply and convert mL to L.'),
'respiration':q('Relate thoracic expansion to pressure changes.','During normal inspiration, contraction of the diaphragm generally causes:',['Thoracic volume to decrease','Thoracic volume to increase and alveolar pressure to fall transiently','Alveolar pressure to remain permanently above atmospheric pressure'],1,'Diaphragm contraction enlarges the thoracic cavity; alveolar pressure transiently drops below atmospheric pressure and air enters.','Connect diaphragm motion, volume and airflow.'),
'digestion':q('Locate the principal site of nutrient absorption.','Most absorption of digested nutrients in humans occurs in the:',['Stomach','Large intestine','Small intestine'],2,'The small intestine has a large absorptive surface with villi and microvilli.','Distinguish digestion from absorption.'),
'excretion':q('Distinguish glomerular filtration from tubular reabsorption.','Tubular reabsorption moves selected substances from:',['Tubular fluid back toward blood','Blood directly into urine','Ureter into the glomerulus'],0,'Useful filtered substances and water can be returned to the blood through tubular reabsorption.','Follow the direction from filtrate to surrounding capillaries.'),
'neural-coordination':q('Identify ion movement during a neuronal action potential.','Rapid depolarization in a typical axonal action potential is mainly associated with:',['Potassium entry','Sodium entry','Chloride exit through sodium channels'],1,'Opening voltage-gated sodium channels permits inward sodium current, depolarizing the membrane.','Identify the ion entering during the rising phase.')
,
'photosynthesis':q('Compare light and carbon dioxide as limiting factors.','At a fixed low carbon dioxide supply, increasing light beyond the point where carbon dioxide limits photosynthesis generally causes:',['An unlimited rate increase','Little further increase in rate','Photosynthesis to become respiration'],1,'Once another factor limits the rate, increasing light alone has little further effect.','Identify which required factor is limiting.'),
'transpiration':q('Relate stomatal opening and humidity to water loss.','Other conditions being equal, increasing air humidity around a leaf generally:',['Reduces transpiration','Increases transpiration','Eliminates all gas exchange'],0,'Higher humidity reduces the water-vapour gradient from leaf to air.','Compare the vapour gradient between leaf and surrounding air.'),
'plant-transport':q('Distinguish xylem and phloem transport.','Which tissue primarily transports sucrose from a source to a sink?',['Xylem','Epidermis','Phloem'],2,'Phloem sieve tubes transport organic solutes from sources to sinks.','Distinguish water transport from photosynthate translocation.'),
'population-ecology':q('Interpret density-dependent logistic growth.','In the ideal logistic model, net population growth at N=K is:',['Maximum','Zero','Equal to rK'],1,'dN/dt=rN(1−N/K); at N=K the density-dependent factor is zero.','Substitute N=K into the logistic growth equation.'),
'natural-selection':q('Connect differential reproductive success with frequency change.','If a heritable type consistently leaves more surviving offspring than another type, its frequency tends to:',['Increase across generations','Change only within an individual','Remain unchanged in every population'],0,'In a simple selection model, higher relative reproductive success increases the type frequency across generations.','Compare relative contributions to the next generation.')
} as const;
export type NeetLab=keyof typeof neetScenarios;
export const neetEntry=(id:string):Item|undefined=>Object.prototype.hasOwnProperty.call(neetScenarios,id)?neetScenarios[id as NeetLab]:undefined;
