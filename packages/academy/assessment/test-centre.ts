import type {Subject} from '../knowledge/registry';
export const testSubjects=['mathematics','physics','chemistry'] as const;
export type TestMode='chapter'|'part-syllabus';
export type TestItem={id:string;subject:Subject;version:number;revision:number};
export function selectTestItems<T extends TestItem>(items:readonly T[],allowedIds:readonly string[],mode:TestMode,limit:number):T[]{
 if(!['chapter','part-syllabus'].includes(mode)||!Number.isSafeInteger(limit)||limit<1||limit>30)throw Error('Invalid test selection');
 const allowed=new Set(allowedIds),seen=new Set<string>();
 const pool=items.filter(q=>{if(!allowed.has(q.id)||seen.has(q.id))return false;seen.add(q.id);return true;}).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 if(mode==='chapter')return structuredClone(pool.slice(0,limit));
 const groups=testSubjects.map(s=>pool.filter(q=>q.subject===s)),out:T[]=[];
 for(let i=0;out.length<limit&&groups.some(g=>i<g.length);i++)for(const g of groups)if(g[i]&&out.length<limit)out.push(g[i]);
 return structuredClone(out);
}
export function navigationState(ids:readonly string[],answers:Readonly<Record<string,unknown>>,visited:readonly string[],marked:readonly string[]){
 const v=new Set(visited),m=new Set(marked);
 const rows=ids.map(id=>({id,answered:Object.hasOwn(answers,id),visited:v.has(id),marked:m.has(id)}));
 return {rows,answered:rows.filter(r=>r.answered).length,unanswered:rows.filter(r=>!r.answered).length,notVisited:rows.filter(r=>!r.visited).length,marked:rows.filter(r=>r.marked).length};
}
export function testAccuracy(correct:number,incorrect:number){return correct+incorrect===0?null:100*correct/(correct+incorrect);}
