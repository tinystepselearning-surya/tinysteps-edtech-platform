import {boundedNumber as bound} from '../core/model-contract.ts';
function integer(n:number,min:number,max:number,label:string){bound(n,min,max,label);if(!Number.isInteger(n))throw new RangeError(label+' must be integral');return n;}
export const reactionCases=[
 {equation:'2 H₂ + O₂ → 2 H₂O',a:'H₂',b:'O₂',product:'H₂O',coeff:[2,1,2],mass:[2,32,18]},
 {equation:'N₂ + 3 H₂ → 2 NH₃',a:'N₂',b:'H₂',product:'NH₃',coeff:[1,3,2],mass:[28,2,17]}
] as const;
// Ideal complete conversion by stoichiometry, not reaction conditions or equilibrium predictions.
export function limitingReagent(caseId:number,a:number,b:number){
 const r=reactionCases[integer(caseId,0,reactionCases.length-1,'Reaction')];bound(a,0,6,'Reactant A moles');bound(b,0,6,'Reactant B moles');
 const [x,y,z]=r.coeff,[ma,mb,mp]=r.mass,ra=a/x,rb=b/y,extent=Math.min(ra,rb),remainingA=Math.max(0,a-x*extent),remainingB=Math.max(0,b-y*extent),product=z*extent;
 return {extent,remainingA,remainingB,product,limiting:Math.abs(ra-rb)<1e-9?'Stoichiometric ratio':ra<rb?r.a:r.b,massBefore:a*ma+b*mb,massAfter:remainingA*ma+remainingB*mb+product*mp};
}
// Ideal dilute aqueous solution; effective particle factor supplied, not a dissociation model.
export function colligative(molality:number,factor:number){
 bound(molality,0,.5,'Molality');bound(factor,1,3,'Particle factor');
 const particles=molality*factor,freezingDepression=1.86*particles,boilingElevation=.512*particles;
 return {particles,freezingDepression,boilingElevation,freezingPoint:freezingDepression===0?0:-freezingDepression,boilingPoint:100+boilingElevation};
}
export const redoxCases=[
 {oxidation:'Zn → Zn²⁺ + 2 e⁻',reduction:'Cu²⁺ + 2 e⁻ → Cu',oxidized:'Zn',reduced:'Cu²⁺',lost:2,gained:2,oxidantCharge:2,productCharge:2},
 {oxidation:'Al → Al³⁺ + 3 e⁻',reduction:'Cu²⁺ + 2 e⁻ → Cu',oxidized:'Al',reduced:'Cu²⁺',lost:3,gained:2,oxidantCharge:2,productCharge:3}
] as const;
export function electronBalance(caseId:number,oxidationCount:number,reductionCount:number){
 const r=redoxCases[integer(caseId,0,redoxCases.length-1,'Pair')];integer(oxidationCount,1,6,'Oxidation multiplier');integer(reductionCount,1,6,'Reduction multiplier');
 const lost=r.lost*oxidationCount,gained=r.gained*reductionCount;
 return {lost,gained,balanced:lost===gained,chargeLeft:r.oxidantCharge*reductionCount,chargeRight:r.productCharge*oxidationCount};
}
// Curated organic pairs. Rotating a projection never changes the configuration.
export const stereoCases=[
 {name:'2-butene',relation:'Geometrical isomers',description:'Cis and trans have different relative methyl positions.',groups:['CH₃','H','CH₃','H']},
 {name:'2-butanol',relation:'Enantiomers',description:'Four distinct substituents at one tetrahedral carbon.',groups:['OH','CH₃','C₂H₅','H']},
 {name:'2-propanol',relation:'Identical mirror images',description:'Two methyl groups are identical, so this centre is achiral.',groups:['OH','CH₃','CH₃','H']}
] as const;
export function stereoPair(caseId:number){return stereoCases[integer(caseId,0,stereoCases.length-1,'Molecule')];}
// Curated known mononuclear examples. Coordination number counts donor atoms, not ligand molecules.
export const complexCases=[
 {formula:'[Ag(NH₃)₂]⁺',metal:'Ag',charge:1,ligand:'NH₃',ligandCharge:0,ligands:2,denticity:1,geometry:'Linear',points:[[-1,0,0],[1,0,0]]},
 {formula:'[NiCl₄]²⁻',metal:'Ni',charge:-2,ligand:'Cl⁻',ligandCharge:-1,ligands:4,denticity:1,geometry:'Tetrahedral',points:[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]]},
 {formula:'[PtCl₄]²⁻',metal:'Pt',charge:-2,ligand:'Cl⁻',ligandCharge:-1,ligands:4,denticity:1,geometry:'Square planar',points:[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]]},
 {formula:'[Co(NH₃)₆]³⁺',metal:'Co',charge:3,ligand:'NH₃',ligandCharge:0,ligands:6,denticity:1,geometry:'Octahedral',points:[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]},
 {formula:'[Co(en)₃]³⁺',metal:'Co',charge:3,ligand:'en',ligandCharge:0,ligands:3,denticity:2,geometry:'Octahedral',points:[[1,0,0],[0,1,0],[-1,0,0],[0,0,1],[0,-1,0],[0,0,-1]]}
] as const;
export function coordination(caseId:number){
 const c=complexCases[integer(caseId,0,complexCases.length-1,'Complex')];
 return {...c,coordinationNumber:c.ligands*c.denticity,oxidationState:c.charge-c.ligands*c.ligandCharge};
}
