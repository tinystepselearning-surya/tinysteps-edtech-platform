// ILP01 candidate contract: pure, host-independent, no DOM or cloud access.
// This is an internal prototype; no public API or application integration yet.
export type TeachingModel<Input,Output> = Readonly<{
 id:string;
 version:1;
 assumptions:readonly string[];
 evaluate:(input:Input)=>Output;
}>;
export function boundedNumber(value:number,min:number,max:number,label:string):number{
 if(!Number.isFinite(value)||value<min||value>max)throw new RangeError(label+' outside supported teaching range');
 return value;
}
