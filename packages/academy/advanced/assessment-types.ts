export type Format='single-choice'|'multiple-correct'|'numeric';
export type Subject='physics'|'chemistry'|'mathematics';
export type Rule={full:number;wrong:number;blank:0;partialPerCorrect:number};
export type Response=string|string[]|null;
export type Outcome='correct'|'partial'|'incorrect'|'blank';
export type Item={id:string;subject:Subject;conceptIds:string[];chapterId?:string;format:Format;stem:string;options?:{id:string;text:string}[];correct:string|string[];solution:string;alternativeSolution?:string;difficulty?:string;review:string;provenance:string};
export type LearnerItem=Pick<Item,'id'|'subject'|'conceptIds'|'format'|'stem'|'options'>;
