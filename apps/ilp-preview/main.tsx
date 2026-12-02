import * as React from 'react';
import {createRoot} from 'react-dom/client';
import {BlockBuilder} from '../../packages/interactive-learning/ui/BlockBuilder.tsx';
import {ExamStudio} from '../../packages/interactive-learning/ui/ExamStudio.tsx';
const exam=new URLSearchParams(window.location.search).get('lab')==='exam';
createRoot(document.getElementById('root')!).render(exam?<ExamStudio/>:<><a className="ilp-preview-link" href="?lab=exam">Explore exam concept laboratories →</a><BlockBuilder/></>);
