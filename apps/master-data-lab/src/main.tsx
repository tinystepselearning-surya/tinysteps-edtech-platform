import {createRoot,hydrateRoot} from 'react-dom/client';
import {Lab} from './Lab';
import {resolveReviewRoute} from '../../../packages/academy/site/review-routes';
const root=document.getElementById('root')!;
const initialView=resolveReviewRoute(window.location.pathname)?.id||'home';
const prerendered=root.dataset.prerendered==='true';
const app=<Lab initialView={initialView} prerendered={prerendered}/>;
if(prerendered)hydrateRoot(root,app);else createRoot(root).render(app);
