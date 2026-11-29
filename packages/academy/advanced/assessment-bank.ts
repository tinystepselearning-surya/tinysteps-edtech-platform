import physics from './physics-drafts.json' with {type:'json'};
import chemistry from './chemistry-drafts.json' with {type:'json'};
import mathematics from './mathematics-drafts.json' with {type:'json'};
import pilots from './pilot-drafts.json' with {type:'json'};
import registry from './syllabus-registry-2026.json' with {type:'json'};
import type {Item} from './assessment-types.ts';
const pilotItems=pilots.map(q=>({...q,chapterId:registry.chapters.find(c=>c.subject===q.subject&&q.conceptIds.some(id=>c.pilotConceptIds.includes(id)))?.id}));
export const draftBank=[...physics.questions,...chemistry.questions,...mathematics.questions,...pilotItems] as unknown as Item[];
export const chapterChoices=registry.chapters.map(c=>({id:c.id,title:c.title,subject:c.subject}));
