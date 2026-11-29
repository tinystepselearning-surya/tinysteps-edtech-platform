import {remediationAudit,remediatedBank,remediatedSeries} from '../packages/academy/tg-eapcet/remediated-bank.ts';
import cases from '../packages/academy/tg-eapcet/answer-verification-cases.json' with {type:'json'};
import {verifyAnswer} from './tg-eapcet-academic-audit-lib.mjs';
const b=remediatedBank(),byId=new Map([...b.items,...b.supplementary].map(q=>[q.id,q]));
const checks=cases.cases.map(c=>{
 const q=byId.get(c.id);
 // Explicitly rederive only the affected numerical cases; never automatically accept arbitrary stem changes.
 const updates={
 'tg-phys-008':{expectedStem:'A vehicle travels at the design speed on a frictionless banked circular road with v=20 m/s, r=80 m and g=10 m/s². Find tanθ.',value:20**2/(80*10)},
 'tg-phys-112':{expectedStem:'A 2 kg block is already sliding in the direction of a 12 N horizontal pull on level ground. The kinetic friction coefficient is 0.25 and g=10 m/s². What is its acceleration?',value:(12-.25*2*10)/2},
 'tg-zoo-014':{expectedStem:'For an X-linked recessive trait, a heterozygous carrier female XᴬXᵃ and an unaffected male XᴬY have children. What fraction of their sons is expected to express the recessive trait?',value:1/2}
 };
 return {id:c.id,...verifyAnswer(q,{...c,...updates[c.id]})};
});
const extra=[
 {id:'tg-math-225',expectedStem:'For x≠−2,1, the identity (2x+7)/((x−1)(x+2))=A/(x−1)+B/(x+2) holds. Find A−B.',value:(2+7)/3-(-4+7)/(-3),unit:'',method:'Evaluate cleared numerator at each pole'}
];
for(const c of extra)checks.push({id:c.id,...verifyAnswer(byId.get(c.id),c)});
const extraSupplement=[
 {id:'tg-math-246',expectedStem:'If sinθ=3/5 and θ is acute, find sin2θ.',value:2*.6*Math.sqrt(1-.6**2),unit:'',method:'Double-angle identity'},
 {id:'tg-math-249',expectedStem:'For observations 4,7,9,15, what is the range?',value:Math.max(4,7,9,15)-Math.min(4,7,9,15),unit:'',method:'Maximum minus minimum'},
 {id:'tg-math-250',expectedStem:'Find mean deviation about the mean for 2,4,6.',value:[2,4,6].reduce((n,x)=>n+Math.abs(x-4),0)/3,unit:'',method:'Mean of absolute deviations'},
 {id:'tg-math-251',expectedStem:'Values 1 and 3 occur with frequencies 3 and 1 respectively. Find population variance.',value:(3*(1-1.5)**2+(3-1.5)**2)/4,unit:'',method:'Frequency-weighted squared deviations'}
];
for(const c of extraSupplement)checks.push({id:c.id,...verifyAnswer(byId.get(c.id),c)});
const failures=checks.filter(c=>c.status!=='numeric-match');
console.log(JSON.stringify({...remediationAudit(),numericVerification:{cases:checks.length,matched:checks.length-failures.length,failures},papers:['engineering','agriculture-pharmacy'].flatMap(stream=>remediatedSeries(stream).map(p=>({stream,index:p.index,questions:p.cells.reduce((n,c)=>n+c.selected.length,0),publicationReady:p.publicationReady})))},null,2));
if(failures.length)process.exitCode=1;
