/// <reference types="vite/client" />
import {useEffect,useState} from 'react';
import type {ReviewView} from '../../../packages/academy/site/review-routes';
import {SiteLink} from './PublicLinks';
import {InteractiveLab} from './InteractiveLab';
import {AdvancedLabPreview} from './AdvancedLabPreview';
import {AdvancedAssessmentPreview} from './AdvancedAssessmentPreview';
import {counts} from './public-catalogue';
import {InstitutionalAchievementsLink} from './InstitutionalAchievementsLink';
type Go=(id:ReviewView)=>void;
const subjects=[{id:'subject-mathematics',number:'01',name:'Mathematics',description:'Patterns, functions, calculus and mathematical reasoning.',symbol:'∫',theme:'math'},{id:'subject-physics',number:'02',name:'Physics',description:'Motion, energy, fields and the laws behind them.',symbol:'ψ',theme:'physics'},{id:'subject-chemistry',number:'03',name:'Chemistry',description:'Structure, reactions, equilibrium and molecular reasoning.',symbol:'σ',theme:'chemistry'}] as const;
export function StemPreview(){
 const [amplitude,setAmplitude]=useState(1),[ready,setReady]=useState(false);
 useEffect(()=>{setReady(true);},[]);
 const wave=Array.from({length:129},(_,i)=>{const x=i/128*4*Math.PI;return (i?'L':'M')+(18+i/128*284).toFixed(2)+' '+(80-28*amplitude*Math.sin(x)).toFixed(2);}).join(' ');
 return <div className="stem-preview"><div className="stem-preview-top"><span className="stem-status"><span aria-hidden="true"/>Interactive model</span><span>01 / WAVEFORM</span></div><h2>Explore a sine wave</h2><p>Change amplitude. Watch the vertical scale respond.</p><svg className="stem-wave" viewBox="0 0 320 160" role="img" aria-label={'Sine wave with amplitude '+amplitude}>
 <g stroke="#344a69" strokeWidth="1" fill="none">{[24,52,80,108,136].map(y=><path key={y} d={'M18 '+y+'H302'}/>)}{[18,89,160,231,302].map(x=><path key={x} d={'M'+x+' 16V144'}/>)}</g><path d="M18 80H302" stroke="#9fb5cf" strokeDasharray="4 4"/><path d={wave} fill="none" stroke="#54e6f6" strokeWidth="3" strokeLinecap="round"/><circle cx="89" cy={80-28*amplitude*Math.sin(Math.PI)} r="4" fill="#fff"/>
 <g fontSize="10" fill="#d4e3f4" fontFamily="system-ui"><text x="18" y="155">0</text><text x="152" y="155">2π</text><text x="284" y="155">4π</text></g></svg>
 <label className="stem-range">Amplitude <output>{amplitude.toFixed(1)}</output><input aria-label="Amplitude" disabled={!ready} type="range" min="0.5" max="2" step="0.5" value={amplitude} onChange={e=>setAmplitude(Number(e.target.value))}/></label><div className="stem-equation"><span>y = A sin(x)</span><span>Peak |y| = {amplitude.toFixed(1)}</span></div></div>;
}
export function SubjectDeck({go}:{go:Go}){
 return <div className="subject-deck">{subjects.map(s=><article key={s.id} className={'subject-tile subject-'+s.theme}><div className="subject-tile-top"><span className="subject-symbol" aria-hidden="true">{s.symbol}</span><span className="subject-index">FIELD / {s.number}</span></div><h3><SiteLink to={s.id} go={go}>{s.name}</SiteLink></h3><p>{s.description}</p><SiteLink to={s.id} go={go} className="subject-action">Explore {s.name} <span aria-hidden="true">↗</span></SiteLink></article>)}</div>;
}
export function AcademyHome({go}:{go:Go}){
 return <section className="inst-page academy-public-home"><div className="premium-hero"><div className="premium-hero-copy"><p className="eyebrow">TINY STEPS ACADEMY <span aria-hidden="true">/</span> JEE MAIN</p><h1>Build understanding.<br/>Practise with purpose.</h1><p className="premium-lead">Explore Mathematics, Physics and Chemistry with original lessons, interactive science, worked problems and configurable practice tests.</p><div className="premium-actions"><SiteLink to="resources" go={go} className="inst-primary">Start learning <span aria-hidden="true">↗</span></SiteLink><SiteLink to="question-bank" go={go} className="hero-secondary">Explore the question bank</SiteLink></div><p className="premium-disclosure">Self-study resources · No login required · Historical 2026 Paper 1 reference</p></div><StemPreview/></div>
 <div className="inst-metrics premium-metrics"><div><span className="metric-index">01 / LEARN</span><strong>{counts.lessons}</strong><span>Original lessons</span></div><div><span className="metric-index">02 / APPLY</span><strong>{counts.questions}</strong><span>Practice questions</span></div><div><span className="metric-index">03 / EXPLORE</span><strong>{counts.units}</strong><span>Historical syllabus units</span></div></div>
 <section className="inst-section premium-section"><div className="premium-section-heading"><p className="eyebrow">01 / EXPLORE THE DISCIPLINES</p><h2>Three subjects. Connected thinking.</h2><p>Choose the subject or chapter you are working on.</p></div><SubjectDeck go={go}/></section>
 <InteractiveLab go={go}/>
 {import.meta.env.DEV&&<p className="inst-note"><a href="/jee-advanced/">Open JEE Advanced programme development preview</a></p>}{import.meta.env.DEV&&<><AdvancedLabPreview/><AdvancedAssessmentPreview/></>}
 <section className="inst-section premium-section"><div className="premium-section-heading"><p className="eyebrow">02 / YOUR STUDY WORKSPACE</p><h2>Learn, apply and revise</h2><p>Make every study session intentional.</p></div><div className="premium-tool-grid">{[{id:'learn',n:'01',title:'Concept learning',text:'Study explanations and worked examples.',symbol:'∑'},{id:'practice',n:'02',title:'Practice and feedback',text:'Attempt problems and inspect explained solutions.',symbol:'✓'},{id:'test-centre',n:'03',title:'Timed assessments',text:'Build chapter or part-syllabus practice tests.',symbol:'◷'},{id:'revision',n:'04',title:'Formula revision',text:'Search and print revision aids.',symbol:'ƒ'}].map(x=><article key={x.id}><span className="tool-symbol" aria-hidden="true">{x.symbol}</span><span className="tool-number">{x.n}</span><h3><SiteLink to={x.id as ReviewView} go={go}>{x.title}</SiteLink></h3><p>{x.text}</p></article>)}</div><div className="premium-study-strip"><div><h3>Build a preparation routine</h3><p>Learn, practise, review mistakes and revisit concepts.</p></div><SiteLink to="jee" go={go} className="inst-primary">Explore the JEE pathway</SiteLink></div></section>
 <InstitutionalAchievementsLink/>
 <p className="inst-note premium-scope">Original study materials based on the historical 2026 JEE Main Paper 1 reference. Current examination requirements: <SiteLink to="exam-guide" go={go}>official sources</SiteLink>.</p></section>;
}
