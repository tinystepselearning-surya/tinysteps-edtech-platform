// ILP05-A: authored, versioned activity definitions; publication is fail-closed.
export type Activity=Readonly<{id:string;version:1;title:string;domain:'construction';ageMin:number;ageMax:number;objective:string;instructions:string;hints:readonly string[];explain:string;assumptions:string;renderer:'grid';review:'pending'|'approved';publication:'preview'|'public';reviewEvidence?:string}>;
export function defineActivities(items:readonly Activity[]):readonly Activity[]{
 const ids=new Set<string>();
 return Object.freeze(items.map(a=>{
  if(!/^[a-z][a-z0-9-]{2,79}$/.test(a.id)||ids.has(a.id)||a.version!==1)throw new Error('Invalid activity identity');
  ids.add(a.id);
  if(!Number.isInteger(a.ageMin)||!Number.isInteger(a.ageMax)||a.ageMin<3||a.ageMax>18||a.ageMin>a.ageMax)throw new Error('Invalid age range');
  if(![a.title,a.objective,a.instructions,a.explain,a.assumptions,...a.hints].every(x=>typeof x==='string'&&x.trim().length>0)||!a.hints.length)throw new Error('Incomplete learning content');
  if(a.review!=='pending'&&a.review!=='approved'||a.publication!=='preview'&&a.publication!=='public')throw new Error('Invalid review state');
  if(a.publication==='public'&&(a.review!=='approved'||!a.reviewEvidence?.trim()))throw new Error('Public activity requires recorded academic approval');
  return Object.freeze({...a,hints:Object.freeze([...a.hints])});
 }));
}
export function publicActivities(items:readonly Activity[]){return items.filter(a=>a.publication==='public'&&a.review==='approved'&&!!a.reviewEvidence?.trim());}
