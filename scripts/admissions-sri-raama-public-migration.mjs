// Production-only public route migration. Internal preview identifiers and evidence are frozen.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,renameSync,readdirSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
export const redirects=Object.freeze([
  {
    "regex": "^/sri-rama/programmes/tg-eapcet/?$",
    "destination": "/sri-raama/programmes/eapcet/",
    "type": 301
  },
  {
    "regex": "^/sri-raama/programmes/(tg-eapcet|ap-eapcet)/?$",
    "destination": "/sri-raama/programmes/eapcet/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/?$",
    "destination": "/sri-raama/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/achievements/academic-results\\.v1\\.json$",
    "destination": "/sri-raama/achievements/academic-results.v1.json",
    "type": 301
  },
  {
    "regex": "^/sri-rama/campuses/?$",
    "destination": "/sri-raama/campuses/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/programmes/?$",
    "destination": "/sri-raama/programmes/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/apply/?$",
    "destination": "/sri-raama/apply/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/campuses/kukatpally/?$",
    "destination": "/sri-raama/campuses/kukatpally/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/campuses/nizampet/?$",
    "destination": "/sri-raama/campuses/nizampet/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/campuses/mehdipatnam/?$",
    "destination": "/sri-raama/campuses/mehdipatnam/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/campuses/miyapur-ac/?$",
    "destination": "/sri-raama/campuses/miyapur-ac/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/campuses/miyapur-girls/?$",
    "destination": "/sri-raama/campuses/miyapur-girls/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/campuses/gudimalkapur/?$",
    "destination": "/sri-raama/campuses/gudimalkapur/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/programmes/mpc/?$",
    "destination": "/sri-raama/programmes/mpc/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/programmes/bipc/?$",
    "destination": "/sri-raama/programmes/bipc/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/programmes/jee/?$",
    "destination": "/sri-raama/programmes/jee/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/programmes/neet/?$",
    "destination": "/sri-raama/programmes/neet/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/programmes/mec/?$",
    "destination": "/sri-raama/programmes/mec/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/programmes/cec/?$",
    "destination": "/sri-raama/programmes/cec/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/about-us/?$",
    "destination": "/sri-raama/about-us/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/learning-methodology/?$",
    "destination": "/sri-raama/learning-methodology/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/achievements/?$",
    "destination": "/sri-raama/achievements/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/digital-learning/?$",
    "destination": "/sri-raama/digital-learning/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/special-programmes/?$",
    "destination": "/sri-raama/special-programmes/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/campus-life/?$",
    "destination": "/sri-raama/campus-life/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/brochures/?$",
    "destination": "/sri-raama/brochures/",
    "type": 301
  },
  {
    "regex": "^/sri-rama/fees/?$",
    "destination": "/sri-raama/fees/",
    "type": 301
  }
]);
export const migrateUrl=s=>s.replace(/\/sri-rama(?=\/|["'?#\s<]|$)/g,'/sri-raama').replace(/\/sri-raama\/programmes\/tg-eapcet(?=\/|["'?#\s<]|$)/g,'/sri-raama/programmes/eapcet');
export const legacyPath=p=>p.replace(/^\/sri-raama(?=\/|$)/,'/sri-rama').replace(/^\/sri-rama\/programmes\/eapcet(?=\/|$)/,'/sri-rama/programmes/tg-eapcet');
export const migrateFile=p=>migrateUrl('/'+p).slice(1);
const oldPath=/\/sri-rama(?=\/|["'?#\s<]|$)|\/sri-raama\/programmes\/tg-eapcet(?=\/|["'?#\s<]|$)/;
const common=[
 ['EAMCET (TG EAPCET)','EAPCET / EAMCET (TG & AP)'],
 ['EAPCET / EAMCET (TG & AP)','EAPCET / EAMCET (TG & AP)'],
 ['EAMCET (TG & AP)','EAPCET / EAMCET (TG & AP)'],
 ['JEE, NEET-UG and TG EAPCET','JEE, NEET-UG and EAPCET (TG & AP)'],
 ['JEE, NEET and TG EAPCET','JEE, NEET and EAPCET (TG & AP)'],
 ['JEE, NEET-UG and TG EAPCET preparation pathways','JEE, NEET-UG and EAPCET (TG & AP) preparation pathways'],
 ['TG EAPCET preparation pathways','EAPCET (TG & AP) preparation pathways'],
 ['TG EAPCET academic pathways','EAPCET (TG & AP) academic pathways'],
 ['Explore TG EAPCET','Explore EAPCET (TG & AP)'],
 ['EAMCET is the familiar former name used by many Telangana families for the state entrance examination now called TG EAPCET.','EAMCET is a familiar name for the state entrance examinations now called TG EAPCET and AP EAPCET.'],
 ['JEE, NEET-UG and EAPCET (TG & AP) preparation','JEE, NEET-UG and EAPCET (TG & AP) preparation'],
 ['Explore TG preparation','Explore EAPCET preparation'],
 ['Explore subject-focused entrance preparation for TG EAPCET and ask our admissions team about AP EAPCET options.','Prepare for Telangana and Andhra Pradesh entrance examinations with focused subject learning and timed practice.'],
 ['Telangana entrance preparation','Telangana and Andhra Pradesh entrance preparation'],
 ['Historical academic achievements','Our academic achievements'],
 ['HISTORICAL ACADEMIC ACHIEVEMENTS','OUR ACADEMIC ACHIEVEMENTS'],
 ['Historical outcomes reported in Sri Raama institutional brochures, not results of Tiny Steps Academy online courses or guarantees of future performance.','Celebrating our students’ achievements and higher-education journeys.'],
 ['Celebrate our students’ academic achievements across earlier examination years.','Celebrating our students’ achievements and higher-education journeys.'],
 ['Explore the complete historical achievements','Explore all our achievements'],
 ['Reported institution destination','Engineering destination'],
 ['REPORTED INSTITUTION DESTINATION','ENGINEERING DESTINATION'],
 ['Reported medical institution destination','Medical college destination'],
 ['REPORTED MEDICAL INSTITUTION DESTINATION','MEDICAL COLLEGE DESTINATION'],
 ['Medical-related destination','Medical college destination'],
 ['Selected historical brochure example; no rank or admission count inferred','Selected engineering destination'],
 ['Selected historical brochure example; no NEET score or MBBS seat count inferred','Selected medical college destination'],
 ['Selected historical destination; no NEET score or MBBS seat count inferred','Selected medical college destination'],
 ['Selected historical destination','Selected student destination'],
 ['selected highest displayed marks','selected highest marks'],
 ['Past academic achievements do not guarantee future examination outcomes.',''],
 ['Past achievements are not a guarantee of future outcomes.',''],
 ['Historical results do not guarantee future performance. These are Sri Raama institutional outcomes, not Tiny Steps Academy online course results.',''],
 ['Historical results do not guarantee future performance.',''],
 ['These selected historical results do not guarantee future performance.',''],
 ['Explore the historical achievement galleries','Celebrate our achievers'],
 ['Reported student destinations','Our students’ higher-education destinations'],
 ['Review documented outcomes','Explore our achievements'],
 ['Sources and result definitions','Understanding our results'],
 ['View original sources and how the results are counted','How to read these results'],
 ['Explore historical results, not predictions of future performance.','Explore our students’ achievements.'],
 ['Learn subject foundations and questions to confirm before choosing a course.','Build strong foundations and develop confidence through structured preparation.'],
 ['Sri Raama lists integrated MPC and JEE Main/Advanced preparation.','Our integrated MPC programme includes JEE Main and Advanced preparation.'],
 ['Sri Raama lists integrated BiPC and NEET preparation.','Our integrated BiPC programme includes NEET preparation.'],
 ['Academic results documented in our brochures','Our academic achievements']
];
const eapcet=[
 ['Explore Telangana entrance examination pathways.','Prepare for EAPCET in Telangana (TG) and Andhra Pradesh (AP).'],
 ['TG EAPCET is a Telangana entrance examination with engineering and agriculture/pharmacy streams.','TG EAPCET and AP EAPCET are separate state entrance examinations with engineering and agriculture/pharmacy pathways.'],
 ['Which TG EAPCET stream and academic-year plan are available?','Which TG or AP EAPCET stream and academic-year plan suits your goals?'],
 ['What should students confirm before choosing TG EAPCET preparation?','How can students prepare for TG and AP EAPCET?'],
 ['Should a student preparing for TG EAPCET also prepare for JEE or NEET?','Should a student preparing for TG or AP EAPCET also prepare for JEE or NEET?'],
 ['The institution’s published material describes entrance coaching options. TG EAPCET is commonly searched for as Telangana EAMCET.','Our EAPCET preparation covers both Telangana and Andhra Pradesh. Each examination has its own official notification, eligibility and syllabus.'],
 ['TG EAPCET is commonly searched for as Telangana EAMCET.','EAMCET is a familiar search term for these state entrance examinations.'],
 ['TG EAPCET coaching Hyderabad','TG and AP EAPCET coaching Hyderabad'],
 ['TELANGANA ENTRANCE','TELANGANA & ANDHRA PRADESH ENTRANCE'],
 ['Choose the appropriate stream and build examination fluency.','Build confidence for TG and AP EAPCET.'],
 ['TG EAPCET |','EAPCET (TG & AP) |'],
 ['>TG EAPCET<','>EAPCET (TG & AP)<'],
 ['"TG EAPCET"','"EAPCET (TG & AP)"'],
 ['EAMCET (TG EAPCET) Preparation in Hyderabad','EAPCET (TG & AP) Preparation in Hyderabad'],
 ['Explore EAMCET (TG EAPCET)','Explore EAPCET (TG & AP)']
];
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
function apply(s,pairs){const map=new Map();for(const [a,b] of pairs){if(!map.has(a))map.set(a,b);if(esc(a)!==a&&!map.has(esc(a)))map.set(esc(a),esc(b));}const literal=v=>v.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');const re=new RegExp([...map.keys()].sort((a,b)=>b.length-a.length).map(literal).join('|'),'g');return s.replace(re,x=>map.get(x));}
const pdf=/https?:\/\/(?:www\.)?sriraama\.in\/[^"'\s<>]*\.pdf(?:\?[^"'\s<>]*)?/i;
export function publicCopy(path,html){
 if(!path.startsWith('/sri-rama/'))return html;
 // Original JSON-LD citations remain machine-readable. Clean marketing copy, not source data.
 const isArchive=path==='/sri-rama/brochures/';
 const isEapcet=path==='/sri-rama/programmes/tg-eapcet/';
 html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<[^>]+>|[^<]+/gi,t=>{
  if(/^<script\b/i.test(t)){if(!t.includes('application/ld+json'))return t;return t.replace(/(<script[^>]*>)([\s\S]*)(<\/script>)/,(m,open,raw,close)=>{const data=JSON.parse(raw);const rec=(v,k)=>v&&typeof v==='object'&&v['@type']==='Dataset'?v:typeof v==='string'&&['name','headline','description','text','alternateName'].includes(k)?(v==='TG EAPCET'?'EAPCET (TG & AP)':apply(v,isEapcet?[...eapcet,...common]:common)):Array.isArray(v)?v.map(x=>rec(x,k)):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([key,val])=>[key,rec(val,key)])):v;return open+JSON.stringify(rec(data,'')).replaceAll('<','\\u003c')+close;});}
  if(/^<style\b/i.test(t))return t;
  if(t.startsWith('<')){if(/^<meta\b/i.test(t)&&/name="description"|property="og:description"|name="twitter:description"|property="og:title"|name="twitter:title"/i.test(t))return t.replace(/content="([^"]*)"/,(m,v)=>'content="'+apply(v,isEapcet?[...eapcet,...common]:common)+'"');return t;}
  let value=apply(t,isEapcet?[...eapcet,...common]:common);
  if(value.trim()==='TG EAPCET')value=value.replace('TG EAPCET','EAPCET (TG &amp; AP)');
  return value;
 });
 // Remove direct source PDF links from marketing pages only. Preserve archive and official exam links.
 if(!isArchive){
  html=html.replace(/<p class="source-note">[\s\S]*?<\/p>/g,p=>pdf.test(p)?'':p);
  html=html.replace(/<a\b[^>]*href="([^"]+)"[^>]*>[\s\S]*?<\/a>/gi,(a,href)=>pdf.test(href)?'':a);
  html=html.replace(/<p>\s*(?:·\s*)?<\/p>/g,'');
 }
 // EAPCET achievements use already approved panels, no unsupported allocation by state/year.
 if(isEapcet){
  const section='<div class="wrap content w77-extra"><section class="content-section" id="eapcet-achievements"><div class="section-heading"><span class="section-marker" aria-hidden="true"></span><h2>Our academic achievements</h2></div><p>Explore Sri Raama’s students’ academic milestones and higher-education journeys.</p><p><a href="/sri-rama/achievements/">Explore all our achievements</a></p></section></div>';
  assert.equal(html.split('</main>').length,2);
  // Use existing responsive image styles through a dedicated external stylesheet.
  html=html.replace('</head>','<link rel="stylesheet" href="/images/sri-raama/eapcet-achievements.css"></head>').replace('</main>',section+'</main>');
 }
 // R06: contextual public learning destinations, independent of admissions submission.
 const academyOrigin='https://academy.tinystepslearning.com';
 const academyLinks={
  '/sri-rama/digital-learning/':[['/','Explore Tiny Steps Academy'],['/jee/','JEE Main'],['/jee-advanced/','JEE Advanced'],['/neet/','NEET UG'],['/neet/#lab','Biology Visual Lab'],['/tg-eapcet/','TG EAPCET'],['/ap-eapcet/','AP EAPCET'],['/classes-6-10/','School STEM']],
  '/sri-rama/programmes/jee/':[['/jee/','Explore JEE Main learning resources'],['/jee-advanced/','Explore JEE Advanced learning resources']],
  '/sri-rama/programmes/neet/':[['/neet/','Explore NEET UG learning resources'],['/neet/#lab','Explore the Biology Visual Lab']],
  '/sri-rama/programmes/tg-eapcet/':[['/tg-eapcet/','Explore TG EAPCET learning resources'],['/ap-eapcet/','Explore AP EAPCET learning resources']]
 };
 if(Object.hasOwn(academyLinks,path)){
  const links=academyLinks[path];
  const intro=path==='/sri-rama/digital-learning/'?'Complement classroom and existing tablet-based learning with the separate Tiny Steps Academy platform. Explore its digital subject resources, interactive learning and examination practice. Programme coverage and academic validation are described in each Academy workspace.':'Explore related independent-learning resources on Tiny Steps Academy. Review programme coverage and academic scope in the workspace.';
  const section='<div class="wrap content w77-extra"><section class="content-section" id="tiny-steps-academy"><div class="section-heading"><span class="section-marker" aria-hidden="true"></span><h2>Digital learning with Tiny Steps Academy</h2></div><p>'+esc(intro)+'</p><ul>'+links.map(([href,label])=>'<li><a href="'+academyOrigin+href+'">'+esc(label)+'</a></li>').join('')+'</ul></section></div>';
  assert.equal(html.split('</main>').length,2);
  html=html.replace('</main>',section+'</main>');
 }
 const visible=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<[^>]+>/gi,' ');
 assert.doesNotMatch(visible,/historical academic achievements|not results of Tiny Steps Academy|not Tiny Steps Academy course outcomes|guarantees of future performance|reported (?:medical )?institution destination|selected historical brochure example/i,path);
 if(!isArchive){const noScripts=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');assert.doesNotMatch(noScripts,pdf,path+' brochure PDF links');}
 return html;
}
export function migrateArtifact(out,files){
 const oldDir=resolve(out,'sri-rama'),newDir=resolve(out,'sri-raama');
 assert.ok(existsSync(oldDir)&&!existsSync(newDir));renameSync(oldDir,newDir);
 const oldProgramme=resolve(newDir,'programmes/tg-eapcet'),newProgramme=resolve(newDir,'programmes/eapcet');assert.ok(existsSync(oldProgramme)&&!existsSync(newProgramme));renameSync(oldProgramme,newProgramme);
 const result=files.map(migrateFile);const replacements=[];
 // Rebind changed root Vite bundle names to new content hashes; hydration cannot restore old hrefs.
 for(const p of result.filter(p=>/^assets\/index-[A-Za-z0-9_-]+\.js$/.test(p))){
  const raw=readFileSync(resolve(out,p),'utf8'),updated=migrateUrl(raw);if(raw===updated)continue;
  const next='assets/index-'+createHash('sha256').update(updated).digest('hex').slice(0,20)+'.js';
  writeFileSync(resolve(out,next),updated,{flag:'wx'});renameSync(resolve(out,p),resolve(out,p+'.retired')); // removed immediately below
  replacements.push([p,next]);result[result.indexOf(p)]=next;
 }
 for(const p of result.filter(p=>p.endsWith('.html'))){let html=migrateUrl(readFileSync(resolve(out,p),'utf8'));for(const [from,to] of replacements)html=html.replaceAll('/'+from,'/'+to);assert.doesNotMatch(html,oldPath,p);writeFileSync(resolve(out,p),html);}
 return {files:result,retiredBundles:replacements.map(([p])=>p+'.retired'),replacements};
}
export const eapcetCss='#eapcet-achievements img{display:block;width:100%;max-width:100%;height:auto;border-radius:10px;margin-bottom:14px}#eapcet-achievements .cards{grid-template-columns:repeat(2,minmax(0,1fr))}@media(max-width:700px){#eapcet-achievements .cards{grid-template-columns:1fr}}';
