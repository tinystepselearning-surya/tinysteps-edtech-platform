// Public editorial snapshot, sourced 2026-11-29; not canonical master-data or verified geolocation.
import assert from 'node:assert/strict';
import {pages as reviewPages,partners,pathways as reviewPathways} from '../apps/admissions-review/src/catalogue.ts';
import {pathwayGuide} from '../apps/admissions-review/src/academic-guidance.ts';
import {leadershipRoutes,authoritySources} from './admissions-leadership-content.mjs';
import {brochureRoutes} from './admissions-brochure-content.mjs';
export const sources=Object.freeze({contact:'https://sriraama.in/contact-us/',intermediate:'https://sriraama.in/best-intermediate-college-in-hyderabad/',jee:'https://sriraama.in/intermediate-mpc-with-jee-coaching-in-hyderabad/',neet:'https://sriraama.in/intermediate-bipc-with-neet-coaching-in-hyderabad/'});
export const admissionsEmail='admissions@sriraama.in';
const row=(address,phones,map=null)=>Object.freeze({address,phones:Object.freeze(phones),map});
export const campusContacts=Object.freeze({
 'kukatpally':row('H.No. 12-6-2/272/1F, 2F, 3F, Vivek Nagar, Kukatpally, Hyderabad, Telangana, India',['+919581074567','+918886637460'],'https://maps.app.goo.gl/UAsdoXLsqQjVLSJq8'),
 'nizampet':row('Plot 197, Mitra Hills, High Tension Line Road, Nizampet, Hyderabad, Telangana 500090, India',['+918185971234','+918886608453'],'https://maps.app.goo.gl/UMpcJsjVjeWwSDYY8'),
 'mehdipatnam':row('H.No. 12-2-830/7/A/1, opposite Mehdipatnam Bus Depot, Mehdipatnam, Hyderabad, Telangana 500028, India',['+918184911234','+918886608457'],'https://maps.app.goo.gl/6jQEz1aLzXmeTkFj8'),
 'miyapur-ac':row('Plots 130–131, Gate 3, beside Bajaj Electronics, opposite APR Logistics, Mathrusree Nagar, Miyapur, Hyderabad, Telangana 500049, India',['+918184991234','+918886637459']),
 'gokul-non-ac':row('5/614, Venkata Ramana Colony, Kukatpally, Hyderabad, Telangana 500085, India',['+918886637457','+918886608106']),
 'gokul-ac':row('5/614, Venkata Ramana Colony, Kukatpally, Hyderabad, Telangana 500085, India',['+918184971234','+918886637458']),
 'gokul-semi-ac':row('5/614, Venkata Ramana Colony, Kukatpally, Hyderabad, Telangana 500085, India',['+918886608455','+918886637463']),
 'miyapur-girls':row('Plots 966–967, Gate 3, Road 7, Calvary Road, opposite Ramreddy Chicken Center, Miyapur, Hyderabad, Telangana 500049, India',['+918184981234','+918886637461']),
 'gudimalkapur':row('12-2-417/6/B, near City Union Bank, SBI Colony, Mehdipatnam Road, Gudimalkapur, Hyderabad, Telangana, India',['+918142700044','+918886608451'],'https://maps.app.goo.gl/wov2UioFYAw6kAHa9')
});
export const heldLocations=Object.freeze(['miyapur-ac','miyapur-girls','gokul-ac','gokul-semi-ac','gokul-non-ac']);
export const pathways=Object.freeze([
 ...reviewPathways.map(x=>x.slug==='jee'?{...x,name:'MPC with JEE Main & Advanced',description:'Intermediate Mathematics, Physics and Chemistry alongside JEE preparation.'}:x.slug==='neet'?{...x,name:'BiPC with NEET-UG',description:'Intermediate Biology, Physics and Chemistry alongside medical entrance preparation.'}:x),
 {slug:'mec',name:'MEC',description:'Mathematics, Economics and Commerce for quantitative and business-oriented study.'},
 {slug:'cec',name:'CEC',description:'Commerce, Economics and Civics for business, economics and social science pathways.'}
]);
const partner=partners[0];
export const pages=Object.freeze([
 ...reviewPages.map(p=>p.kind==='programme'?{...p,programme:pathways.find(x=>x.slug===p.programme.slug)}:p),
 ...pathways.filter(x=>['mec','cec'].includes(x.slug)).map(programme=>({path:'/sri-rama/programmes/'+programme.slug+'/',title:programme.name+' | '+partner.name,description:programme.description,kind:'programme',partner,programme})),
 ...[...leadershipRoutes,...brochureRoutes].map(r=>({path:'/sri-rama/'+r.slug+'/',title:r.title,description:r.description,kind:r.kind,partner}))
]);
const extra={
 mec:{summary:'MEC combines Mathematics, Economics and Commerce. It is suited to students exploring business, economics, finance and quantitative study after intermediate education.',subjects:['Mathematics — numerical and logical reasoning','Economics — markets, choices and economic systems','Commerce — business and financial concepts'],approach:['Build confidence in calculations and interpreting quantitative information.','Connect economics concepts with real-world examples.','Practise explaining business ideas and solving problems independently.'],questions:['Which MEC subjects and teaching arrangements apply for the intended year?','What support is available for mathematics and commerce?','Which higher-education pathways can students explore after intermediate?'],related:['cec','mpc']},
 cec:{summary:'CEC combines Commerce, Economics and Civics. Students explore business activity, economic decisions and civic institutions, with potential further study in commerce, social science and related disciplines.',subjects:['Commerce — business and financial concepts','Economics — resources, markets and decision-making','Civics — citizenship, governance and public institutions'],approach:['Connect classroom concepts with familiar business and civic examples.','Compare viewpoints and explain economic decisions using evidence.','Review subject understanding through written and discussion-based practice.'],questions:['Which CEC subject combination and timetable apply?','How are commerce, economics and civics assessed?','Which further-study pathways are relevant to the student’s goals?'],related:['mec','mpc']}
};
export function guide(slug){return Object.hasOwn(extra,slug)?structuredClone(extra[slug]):pathwayGuide(slug);}
export function programmeSource(slug){return slug==='jee'?sources.jee:slug==='neet'?sources.neet:slug==='tg-eapcet'?authoritySources.eapcet:['mpc','bipc','mec','cec'].includes(slug)?sources.intermediate:null;}
export function integratedOverview(slug){return slug==='jee'?'Sri Raama lists integrated MPC and JEE Main/Advanced preparation. Students can plan intermediate coursework alongside conceptual and problem-solving practice for engineering entrance exams.':slug==='neet'?'Sri Raama lists integrated BiPC and NEET preparation. Students can plan intermediate coursework alongside biology revision, physics and chemistry practice for medical entrance exams.':null;}
assert.equal(pages.length,27);assert.equal(pathways.length,7);assert.equal(Object.keys(campusContacts).length,9);
for(const c of partner.campuses){const x=campusContacts[c.slug];assert.ok(x&&x.phones.length===2&&x.phones.every(p=>/^\+91\d{10}$/.test(p)));assert.equal(x.map===null,heldLocations.includes(c.slug));}
