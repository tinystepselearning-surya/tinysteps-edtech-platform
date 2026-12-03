import * as React from 'react';
import {useState} from 'react';
import type {conceptReview} from '../assessment/concept-review.ts';
type Deck=NonNullable<ReturnType<typeof conceptReview>>;
export function ConceptReview({deck,title,onExperiment,onPractice,onAssessment,onBrowse}:{deck:Deck;title:string;onExperiment:()=>void;onPractice:()=>void;onAssessment:()=>void;onBrowse:()=>void}){
 const [index,I]=useState(0),[revealed,R]=useState(false),[seen,S]=useState<number[]>([]);
 const card=deck.cards[index];
 function navigate(n:number){I(n);R(false);}
 function reveal(){R(true);S(old=>old.includes(index)?old:[...old,index]);}
 return <section className="ilp-assessment" aria-label="Concept revision cards"><header className="ilp-assessment-heading"><div><p className="exam-kicker">TINY STEPS ACADEMY · RECALL · EXPLAIN · APPLY</p><h1>Concept revision cards</h1><p>{deck.pathway} · {deck.subject} · {title}</p></div><button onClick={onBrowse}>Browse laboratories</button></header>
 <div className="ilp-assessment-card" data-review-card={card.id}>
 <p role="status">Card {index+1} of {deck.cards.length} · {card.level} · {seen.length} revealed this visit</p>
 <p className="ilp-assessment-note">Try to explain or solve the question independently before revealing the answer. For multiple-answer questions, recall all applicable choices.</p>
 <h2>{card.prompt}</h2>{card.options.length>0&&<ul aria-label="Original question choices">{card.options.map(option=><li key={option}>{option}</li>)}</ul>}
 {revealed?<div data-review-answer="true"><h3>Answer</h3><p>{card.answer}</p><h3>Reasoning and explanation</h3><p>{card.explanation}</p><button aria-expanded={true} onClick={()=>R(false)}>Hide answer</button></div>:<button className="exam-primary" aria-expanded={false} onClick={reveal}>Reveal answer and explanation</button>}
 <div className="ilp-assessment-actions"><button disabled={index===0} onClick={()=>navigate(index-1)}>Previous card</button><button disabled={index===deck.cards.length-1} onClick={()=>navigate(index+1)}>Next card</button><button onClick={()=>{S([]);navigate(0);}}>Restart cards</button></div>
 <p className="ilp-assessment-note">{deck.sourceYear} {deck.mapping==='supplementary'?'supplementary topic':'historical topic link'} · Original practice; {deck.academicReview==='approved'?'academic review complete; independent source verification pending.':'independent academic and source review pending.'}</p></div>
 <div className="ilp-assessment-card"><h2>Apply the concept</h2><p>Return to the model and change a condition, then explain the outcome. Practice uses familiar questions from the same bank; it is not an unseen test or proof of mastery.</p><div className="ilp-assessment-actions"><button onClick={onExperiment}>Open experiment</button><button onClick={onPractice}>Guided practice</button><button onClick={onAssessment}>Check this concept</button></div><p className="ilp-assessment-note">Card reveals are temporary and never added to assessment evidence or saved to an account.</p></div></section>;
}
