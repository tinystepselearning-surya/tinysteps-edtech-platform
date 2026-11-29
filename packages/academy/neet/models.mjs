// Dormant pure model functions for a future accessible Biology visual layer.
export function cardiacOutput(heartRate,strokeVolume){
 if(!Number.isFinite(heartRate)||!Number.isFinite(strokeVolume)||heartRate<30||heartRate>220||strokeVolume<20||strokeVolume>150)throw new RangeError('Outside educational model domain');
 return {millilitresPerMinute:heartRate*strokeVolume,litresPerMinute:heartRate*strokeVolume/1000};
}
export function calvinCycle(carbonsFixed){
 if(!Number.isInteger(carbonsFixed)||carbonsFixed<3||carbonsFixed>30||carbonsFixed%3!==0)throw new RangeError('Choose a multiple of three CO2 molecules');
 return {carbonDioxide:carbonsFixed,atp:3*carbonsFixed,nadph:2*carbonsFixed,netTriosePhosphate:carbonsFixed/3,regenerationTriosePhosphate:5*carbonsFixed/3};
}
export const circulationPath=Object.freeze(['systemic tissues','vena cava','right atrium','tricuspid valve','right ventricle','pulmonary valve','pulmonary trunk and arteries','lungs','pulmonary veins','left atrium','mitral valve','left ventricle','aortic valve','aorta','systemic tissues']);
