// Dedicated owner review; content is never copied into the Hosting build.
import {readFileSync} from 'node:fs';
import {startPreview} from '../../scripts/serve-admissions-multibrand.mjs';
const fragment=readFileSync(new URL('./merit-scholars.html',import.meta.url),'utf8');
const server=await startPreview(4176,'multibrand',fragment);
console.log('Sri Raama complete owner review: http://127.0.0.1:'+server.address().port+'/sri-rama/');
console.log('Local owner demonstration only. Scholarship applications are closed. No Firebase deployment.');
