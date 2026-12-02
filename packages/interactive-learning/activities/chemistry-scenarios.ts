import type {Programme,Question} from './exam-practice.ts';
import {expansionChemistryScenarios,expansionChemistryHints,type ExpansionChemistryLab} from './chemistry-expansion-scenarios.ts';
export type ChemistryLab=ExpansionChemistryLab|'atom-builder'|'electron-orbitals'|'periodic-properties'|'chemical-bonding'|'molecular-geometry';
export const chemistryLabs=[
 {id:'atom-builder',title:'Atom and isotope builder',subject:'Chemistry',topic:'Atomic structure'},
 {id:'electron-orbitals',title:'Electron configuration',subject:'Chemistry',topic:'Electronic structure'},
 {id:'periodic-properties',title:'Periodic properties',subject:'Chemistry',topic:'Classification and periodicity'},
 {id:'chemical-bonding',title:'Ionic and covalent bonding',subject:'Chemistry',topic:'Chemical bonding'},
 {id:'molecular-geometry',title:'Molecular geometry and VSEPR',subject:'Chemistry',topic:'Molecular structure'}
] as const;
const q=(question:string,options:string[],answer:number,explanation:string):Question=>({question,options,answer,explanation});
type Entry={focus:string;values:readonly number[];question:Question};
export const chemistryScenarios:Record<Programme,Record<ChemistryLab,Entry>>={
 'JEE Main':{
 ...expansionChemistryScenarios['JEE Main'],
 'atom-builder':{focus:'Distinguish atomic number, mass number and ionic charge.',values:[11,12,10],question:q('An atom has 11 protons, 12 neutrons and 10 electrons. What are its mass number and charge?',['21, +1','23, +1','23, −1'],1,'Mass number = 11+12=23; charge = 11−10=+1.')},
 'electron-orbitals':{focus:'Build nitrogen using Aufbau, Pauli and Hund rules.',values:[7],question:q('How many unpaired electrons are in ground-state nitrogen?',['1','2','3'],2,'1s² 2s² 2p³ has one electron in each of three 2p orbitals.')},
 'periodic-properties':{focus:'Investigate the Mg–Al ionization-energy exception.',values:[12,13],question:q('Which has higher first ionization energy, Mg or Al?',['Mg','Al','Equal'],0,'Al loses a higher-energy 3p electron more readily than Mg loses a 3s electron.')},
 'chemical-bonding':{focus:'Track electron transfer and charge conservation.',values:[0],question:q('In the ionic model of NaCl, how many electrons are transferred per formula unit?',['1','2','8'],0,'Na contributes one electron to Cl, giving Na⁺ and Cl⁻.')},
 'molecular-geometry':{focus:'Connect four bonding domains with tetrahedral shape.',values:[2,35,25],question:q('What is the ideal H–C–H angle in methane?',['90°','109.5°','120°'],1,'Four equivalent bonding domains adopt tetrahedral geometry, about 109.5°.')}},
 'JEE Advanced':{
 ...expansionChemistryScenarios['JEE Advanced'],
 'atom-builder':{focus:'Compare isotopes and isoelectronic species.',values:[8,10,10],question:q('O²⁻ and Ne are isoelectronic. Which property must be equal?',['Proton count','Electron count','Mass number'],1,'Both have ten electrons; their atomic numbers differ.')},
 'electron-orbitals':{focus:'Explain Hund filling and paired electrons.',values:[8],question:q('In ground-state oxygen, how many of the three 2p orbitals are singly occupied?',['0','1','2'],2,'2p⁴ has one paired orbital and two singly occupied orbitals.')},
 'periodic-properties':{focus:'Compare the phosphorus–sulfur exception.',values:[15,16],question:q('Why is first ionization energy of sulfur lower than phosphorus?',['Repulsion in a paired 3p orbital','Sulfur has fewer protons','Sulfur has no p electrons'],0,'Sulfur has one paired 3p orbital; electron repulsion helps removal relative to half-filled phosphorus.')},
 'chemical-bonding':{focus:'Compare two shared pairs with two transferred electrons.',values:[3],question:q('How many electrons are represented by the two shared pairs in a Lewis model of O₂?',['2','4','6'],1,'A double bond consists of two shared electron pairs, four electrons.')},
 'molecular-geometry':{focus:'Separate electron-domain geometry from molecular geometry.',values:[3,50,30],question:q('For NH₃, electron-domain geometry and molecular geometry are respectively:',['Tetrahedral, trigonal pyramidal','Trigonal planar, linear','Tetrahedral, tetrahedral'],0,'Three bonding domains and one lone pair give four domains but only three bonded atoms.')}},
 'TG EAPCET':{
 ...expansionChemistryScenarios['TG EAPCET'],
 'atom-builder':{focus:'Identify an element from proton number.',values:[6,6,6],question:q('Which particle count determines atomic number?',['Neutrons','Electrons','Protons'],2,'The number of protons defines atomic number.')},
 'electron-orbitals':{focus:'Find the capacity and occupancy of an s orbital.',values:[4],question:q('Maximum electron occupancy of one orbital is:',['1','2','6'],1,'Pauli exclusion permits two electrons with opposite spins.')},
 'periodic-properties':{focus:'Compare valence electron counts within a period.',values:[3,9],question:q('How many valence electrons does a neutral fluorine atom have?',['1','7','9'],1,'Its outer shell is 2s² 2p⁵, containing seven electrons.')},
 'chemical-bonding':{focus:'Recognise ionic charge after electron transfer.',values:[1],question:q('What is the charge of magnesium after losing two electrons?',['+2','−2','0'],0,'Losing two negative electrons produces Mg²⁺.')},
 'molecular-geometry':{focus:'Recognise the linear CO₂ structure.',values:[0,35,20],question:q('What is the molecular shape of CO₂?',['Bent','Linear','Trigonal planar'],1,'Two bonding domains around carbon produce a linear molecule.')}},
 'AP EAPCET':{
 ...expansionChemistryScenarios['AP EAPCET'],
 'atom-builder':{focus:'Count neutrons using mass and atomic numbers.',values:[17,18,18],question:q('A chlorine isotope has mass number 35 and atomic number 17. How many neutrons?',['17','18','35'],1,'Neutrons = 35−17=18.')},
 'electron-orbitals':{focus:'Build a closed-shell neon configuration.',values:[10],question:q('How many unpaired electrons are in ground-state neon?',['0','2','4'],0,'All orbitals in 1s² 2s² 2p⁶ are paired.')},
 'periodic-properties':{focus:'Read group and period from the selected element.',values:[11,17],question:q('Which group contains chlorine?',['1','16','17'],2,'Cl is a group 17 halogen with seven valence electrons.')},
 'chemical-bonding':{focus:'Identify the shared electron pair in hydrogen.',values:[2],question:q('The H₂ single bond contains how many shared electrons?',['1','2','4'],1,'Each hydrogen contributes one electron to a shared pair.')},
 'molecular-geometry':{focus:'Identify the bent water structure and lone pairs.',values:[4,40,25],question:q('How many lone pairs are on the oxygen atom in H₂O?',['0','1','2'],2,'Oxygen has six valence electrons; two pairs remain nonbonding in the Lewis structure.')}}
};
export const chemistryHints:Record<ChemistryLab,string>={
 ...expansionChemistryHints,
 'atom-builder':'Atomic number = protons; mass number = protons + neutrons; net charge = protons − electrons.',
 'electron-orbitals':'Fill lower-energy orbitals first, at most two opposite spins per orbital, with singly occupied degenerate p orbitals before pairing.',
 'periodic-properties':'Read group and valence count; ionization energy generally increases across a period but has subshell and pairing exceptions.',
 'chemical-bonding':'Transfer one electron at a time in the ionic examples; covalent bonds use shared electron pairs.',
 'molecular-geometry':'Count electron domains including lone pairs, then name the arrangement of bonded atoms.'
};
