// Historical-reference teaching data. Neutral atoms, ground-state first ionisation energies.
// NIST ASD v5.12, DOI 10.18434/T4W30F; rounded to two decimal places (eV).
export const mainGroupRows=[
 {period:2,core:'[He]',elements:[['Li',3,1,5.39],['Be',4,2,9.32],['B',5,13,8.30],['C',6,14,11.26],['N',7,15,14.53],['O',8,16,13.62],['F',9,17,17.42],['Ne',10,18,21.56]]},
 {period:3,core:'[Ne]',elements:[['Na',11,1,5.14],['Mg',12,2,7.65],['Al',13,13,5.99],['Si',14,14,8.15],['P',15,15,10.49],['S',16,16,10.36],['Cl',17,17,12.97],['Ar',18,18,15.76]]}
] as const;
export function mainGroupAtom(symbol:string){
 for(const row of mainGroupRows)for(const [s,z,group,ionisation] of row.elements)if(s===symbol){
  const valence=group<=2?group:group-10,sElectrons=Math.min(2,valence),pElectrons=Math.max(0,valence-2);
  const pBoxes=Array.from({length:3},(_,i)=>Math.min(2,Number(pElectrons>i)+Number(pElectrons>i+3)));
  return {symbol:s,z,group,period:row.period,core:row.core,valence,sElectrons,pElectrons,pBoxes,ionisation,configuration:row.core+' '+row.period+'s'+sElectrons+(pElectrons?' '+row.period+'p'+pElectrons:'')};
 }
 throw Error('Element outside selected period-2/3 model');
}
export const pBlockGroups=[13,14,15,16,17,18] as const;
export function pBlockGroup(group:number){
 if(!(pBlockGroups as readonly number[]).includes(group))throw Error('Unsupported p-block group');
 return {group,sElectrons:2,pElectrons:group-12,valence:group-10,outer:'ns²np'+['','¹','²','³','⁴','⁵','⁶'][group-12],period2:mainGroupAtom(mainGroupRows[0].elements[group-11][0]),period3:mainGroupAtom(mainGroupRows[1].elements[group-11][0])};
}
// Selected observed/representative molecular bond angles; idealized geometry drawing is not to scale.
export const molecules=[
 {id:'co2',formula:'CO₂',central:'C',terminal:'O',bonds:2,lonePairs:0,domainGeometry:'Linear',shape:'Linear',angle:'180°',polar:false,reason:'Two opposite bond dipoles cancel.'},
 {id:'bf3',formula:'BF₃',central:'B',terminal:'F',bonds:3,lonePairs:0,domainGeometry:'Trigonal planar',shape:'Trigonal planar',angle:'120°',polar:false,reason:'Three symmetric bond dipoles cancel.'},
 {id:'ch4',formula:'CH₄',central:'C',terminal:'H',bonds:4,lonePairs:0,domainGeometry:'Tetrahedral',shape:'Tetrahedral',angle:'109.5°',polar:false,reason:'The tetrahedral arrangement cancels bond dipoles.'},
 {id:'nh3',formula:'NH₃',central:'N',terminal:'H',bonds:3,lonePairs:1,domainGeometry:'Tetrahedral',shape:'Trigonal pyramidal',angle:'≈107°',polar:true,reason:'The bond dipoles do not cancel in the pyramidal shape.'},
 {id:'h2o',formula:'H₂O',central:'O',terminal:'H',bonds:2,lonePairs:2,domainGeometry:'Tetrahedral',shape:'Bent',angle:'≈104.5°',polar:true,reason:'The two O–H bond dipoles do not cancel in the bent shape.'}
] as const;
export function molecularGeometry(id:string){const m=molecules.find(x=>x.id===id);if(!m)throw Error('Unsupported molecular model');return {...m,domains:m.bonds+m.lonePairs};}
