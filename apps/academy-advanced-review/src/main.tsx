import {createRoot} from 'react-dom/client';
import {AdvancedProgramme} from '../../academy-public/src/AdvancedProgramme';
const root=document.getElementById('root');
if(!root)throw Error('Review root missing');
const path=window.location.pathname==='/'?'/jee-advanced/':window.location.pathname;
createRoot(root).render(<AdvancedProgramme path={path}/>);
