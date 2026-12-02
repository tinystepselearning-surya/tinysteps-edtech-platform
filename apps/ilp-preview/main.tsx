import * as React from 'react';
import {createRoot} from 'react-dom/client';
import {BlockBuilder} from '../../packages/interactive-learning/ui/BlockBuilder.tsx';
createRoot(document.getElementById('root')!).render(<BlockBuilder/>);
