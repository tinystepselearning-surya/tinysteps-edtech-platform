import {routeFor,type ReviewView} from './review-routes.ts';
// Preferred custom-domain identity, not an assertion of public indexing or deployment.
export const academyOrigin='https://academy.tinystepslearning.com';
export function reviewMetadata(id:ReviewView){
 const r=routeFor(id);
 if(!r.path.startsWith('/')||!r.path.endsWith('/')||r.path.includes('//')||/[?#]/.test(r.path))throw Error('Invalid canonical path');
 return {title:r.title+' | Tiny Steps Academy — review',description:r.description,canonical:academyOrigin+r.path};
}
