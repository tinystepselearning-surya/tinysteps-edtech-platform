/// <reference types="vite/client" />
import {createRoot,hydrateRoot} from 'react-dom/client';
import {PublicAcademy} from './PublicAcademy';
import {resolvePublicRoute} from './public-catalogue';
import {loadView} from './view-modules';
const root=document.getElementById('root')!,route=resolvePublicRoute(window.location.pathname);
async function boot(){if(import.meta.env.DEV&&(window.location.pathname==='/jee-advanced'||window.location.pathname.startsWith('/jee-advanced/'))){const {AdvancedProgramme}=await import('./AdvancedProgramme');createRoot(root).render(<AdvancedProgramme path={window.location.pathname}/>);return;}if(!route){createRoot(root).render(<main><h1>Page not found</h1><a href="/">Academy home</a></main>);return;}const initialModules=await loadView(route.id),app=<PublicAcademy initialView={route.id} initialModules={initialModules}/>;if(root.dataset.prerendered==='true')hydrateRoot(root,app);else createRoot(root).render(app);}
void boot().catch(()=>{const p=document.createElement('p');p.setAttribute('role','alert');p.textContent='Unable to load interactive features. ';const link=document.createElement('a');link.href=window.location.href;link.textContent='Reload page';p.append(link);root.prepend(p);});
