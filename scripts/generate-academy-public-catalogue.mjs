import {writeFileSync} from 'node:fs';
import {publicRoutes,publicMetadata,publicStructuredData} from '../packages/academy/site/public-routes.ts';
import {academicReference} from '../packages/academy/site/academic-pages.ts';
import {allDrafts} from '../packages/academy/content/draft-inventory.ts';
// Build-time projection: no lesson bodies, questions, answer keys or internal routes.
const data={counts:{lessons:allDrafts.filter(d=>d.body.kind==='lesson').length,questions:allDrafts.filter(d=>d.body.kind==='question').length,units:academicReference.units.length},routes:publicRoutes.map(r=>({id:r.id,path:r.path,title:r.title,...{metadata:publicMetadata(r.id)},schema:publicStructuredData(r.id)}))};
writeFileSync(new URL('../apps/academy-public/src/generated-public-catalogue.json',import.meta.url),JSON.stringify(data)+'\n');
