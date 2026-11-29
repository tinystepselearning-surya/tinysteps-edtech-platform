export function lungVolumes(tv,irv,erv,rv){
 const values=[tv,irv,erv,rv];
 if(!values.every(v=>Number.isFinite(v)&&v>=0&&v<=6000)||tv===0)throw RangeError('Use bounded illustrative volumes in mL');
 return {inspiratoryCapacity:tv+irv,functionalResidualCapacity:erv+rv,vitalCapacity:tv+irv+erv,totalLungCapacity:tv+irv+erv+rv};
}
export function chromosomeCounts(diploid,stage){
 if(!Number.isInteger(diploid)||diploid<2||diploid>40||diploid%2!==0)throw RangeError('Choose an even diploid count between 2 and 40');
 const stages={g1:[diploid,diploid,1],s:[diploid,diploid*2,1],mitosis:[diploid,diploid,2],meiosis1:[diploid/2,diploid,2],meiosis2:[diploid/2,diploid/2,4]};
 if(!Object.hasOwn(stages,stage))throw RangeError('Unknown stage');
 const [chromosomes,dnaMolecules,cells]=stages[stage];return {chromosomes,dnaMolecules,cells};
}
export const nephronStages=Object.freeze([
 Object.freeze({label:'Glomerulus and Bowman’s capsule',detail:'Pressure drives water and small solutes into Bowman’s capsule; most proteins and blood cells remain in blood.'}),
 Object.freeze({label:'Proximal convoluted tubule',detail:'Most filtered sodium and water and normally nearly all filtered glucose and amino acids are reabsorbed.'}),
 Object.freeze({label:'Descending loop of Henle',detail:'Relatively water-permeable; water can leave toward the hyperosmotic medulla.'}),
 Object.freeze({label:'Ascending loop of Henle',detail:'Relatively water-impermeable; NaCl leaves the tubule, helping establish the medullary gradient.'}),
 Object.freeze({label:'Distal convoluted tubule',detail:'Regulated transport contributes to electrolyte and acid-base balance.'}),
 Object.freeze({label:'Collecting duct',detail:'ADH regulates water permeability; water reabsorption depends on the osmotic gradient.'})
]);
