import {boundedNumber as bound} from '../core/model-contract.ts';
// Equal-amplitude coherent point slits, paraxial approximation, no diffraction envelope.
export function doubleSlit(wavelengthNm:number,separationMm:number,distanceM:number,positionMm:number){
 bound(wavelengthNm,400,700,'Wavelength');bound(separationMm,.2,1,'Slit separation');bound(distanceM,.5,2,'Screen distance');bound(positionMm,-5,5,'Screen coordinate');
 const fringeMm=wavelengthNm*1e-3*distanceM/separationMm;
 const order=positionMm/fringeMm;
 return {fringeMm,order,intensity:Math.cos(Math.PI*order)**2,pathDifferenceNm:separationMm*positionMm/distanceM*1000};
}
// Piecewise constant forward drop and series dynamic resistance. No reverse leakage or breakdown.
// This is a qualitative circuit model, not a calibrated real-device I–V curve.
export function diodeCurrent(voltage:number,drop:number,resistance:number){
 bound(voltage,-3,3,'Source voltage');bound(drop,.3,.7,'Forward drop');bound(resistance,100,1000,'Series resistance');
 const currentMa=Math.max(0,voltage-drop)/resistance*1000;
 return {currentMa,bias:voltage<0?'Reverse bias':voltage===0?'Zero bias':'Forward bias',conducting:voltage>drop,loadVoltage:currentMa*resistance/1000};
}
export function rectifierSample(peak:number,drop:number,phase:number,fullWave:boolean){
 bound(peak,1,3,'Input peak');bound(drop,.3,.7,'Diode drop');bound(phase,0,360,'Phase');
 const input=phase===0||phase===180||phase===360?0:peak*Math.sin(phase*Math.PI/180);
 // One diode for half-wave, ideal bridge with two equal drops for full-wave, resistive load.
 const output=Math.max(0,(fullWave?Math.abs(input):input)-(fullWave?2:1)*drop);
 return {input,output,conducting:output>0,peakOutput:Math.max(0,peak-(fullWave?2:1)*drop)};
}
