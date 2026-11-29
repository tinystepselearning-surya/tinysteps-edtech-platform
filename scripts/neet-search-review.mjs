import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {reviewCatalogue,renderReviewHtml,publicationPlan} from '../packages/academy/neet/review-pages.mjs';
// Always create a new temporary offline review; never accept a hosting directory.
const root=mkdtempSync(join(tmpdir(),'neet-search-review-'));
const pages=reviewCatalogue();
for(const page of pages){
 const file=join(root,page.path.slice(1),'index.html');
 mkdirSync(dirname(file),{recursive:true});writeFileSync(file,renderReviewHtml(page.path));
}
writeFileSync(join(root,'review-manifest.json'),JSON.stringify({publication:publicationPlan(),pages:pages.map(({id,path,title,description,plannedCanonical,robots,publicationReady})=>({id,path,title,description,plannedCanonical,robots,publicationReady}))},null,2));
console.log('Offline noindex review: '+pages.length+' pages at '+join(root,'neet-ug','index.html'));
