import {ScienceModel} from './ScienceModels';
import {AdvancedVisuals} from './AdvancedVisuals';
import {usePublicAudience} from './PublicAudience';
import {createElement,useId,useState,type ReactNode} from 'react';
import {formulaFor,tangentAt,waterGaugePressure,teachingVisuals,type MathNode} from '../../../packages/academy/content/math-display';
function mathNode(n:MathNode):ReactNode{
 switch(n.kind){
 case 'symbol':return createElement('mi',null,n.text);
 case 'number':return createElement('mn',null,n.text);
 case 'operator':return createElement('mo',null,n.text);
 case 'row':return createElement('mrow',null,...n.children.map(mathNode));
 case 'fraction':case 'power':case 'subscript':case 'under':return createElement(({fraction:'mfrac',power:'msup',subscript:'msub',under:'munder'} as const)[n.kind],null,mathNode(n.left),mathNode(n.right));
 }
}
export function AcademicFormula({unitId,title,fallback}:{unitId:string;title:string;fallback:string}){
 const f=formulaFor(unitId,title);
 return f?<div className="academic-equation">{createElement('math',{'aria-label':f.label,display:'block'},mathNode(f.expression))}<p className="equation-text">{fallback}</p></div>:<p className="knowledge-formula">{fallback}</p>;
}
function Tangent(){
 const [x,setX]=useState(1),clip=useId();const t=tangentAt(x),px=(a:number)=>180+60*a,py=(a:number)=>216-38*a;
 const path=Array.from({length:81},(_,i)=>{const a=-2.2+i*4.4/80;return (i?'L':'M')+px(a)+' '+py(a*a);}).join(' ');
 return <figure className="academic-figure"><h3>Explore the derivative of y = x²</h3><svg viewBox="0 0 360 260" role="img" aria-label={'Parabola, tangent at x '+x+', slope '+t.slope}><defs><clipPath id={clip}><rect x="42" y="20" width="276" height="210"/></clipPath></defs><rect x="42" y="20" width="276" height="210" fill="#f8fafc" stroke="#cbd5e1"/>{[-2,-1,0,1,2].map(v=><g key={v}><line x1={px(v)} x2={px(v)} y1="20" y2="230" stroke="#d9e2ea"/><text x={px(v)} y="246" textAnchor="middle" fontSize="11" fill="#334155">{v}</text></g>)}{[0,1,2,3,4,5].map(v=><g key={v}><line x1="42" x2="318" y1={py(v)} y2={py(v)} stroke="#d9e2ea"/><text x="33" y={py(v)+4} textAnchor="end" fontSize="11" fill="#334155">{v}</text></g>)}<line x1="42" x2="318" y1={py(0)} y2={py(0)} stroke="#334155"/><line x1={px(0)} x2={px(0)} y1="20" y2="230" stroke="#334155"/><g clipPath={'url(#'+clip+')'}><path d={path} fill="none" stroke="#10283f" strokeWidth="3"/><line x1={px(-2.3)} y1={py(t.slope*(-2.3)+t.intercept)} x2={px(2.3)} y2={py(t.slope*2.3+t.intercept)} stroke="#007a70" strokeWidth="3" strokeDasharray="7 4"/><circle cx={px(x)} cy={py(t.y)} r="5" fill="#007a70"/></g><text x="324" y="220" fontSize="12" fill="#334155">x</text><text x="185" y="15" fontSize="12" fill="#334155">y</text></svg><label>Point x: {x.toFixed(1)}<input aria-label="Tangent point x" type="range" min="-2" max="2" step="0.1" value={x} onChange={e=>setX(Number(e.target.value))}/></label><p role="status">Point ({x.toFixed(1)}, {t.y.toFixed(2)}) · Tangent slope: {t.slope.toFixed(1)}</p><figcaption>Solid line: function. Dashed line: tangent. Move x through zero and observe the slope changing sign. Exact model for y=x², not a general derivative calculator.</figcaption></figure>;
}
function Hydrostatic(){
 const [depth,setDepth]=useState(2);const y=42+depth*31,p=waterGaugePressure(depth);
 return <figure className="academic-figure"><h3>Explore hydrostatic pressure</h3><svg viewBox="0 0 360 260" role="img" aria-label={'Water vessel with point '+depth+' metres below surface, gauge pressure '+p+' pascals'}><path d="M50 26V210H214V26" fill="none" stroke="#10283f" strokeWidth="3"/><rect x="52" y="42" width="160" height="166" fill="#d7edf3"/><line x1="52" y1="42" x2="212" y2="42" stroke="#167b94" strokeWidth="2"/><text x="60" y="33" fill="#334155" fontSize="12">Water surface</text>{[0,1,2,3,4,5].map(d=><g key={d}><line x1="214" x2="224" y1={42+d*31} y2={42+d*31} stroke="#334155"/><text x="230" y={46+d*31} fill="#334155" fontSize="11">{d} m</text></g>)}<line x1="132" x2="132" y1="42" y2={y} stroke="#007a70" strokeDasharray="5 3" strokeWidth="2"/><circle cx="132" cy={y} r="6" fill="#007a70"/><text x="52" y="238" fontSize="12" fill="#334155">Gauge pressure grows linearly with depth.</text></svg><label>Depth: {depth.toFixed(1)} m<input aria-label="Water depth in metres" type="range" min="0" max="5" step="0.5" value={depth} onChange={e=>setDepth(Number(e.target.value))}/></label><p role="status">Gauge pressure: {(p/1000).toFixed(1)} kPa</p><figcaption>Stationary water, density 1000 kg/m³, g = 10 m/s². Atmospheric pressure is excluded.</figcaption></figure>;
}
function Galvanic(){
 return <figure className="academic-figure"><h3>Zn–Cu galvanic cell</h3><svg viewBox="0 0 360 260" role="img" aria-label="Zinc anode on left, copper cathode on right, external electrons move from zinc to copper, salt bridge connects ionic solutions"><rect x="24" y="102" width="136" height="104" rx="3" fill="#d9edf1"/><rect x="200" y="102" width="136" height="104" rx="3" fill="#e2edf8"/><path d="M24 82V206H160V82M200 82V206H336V82" fill="none" stroke="#10283f" strokeWidth="2"/><rect x="58" y="60" width="18" height="112" fill="#65788b"/><rect x="284" y="60" width="18" height="112" fill="#a9602b"/><path d="M67 60V28H293V60" fill="none" stroke="#10283f" strokeWidth="3"/><path d="M153 28H205" stroke="#007a70" strokeWidth="3"/><path d="M205 28l-10 -5v10z" fill="#007a70"/><text x="180" y="18" textAnchor="middle" fontSize="12" fill="#334155">electrons →</text><path d="M135 137V76Q135 60 151 60H209Q225 60 225 76V137" fill="none" stroke="#007a70" strokeWidth="9"/><text x="180" y="53" textAnchor="middle" fontSize="11" fill="#334155">salt bridge</text><text x="92" y="191" textAnchor="middle" fontSize="12" fill="#334155">Zn²⁺ solution</text><text x="268" y="191" textAnchor="middle" fontSize="12" fill="#334155">Cu²⁺ solution</text><text x="92" y="225" textAnchor="middle" fontSize="12" fill="#334155">Zn anode (−)</text><text x="268" y="225" textAnchor="middle" fontSize="12" fill="#334155">Cu cathode (+)</text><text x="92" y="242" textAnchor="middle" fontSize="11" fill="#334155">oxidation</text><text x="268" y="242" textAnchor="middle" fontSize="11" fill="#334155">reduction</text></svg><p>Zn(s) → Zn²⁺(aq) + 2e⁻</p><p>Cu²⁺(aq) + 2e⁻ → Cu(s)</p><figcaption>Electrons move through the external conductor; ions move through the salt bridge to maintain charge balance. Conceptual schematic only.</figcaption></figure>;
}
export function AcademicVisual({unitId,lessonId}:{unitId?:string;lessonId?:string}){
 const pub=usePublicAudience();
 const v=teachingVisuals.find(v=>unitId===v.unitId||lessonId===v.lessonId);
 return <>{!v?<ScienceModel unitId={unitId} lessonId={lessonId}/>:v.id==='tangent'?<Tangent/>:v.id==='hydrostatic'?<Hydrostatic/>:<Galvanic/>}{pub&&<AdvancedVisuals unitId={unitId} lessonId={lessonId}/>}</>;
}
