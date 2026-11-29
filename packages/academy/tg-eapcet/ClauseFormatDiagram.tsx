import React from 'react';
import {clauseBank} from './clause-bank.ts';
// Standalone draft schematic renderer. The text in the stem is an accessible equivalent.
export function ClauseFormatDiagram({questionId}:{questionId:string}){
 const q=clauseBank().formatItems.find(x=>x.id===questionId),d=q&&'diagram' in q?q.diagram:undefined;
 const arrow=React.useId();
 if(!d)return null;
 const nodes=d.nodes.map(n=>({label:String(n[0]),x:Number(n[1]),y:Number(n[2])}));
 return <figure style={{margin:'12px 0',maxWidth:560}}><svg viewBox="-22 -12 344 204" width="100%" role="img" aria-label={d.alt}><title>{d.alt}</title><defs><marker id={arrow} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="currentColor"/></marker></defs>{d.edges.map((e,i)=>{const a=nodes[e[0]],b=nodes[e[1]],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,offset=Math.min(18,len/4);return <line key={i} x1={a.x+dx/len*offset} y1={a.y+dy/len*offset} x2={b.x-dx/len*offset} y2={b.y-dy/len*offset} stroke="currentColor" strokeWidth="1.5" markerEnd={d.kind==='profile'?undefined:'url(#'+arrow+')'}/>;})}{nodes.map((n,i)=><g key={i}><rect x={n.x-Math.min(40,Math.max(12,n.label.length*2.6))} y={n.y-10} width={2*Math.min(40,Math.max(12,n.label.length*2.6))} height={20} rx={4} fill="var(--tg-diagram-background, #fff)" stroke="#64748b"/><text x={n.x} y={n.y+3} fontSize={8} textAnchor="middle" fill="#172554">{n.label}</text></g>)}</svg><figcaption>Draft schematic — labelled quantities govern interpretation.</figcaption></figure>;
}
