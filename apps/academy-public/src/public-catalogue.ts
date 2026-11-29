import generated from './generated-public-catalogue.json';
import type {ReviewView} from '../../../packages/academy/site/review-routes';
type Metadata={title:string;description:string;canonical:string;robots:string;indexable:boolean};
type Route={id:ReviewView;path:string;title:string;metadata:Metadata;schema:string|null};
const catalogue=generated as {counts:{lessons:number;questions:number;units:number};routes:Route[]};
export const counts=catalogue.counts;
const routesById=new Map(catalogue.routes.map(r=>[r.id,r])),routesByPath=new Map(catalogue.routes.map(r=>[r.path,r]));
export function routeFor(id:ReviewView){const r=routesById.get(id);if(!r)throw Error('Unknown public route: '+id);return r;}
export function isPublicRoute(id:ReviewView){return routesById.has(id);}
export function resolvePublicRoute(path:string){return routesByPath.get(path==='/'?'/':path.replace(/\/$/,'')+'/');}
export function publicMetadata(id:ReviewView){return routeFor(id).metadata;}
export function publicStructuredData(id:ReviewView){return routeFor(id).schema;}
