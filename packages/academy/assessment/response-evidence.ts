import type {SessionRecord} from './performance';
export type QuestionReference={id:string;version:number;revision:number};
// Only the latest response for the current question version and revision is usable.
export function latestCompatibleResponses(history:readonly SessionRecord[],current:readonly QuestionReference[]){
 const refs=new Map(current.map(q=>[q.id,q]));
 if(refs.size!==current.length)throw Error('Duplicate current question reference');
 const latest=new Map<string,'correct'|'incorrect'|'blank'>();
 for(const session of history)for(const row of session.result.items){
  if(!['correct','incorrect','blank'].includes(row.outcome))throw Error('Invalid response evidence');
  const ref=refs.get(row.id);
  if(ref&&row.version===ref.version&&row.revision===ref.revision)latest.set(row.id,row.outcome);else latest.delete(row.id);
 }
 return latest;
}
