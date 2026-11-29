import React from 'react';
import {createRoot} from 'react-dom/client';
import {TestCentreWorkspace} from './Workspace.tsx';
import './style.css';
createRoot(document.getElementById('root')!).render(<TestCentreWorkspace/>);
