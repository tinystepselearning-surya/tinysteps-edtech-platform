import type {MouseEvent,ReactNode} from 'react';
import {routeFor} from './public-catalogue';
import type {ReviewView} from '../../../packages/academy/site/review-routes';
export function SiteLink({to,go,children,className}:{to:ReviewView;go:(v:ReviewView)=>void;children:ReactNode;className?:string}){return <a href={routeFor(to).path} className={className} onClick={(e:MouseEvent<HTMLAnchorElement>)=>{if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();go(to);}}}>{children}</a>;}
export function KnowledgeLinks({go}:{go:(v:ReviewView)=>void}){return <nav aria-label="JEE knowledge centre" className="knowledge-links">{(['subject-mathematics','subject-physics','subject-chemistry'] as const).map(id=><SiteLink key={id} to={id} go={go}>{routeFor(id).title}</SiteLink>)}<SiteLink to="exam-guide" go={go}>Exam guide</SiteLink><SiteLink to="revision" go={go}>Formula library</SiteLink><SiteLink to="concepts" go={go}>Concept explorer</SiteLink></nav>;}
