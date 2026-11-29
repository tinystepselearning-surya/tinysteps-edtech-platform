import {createRoot,hydrateRoot} from 'react-dom/client';
import {PublicAcademy} from './PublicAcademy';
import {resolvePublicRoute} from '../../../packages/academy/site/public-routes';
const root=document.getElementById('root')!,route=resolvePublicRoute(window.location.pathname);
if(!route){createRoot(root).render(<main><h1>Page not found</h1><a href="/">Academy home</a></main>);}else{const prerendered=root.dataset.prerendered==='true',app=<PublicAcademy initialView={route.id} prerendered={prerendered}/>;if(prerendered)hydrateRoot(root,app);else createRoot(root).render(app);}
