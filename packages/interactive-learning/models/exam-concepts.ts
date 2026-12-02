import {boundedNumber} from '../core/model-contract.ts';
export function quadraticExperiment(a:number,b:number,c:number){
 boundedNumber(a,-3,3,'a');boundedNumber(b,-6,6,'b');boundedNumber(c,-8,8,'c');
 if(!Number.isInteger(a)||!Number.isInteger(b)||!Number.isInteger(c)||a===0)throw new RangeError('Use nonzero integer a and integer b, c');
 const discriminant=b*b-4*a*c,vertexX=-b/(2*a),vertexY=a*vertexX*vertexX+b*vertexX+c;
 const roots=discriminant<0?[]:discriminant===0?[vertexX]:[(-b-Math.sqrt(discriminant))/(2*a),(-b+Math.sqrt(discriminant))/(2*a)].sort((x,y)=>x-y);
 return {discriminant,vertexX,vertexY,roots,value:(x:number)=>a*x*x+b*x+c};
}
export function dilutionExperiment(initialMl:number,concentration:number,addedMl:number){
 boundedNumber(initialMl,100,200,'Initial volume');boundedNumber(concentration,.5,2,'Initial concentration');boundedNumber(addedMl,0,400,'Added water');
 const moles=concentration*initialMl/1000,finalMl=initialMl+addedMl;
 return {moles,finalMl,molarity:moles/(finalMl/1000),ratio:initialMl/finalMl};
}
