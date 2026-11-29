import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {origin,route,sitemap,inspectHtml,evaluatePage,classifyPath,assertExactInventory,expectedProductionStatus,integrityGate,accepted,acceptedRun,recheckFile,byteDifference,strictSitemap,historicalBaseline} from '../scripts/academy-r05-production-audit.mjs';
const page=(extra='')=>'<html><head><title>Test title</title><meta name="description" content="Useful summary"><link rel="canonical" href="'+origin+'/jee/">'+extra+'</head><body><h1>Test heading</h1></body></html>';
test('preserve exact route mapping and programme namespaces',()=>{
 assert.equal(route('index.html'),'/');assert.equal(route('jee/index.html'),'/jee/');assert.equal(route('404.html'),'/404.html');assert.equal(classifyPath('/jee-advanced/physics/'),'jee-advanced');assert.equal(classifyPath('/classes-6-10/'),'school-stem');
});
test('valid indexed HTML has no findings',()=>assert.deepEqual(evaluatePage({path:'/jee/',html:page(),header:'',indexed:true}).findings,[]));
test('noindex gates fail closed for sitemap and held routes',()=>{
 assert.ok(evaluatePage({path:'/jee/',html:page('<meta name="robots" content="noindex, follow">'),indexed:true}).findings.some(f=>f.code==='INDEXED_ROUTE_HAS_NOINDEX'));
 assert.ok(evaluatePage({path:'/jee/',html:page(),indexed:false}).findings.some(f=>f.code==='HELD_ROUTE_MISSING_NOINDEX'));
 assert.equal(inspectHtml(page(),'googlebot: noindex').noindex,true);
 assert.equal(inspectHtml(page('<meta name="robots" content="none">')).noindex,true);
});
test('missing SSR content and malformed schema remain visible findings',()=>{
 const r=evaluatePage({path:'/neet/',html:'<head><title>NEET</title><meta name="robots" content="noindex"><script type="application/ld+json">{invalid}</script></head>',indexed:false});
 assert.ok(r.findings.some(f=>f.code==='HELD_ROUTE_REQUIRES_RENDERED_CONTENT_REVIEW'));assert.ok(r.findings.some(f=>f.code==='INVALID_JSON_LD'));
});
test('canonical mismatch, duplicate titles and sitemap duplicate or foreign URLs',()=>{
 const r=evaluatePage({path:'/wrong/',html:page('<title>duplicate</title>'),indexed:true});
 assert.ok(r.findings.some(f=>f.code==='INDEXED_CANONICAL_MISMATCH'));assert.ok(r.findings.some(f=>f.code==='MISSING_OR_MULTIPLE_TITLE'));
 assert.throws(()=>sitemap('<loc>'+origin+'/</loc><loc>'+origin+'/</loc>'));
 assert.throws(()=>sitemap('<loc>https://other.example/</loc>'));
 assert.deepEqual(sitemap('<loc>'+origin+'/</loc>'),[origin+'/']);
});

test('inventory compares full paths independent of recursive traversal order',()=>{assertExactInventory(['ap-eapcet/guide.css','ap-eapcet/index.html','ap-eapcet/learn/index.html'],['ap-eapcet/guide.css','ap-eapcet/learn/index.html','ap-eapcet/index.html']);assert.throws(()=>assertExactInventory(['a','b'],['a','c']));assert.throws(()=>assertExactInventory(['a','a'],['a','a']));});

test('SVG accessible titles are not document metadata; explicit 404 document is a file',()=>{const html=page().replace('</body>','<svg><title>Ideal parallel circuit</title></svg></body>');assert.deepEqual(inspectHtml(html).title,['Test title']);assert.deepEqual(evaluatePage({path:'/jee/',html,indexed:true}).findings,[]);assert.equal(expectedProductionStatus('file'),200);assert.equal(expectedProductionStatus('excluded'),404);});

test('a successful production gate requires exact file equality, not merely HTTP success',()=>{assert.equal(accepted,'f09ebc6c39ed9f539f4a399a8aec4d37e2d5183d');assert.equal(acceptedRun,46294856400);assert.equal(integrityGate({fetchFailures:0,critical:0,matchingFiles:831},831),true);assert.equal(integrityGate({fetchFailures:0,critical:0,matchingFiles:830},831),false);assert.equal(integrityGate({fetchFailures:1,critical:0,matchingFiles:831},831),false);assert.equal(integrityGate({fetchFailures:0,critical:1,matchingFiles:831},831),false);});

test('transient mismatch requires two consecutive correct bytes; persistent drift remains failed',async()=>{const good=Buffer.from('approved'),bad=Buffer.from('different'),hash=createHash('sha256').update(good).digest('hex'),res=b=>({status:200,body:b,csp:'strict'});let responses=[good,bad,good,good].map(res);const recovered=await recheckFile('/jee/',res(bad),hash,async()=>responses.shift());assert.equal(recovered.converged,true);assert.equal(recovered.attempts.length,5);assert.equal(recovered.response.body,good);const failed=await recheckFile('/jee/',res(bad),hash,async()=>res(bad));assert.equal(failed.converged,false);assert.equal(failed.response.body,bad);assert.equal(byteDifference(Buffer.from('abcXdef'),Buffer.from('abcYdef')).commonPrefixBytes,3);assert.equal(byteDifference(Buffer.from('abcXdef'),Buffer.from('abcYdef')).commonSuffixBytes,3);});

test('strict sitemap rejects missing URL closing tags, duplicate URLs and extra markup',()=>{const prefix='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',entry='<url><loc>'+origin+'/</loc></url>',suffix='</urlset>';assert.deepEqual(strictSitemap(prefix+entry+suffix),[origin+'/']);assert.throws(()=>strictSitemap(prefix+entry.replace('</url>','')+suffix));assert.throws(()=>strictSitemap(prefix+entry+entry+suffix));assert.throws(()=>strictSitemap(prefix+entry+'<unexpected/>'+suffix));assert.equal(historicalBaseline('/sitemap.xml',Buffer.from(prefix+entry+suffix)).reason,null);assert.throws(()=>historicalBaseline('/jee-main/mathematics/coordinate-geometry/',Buffer.from('unknown')));assert.equal(historicalBaseline('/jee/',Buffer.from('unmodified')).reason,null);});
