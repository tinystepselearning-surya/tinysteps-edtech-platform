import type {Item,Response,Rule,Outcome,LearnerItem} from './assessment-types.ts';
export function validateItem(item:Item):void;
export function scoreAdvanced(item:Item,response:Response,rule:Rule):{outcome:Outcome;points:number};
export function learnerItem(item:Item):LearnerItem;
