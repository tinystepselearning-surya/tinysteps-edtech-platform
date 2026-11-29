// AR05–AR07: enrich the existing institution site, never publish private source records.
import {plan,renderCandidate,root,origin} from './admissions-academic-knowledge.mjs';
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const a=(url,label)=>'<a href="'+esc(url)+'">'+esc(label)+'</a>';
const historical='Historical Sri Raama institutional achievements, not results of newly launched Tiny Steps Academy courses or guarantees of future performance.';
const fields=['student_name','exam_year','category_key','stream','score','maximum_marks','percentage','reported_rank','rank_type','institution','course_attended','course_duration','course_paid_or_free','source'];
const project=f=>Object.fromEntries(fields.map(k=>[k,f[k]]));
const pageMap=Object.freeze({
 '/':f=>true,
 '/sri-rama/':f=>true,
 '/sri-rama/programmes/jee/':f=>['iit','nit'].includes(f.category_key),
 '/sri-rama/programmes/neet/':f=>f.category_key==='neet-medical',
 '/sri-rama/programmes/mpc/':f=>f.category_key==='intermediate'&&f.stream.endsWith(' MPC'),
 '/sri-rama/programmes/bipc/':f=>f.category_key==='intermediate'&&f.stream.endsWith(' BiPC'),
 '/sri-rama/programmes/mec/':f=>f.category_key==='intermediate'&&f.stream.endsWith(' MEC'),
 '/sri-rama/programmes/cec/':f=>f.category_key==='intermediate'&&f.stream.endsWith(' CEC')
});
// No EAPCET state-specific marketing selection until exam/state is verified separately.
export function marketingFacts(p,path){
 const predicate=Object.hasOwn(pageMap,path)?pageMap[path]:null;
 return predicate?p.routes[0].facts.filter(predicate).slice(0,4):[];
}
const section=(title,body)=>'<section class="content-section" id="academic-knowledge"><div class="section-heading"><span class="section-marker" aria-hidden="true"></span><h2>'+esc(title)+'</h2></div>'+body+'</section>';
function factsTable(facts){
 const cols=['Student','Year','Category / stream','Marks','Reported rank','Institution','Course attended','Duration / fee status','Source'];
 return '<div class="table-scroll"><table><caption>Approved historical achievement records — not unique-student or cohort totals</caption><thead><tr>'+cols.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+facts.map(f=>'<tr><th scope="row">'+esc(f.student_name)+'</th>'+[f.exam_year,f.category_key+(f.stream?' / '+f.stream:''),f.score===null?'Not supplied':f.score+'/'+f.maximum_marks+(f.percentage===null?'':' ('+f.percentage+'%)'),f.reported_rank===null?'Not supplied':f.reported_rank+' — '+f.rank_type,f.institution??'Not supplied',f.course_attended,f.course_duration+' / '+f.course_paid_or_free,f.source].map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function cards(facts){
 return '<div class="cards">'+facts.map(f=>'<article><p class="eyebrow">'+esc(f.exam_year+' · '+(f.stream??f.category_key))+'</p><h3>'+esc(f.student_name)+'</h3>'+ (f.score!==null?'<p><strong>'+esc(f.score+'/'+f.maximum_marks)+'</strong></p>':'')+(f.reported_rank!==null?'<p>'+esc(f.rank_type+' '+f.reported_rank)+'</p>':'')+(f.institution?'<p>'+esc(f.institution)+'</p>':'')+'<p>'+esc(f.course_attended+' · '+f.course_duration+' · '+f.course_paid_or_free)+'</p><p class="source-note">'+esc(f.source)+'</p></article>').join('')+'</div>';
}
export function holdHtml(html){
 if(!/<meta name="robots" content="[^"]+">/.test(html))throw Error('Missing existing robots directive');
 return html.replace(/<meta name="robots" content="[^"]+">/g,'<meta name="robots" content="noindex,nofollow">').replace(/<link rel="canonical"[^>]*>/g,'').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'');
}
export function enrichExisting(p,path,html){
 const held=holdHtml(html);
 const facts=path===root?p.routes[0].facts:marketingFacts(p,path);
 if(!facts.length)return held;
 const main=path===root;
 const title=main?'Documented student-level achievements':'Selected historical academic achievements';
 const nav=main?p.routes.slice(1).map(r=>a(r.path,r.title)).join(' · '):a(root,'Explore the academic achievements');
 const body='<p>'+esc(historical)+'</p>'+(main?'<p>Browse '+facts.length+' approved achievement records. This is a record count, not a count of distinct students.</p>'+factsTable(facts):cards(facts))+'<p>'+nav+'</p>';
 const marker='<div class="wrap content">',navMarker='<div class="section-links">';
 if(held.split(marker).length!==2||held.split(navMarker).length!==2||held.includes('id="academic-knowledge"'))throw Error('Existing page shell changed or already enriched: '+path);
 return held.replace(marker,()=>marker+section(title,body)).replace(navMarker,()=>navMarker+'<a href="#academic-knowledge">'+esc(title)+'</a>');
}
export function knowledgeCandidate(p){
 // Candidate sidecars remain outside Hosting output. Same approved facts as visible HTML.
 const records=p.routes[0].facts.map(project);
 const schemas=p.routes.filter(r=>r.facts.length).map(r=>({path:r.path,jsonLd:{'@context':'https://schema.org','@type':'CollectionPage',name:r.title,url:origin+r.path,mainEntity:{'@type':'ItemList',numberOfItems:r.facts.length,itemListElement:r.facts.map((f,i)=>({'@type':'ListItem',position:i+1,item:{'@type':'Thing',name:f.student_name+' — '+(f.stream??f.category_key)+' '+f.exam_year,description:[f.institution,f.score===null?null:'Marks '+f.score+'/'+f.maximum_marks,f.reported_rank===null?null:f.rank_type+' '+f.reported_rank].filter(Boolean).join('; ')}}))}}}));
 return {mode:'PRIVATE_REVIEW_ONLY',publicationEnabled:false,organization:'Sri Raama Educational Institutions',attribution:historical,records,schemas,sitemapCandidates:p.routes.filter(r=>r.facts.length).map(r=>origin+r.path)};
}
export function integrationPlan(packet){return plan(packet);}
export function detailPages(p){return p.routes.slice(1).map(r=>({path:r.path,html:renderCandidate(r,p.routes)}));}
