/// <reference types="vite/client" />
import {lazy,Suspense,useEffect,useState} from 'react';
// DEV is statically replaced by Vite. Production builds do not expose this preview.
const Lab=import.meta.env.DEV?lazy(()=>import('./AdvancedLab').then(m=>({default:m.AdvancedLab}))):null;
export function AdvancedLabPreview(){
 const [enabled,setEnabled]=useState(false);
 useEffect(()=>{if(import.meta.env.DEV)setEnabled(new URLSearchParams(window.location.search).get('advancedLab')==='1');},[]);
 if(!Lab||!enabled)return null;
 return <Suspense fallback={<p role="status">Loading advanced lab preview…</p>}><Lab/></Suspense>;
}
