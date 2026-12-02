import type {Programme,Question} from './exam-practice.ts';
export type PhysicalLab='chemical-equilibrium'|'acid-base'|'chemical-kinetics'|'electrochemistry'|'thermodynamics';
export const physicalLabs=[
{id:'chemical-equilibrium',title:'Chemical equilibrium',subject:'Chemistry',topic:'Equilibrium'},
{id:'acid-base',title:'Acid-base titration',subject:'Chemistry',topic:'Ionic equilibrium'},
{id:'chemical-kinetics',title:'First-order reaction kinetics',subject:'Chemistry',topic:'Chemical kinetics'},
{id:'electrochemistry',title:'Galvanic cell and Nernst equation',subject:'Chemistry',topic:'Electrochemistry'},
{id:'thermodynamics',title:'Heat exchange and calorimetry',subject:'Chemistry',topic:'Thermodynamics'}
] as const;
const q=(question:string,options:string[],answer:number,explanation:string):Question=>({question,options,answer,explanation});
type Entry={focus:string;values:readonly number[];question:Question};
export const physicalScenarios:Record<Programme,Record<PhysicalLab,Entry>>={
'JEE Main':{
'chemical-equilibrium':{focus:'Predict reaction direction from Q and K.',values:[4,2,2],question:q('For A ⇌ B, Q=0.5 and K=2. Which direction is favored?',['Reverse','Forward','Neither'],1,'Q<K: the forward reaction increases B/A until Q=K.')},
'acid-base':{focus:'Find the equivalence point of a strong acid and strong base.',values:[50,30],question:q('At 25°C, equal volumes of 0.1 M HCl and 0.1 M NaOH are mixed. What is the ideal pH?',['1','7','13'],1,'Equal strong acid and base amounts neutralize; at 25°C the solution is neutral.')},
'chemical-kinetics':{focus:'Relate first-order rate constant to half-life.',values:[1,300,30],question:q('A first-order reaction has k=0.02 s⁻¹. Its half-life is approximately:',['50 s','20 s','34.7 s'],2,'t½=ln(2)/k=0.693/0.02=34.7 s.')},
'electrochemistry':{focus:'Identify anode, cathode and electron direction.',values:[.5,.5],question:q('In a spontaneous Zn–Cu galvanic cell, electrons in the external circuit flow from:',['Zn to Cu','Cu to Zn','Salt bridge to Zn'],0,'Zn is oxidized at the anode; electrons flow to the Cu cathode.')},
'thermodynamics':{focus:'Calculate final temperature by heat balance.',values:[100,100,20,60],question:q('Equal masses of water at 20°C and 60°C mix without heat loss. Final temperature?',['30°C','40°C','60°C'],1,'With equal masses and heat capacities, the final temperature is the mean, 40°C.')}
},
'JEE Advanced':{
'chemical-equilibrium':{focus:'Relate equilibrium composition to conserved total and K.',values:[2,5,2],question:q('In a fixed-volume A ⇌ B system, [A]+[B]=6 M and K=[B]/[A]=2. Find [B] at equilibrium.',['2 M','3 M','4 M'],2,'Let [A]=x, [B]=2x; 3x=6, hence [B]=4 M.')},
'acid-base':{focus:'Account for excess acid or base and total volume.',values:[60,80],question:q('Mix 20 mL 0.1 M HCl and 60 mL 0.1 M NaOH at 25°C. What is the approximate pH?',['1.30','12.70','7'],1,'Excess OH⁻=4 mmol in 80 mL=0.05 M. pOH≈1.30, pH≈12.70.')},
'chemical-kinetics':{focus:'Separate initial concentration from first-order half-life.',values:[2,310,60],question:q('At fixed temperature, doubling the initial concentration of a first-order reactant changes its initial rate and half-life how?',['Rate doubles; half-life unchanged','Both double','Both halve'],0,'Initial rate=k[A]₀, while t½=ln(2)/k is independent of initial concentration.')},
'electrochemistry':{focus:'Predict potential changes using the reaction quotient.',values:[.2,1],question:q('For Zn+Cu²⁺→Zn²⁺+Cu at fixed temperature, increasing [Zn²⁺]/[Cu²⁺] changes cell potential how?',['Increases','Decreases','Unchanged'],1,'E=E°−RT/(2F) ln Q; increasing Q lowers E.')},
'thermodynamics':{focus:'Apply signed energy conservation to unequal water masses.',values:[200,50,20,80],question:q('200 g water at 20°C mixes with 50 g at 80°C without loss. Final temperature?',['32°C','50°C','68°C'],0,'T=(200×20+50×80)/250=32°C.')}
},
'TG EAPCET':{
'chemical-equilibrium':{focus:'Read the equilibrium expression for a 1:1 reaction.',values:[2,2,1],question:q('For ideal A ⇌ B, the concentration equilibrium quotient is:',['[A]+[B]','[A]/[B]','[B]/[A]'],2,'For unit stoichiometric coefficients the quotient is product concentration over reactant concentration.')},
'acid-base':{focus:'Recognize acidic and basic solution conditions.',values:[40,0],question:q('The ideal pH of 0.1 M HCl at 25°C is approximately:',['1','7','13'],0,'Strong HCl supplies [H⁺]≈0.1 M; pH=−log₁₀(0.1)=1.')},
'chemical-kinetics':{focus:'Recall the unit of a first-order rate constant.',values:[.5,300,20],question:q('Which is the unit of a first-order rate constant?',['mol L⁻¹','s⁻¹','L mol⁻¹ s⁻¹'],1,'Rate has units concentration/time and equals k times concentration.')},
'electrochemistry':{focus:'Identify the electrode where oxidation occurs.',values:[1,1],question:q('Oxidation occurs at which electrode?',['Anode','Cathode','Salt bridge'],0,'Oxidation is loss of electrons at the anode.')},
'thermodynamics':{focus:'Identify the direction of heat transfer.',values:[100,150,10,50],question:q('When two bodies at different temperatures touch thermally, heat spontaneously flows:',['Cold to hot','Hot to cold','Only if masses match'],1,'Heat flows from higher temperature to lower temperature until thermal equilibrium.')}
},
'AP EAPCET':{
'chemical-equilibrium':{focus:'Calculate K from equilibrium concentrations.',values:[1,3,3],question:q('If equilibrium [A]=1 M and [B]=3 M for A ⇌ B, K is:',['1/3','3','4'],1,'K=[B]/[A]=3/1=3 for this idealized unit-stoichiometry model.')},
'acid-base':{focus:'Calculate excess acid after neutralization.',values:[80,40],question:q('80 mL 0.1 M HCl reacts with 40 mL 0.1 M NaOH. Excess HCl amount?',['8 mmol','12 mmol','4 mmol'],2,'Acid=8 mmol, base=4 mmol; excess acid=4 mmol.')},
'chemical-kinetics':{focus:'Calculate the remaining fraction after repeated half-lives.',values:[1.5,290,90],question:q('After two half-lives of a first-order reaction, what fraction remains?',['1/2','1/4','1/8'],1,'Each half-life halves the remaining amount, so (1/2)²=1/4.')},
'electrochemistry':{focus:'Recognize cell potential under unit reaction quotient.',values:[.8,.8],question:q('At Q=1, a Zn–Cu cell with E°=1.10 V has ideal potential:',['0 V','0.55 V','1.10 V'],2,'ln(1)=0, so the Nernst correction vanishes.')},
'thermodynamics':{focus:'Calculate heat from mass, specific heat and temperature change.',values:[50,200,30,70],question:q('How much heat warms 100 g water by 10°C if c=4.184 J g⁻¹ K⁻¹?',['4184 J','418.4 J','41.84 J'],0,'q=mcΔT=100×4.184×10=4184 J.')}
}
};
export const physicalHints:Record<PhysicalLab,string>={
'chemical-equilibrium':'Compare Q=B/A with K and conserve total A+B.',
'acid-base':'Convert volumes to mmol, subtract neutralized amounts and divide by total volume.',
'chemical-kinetics':'Use [A]=[A]₀e⁻ᵏᵗ and t½=ln(2)/k.',
'electrochemistry':'Zn oxidation supplies electrons; Q=[Zn²⁺]/[Cu²⁺] enters the Nernst equation.',
'thermodynamics':'In isolated water mixing, q_hot+q_cold=0 and q=mcΔT.'
};
