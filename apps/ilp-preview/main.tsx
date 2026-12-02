import * as React from 'react';
import {createRoot} from 'react-dom/client';
import {BlockBuilder} from '../../packages/interactive-learning/ui/BlockBuilder.tsx';
import {ExamStudio} from '../../packages/interactive-learning/ui/ExamStudio.tsx';
import {curriculumEntry} from '../../packages/interactive-learning/curriculum/bridge.ts';
const params=new URLSearchParams(window.location.search),exam=params.get('lab')==='exam';
const entry=exam?curriculumEntry(params.get('chapter')):undefined;
createRoot(document.getElementById('root')!).render(exam?<ExamStudio initialCurriculumUnit={entry?.unitId}/>:<BlockBuilder examHref="?lab=exam"/>);
