// Evidence tiers deliberately distinguish government school planning from direct textbook inspection.
import {chapters} from './school-stem-curriculum.ts';
const kvs='https://cdnbbsr.s3waas.gov.in/s3kv024a04cc7c870cd1cea818dea66958/uploads/2026/04/2026043072.pdf';
const ndli='https://www.ndl.iitkgp.ac.in/se_document/ncert/ncert/9cb8d6d56d921e3b0f1ccdec02f9b5cb';
type Row=[id:string,title:string,source:string,scope:string,ncert:string];
const rows:Row[]=[
 ['g6-math-9','Symmetry',ndli,'NCERT-provided chapter metadata, dated December 2024; listed ninth in Grade 6 Ganita Prakash.','https://ncert.nic.in/textbook/pdf/fegp109.pdf'],
 ['g6-science-1','The Wonderful World of Science',kvs,'Grade VI science, April; scientific observation and inquiry.','https://ncert.nic.in/textbook.php?fecu1=1-1'],
 ['g6-science-12','Beyond Earth',kvs,'Grade VI science, January; Solar System and universe.','https://ncert.nic.in/textbook.php?fecu1=12-12'],
 ['g7-math-2-1','Geometric Twins',kvs,'Grade VII mathematics, September; congruence.','https://ncert.nic.in/textbook.php?gegp2=1-7'],
 ['g7-math-2-2','Operations with Integers',kvs,'Grade VII mathematics, October; signed numbers.','https://ncert.nic.in/textbook.php?gegp2=2-7'],
 ['g7-math-2-3','Finding Common Ground',kvs,'Grade VII mathematics, November; factors, HCF and LCM.','https://ncert.nic.in/textbook.php?gegp2=3-7'],
 ['g7-math-2-4','Another Peek Beyond the Point',kvs,'Grade VII mathematics, November; decimal activities. Multiplication/division placement still needs exact print sections.','https://ncert.nic.in/textbook.php?gegp2=4-7'],
 ['g7-math-2-5','Connecting the Dots',kvs,'Grade VII mathematics, December; data gathering and graphs. Exact coverage of averages remains unverified.','https://ncert.nic.in/textbook.php?gegp2=5-7'],
 ['g7-math-2-6','Constructions and Tilings',kvs,'Grade VII mathematics, January; angle constructions and tilings.','https://ncert.nic.in/textbook.php?gegp2=6-7'],
 ['g7-math-2-7','Finding the Unknown',kvs,'Grade VII mathematics, February; equations and balance models.','https://ncert.nic.in/textbook.php?gegp2=7-7'],
 ['g7-science-1','The Ever-Evolving World of Science',kvs,'Grade VII science, May; observation and inquiry.','https://ncert.nic.in/textbook.php?gecu1=1-12'],
 ['g7-science-6','Adolescence: A Stage of Growth and Change',kvs,'Grade VII science, October; development. Academy activities protect privacy.','https://ncert.nic.in/textbook.php?gecu1=6-12'],
 ['g7-science-11','Light: Shadows and Reflections',kvs,'Grade VII science, January; light, shadows and reflection. Exact mathematical optics depth unverified.','https://ncert.nic.in/textbook.php?gecu1=11-12'],
 ['g7-science-12','Earth, Moon and Sun',kvs,'Grade VII science, February; relationships and rotation.','https://ncert.nic.in/textbook.php?gecu1=12-12']
];
export const supplementaryChapterEvidence=rows.map(([chapterId,title,source,scope,textbook])=>({chapterId,title,source,scope,textbook,tier:source===ndli?'ncert-provider-metadata' as const:'government-school-plan' as const,session:source===ndli?'2024 metadata':'2026–27 winter-station KVS plan',printSections:'pending' as const}));
export function reconciliationStatus(grade:6|7){
 const provisional=chapters.filter(c=>c.grade===grade&&c.sourceStatus==='catalogue-provisional');
 return {provisional:provisional.length,corroborated:provisional.filter(c=>supplementaryChapterEvidence.some(e=>e.chapterId===c.id)).length,items:supplementaryChapterEvidence.filter(e=>provisional.some(c=>c.id===e.chapterId))};
}
export const placementCautions=[
 {id:'decimal-multiplication',chapterId:'g7-math-1-3',lessonIds:['stem-decimals'],detail:'CIET activity links multiplication here; the Part II catalogue supports systematic operations there. Treat multiplication as activity-linked enrichment until print-section verification.'},
 {id:'germination',chapterId:'g6-science-2',lessonIds:['stem-germination'],detail:'CIET activity link supports chapter 2; life-process material also belongs with chapter 10. Do not claim exclusive textbook placement.'},
 {id:'optics-depth',chapterId:'g7-science-11',lessonIds:['stem-gap-light-reflection','stem-complete-shadow-model'],detail:'Topic link is corroborated; quantitative reflection and similar-triangle shadow geometry are Academy extensions pending section review.'}
] as const;
