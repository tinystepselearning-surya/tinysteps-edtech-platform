import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectFinalSearch} from '../scripts/admissions-final-search-audit.mjs';
const origin='https://admissions.tinystepslearning.com',base='/sri-raama/';
function fixture(){
 const routes=[{path:'/',indexable:true},{path:base,indexable:true},{path:base+'fees/',indexable:false}];
 const sitemap='<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routes.filter(r=>r.indexable).map(r=>'<url><loc>'+origin+r.path+'</loc></url>').join('')+'</urlset>';
 const robots='User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n';
 const pages=new Map(routes.map(r=>{
  const title=r.path==='/'?'Admissions':r.path===base?'Sri Raama Intermediate Colleges':'Fees';
  const description=title+' information and academic guidance';
  const nodes=[{'@type':'WebPage','@id':origin+r.path+'#webpage',url:origin+r.path}];
  if(r.path.startsWith(base))nodes.push({'@type':'EducationalOrganization','@id':origin+base+'#institution',url:origin+base,sameAs:['https://sriraama.in/']});
  const head='<title>'+title+'</title><meta name="description" content="'+description+'"><meta name="robots" content="'+(r.indexable?'index,follow':'noindex,nofollow')+'">'+(r.indexable?'<link rel="canonical" href="'+origin+r.path+'"><meta property="og:url" content="'+origin+r.path+'"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+description+'"><script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':nodes})+'</script>':'');
  const link=r.path==='/'?'<a href="'+base+'">Sri Raama</a>':'<a href="/">Admissions</a>';
  return [r.path,'<html><head>'+head+'</head><body><main id="content"><h1>'+title+'</h1>'+link+'</main></body></html>'];
 }));
 const input={routes,sitemap,robots,read:p=>pages.get(p),assetExists:p=>p==='/images/logo.webp'};
 return {input,pages};
}
test('final candidate passes with exact sitemap, canonical identity and reachable eligible pages',()=>{
 const {input}=fixture();
 const result=inspectFinalSearch(input);
 assert.deepEqual(result.blocking,[]);
 assert.deepEqual(result.advisory,[]);
 assert.equal(result.indexable,2);
 assert.equal(result.held,1);
 assert.equal(result.reachableIndexable,2);
});
test('sitemap cannot expose held routes, duplicate URLs or omit an eligible route',()=>{
 const {input}=fixture();
 input.sitemap=input.sitemap.replace(origin+base,origin+base+'fees/');
 assert.ok(inspectFinalSearch(input).blocking.some(x=>x.code==='SITEMAP_COVERAGE'));
 input.sitemap=input.sitemap.replace(origin+base+'fees/',origin+'/');
 assert.ok(inspectFinalSearch(input).blocking.some(x=>x.code==='DUPLICATE_SITEMAP_LOC'));
});
test('canonical, robots, schema and legacy URL regressions block the candidate',()=>{
 const {input,pages}=fixture();
 pages.set(base,pages.get(base).replace('index,follow','noindex,follow').replace('rel="canonical" href="'+origin+base+'"','rel="canonical" href="'+origin+'/wrong/"').replace('https://sriraama.in/','https://example.org/').replace('<a href="/">','<a href="/sri-rama/">'));
 const codes=inspectFinalSearch(input).blocking.map(x=>x.code);
 for(const code of ['INDEXABILITY','CANONICAL','INSTITUTION_ENTITY','LEGACY_INTERNAL_LINK'])assert.ok(codes.includes(code),code);
});
test('missing institutional destination and orphan eligible pages are blocking, unresolved fragments advisory',()=>{
 const {input,pages}=fixture();
 pages.set('/',pages.get('/').replace('href="'+base+'"','href="/sri-raama/unknown/"'));
 pages.set(base,pages.get(base).replace('href="/"','href="/#missing"'));
 const report=inspectFinalSearch(input);
 assert.ok(report.blocking.some(x=>x.code==='UNKNOWN_INSTITUTION_LINK'));
 assert.ok(report.blocking.some(x=>x.code==='ORPHAN_INDEXABLE_ROUTE'));
 assert.ok(report.advisory.some(x=>x.code==='UNRESOLVED_FRAGMENT'));
});
test('held pages remain outside the indexable graph and global crawl blocking is detected',()=>{
 const {input,pages}=fixture();
 const held=base+'fees/';
 pages.set(held,pages.get(held).replace('noindex,nofollow','index,follow').replace('</head>','<link rel="canonical" href="'+origin+held+'"></head>'));
 input.robots=input.robots.replace('Allow: /','Disallow: /');
 const codes=inspectFinalSearch(input).blocking.map(x=>x.code);
 for(const code of ['INDEXABILITY','HELD_CANONICAL','ROBOTS_POLICY'])assert.ok(codes.includes(code),code);
});
