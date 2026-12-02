import {boundedNumber as bound} from '../core/model-contract.ts';
function integer(n:number,min:number,max:number,label:string){bound(n,min,max,label);if(!Number.isInteger(n))throw new RangeError(label+' must be integral');return n;}
// Illustrative dimensionless saturation curve; fixed half-saturation constant, not fitted biological data.
export function enzymeRate(substrate:number,enzyme:number){
 bound(substrate,0,10,'Relative substrate');bound(enzyme,1,3,'Relative enzyme');
 const fraction=substrate/(2+substrate);
 return {fraction,rate:enzyme*fraction,maximum:enzyme,halfSaturation:2};
}
// Short, non-functional teaching strings; template is read 3′ to 5′.
export const geneCases=['TAC GGA ATT','TAC CGA ACT','TAC TTT ATC'] as const;
const baseMap:Record<string,string>={T:'A',A:'U',C:'G',G:'C'};
const amino:Record<string,string>={AUG:'Met',CCU:'Pro',GCU:'Ala',AAA:'Lys',UAA:'Stop',UGA:'Stop',UAG:'Stop'};
export function geneExpression(caseId:number){
 const template=geneCases[integer(caseId,0,geneCases.length-1,'Gene example')];
 const rna=template.split(' ').map(c=>Array.from(c,b=>baseMap[b]).join(''));
 const translated:string[]=[];let stopped=false;for(const codon of rna){const aa=amino[codon];if(!aa)throw new Error('Unexpected teaching codon');if(aa==='Stop'){stopped=true;break;}translated.push(aa);}
 return {template,rna,translated,stopped};
}
// Conceptual event ordering only. No physical or biological experimental instructions.
export const plantEvents=[
 {title:'Pollination',detail:'Pollen reaches the stigma.'},
 {title:'Pollen tube growth',detail:'A compatible pollen tube grows towards the ovule.'},
 {title:'Gamete delivery',detail:'Two male gametes reach the embryo sac.'},
 {title:'Double fertilisation',detail:'One fuses with the egg; the other fuses with the central cell.'},
 {title:'Embryo and endosperm',detail:'The diploid zygote and usually triploid primary endosperm nucleus develop.'}
] as const;
export const recombinantConcepts=[
 {title:'DNA segment',detail:'A selected DNA segment carries a feature of interest.'},
 {title:'Vector concept',detail:'A vector is a DNA carrier.'},
 {title:'Recombinant DNA',detail:'DNA from different sources is represented as a combined molecule.'},
 {title:'Identification concept',detail:'A marker can help distinguish a desired construct in a conceptual example.'}
] as const;
export function sequenceStage(kind:'plant'|'biotechnology',stage:number){const events=kind==='plant'?plantEvents:recombinantConcepts;return events[integer(stage,0,events.length-1,'Concept stage')];}
// Qualitative immune-memory model: not patient data, time, titre, or vaccine efficacy.
export function immuneMemory(repeated:boolean,stage:number){
 integer(stage,0,3,'Immune stage');
 const phase=['Antigen recognition','Activation','Response','Memory'][stage];
 const descriptions=repeated?['Memory cells recognise the familiar antigen.','Memory cells respond more readily.','Recall response is generally faster and stronger.','Memory remains after the response.']:['Naive lymphocytes recognise the antigen.','Selected lymphocytes become activated.','Effector response develops.','Some activated cells persist as memory cells.'];
 return {phase,description:descriptions[stage],memory:repeated||stage===3?'Present':'Developing',response:stage===2?(repeated?'Recall response':'Primary response'):'Conceptual stage'};
}
export function ecosystemEnergy(input:number,efficiency:number){
 bound(input,100,10000,'Producer energy');bound(efficiency,5,20,'Transfer percent');
 const e=[input];for(let i=1;i<4;i++)e.push(e[i-1]*efficiency/100);
 const losses=e.slice(0,-1).map((n,i)=>n-e[i+1]);
 return {levels:e,losses,retained:e[3],totalAccounted:losses.reduce((s,n)=>s+n,0)+e[3]};
}
// Directional negative feedback teaching model, not hormone concentrations, diagnosis or treatment.
export function endocrineFeedback(stimulus:number,stage:number){
 integer(stimulus,-1,1,'Perturbation');integer(stage,0,2,'Feedback stage');
 const initial=stimulus===1?'Above reference':stimulus===-1?'Below reference':'At reference';
 const signal=stimulus===1?'Decrease secretion':stimulus===-1?'Increase secretion':'Maintain';
 return {initial,signal:stage===0?'Detect change':signal,response:stage===2?'Towards reference':initial,phase:['Sense','Signal','Respond'][stage]};
}
