import {createRoot,hydrateRoot} from 'react-dom/client';
import {App} from './App';
const root=document.getElementById('root');
if(!root)throw Error('Missing root');
const app=<App path={window.location.pathname}/>;
if(root.hasChildNodes())hydrateRoot(root,app);else createRoot(root).render(app);
