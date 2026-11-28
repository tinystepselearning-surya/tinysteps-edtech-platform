import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {publicationPlan,plannedSitemap,recordedPublicationEvidence} from '../packages/academy/site/publication.ts';
const plan=publicationPlan(recordedPublicationEvidence);
// Review remains closed even if future editorial evidence is added.
// A separate public release pipeline must be explicitly designed and authorized.
assert.equal(plan.reviewIndexable,false);
assert.equal(plan.deployAuthorized,false);
const config=JSON.parse(readFileSync('firebase.academy-review.json','utf8'));
assert.equal(config.hosting.headers.find(h=>h.source==='**').headers.find(h=>h.key==='X-Robots-Tag').value,'noindex, nofollow');
const dist=resolve(config.hosting.public);
assert.match(readFileSync(resolve(dist,'robots.txt'),'utf8'),/^Disallow:\s*\/\s*$/m);
assert.equal(existsSync(resolve(dist,'sitemap.xml')),false);
const out=resolve('release-evidence/academy-publication-plan.json');mkdirSync(dirname(out),{recursive:true});
writeFileSync(out,JSON.stringify({...plan,sitemapPreview:plannedSitemap(recordedPublicationEvidence)},null,2)+'\n');
console.log(JSON.stringify({mode:plan.mode,routes:plan.rows.length,candidates:plan.rows.filter(r=>r.candidate).length,approved:plan.approvedCount,reviewIndexable:plan.reviewIndexable},null,2));
