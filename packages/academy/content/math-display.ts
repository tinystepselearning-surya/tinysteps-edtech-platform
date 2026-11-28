// Curated expression trees, not arbitrary markup or a general expression parser.
export type MathNode={kind:'symbol'|'number'|'operator';text:string}|{kind:'row';children:MathNode[]}|{kind:'fraction'|'power'|'subscript'|'under';left:MathNode;right:MathNode};
const s=(text:string):MathNode=>({kind:'symbol',text}),n=(text:string):MathNode=>({kind:'number',text}),o=(text:string):MathNode=>({kind:'operator',text});
const row=(...children:MathNode[]):MathNode=>({kind:'row',children});
const pair=(kind:'fraction'|'power'|'subscript'|'under',left:MathNode,right:MathNode):MathNode=>({kind,left,right});
const frac=(a:MathNode,b:MathNode)=>pair('fraction',a,b),sub=(a:MathNode,b:MathNode)=>pair('subscript',a,b);
export const displayFormulas:{unitId:string;title:string;label:string;expression:MathNode}[]=[
 {unitId:'jm26-mathematics-07',title:'Derivative',label:'Derivative as the limit of the difference quotient',expression:row(s('f′(x)'),o('='),pair('under',s('lim'),row(s('h'),o('→'),n('0'))),frac(row(s('f(x+h)'),o('−'),s('f(x)')),s('h')))},
 {unitId:'jm26-mathematics-07',title:'Chain rule',label:'Derivative of a composite function',expression:row(s('(f∘g)′(x)'),o('='),s('f′(g(x))'),s('g′(x)'))},
 {unitId:'jm26-physics-07',title:"Young's modulus",label:'Stress divided by strain',expression:row(s('Y'),o('='),frac(frac(s('F'),s('A')),frac(s('ΔL'),s('L'))))},
 {unitId:'jm26-physics-07',title:'Continuity',label:'Area times speed is constant',expression:row(sub(s('A'),n('1')),sub(s('v'),n('1')),o('='),sub(s('A'),n('2')),sub(s('v'),n('2')))},
 {unitId:'jm26-chemistry-07',title:'Nernst equation',label:'Cell potential and reaction quotient',expression:row(s('E'),o('='),pair('power',s('E'),o('°')),o('−'),frac(row(s('R'),s('T')),row(s('n'),s('F'))),s('ln'),s('Q'))},
 {unitId:'jm26-chemistry-07',title:'Molar conductivity',label:'Conductivity divided by concentration',expression:row(sub(s('Λ'),s('m')),o('='),frac(s('κ'),s('c')))},
 {unitId:'jm26-chemistry-07',title:'Electron amount',label:'Current times time divided by Faraday constant',expression:row(s('n(e⁻)'),o('='),frac(row(s('I'),s('t')),s('F')))},
 {unitId:'jm26-mathematics-08',title:'Power rule',label:'Integral of x to power n',expression:row(o('∫'),pair('power',s('x'),s('n')),s('dx'),o('='),frac(pair('power',s('x'),row(s('n'),o('+'),n('1'))),row(s('n'),o('+'),n('1'))),o('+'),s('C'))},
 {unitId:'jm26-physics-08',title:'Reversible engine efficiency',label:'One minus cold temperature divided by hot temperature',expression:row(s('η'),o('='),n('1'),o('−'),frac(sub(s('T'),s('C')),sub(s('T'),s('H'))))},
 {unitId:'jm26-chemistry-08',title:'First-order half-life',label:'Half life equals natural log of two divided by rate constant',expression:row(sub(s('t'),s('½')),o('='),frac(row(s('ln'),n('2')),s('k')))}
];
export function formulaFor(unitId:string,title:string){return displayFormulas.find(f=>f.unitId===unitId&&f.title===title);}
export function tangentAt(x:number){if(!Number.isFinite(x)||Math.abs(x)>2)throw Error('x outside demonstration domain');return {x,y:x*x,slope:2*x,intercept:-x*x};}
export function waterGaugePressure(depth:number){if(!Number.isFinite(depth)||depth<0||depth>5)throw Error('Depth outside demonstration domain');return 1000*10*depth;}
export const teachingVisuals=[
 {id:'tangent',unitId:'jm26-mathematics-07',lessonId:'lesson-derivative-chain-extrema'},
 {id:'hydrostatic',unitId:'jm26-physics-07',lessonId:'lesson-fluid-pressure-flow'},
 {id:'galvanic',unitId:'jm26-chemistry-07',lessonId:'lesson-electrochemical-cell'}
] as const;
