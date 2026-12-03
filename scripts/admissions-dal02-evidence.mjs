// DAL02/DAL07: education and career research, not institution-specific outcomes.
import {foundationalEvidence,foundationalSources} from './admissions-dal07-foundational.mjs';
import {refineEvidence} from './admissions-dal-r04-refinements.mjs';
import {enrichAcademicEvidence} from './admissions-dal-r10-academic.mjs';
export const sources=Object.freeze({
 ...foundationalSources,
 ies:Object.freeze({title:'Organizing Instruction and Study to Improve Student Learning',publisher:'Institute of Education Sciences / What Works Clearinghouse',year:2007,url:'https://ies.ed.gov/ncee/wwc/PracticeGuide/1',checkedOn:'2026-12-02',finding:'Quizzing supports learning and helps students identify material requiring further study.'}),
 review:Object.freeze({title:'Improving Students’ Learning With Effective Learning Techniques',publisher:'Dunlosky et al. · Psychological Science in the Public Interest',year:2013,url:'https://doi.org/10.1177/1529100612453266',checkedOn:'2026-12-02',finding:'The review rated practice testing and distributed practice as high utility; interleaved practice was rated moderate and recommended in appropriate contexts.'})
});
export const evidenceByArticle=Object.freeze(enrichAcademicEvidence(refineEvidence({...foundationalEvidence,'weekly-error-review':Object.freeze({
 answer:'Identify gaps after practice, revisit the underlying concepts and use spaced self-testing to check progress.',
 sourceIds:Object.freeze(['ies','review']),
 application:'The weekly error review and classification workflow is a suggested practical application of general learning research, not a separately tested JEE intervention.',
 limitations:'These sources concern general learning, not Sri Raama outcomes or guaranteed JEE ranks or score increases.',
 questions:Object.freeze([{q:'Should I only review incorrect answers?',a:'No. Review correct answers too if you cannot independently explain the reasoning.'},{q:'How should I revisit a difficult topic?',a:'Study the missing concept, attempt a fresh question without notes and return to it later.'}])
}),
 'spaced-revision-plan':Object.freeze({
 answer:'Revisit previously studied chapters across multiple sessions, using retrieval and feedback rather than only rereading.',
 sourceIds:Object.freeze(['review','ies']),
 application:'A weekly revision calendar is one practical implementation of distributed practice. The recommended intervals should be adapted to the learner and subject.',
 limitations:'General research does not establish one optimal timetable for Telangana or Andhra Pradesh Intermediate students, or guarantee board marks.',
 questions:Object.freeze([{q:'How often should I revise a chapter?',a:'There is no universal interval. Revisit difficult topics sooner and adjust the schedule using actual recall.'},{q:'Should I still study new chapters?',a:'Yes. Plan short revisits alongside current coursework.'}])
 }),
 'biology-active-recall':Object.freeze({
 answer:'Recall and explain a biology concept without notes, check it against trusted material, and return to it later.',
 sourceIds:Object.freeze(['review','ies']),
 application:'Diagram reconstruction is a suggested biology-specific application of practice testing; the cited studies do not evaluate this exact NEET routine.',
 limitations:'General learning evidence does not predict NEET marks or a particular medical admission outcome.',
 questions:Object.freeze([{q:'Is rereading always useless?',a:'No. Use reading to clarify a gap, then retrieve and check your understanding.'},{q:'How should I check a diagram?',a:'Compare its labels and relationships with the relevant prescribed textbook.'}])
 })
})));
const origin='https://admissions.tinystepslearning.com';
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const slug=x=>typeof x==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x);
const text=x=>typeof x==='string'&&x.trim().length>0;
// Pure candidate metadata contract; not a CMS or authorization boundary.
export function publicationMetadata(article,author,evidence,asOf){
 if(!article||article.status!=='published')throw Error('Not published');
 if(!author||author.approved!==true||!text(author.id)||author.id!==article.authorId||!text(author.name)||!text(author.designation)||!text(author.bio)||!slug(author.slug)||!date(author.approvedAt))throw Error('Author not approved');
 if(!slug(article.slug)||!slug(article.topic)||!text(article.title)||!text(article.summary)||!Array.isArray(article.sections)||!article.sections.length||article.sections.some(s=>!Array.isArray(s)||s.length!==2||!s.every(text)))throw Error('Incomplete article');
 if(!date(asOf)||!date(article.approvedAt)||!date(article.publishedAt)||!date(article.modifiedAt)||author.approvedAt>article.approvedAt||article.approvedAt>article.publishedAt||article.publishedAt>article.modifiedAt||article.modifiedAt>asOf||!text(article.reviewerId))throw Error('Invalid approval or date');
 if(!evidence||!text(evidence.answer)||!text(evidence.application)||!text(evidence.limitations)||!Array.isArray(evidence.sourceIds)||!evidence.sourceIds.length||evidence.sourceIds.some(id=>!Object.hasOwn(sources,id)||sources[id].checkedOn>article.approvedAt))throw Error('Unresolved evidence');
 const url=origin+'/sri-raama/insights/'+article.topic+'/'+article.slug+'/';
 const profile=origin+'/sri-raama/leadership/'+author.slug+'/';
 const person={'@type':'Person','@id':profile+'#person',name:author.name,jobTitle:author.designation,description:author.bio,url:profile};
 return {canonical:url,title:article.title,description:article.summary,robots:'index,follow',openGraph:{type:'article',title:article.title,description:article.summary,url},schema:{'@context':'https://schema.org','@graph':[{'@type':'BlogPosting','@id':url+'#article',headline:article.title,description:article.summary,mainEntityOfPage:url,datePublished:article.publishedAt,dateModified:article.modifiedAt,author:{'@id':person['@id']},publisher:{'@type':'Organization',name:'Sri Raama Educational Institutions'},citation:[...new Set(evidence.sourceIds)].map(id=>sources[id].url)},person,{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Academic Insights',item:origin+'/sri-raama/insights/'},{'@type':'ListItem',position:2,name:article.topic,item:origin+'/sri-raama/insights/'+article.topic+'/'},{'@type':'ListItem',position:3,name:article.title,item:url}]}]},authorProfileSchema:{'@context':'https://schema.org','@type':'ProfilePage',mainEntity:person}};
}
