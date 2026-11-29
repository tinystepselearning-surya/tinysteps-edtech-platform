import {conceptFigureFor,type Mark} from '../../../packages/academy/content/school-stem-concept-figures';
function FigureMark({mark:m}:{mark:Mark}){
 switch(m.kind){
 case 'text':return <text x={m.x} y={m.y} fontSize={m.size??12} textAnchor={m.anchor??'middle'} fill="#18324b">{m.value}</text>;
 case 'rect':return <rect x={m.x} y={m.y} width={m.w} height={m.h} rx="3" fill={m.fill} stroke="#789ba4" strokeWidth=".7"/>;
 case 'circle':return <circle cx={m.x} cy={m.y} r={m.r} fill={m.fill} stroke="#486775" strokeWidth=".8"/>;
 case 'line':return <line x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} stroke={m.stroke} strokeWidth="1.7" strokeLinecap="round" strokeDasharray={m.dash?'4 3':undefined}/>;
 case 'path':return <path d={m.d} fill={m.fill??'none'} stroke={m.stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={m.dash?'4 3':undefined}/>;
 }
}
export function StemConceptFigure({lessonId}:{lessonId:string}){
 const f=conceptFigureFor(lessonId);if(!f)return null;
 return <figure className="stem-visual-example stem-concept-figure" data-lesson-id={lessonId}>
  <h3>{f.title}</h3>
  <svg viewBox={'0 0 360 '+f.height} role="img" aria-label={f.description}>{f.marks.map((mark,i)=><FigureMark key={i} mark={mark}/>)}</svg>
  <ol className="stem-worked-steps">{f.reasoning.map((s,i)=><li key={i}>{s}</li>)}</ol>
  <figcaption>{f.takeaway}</figcaption>
 </figure>;
}
