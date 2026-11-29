import React from 'react';
import {seriesStimulus} from './series-bank.ts';
// Standalone declarative renderer; no raw SVG markup or public route is injected.
export function SeriesStimulus({questionId}:{questionId:string}){
 const s=seriesStimulus(questionId);if(!s)return null;
 return <figure style={{margin:'12px 0',maxWidth:520}}><svg viewBox="0 0 300 180" width="100%" role="img" aria-label={s.accessibleText}><title>{s.title}</title>{s.lines.map((l,i)=><line key={'l'+i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke="currentColor" strokeWidth={1.5}/>)}{s.circles.map((c,i)=><circle key={'c'+i} cx={c.x} cy={c.y} r={c.r} stroke="currentColor" fill="none" strokeWidth={1.5}/>)}{s.labels.map((l,i)=><text key={'t'+i} x={l.x} y={l.y} fontSize={9} fill="currentColor">{l.text}</text>)}</svg><figcaption>{s.title} · schematic, not to scale</figcaption></figure>;
}
