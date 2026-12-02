import {boundedNumber as bound} from '../core/model-contract.ts';
export type CellKind='animal'|'plant';
export const organelles=[
{id:'nucleus',label:'Nucleus',function:'Contains most cellular DNA; directs gene expression.',plant:true,animal:true},
{id:'membrane',label:'Plasma membrane',function:'Selectively regulates movement across the cell boundary.',plant:true,animal:true},
{id:'mitochondrion',label:'Mitochondrion',function:'Major site of aerobic ATP production.',plant:true,animal:true},
{id:'ribosomes',label:'Ribosomes',function:'Translate mRNA to synthesize proteins.',plant:true,animal:true},
{id:'chloroplast',label:'Chloroplast',function:'Site of photosynthesis in photosynthetic plant cells.',plant:true,animal:false},
{id:'wall',label:'Cell wall',function:'Provides structural support outside the plasma membrane.',plant:true,animal:false},
{id:'vacuole',label:'Large central vacuole',function:'Stores solutes and supports turgor in mature plant cells.',plant:true,animal:false}
] as const;
export function cellParts(kind:CellKind){if(kind!=='animal'&&kind!=='plant')throw new RangeError('Unknown cell');return organelles.filter(o=>o[kind]);}
function integer(n:number,min:number,max:number,label:string){bound(n,min,max,label);if(!Number.isInteger(n))throw new RangeError(label+' must be integer');return n;}
export function diffusion(left:number,right:number,permeable:boolean,steps:number){
 integer(left,0,12,'Left particles');integer(right,0,12,'Right particles');integer(steps,0,12,'Steps');
 const net=permeable?Math.sign(left-right)*Math.min(steps,Math.floor(Math.abs(left-right)/2)):0;
 const remaining=left-right-2*net;
 return {left:left-net,right:right+net,total:left+right,net,direction:!permeable?'Blocked':Math.abs(remaining)<=1?'No net movement':remaining>0?'Left to right':'Right to left'};
}
export const mitosisStages=[
 {name:'G1',cells:1,chromosomes:4,chromatids:4,description:'Before DNA replication: four unreplicated chromosomes.'},
 {name:'G2',cells:1,chromosomes:4,chromatids:8,description:'After S phase: DNA duplicated, chromosome number unchanged.'},
 {name:'Metaphase',cells:1,chromosomes:4,chromatids:8,description:'Duplicated chromosomes align individually at the equator.'},
 {name:'Anaphase',cells:1,chromosomes:8,chromatids:8,description:'Sister chromatids separate; each now counts as a chromosome. Four move toward each pole.'},
 {name:'After cytokinesis',cells:2,chromosomes:4,chromatids:4,description:'Two daughter cells, each with the original chromosome number.'}
] as const;
export const meiosisStages=[
 {name:'Before S phase',cells:1,chromosomes:4,chromatids:4,description:'Diploid starting cell, two homologous pairs.'},
 {name:'Metaphase I',cells:1,chromosomes:4,chromatids:8,description:'After replication, homologous pairs align; crossing over may have occurred in prophase I.'},
 {name:'After meiosis I',cells:2,chromosomes:2,chromatids:4,description:'Homologues separate; each daughter is haploid with duplicated chromosomes.'},
 {name:'Metaphase II',cells:2,chromosomes:2,chromatids:4,description:'Chromosomes align individually without another round of DNA replication.'},
 {name:'After meiosis II',cells:4,chromosomes:2,chromatids:2,description:'Sister chromatids separate; four haploid products in this symmetric model.'}
] as const;
export function divisionStage(kind:'mitosis'|'meiosis',stage:number){integer(stage,0,4,'Stage');if(kind!=='mitosis'&&kind!=='meiosis')throw new RangeError('Unknown division');return (kind==='mitosis'?mitosisStages:meiosisStages)[stage];}
export const genotypes=['AA','Aa','aa'] as const;
export function punnett(a:number,b:number){integer(a,0,2,'Parent A');integer(b,0,2,'Parent B');const g1=genotypes[a].split(''),g2=genotypes[b].split('');const outcomes=g1.flatMap(x=>g2.map(y=>[x,y].sort().join('')));return {outcomes,dominant:outcomes.filter(x=>x!=='aa').length,recessive:outcomes.filter(x=>x==='aa').length,heterozygous:outcomes.filter(x=>x==='Aa').length};}
