/// <reference types="vite/client" />
import {lazy,Suspense,useEffect,useState} from 'react';
const Workspace=import.meta.env.DEV?lazy(()=>import('./AdvancedAssessment').then(m=>({default:m.AdvancedAssessment}))):null;
export function AdvancedAssessmentPreview(){const [enabled,setEnabled]=useState(false);useEffect(()=>{if(import.meta.env.DEV)setEnabled(new URLSearchParams(window.location.search).get('advancedAssessment')==='1');},[]);if(!Workspace||!enabled)return null;return <Suspense fallback={<p role="status">Loading assessment preview…</p>}><Workspace/></Suspense>;}
