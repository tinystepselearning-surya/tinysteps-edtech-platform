import {useEffect,useMemo,useState} from 'react';
import {chapterPages} from '../../../packages/academy/site/knowledge-pages';
import {academicReference} from '../../../packages/academy/site/academic-pages';
import {formulaDirectory} from '../../../packages/academy/resources/revision';
import {buildRecallDeck,recallPriorities,recallQueue,rateRecall,type RecallRating,type RecallRatings,type RecallCard} from '../../../packages/academy/resources/recall';
import conceptCards from '../../../packages/academy/content/jee-recall-concepts.json';
import {allDrafts} from './draft-inventory';
import {reviewQuestionRefs} from './PracticeWorkspace';
import type {DraftInput} from '../../../packages/academy/content/library';
import type {Subject} from '../../../packages/academy/knowledge/registry';
import type {SessionRecord} from '../../../packages/academy/assessment/performance';
import type {ReviewView} from '../../../packages/academy/site/review-routes';
import {SiteLink} from './InstitutionalPages';
const deck=buildRecallDeck(formulaDirectory(chapterPages),conceptCards,academicReference);
const chapterById=new Map<string,typeof chapterPages[number]>(chapterPages.map(c=>[c.unitId,c]));
export type RecallProps={ratings:RecallRatings;onRate:(id:string,rating:RecallRating)=>void};
export function RecallWorkspace({subject,unit,history,ratings,onRate,go,onPractice,onLesson}:{subject:Subject|'all';unit:string;history:readonly SessionRecord[];go:(v:ReviewView)=>void;onPractice:(ids:string[])=>void;onLesson:(id:string)=>void}&RecallProps){
 const [ready,setReady]=useState(false),[mode,setMode]=useState<'all'|'unreviewed'|'revisit'>('all'),[kind,setKind]=useState<RecallCard['kind']|'all'>('all'),[chosen,setChosen]=useState(''),[revealed,setRevealed]=useState('');
 useEffect(()=>{setReady(true);},[]);
 const priority=useMemo(()=>recallPriorities(academicReference,allDrafts as DraftInput[],history,reviewQuestionRefs),[history]);
 const scope={subject:subject==='all'?undefined:subject,unitId:unit==='all'?undefined:unit,kind:kind==='all'?undefined:kind};
 const scoped=recallQueue(deck,ratings,priority,{...scope,mode:'all'}),queue=recallQueue(deck,ratings,priority,{...scope,mode});
 const card=queue.find(c=>c.id===chosen)||queue[0],show=!!card&&revealed===card.id;
 const next=()=>{if(card){setChosen(queue[(queue.findIndex(c=>c.id===card.id)+1)%queue.length]?.id||'');setRevealed('');}};
 function rate(r:RecallRating){if(!card||!show)return;const nextRatings=rateRecall(deck,ratings,card.id,r),nextQueue=recallQueue(deck,nextRatings,priority,{...scope,mode});onRate(card.id,r);setChosen(nextQueue.find(c=>c.id!==card.id)?.id||nextQueue[0]?.id||'');setRevealed('');}
 const linked=card?.conceptId?allDrafts.filter(d=>d.conceptIds.includes(card.conceptId!)):[];
 const practiceIds=linked.filter(d=>d.body.kind==='question').slice(0,30).map(d=>d.id),lesson=linked.find(d=>d.body.kind==='lesson');
 return <section className="inst-section recall-workspace" aria-label="Active recall studio"><h2>Active recall studio</h2><p>Recall the answer before revealing it. Self-ratings and current-session incorrect assessment responses guide the queue; recall ratings are not assessment scores.</p>
 <p>{deck.length} cards across the historical chapter catalogue · {deck.filter(c=>c.kind==='formula').length} formula cards · {deck.filter(c=>c.kind==='concept').length} concept cards. Subject and chapter follow the filters above; formula text search does not restrict recall.</p>
 <div className="recall-controls"><label className="inst-field">Recall card type<select disabled={!ready} value={kind} onChange={e=>{setKind(e.target.value as typeof kind);setChosen('');setRevealed('');}}><option value="all">All cards</option><option value="formula">Formula recall</option><option value="concept">Concept recall</option></select></label><label className="inst-field">Recall queue<select disabled={!ready} value={mode} onChange={e=>{setMode(e.target.value as typeof mode);setChosen('');setRevealed('');}}><option value="all">Priority order</option><option value="unreviewed">Not reviewed</option><option value="revisit">Needs review</option></select></label></div>
 <p role="status">{scoped.filter(c=>ratings[c.id]==='recalled').length} recalled · {scoped.filter(c=>ratings[c.id]==='revisit').length} need review · {scoped.filter(c=>!ratings[c.id]).length} not reviewed · {queue.length} in queue</p>
 {card?<article className="recall-card"><p className="eyebrow">{card.subject} · {chapterById.get(card.unitId)?.title} · {card.kind}</p><p>{card.priorityReason==='concept-error'?'Prioritised: incorrect response on this concept':card.priorityReason==='chapter-error'?'Prioritised: incorrect response within this chapter':'General active recall'}</p><h3>{card.front}</h3>{show?<div className="recall-answer"><p><strong>{card.back}</strong></p><p>{card.condition}</p></div>:<p>Say or write your answer before revealing it.</p>}<div className="recall-actions"><button type="button" disabled={!ready} aria-expanded={show} onClick={()=>setRevealed(show?'':card.id)}>{show?'Hide answer':'Reveal answer'}</button><button type="button" disabled={!ready||!show} onClick={()=>rate('revisit')}>Needs review</button><button className="inst-primary" type="button" disabled={!ready||!show} onClick={()=>rate('recalled')}>Recalled correctly</button><button type="button" disabled={!ready||queue.length<2} onClick={next}>Next card</button></div>{show&&<div className="recall-actions"><SiteLink to={chapterById.get(card.unitId)!.id as ReviewView} go={go}>Open related chapter</SiteLink>{lesson&&<button type="button" onClick={()=>onLesson(lesson.id)}>Review linked lesson</button>}{practiceIds.length>0&&<button type="button" onClick={()=>onPractice(practiceIds)}>Practise linked concept</button>}</div>}</article>:<p>No cards match the queue and filters. Choose another queue or chapter.</p>}
 <p>Ratings last only during this browser session; they reset on reload. A blank assessment response alone does not prioritise a card. Review priority is a transparent heuristic, not spaced-repetition scheduling or a mastery prediction.</p></section>;
}
