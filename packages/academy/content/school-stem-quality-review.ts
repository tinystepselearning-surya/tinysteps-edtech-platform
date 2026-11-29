// EDX 23B.7: separate chapter evidence from content completeness and review.
import {chapters,links} from './school-stem-curriculum.ts';
import {lessons} from './school-stem.ts';
import {expandedBanks} from './school-stem-mixed-assessment.ts';
import {numericItems} from './school-stem-expanded-bank.ts';
// Independently recomputed from the 30 existing numerical prompts; no use of stored answer values.
export const numericReferenceCalculations:Readonly<Record<string,number>>={
 'g6-math-1':7+7*4,'g6-math-2':180-38,'g6-math-3':Math.round(6749/100)*100,
 'g6-math-4':12+8+15+5,'g6-math-5':6,'g6-math-6':2*(8+3),'g6-math-7':48*3/8,
 'g6-math-8':18/2,'g6-math-9':6,'g6-math-10':-8+13-6,
 'g6-science-5':12.9-1.4,'g6-science-7':31-18,
 'g7-math-1-1':4.2*10,'g7-math-1-2':48/(3+5)*2,'g7-math-1-3':2.4*.35,
 'g7-math-1-4':3*9-7,'g7-math-1-5':180-117,'g7-math-1-6':30-8-13,
 'g7-math-1-7':180-38-82,'g7-math-1-8':(7/8)/(1/4),
 'g7-math-2-1':6+7+9,'g7-math-2-2':(-9)*(-4)/(-6),'g7-math-2-3':42,
 'g7-math-2-4':9.6/.8,'g7-math-2-5':(4+6+10+12)/4,'g7-math-2-6':360/60,'g7-math-2-7':(39-4)/5,
 'g7-science-1':(12+15+18)/3,'g7-science-8':150/25,'g7-science-11':90-22
};
export function numericAudit(){
 return numericItems.map(q=>{const expected=numericReferenceCalculations[q.chapterId];return {id:q.id,chapterId:q.chapterId,expected,stored:q.answer,match:Number.isFinite(expected)&&Math.abs(expected-q.answer)<=1e-9};});
}
export const curriculumReviewNotes=[
 {id:'g6-germination',chapterId:'g6-science-2',status:'activity-confirmed',source:'https://ciet.ncert.gov.in/activity/grade6?lang=en',note:'CIET activity list explicitly connects germination with Diversity in the Living World. This is activity evidence, not full textbook mapping.'},
 {id:'g7-decimals',chapterId:'g7-math-1-3',status:'placement-conflict',source:'https://ciet.ncert.gov.in/activity/grade7?lang=en',note:'CIET lists decimal multiplication under Part I chapter 3, but independent print-section catalogues place systematic multiplication in Part II chapter 4. Treat Part I multiplication as activity-linked enrichment pending exact edition review.'},
 {id:'g7-decimals-part2',chapterId:'g7-math-2-4',status:'placement-conflict',source:'https://www.ncerttextbooks.com/ncert-books/class-7/ganita-prakash/ganita-prakash-ii/',note:'Independent print-section catalogue supports multiplication and division here. Primary print verification is pending.'},
 {id:'g7-data',chapterId:'g7-math-2-5',status:'catalogue-corroborated',source:'https://www.ncerttextbooks.com/ncert-books/class-7/ganita-prakash/ganita-prakash-ii/',note:'Independent section catalogue supports data visualisation and representative values; no primary print approval.'}
] as const;
export function qualityInventory(grade:6|7){
 const audited=numericAudit();
 return chapters.filter(c=>c.grade===grade).map(c=>{
  const mapped=links.filter(l=>l.chapterId===c.id&&l.kind==='selected-concept').map(l=>lessons.find(x=>x.id===l.lessonId)).filter(l=>l!==undefined);
  const bank=expandedBanks.find(b=>b.chapterId===c.id);
  return {chapterId:c.id,topic:c.topic,sourceStatus:c.sourceStatus,lessonCount:mapped.length,modelCount:mapped.filter(l=>l.model&&l.model!=='breathing-diagram').length,bankCount:bank?.items.length??0,numericChecked:audited.filter(q=>q.chapterId===c.id&&q.match).length,facultyStatus:'pending' as const,notes:curriculumReviewNotes.filter(n=>n.chapterId===c.id)};
 });
}
