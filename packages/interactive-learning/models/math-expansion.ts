import {boundedNumber as bound} from '../core/model-contract.ts';
function integer(n:number,min:number,max:number,label:string){bound(n,min,max,label);if(!Number.isInteger(n))throw new RangeError(label+' must be integral');return n;}
export function matrixTransform(a:number,b:number,c:number,d:number){
 [a,b,c,d].forEach(n=>integer(n,-2,2,'Matrix entry'));
 const determinant=a*d-b*c;
 return {determinant,area:Math.abs(determinant),invertible:determinant!==0,orientation:determinant>0?'Preserved':determinant<0?'Reversed':'Collapsed',inverse:determinant===0?null:[d/determinant,-b/determinant,-c/determinant,a/determinant],vertices:[[0,0],[a,c],[a+b,c+d],[b,d]]};
}
export function probabilityTree(prior:number,givenA:number,givenNotA:number){
 [prior,givenA,givenNotA].forEach(n=>integer(n,0,100,'Percentage'));
 const counts=[prior*givenA,prior*(100-givenA),(100-prior)*givenNotA,(100-prior)*(100-givenNotA)];
 const eventCount=counts[0]+counts[2];
 return {counts,event:eventCount/10000,posterior:eventCount===0?null:counts[0]/eventCount};
}
export function combinations(n:number,r:number){integer(n,0,10,'n');integer(r,0,n,'r');let value=1;for(let i=1;i<=r;i++)value=value*(n-i+1)/i;return Math.round(value);}
export function arrangements(n:number,r:number){
 integer(n,1,6,'Objects');integer(r,0,n,'Selections');let ordered=1;for(let i=0;i<r;i++)ordered*=n-i;
 return {ordered,unordered:combinations(n,r),withRepetition:n**r};
}
export function spaceLines(y:number,z:number,slope:number){
 integer(y,-2,2,'Offset y');integer(z,-2,2,'Offset z');integer(slope,-2,2,'Direction y');
 // L1=(t,0,0); L2=(u,y+slope*u,z). Both infinite; directions never zero.
 const distance=slope===0?Math.hypot(y,z):Math.abs(z);
 const t=slope===0?0:-y/slope;
 return {distance,kind:slope===0?(distance===0?'Coincident':'Parallel'):(z===0?'Intersecting':'Skew'),angle:Math.atan(Math.abs(slope))*180/Math.PI,closest:[[t,0,0],[t,slope===0?y:0,z]]};
}
export function binomialCoefficients(n:number,k:number){
 integer(n,0,8,'Exponent');integer(k,0,n,'Term index');
 const coefficients=Array.from({length:n+1},(_,i)=>combinations(n,i));
 return {coefficients,coefficient:coefficients[k],sum:coefficients.reduce((a,b)=>a+b,0),xPower:k,middle:n%2===0?[n/2]:[(n-1)/2,(n+1)/2]};
}
