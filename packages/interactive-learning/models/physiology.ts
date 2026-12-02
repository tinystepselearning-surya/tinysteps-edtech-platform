import {boundedNumber as bound} from '../core/model-contract.ts';
function integer(n:number,min:number,max:number,label:string){bound(n,min,max,label);if(!Number.isInteger(n))throw new RangeError(label+' must be an integer');return n;}
export const circulationRoute=[
 {name:'Right atrium',oxygen:'Lower',note:'Receives systemic venous blood.'},
 {name:'Right ventricle',oxygen:'Lower',note:'Pumps blood through the pulmonary arteries.'},
 {name:'Lungs',oxygen:'Exchange',note:'Blood gains oxygen and releases carbon dioxide.'},
 {name:'Left atrium',oxygen:'Higher',note:'Receives blood from pulmonary veins.'},
 {name:'Left ventricle',oxygen:'Higher',note:'Pumps blood into the aorta.'},
 {name:'Body tissues',oxygen:'Exchange',note:'Oxygen is delivered; systemic veins return blood to the right atrium.'}
] as const;
export function circulation(rate:number,stroke:number,stage:number){bound(rate,50,120,'Heart rate');bound(stroke,40,100,'Stroke volume');integer(stage,0,5,'Route stage');return {output:rate*stroke/1000,...circulationRoute[stage]};}
export function ventilation(expansion:number){bound(expansion,0,100,'Expansion');const relativeVolume=1+expansion/100;return {relativeVolume,relativePressure:1/relativeVolume};}
export const digestiveRoute=[
 {name:'Mouth',note:'Chewing and saliva; salivary amylase begins starch digestion.',nutrients:[true,false,false]},
 {name:'Oesophagus',note:'Peristalsis moves the bolus; no major new digestive enzyme secretion.',nutrients:[false,false,false]},
 {name:'Stomach',note:'Acid and pepsin begin substantial protein digestion.',nutrients:[false,true,false]},
 {name:'Small intestine',note:'Pancreatic enzymes digest carbohydrates, proteins and fats; bile emulsifies fats. Most nutrient absorption occurs here.',nutrients:[true,true,true]},
 {name:'Large intestine',note:'Absorbs remaining water and electrolytes; microbes process some undigested material.',nutrients:[false,false,false]}
] as const;
export function digestion(stage:number,nutrient:number){integer(stage,0,4,'Stage');integer(nutrient,0,2,'Nutrient');return {...digestiveRoute[stage],digests:digestiveRoute[stage].nutrients[nutrient],absorption:stage===3?'Most nutrient absorption':stage===4?'Water and electrolytes':'Not the main absorption site'};}
export function nephron(filtered:number,reabsorption:number){bound(filtered,20,100,'Filtered tracer units');bound(reabsorption,0,100,'Reabsorbed percentage');const returned=filtered*reabsorption/100;return {filtered,returned,excreted:filtered-returned};}
export const impulseStages=[
 {name:'Resting',voltage:-70,note:'Resting membrane potential; ion gradients are maintained.'},
 {name:'Depolarization',voltage:30,note:'Voltage-gated sodium channels open; sodium enters.'},
 {name:'Repolarization',voltage:-60,note:'Sodium channels inactivate and potassium leaves.'},
 {name:'Hyperpolarization',voltage:-80,note:'Potassium conductance remains elevated briefly.'},
 {name:'Recovery',voltage:-70,note:'Membrane returns toward resting potential.'}
] as const;
export function impulse(stimulus:number,stage:number){integer(stimulus,0,10,'Stimulus');integer(stage,0,4,'Phase');const triggered=stimulus>=5;return {triggered,...impulseStages[triggered?stage:0]};}
