// Dedicated owner review; content is never copied into the Hosting build.
import {readFileSync} from 'node:fs';
import {startPreview} from '../../scripts/serve-admissions-multibrand.mjs';
import {createVideoReview} from './video-review.mjs';
import {withValuePhotos} from './value-photos.mjs';
import {withHomepagePolish} from './homepage-polish.mjs';
const fragment=readFileSync(new URL('./merit-scholars.html',import.meta.url),'utf8');
const ownerExtension=withHomepagePolish(withValuePhotos(createVideoReview()));
const server=await startPreview(4176,'multibrand',fragment,ownerExtension);
console.log('Illustrative value photos: '+ownerExtension.photoCount+'/6 loaded; fallback artwork otherwise.');
console.log('Sri Raama complete owner review: http://127.0.0.1:'+server.address().port+'/sri-rama/');
console.log('Video manager: http://127.0.0.1:4176/surya/videos/');
console.log('Local owner demonstration only. Scholarship applications are closed. No Firebase deployment.');
