// W07.7: additive commercial content and search candidate; no publication.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync,rmSync} from 'node:fs';
import {leaders,authoritySources} from './admissions-leadership-content.mjs';
import {refineInstitutionalPage,refineInnerPage} from './admissions-institutional-experience.mjs';
import {enrichEnquiry,enquiryEvidence} from './admissions-enquiry-handoff.mjs';
import {optimiseSearch} from './admissions-search-readiness.mjs';
import {campusMaps} from './admissions-campus-map-evidence.mjs';
import {pages,heldLocations,pathways,campusContacts,sources,admissionsEmail} from './admissions-public-content.mjs';
const origin='https://admissions.tinystepslearning.com',base='/sri-rama/',fees=base+'fees/';
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const a=(url,label,cls='')=>'<a'+(cls?' class="'+cls+'"':'')+' href="'+esc(url)+'">'+esc(label)+'</a>';
const p=x=>'<p>'+esc(x)+'</p>';
const list=xs=>'<ul>'+xs.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
const section=(id,title,html)=>'<section id="'+id+'" class="content-section w77-section"><div class="section-heading"><span class="section-marker" aria-hidden="true"></span><h2>'+esc(title)+'</h2></div>'+html+'</section>';
const questions=items=>'<div class="w77-faq">'+items.map(([q,v])=>'<details><summary>'+esc(q)+'</summary>'+p(v)+'</details>').join('')+'</div>';
const cards=items=>'<div class="w77-grid">'+items.map(([title,body,url,label])=>'<article><h3>'+esc(title)+'</h3>'+p(body)+(url?a(url,label,'w77-link'):'')+'</article>').join('')+'</div>';
const institution={'@type':'EducationalOrganization','@id':origin+base+'#institution',name:'Sri Raama Educational Institutions',url:origin+base,sameAs:['https://sriraama.in/']};
const tiny={'@type':'Organization','@id':'https://tinystepslearning.com/#organization',name:'Tiny Steps Learning',url:'https://tinystepslearning.com/'};
const json=graph=>JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c');
const feeDescription='Understand the fee components to confirm for Sri Raama intermediate, entrance preparation and residential study options in Hyderabad. Request a current written quotation from admissions.';
const feeTitle='Sri Raama College Fees and Admission Guidance | Hyderabad';
function inject(html,marker,content){assert.equal(html.split(marker).length,2,'Unexpected HTML marker '+marker);return html.replace(marker,()=>content+marker);}
function enrichNav(html){
 return html.replace(/<nav\b[^>]*aria-label="(?:Sri Raama navigation|Mobile navigation|Footer navigation)"[^>]*>[\s\S]*?<\/nav>/g,n=>n.replace('</nav>',a(fees,'Fees')+'</nav>'));
}
function addSection(html,fragment){return inject(html,'</main>', '<div class="wrap content w77-extra">'+fragment+'</div>');}
function applyMeta(html,title,description){
 html=html.replace(/<title>[^<]+<\/title>/,'<title>'+esc(title)+'</title>').replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+esc(description)+'">');
 html=html.replace(/<meta property="og:title" content="[^"]*">/,'<meta property="og:title" content="'+esc(title)+'">').replace(/<meta property="og:description" content="[^"]*">/,'<meta property="og:description" content="'+esc(description)+'">');
 return html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/,(_,raw)=>{const g=JSON.parse(raw);g['@graph'][0].name=title;g['@graph'][0].description=description;return '<script type="application/ld+json">'+json(g['@graph'])+'</script>';});
}
// Owner-supplied portrait pair is optional until the Mac upload; partial pairs fail closed.
const portraitNames=['founder-vijay-vardhan.webp','academic-director-hari-prasad.webp'];
const portraitSources=portraitNames.map(name=>new URL('admissions-media/leadership-overrides/'+name,import.meta.url));
function preparePortraits(out){
 const present=portraitSources.map(existsSync);
 assert.ok(present.every(Boolean)||present.every(x=>!x),'Upload both leadership WebP portraits together');
 if(!present[0])return false;
 for(let i=0;i<portraitSources.length;i++){
  const bytes=readFileSync(portraitSources[i]);
  assert.ok(bytes.length>16&&bytes.length<=2*1024*1024&&bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP'&&bytes.readUInt32LE(4)+8===bytes.length,'Invalid portrait WebP: '+portraitNames[i]);
  writeFileSync(new URL('assets/'+portraitNames[i],out),bytes);
 }
 return true;
}
function leadershipLayout(html,hasPortraits){
 const pattern=/<div class="leadership-grid">([\s\S]*?)<\/div>(?=<p>|<\/section>)/g;
 let replaced=0;
 html=html.replace(pattern,(_,content)=>{
  replaced++;
  const articles=[...content.matchAll(/<article class="leader">([\s\S]*?)<\/article>/g)];
  assert.equal(articles.length,2,'Unexpected leadership layout');
  return '<div class="leadership-grid w77-leadership-stack">'+leaders.map((l,i)=>{
   const slot=i===0?'founder-vijay-vardhan':'academic-director-hari-prasad';
   const oldFigure=articles[i][1].match(/<figure\b[\s\S]*?<\/figure>/)?.[0];
   assert.ok(oldFigure,'Missing original portrait slot '+slot);
   const figure=hasPortraits?'<figure class="portrait-photo" data-photo-slot="'+slot+'"><img src="/assets/'+portraitNames[i]+'" alt="'+esc(l.name+', '+l.role)+'" loading="lazy" decoding="async"></figure>':oldFigure.replace(/<figcaption>[\s\S]*?<\/figcaption>/,'');
   return '<article class="leader w77-leader-profile" data-leader="'+(i===0?'founder':'academic-director')+'">'+figure+'<div class="w77-leader-copy"><p class="eyebrow">'+esc(l.role)+'</p><h3>'+esc(l.name)+'</h3><h4>'+esc(l.heading)+'</h4>'+p(l.summary)+p(l.detail)+a(authoritySources.about,'Read the institutional leadership profile','w77-link')+'</div></article>';
  }).join('')+'</div>';
 });
 assert.equal(replaced,1,'Expected one leadership grid');
 // Existing leadership page already includes the same detailed paragraphs in separate sections.
 // Move the paragraphs into the corresponding profiles and remove only those redundant sections and their jump links.
 for(const l of leaders){
  const blocks=[...html.matchAll(/<section class="content-section" id="(section-\d+)">[\s\S]*?<\/section>/g)];
  const duplicate=blocks.find(m=>m[0].includes('<h2>'+esc(l.heading)+'</h2>')&&m[0].includes('<p class="leader-role">'));
  if(duplicate){html=html.replace(duplicate[0],'');html=html.replace(new RegExp('<a href="#'+duplicate[1]+'">[^<]*<\\/a>'),'');}
 }
 return html;
}
export function enrichMultibrand(out){
 const hasPortraits=preparePortraits(out);
 const home=new URL('index.html',out);
 let root=readFileSync(home,'utf8').replace('lang="en"','lang="en-IN"');
 const title='Tiny Steps Learning | English, STEM Academy & Institutional Admissions',description='Discover Tiny Steps English learning, STEM and entrance examination foundations, and academic partnerships including Sri Raama Educational Institutions.';
 root=applyMeta(root,title,description);
 const rootGraph=[tiny,{'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'Tiny Steps Admissions',publisher:{'@id':tiny['@id']}},{'@type':'WebPage','@id':origin+'/#webpage',url:origin+'/',name:title,description,inLanguage:'en-IN',isPartOf:{'@id':origin+'/#website'},about:{'@id':tiny['@id']},mentions:{'@id':institution['@id']}},institution];
 root=inject(root,'</head>','<link rel="canonical" href="'+origin+'/"><meta property="og:type" content="website"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta property="og:url" content="'+origin+'/"><meta property="og:image" content="'+origin+'/images/homepage/hero-master.webp"><script type="application/ld+json">'+json(rootGraph)+'</script>');
 writeFileSync(home,root);
 for(const page of pages.filter(x=>x.path!=='/')){
  const target=new URL(page.path.slice(1)+'index.html',out);
  let html=enrichNav(readFileSync(target,'utf8'));
  if(page.kind==='institution'||page.kind==='leadership')html=leadershipLayout(html,hasPortraits);
  if(page.kind==='institution'){
   assert.ok(html.includes('<h1>Sri Raama Educational Institutions</h1>'),'Institution hero title changed');
   html=html.replace('<h1>Sri Raama Educational Institutions</h1>','<h1 class="w77-institution-title"><span class="w77-title-main">Sri Raama</span> <span class="w77-title-sub">Educational Institutions</span></h1>');
   const fragment=section('admission-start','Plan your next chapter',cards([
    ['Choose your programme','Compare intermediate streams and entrance preparation pathways.',base+'programmes/','Explore programmes'],
    ['Find a suitable study location','Compare day and residential campus profiles.',base+'campuses/','Explore campuses'],
    ['Understand fees','Review the cost components to confirm with admissions.',fees,'Fee guidance'],
    ['Talk to admissions','Prepare questions and arrange a campus visit.',base+'apply/','Admission guidance']
   ]))+section('institution-faq','Sri Raama admissions questions',questions([
    ['What academic pathways can I explore?','All six active campuses offer MPC, BiPC, MEC and CEC, along with IIT-JEE Main and Advanced, NEET-UG and TG EAPCET (EAMCET) preparation pathways. Confirm batch schedules and eligibility with admissions.'],
    ['Does Sri Raama offer residential study options?','The published profiles include day, semi-residential and residential formats. Confirm room arrangements and eligibility with the institution.'],
    ['How do I get the current fee structure?','Ask the admissions team for a written, campus- and programme-specific quotation for the intended academic year.']
   ]));
   const faqStart=fragment.indexOf('<section id="institution-faq"');
   assert.ok(faqStart>0,'Missing FAQ section');
   html=html.replace('<div class="wrap content">','<div class="wrap content">'+fragment.slice(0,faqStart));
   html=addSection(html,fragment.slice(faqStart));
   html=html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/,(_,raw)=>{const g=JSON.parse(raw);g['@graph'][0].about={'@id':institution['@id']};return '<script type="application/ld+json">'+json([...g['@graph'],institution])+'</script>';});
  }
  if(page.campus){
   const c=page.campus,held=heldLocations.includes(c.slug),contact=campusContacts[c.slug];
   if(!held)html=applyMeta(html,c.name+' | Sri Raama Junior College Admissions, Hyderabad','Explore '+c.name+' at '+c.area+', Hyderabad. Review the published '+c.mode.toLowerCase()+' profile, contact information and questions about programmes, fees and campus visits.');
   const items=[
    ['Which programmes are available at '+c.name+'?','This campus offers MPC, BiPC, MEC, CEC, IIT-JEE Main and Advanced, NEET-UG and EAMCET (TG EAPCET) preparation pathways. Confirm batch schedules and eligibility before applying.'],
    ['How can I confirm fees for this campus?','Request a written quote for your academic year, programme and '+c.mode.toLowerCase()+' study arrangement.'],
    ['How do I arrange a campus visit?',held?'Contact admissions to verify the correct campus entrance and visitor arrangements.':'Use the published campus contacts to confirm visitor timings and directions before travelling.']
   ];
   html=addSection(html,section('campus-admission-faq','Planning admission at '+c.name,questions(items)+'<div class="w77-actions">'+a(fees,'Fee guidance','action')+a(base+'apply/','Admission guidance','action secondary')+a('tel:'+contact.phones[0],'Call published campus contact')+'</div>'));
   if(held)assert.doesNotMatch(html,/rel="canonical"|type="application\/ld\+json"/);
  }
  if(page.kind==='programme')html=addSection(html,section('programme-admission','Planning '+page.programme.name+' admissions',p('Confirm the campus, course structure, eligibility, academic year and total cost before enrolling.')+'<div class="w77-actions">'+a(base+'campuses/','Compare campus profiles','action')+a(fees,'Fee guidance')+a(base+'apply/','Admission guidance')+'</div>'));
  if(page.kind==='guidance')html=addSection(html,section('admission-checklist','A practical admission checklist','<ol class="learning-steps">'+['Choose a programme and academic year.','Confirm subject eligibility and available campuses.','Request a campus visit and discuss teaching and residential arrangements.','Request the written fee structure, due dates and refund conditions.','Confirm application documents and payment instructions directly with the institution.'].map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>'+a(fees,'Understand fee components','action')));
  html=enrichEnquiry(refineInnerPage(refineInstitutionalPage(html,page),page),page);
  const contextual={
   institution:['Speak with admissions','Tell us your academic goals and preferred location. We can help you plan your next step.'],
   directory:['Plan a campus visit','Ask about the location, visiting arrangements and programme availability at your preferred campus.'],
   programmes:['Discuss your subject choices','Talk through your interests, entrance goals and the intermediate streams that fit them.'],
   leadership:['Talk to our admissions team','Ask how the academic philosophy translates into your chosen programme.'],
   'campus-life':['Discuss your child’s study routine','Ask about accommodation, supervision, meals and family communication at your selected campus.']
  }[page.kind];
  if(contextual){html=html.replace('<h2>Ready to explore your next step?</h2>','<h2>'+esc(contextual[0])+'</h2>').replace('<p>Confirm the right academic pathway, campus, current eligibility and costs with the institution.</p>',p(contextual[1]));}
  if(page.kind==='leadership')html=html.replace(/<div class="authority-links">[\s\S]*?<\/div>/,()=>'<p>'+a(base+'learning-methodology/','Explore our teaching approach')+' · '+a(base+'achievements/','Explore student achievements')+'</p>');
  if(page.kind==='programmes')html=html.replace(/(<h2>Integrated intermediate pathways<\/h2><\/div>)[\s\S]*?<\/section>/,(_,head)=>head+p('An integrated pathway combines intermediate studies with preparation for a further entrance or professional goal. In addition to MPC with JEE and BiPC with NEET, the institutional brochure describes MEC with CA and CEC with CLAT. Confirm current availability before choosing.')+'<p>'+a(base+'special-programmes/','Compare integrated and specialist formats')+'</p></section>');
  if(page.campus)html=html.replace(/(<h2>Other study options<\/h2><\/div>)[\s\S]*?<\/section>/,(_,head)=>head+p('If this location or study format does not suit your family, compare the other Sri Raama campus profiles.')+'<p>'+a(base+'campuses/','Browse all campus options')+'</p></section>');
  if(page.kind==='programmes')html=html.replace(/(<h2>Choose with clarity<\/h2><\/div>)[\s\S]*?<\/section>/,(_,head)=>head+p('Start with the subjects you enjoy and your intended higher-education pathway. Confirm eligibility and the available course at your chosen campus.')+'<p>'+a(base+'apply/','Discuss subject selection')+' · '+a(base+'fees/','Request fee information')+'</p></section>');

  writeFileSync(target,html);
 }
 // Fees guidance only: no invented prices, discount, seat count, or enrolment transaction.
 const guide=readFileSync(new URL('sri-rama/apply/index.html',out),'utf8');
 const feeMain='<main id="content"><div class="hero"><div class="wrap hero-grid"><div class="hero-copy"><p class="eyebrow">Sri Raama · Admission guidance</p><h1>Sri Raama college fees</h1>'+p('Fees depend on your selected course, campus, course format and individual support requirements. Contact admissions for the applicable fee structure.')+'<div class="hero-actions">'+a('#admissions-enquiry','Contact admissions','action')+a(base+'campuses/','Compare campuses','action secondary')+'</div></div><aside class="hero-visual visual-guidance"></aside></div></div><div class="wrap content">'+section('fee-components','What affects your fees?',cards([
 ['Course and academic year','Intermediate stream, entrance preparation and course duration.'],['Campus and study format','Day, semi-residential or residential study and accommodation type.'],['Individual learning support','Discuss any additional academic guidance or support needs with admissions.']
 ]))+section('fee-faq','Payment information',questions([['How should I pay admission fees?','Follow the instructions confirmed directly by the institution. This website does not collect payments.']]))+'</div></main>';
 let feeHtml=guide.replace(/<head>[\s\S]*?<\/head>/,'<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(feeTitle)+'</title><meta name="description" content="'+esc(feeDescription)+'"><meta name="robots" content="noindex,nofollow"><link rel="stylesheet" href="/assets/site.css"></head>').replace(/<main id="content">[\s\S]*?<\/main>/,()=>feeMain).replace(/<nav class="breadcrumbs"[\s\S]*?<\/nav>/,'<nav class="breadcrumbs" aria-label="Breadcrumb"><ol><li>'+a('/','Tiny Steps')+'</li><li>'+a(base,'Sri Raama')+'</li><li><span aria-current="page">Fees</span></li></ol></nav>');
 assert.equal((feeHtml.match(/<h1(?:\s|>)/g)||[]).length,1);
 feeHtml=enrichEnquiry(refineInnerPage(feeHtml,{path:fees,kind:'fees'}),{path:fees,kind:'fees'}).replace('<p>Confirm the right academic pathway, campus, current eligibility and costs with the institution.</p>',p('Share your preferred course, campus and study format. Admissions can explain the applicable fees and any additional support options.'));
 const feeDir=new URL('sri-rama/fees/',out);mkdirSync(feeDir,{recursive:true});writeFileSync(new URL('index.html',feeDir),feeHtml);
 if(hasPortraits){
  for(const page of pages){const h=readFileSync(new URL(page.path.slice(1)+'index.html',out),'utf8');assert.ok(!h.includes('/assets/founder-vijay-vardhan.jpeg'),'Old portrait still referenced '+page.path);}
  rmSync(new URL('assets/founder-vijay-vardhan.jpeg',out));
 }
 // Make historical results and configuration tables discoverable and keyboard-scrollable.
 for(const page of [...pages.filter(p=>p.path!=='/'),{path:fees}]){
  const f=new URL(page.path.slice(1)+'index.html',out);
  let html=readFileSync(f,'utf8'),count=0;
  html=html.replace(/<div class="table-scroll"><table><caption>([^<]+)<\/caption>/g,(_,caption)=>{
   const id='sr-table-caption-'+(++count);
   return '<div class="table-scroll" role="region" tabindex="0" aria-labelledby="'+id+'"><table><caption id="'+id+'">'+caption+'</caption>';
  });
  html=html.replace('<main id="content">','<main id="content" tabindex="-1">');
  writeFileSync(f,html);
 }
 // Use explicit brand icons, and start font fetches early. Optional font display
 // prevents late font substitution on cold slow connections.
 for(const page of [...pages,{path:fees}]){
  const f=new URL(page.path.slice(1)+'index.html',out);
  let html=readFileSync(f,'utf8');
  const icon=page.path==='/'?'<link rel="icon" type="image/svg+xml" href="/assets/tiny-steps-icon.svg">':'<link rel="icon" type="image/jpeg" href="/assets/sri-raama-logo.jpg"><link rel="preload" href="/assets/manrope.ttf" as="font" type="font/ttf" crossorigin><link rel="preload" href="/assets/space-grotesk.ttf" as="font" type="font/ttf" crossorigin>';
  html=html.replace('</head>',()=>icon+'</head>');
  if(page.path!=='/'){
   html=html.replace(/<img class="institution-logo" src="\/assets\/sri-raama-logo.jpg"/g,'<img class="institution-logo" width="145" height="44" src="/assets/sri-raama-logo.jpg"');
   // WebP dimensions are read from the actual image header rather than assumed.
   html=html.replace(/<img src="\/assets\/(founder-vijay-vardhan|academic-director-hari-prasad)\.webp"([^>]*?)>/g,(full,name,rest)=>{
    const b=readFileSync(new URL('assets/'+name+'.webp',out));let w,h;
    for(let off=12;off+8<=b.length;){
     const kind=b.toString('ascii',off,off+4),size=b.readUInt32LE(off+4),i=off+8;
     if(kind==='VP8X'&&size>=10){w=1+b.readUIntLE(i+4,3);h=1+b.readUIntLE(i+7,3);break;}
     if(kind==='VP8 '&&size>=10){w=b.readUInt16LE(i+6)&0x3fff;h=b.readUInt16LE(i+8)&0x3fff;break;}
     if(kind==='VP8L'&&size>=5){const v=b.readUInt32LE(i+1);w=1+(v&0x3fff);h=1+((v>>>14)&0x3fff);break;}
     off=i+size+(size%2);
    }
    assert.ok(w>0&&h>0,'Invalid portrait dimensions '+name);
    return '<img src="/assets/'+name+'.webp" width="'+w+'" height="'+h+'"'+rest+'>';
   });
  }
  writeFileSync(f,html);
 }
 const seo=optimiseSearch(out);
 const all=[...pages.map(x=>x.path),fees],known=new Set(all),titles=new Set(),descs=new Set(),routes=[];
 for(const path of all){
  const html=readFileSync(new URL(path.slice(1)+'index.html',out),'utf8'),title=html.match(/<title>([^<]+)<\/title>/)?.[1],description=html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  assert.ok(title&&description&&!titles.has(title)&&!descs.has(description),'Missing/duplicate metadata '+path);titles.add(title);descs.add(description);
  assert.match(html,/noindex,nofollow/);assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1);
  for(const m of html.matchAll(/<a\b[^>]*href="(\/[^"]*)"/g)){assert.ok(known.has(m[1].split('#')[0]),'Broken local link '+path+' -> '+m[1]);}
  for(const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))JSON.parse(m[1]);
  const source=pages.find(x=>x.path===path),hold=path===fees?'CURRENT_FEE_SCHEDULE_NOT_APPROVED':heldLocations.includes(source?.campus?.slug)?'EXISTING_CAMPUS_VERIFICATION_HOLD':null;
  routes.push({path,title,description,previewNoindex:true,priorProductionEligibility:path===fees?false:!hold,hold});
 }
 const combinations=pages.filter(x=>x.campus).flatMap(x=>pathways.map(y=>({campus:x.campus.slug,programme:y.slug,coverage:'OWNER_CONFIRMED',publication:'BLOCKED',reason:heldLocations.includes(x.campus.slug)?'Campus identity requires confirmation; distinct landing-page content not approved':'Programme coverage owner-confirmed; distinct landing-page content not approved'})));
 assert.equal(combinations.length,42);
 return {routes,combinations,seo:{mode:seo.mode,reachableFromRoot:seo.reachableFromRoot,findings:seo.findings.length},enquiry:enquiryEvidence(),campusMapEvidence:Object.values(campusMaps),feesPath:fees,leadershipPortraits:hasPortraits?'OWNER_WEBP_PAIR':'ORIGINAL_FALLBACK_AWAITING_UPLOAD',priorEligible:routes.filter(x=>x.priorProductionEligibility).length};
}
