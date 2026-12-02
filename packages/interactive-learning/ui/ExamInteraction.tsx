import * as React from 'react';
import {useRef} from 'react';
export type Point=Readonly<{x:number;y:number}>;
export const snap=(value:number,min:number,max:number,step=1)=>Math.max(min,Math.min(max,Math.round(value/step)*step));
export function svgPoint(svg:SVGSVGElement,x:number,y:number):Point|null{
 const matrix=svg.getScreenCTM();if(!matrix)return null;
 try{const p=new DOMPoint(x,y).matrixTransform(matrix.inverse());return Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x,y:p.y}:null;}catch{return null;}
}
// Snapshot the mapping on pointer-down, so re-rendering a handle cannot change
// the meaning of the gesture. Native parameter controls provide keyboard alternatives.
export function DragHandle({x,y,label,onBegin,disabled=false,releaseOnly=false}:{x:number;y:number;label:string;disabled?:boolean;releaseOnly?:boolean;onBegin:(start:Point)=>(p:Point)=>void}){
 const gesture=useRef<{id:number;svg:SVGSVGElement;apply:(p:Point)=>void}|null>(null);
 function point(e:React.PointerEvent<SVGGElement>){const g=gesture.current;return g&&g.id===e.pointerId?svgPoint(g.svg,e.clientX,e.clientY):null;}
 return <g className="exam-handle" data-handle={label} aria-hidden="true" data-disabled={disabled?'true':'false'}
 onPointerDown={e=>{if(disabled||!e.isPrimary||e.button!==0)return;const svg=e.currentTarget.ownerSVGElement;if(!svg)return;const p=svgPoint(svg,e.clientX,e.clientY);if(!p)return;try{e.currentTarget.setPointerCapture(e.pointerId);}catch{return;}gesture.current={id:e.pointerId,svg,apply:onBegin(p)};e.preventDefault();}}
 onPointerMove={e=>{if(releaseOnly)return;const p=point(e);if(p)gesture.current?.apply(p);}}
 onPointerUp={e=>{if(gesture.current?.id!==e.pointerId)return;const p=point(e);if(p)gesture.current?.apply(p);gesture.current=null;}}
 onPointerCancel={()=>{gesture.current=null;}} onLostPointerCapture={()=>{gesture.current=null;}}>
 <title>{label}</title><circle cx={x} cy={y} r="24" fill="transparent"/><circle cx={x} cy={y} r="10" fill="#ffffff" stroke="#7453ad" strokeWidth="2.5"/><path d={`M${x-4} ${y}H${x+4}M${x} ${y-4}V${y+4}`} stroke="#7453ad" strokeWidth="1.7" pointerEvents="none"/>
 </g>;
}
export function SceneAction({x,y,label,onClick,disabled=false}:{x:number;y:number;label:string;onClick:()=>void;disabled?:boolean}){
 return <g className="exam-scene-action" data-scene-action={label} role="button" tabIndex={disabled?-1:0} aria-label={label} aria-disabled={disabled} onClick={()=>{if(!disabled)onClick();}} onKeyDown={e=>{if(!disabled&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onClick();}}}><rect x={x-68} y={y-16} width="136" height="32" rx="7" fill="#245da8"/><text x={x} y={y+4} fontSize="12" textAnchor="middle" fill="#fff" fontWeight="bold">{label}</text></g>;
}
