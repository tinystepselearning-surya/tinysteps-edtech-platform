import registry from './registry.json' with {type:'json'};
import crosswalk from './source-crosswalk.json' with {type:'json'};
import starter from './biology-starter.json' with {type:'json'};
import cells from './biology-cell-photosynthesis.json' with {type:'json'};
import plants from './biology-plant-cardiorespiratory.json' with {type:'json'};
import regulation from './biology-human-regulation.json' with {type:'json'};
import challenges from './biology-application-challenges.json' with {type:'json'};
import diversity from './biology-diversity-structure.json' with {type:'json'};
import genetics from './biology-reproduction-genetics.json' with {type:'json'};
import ecology from './biology-welfare-biotech-ecology.json' with {type:'json'};
import remainingChallenges from './biology-remaining-challenges.json' with {type:'json'};
import {createNeetReviewEngine} from './engine.mjs';
export function mergeBiologyDrafts(batches){
 if(!Array.isArray(batches)||!batches.length)throw Error('No Biology drafts');
 for(const b of batches)if(b?.schemaVersion!==1||b.referenceCycle!==2026||b.status!=='draft'||b.publicationReady!==false||!Array.isArray(b.lessons)||!Array.isArray(b.questions))throw Error('Invalid draft batch');
 return structuredClone({schemaVersion:1,referenceCycle:2026,status:'draft',publicationReady:false,lessons:batches.flatMap(b=>b.lessons),questions:batches.flatMap(b=>b.questions)});
}
export const phase193Draft=mergeBiologyDrafts([starter,cells,plants,regulation,challenges]);
export const biologyDraft=mergeBiologyDrafts([phase193Draft,diversity,genetics,ecology,remainingChallenges]);
export const biologyEngine=createNeetReviewEngine(registry,biologyDraft,crosswalk);
export function biologyCoverage(){
 return registry.chapters.map(ch=>{
 const record=biologyEngine.chapter(ch.id);
 const lessonConcepts=new Set(record.lessons.flatMap(l=>l.concepts)),questionConcepts=new Set(record.questions.map(q=>q.concept));
 return {id:ch.id,title:ch.title,track:ch.track,concepts:ch.concepts.length,lessonConcepts:lessonConcepts.size,questionConcepts:questionConcepts.size,lessons:record.lessons.length,questions:record.questions.length,chapterGroupCoverage:ch.concepts.every(c=>lessonConcepts.has(c.id)&&questionConcepts.has(c.id)),publicationReady:false};
 });
}
