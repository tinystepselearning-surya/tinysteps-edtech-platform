import { useState, type PointerEvent } from 'react';
import './homepage.css';

const paths = [
  { id: 'english', name: 'English Learning', icon: 'Aa', title: 'Find your confident voice.', description: 'Phonics, reading, grammar, communication and public speaking.', href: 'https://tinystepslearning.com/', alt: 'Illustrative English learning experience', action: 'Explore English Learning' },
  { id: 'academy', name: 'Academy', icon: '∑', title: 'Turn curiosity into mastery.', description: 'STEM foundations, concept learning and competitive exam preparation.', href: 'https://academy.tinystepslearning.com/', alt: 'Illustrative STEM learning experience', action: 'Explore Academy' },
  { id: 'admissions', name: 'Admissions', icon: '↗', title: 'Discover your next academic pathway.', description: 'Institutional partnerships, campus discovery and admission guidance.', href: '#partners', alt: 'Illustrative educational campus', action: 'Discover partnerships' },
] as const;
const imageRoot = '/images/homepage/';
const partnerUrl = 'https://admissions.tinystepslearning.com/sri-rama/';

function Globe() {
  return <svg className="ts-globe" viewBox="0 0 240 240" aria-hidden="true" focusable="false">
    <defs><radialGradient id="ts-glow"><stop offset="0" stopColor="#55cfff" stopOpacity=".22"/><stop offset=".74" stopColor="#168bdc" stopOpacity=".12"/><stop offset="1" stopColor="#b6edff" stopOpacity=".4"/></radialGradient></defs>
    <g className="ts-pulse" fill="none" stroke="#5de2ff"><circle cx="120" cy="120" r="90" opacity=".26" strokeDasharray="4 9"/><circle cx="120" cy="120" r="104" opacity=".16"/></g>
    <circle cx="120" cy="120" r="70" fill="url(#ts-glow)" stroke="#a2efff" strokeWidth="1.7"/>
    <g className="ts-meridians" fill="none" stroke="#77ddff" opacity=".85"><ellipse cx="120" cy="120" rx="24" ry="70"/><ellipse cx="120" cy="120" rx="50" ry="70"/><path d="M120 50V190"/></g>
    <g fill="none" stroke="#77ddff" opacity=".8"><path d="M50 120H190M59 85Q120 112 181 85M59 155Q120 128 181 155"/><ellipse cx="120" cy="120" rx="112" ry="29" transform="rotate(-26 120 120)" strokeDasharray="55 8 12 7"/><ellipse cx="120" cy="120" rx="100" ry="22" transform="rotate(33 120 120)" opacity=".35"/></g>
    <g className="ts-orbit" fill="#d2faff"><circle cx="120" cy="18" r="4"/><circle cx="120" cy="222" r="2.6"/></g>
    <circle cx="87" cy="95" r="3" fill="#fff"/><circle cx="145" cy="137" r="3" fill="#fff"/>
  </svg>;
}
export function App() {
  const [selected, setSelected] = useState<number>(1);
  const [paused, setPaused] = useState(false);
  const [direction, setDirection] = useState('center');
  const [menuOpen, setMenuOpen] = useState(false);
  const active = paths[selected];
  function move(event: PointerEvent<HTMLElement>) {
    if (paused || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    setDirection(x < .35 ? 'left' : x > .65 ? 'right' : 'center');
  }
  return <main className="ts-home" id="main">
    <a className="ts-skip" href="#pathways">Skip to learning pathways</a>
    <header className="ts-header">
      <a className="ts-brand" href="/" aria-label="Tiny Steps Admissions home"><span aria-hidden="true" className="ts-mark">◈</span><span>Tiny Steps <strong>Learning</strong></span></a>
      <button className="ts-menu" type="button" aria-controls="ts-nav" aria-expanded={menuOpen} onClick={() => setMenuOpen(v=>!v)}>{menuOpen?'Close':'Menu'}</button>
      <nav id="ts-nav" className={menuOpen?'ts-nav ts-open':'ts-nav'} aria-label="Main navigation"><a href="/">Home</a><a href={paths[0].href}>English Learning</a><a href={paths[1].href}>Academy</a><a href="#partners" onClick={()=>setMenuOpen(false)}>Partnerships</a><a href="#about" onClick={()=>setMenuOpen(false)}>About</a></nav>
    </header>
    <section className={'ts-hero ts-'+direction+(paused?' ts-paused':'')} aria-labelledby="ts-headline" onPointerMove={move} onPointerLeave={()=>setDirection('center')}>
      <div className="ts-scene" aria-hidden="true"><picture><source media="(max-width: 700px)" srcSet={imageRoot+'hero-mobile.webp'}/><img src={imageRoot+'hero-master.webp'} alt="" fetchPriority="high" width="1648" height="928"/></picture><div className="ts-shade"/><div className="ts-hologram"><Globe/></div><div className="ts-light"/><div className="ts-sparks"><i/><i/><i/><i/><i/></div></div>
      <div className="ts-hero-inner"><div className="ts-copy"><p className="ts-kicker">THE NEXT GENERATION OF LEARNING</p><h1 id="ts-headline">Big ambitions. <em>Limitless learning.</em></h1><p className="ts-lead">From strong English foundations to advanced academic pathways, discover learning experiences designed for every stage.</p><div className="ts-actions"><a className="ts-btn ts-primary" href="#pathways">Explore our programmes</a><a className="ts-btn ts-secondary" href="#partners">Discover partnerships</a></div>
      <div className="ts-console"><p className="ts-console-label">CHOOSE YOUR PATHWAY</p><div className="ts-options" role="group" aria-label="Learning pathway">{paths.map((p,i)=><button type="button" key={p.id} aria-pressed={selected===i} onClick={()=>setSelected(i)}><span aria-hidden="true">{p.icon}</span>{p.name}</button>)}</div><div className="ts-detail" aria-live="polite"><h2>{active.title}</h2><p>{active.description}</p><a href={active.href}>{active.action} <span aria-hidden="true">→</span></a></div></div></div>
      </div><button className="ts-motion" type="button" aria-pressed={paused} onClick={()=>{setPaused(v=>!v);setDirection('center')}}>{paused?'Resume motion':'Pause motion'}</button>
    </section>
    <section className="ts-wrap ts-ecosystem" id="pathways" aria-labelledby="ts-eco-heading"><p className="ts-section-kicker">EXPLORE TINY STEPS</p><h2 id="ts-eco-heading">One ecosystem. <span>Multiple possibilities.</span></h2><p className="ts-intro">Three learning pathways. One shared commitment to curiosity, confidence and progress.</p><div className="ts-grid">{paths.map(p=><article className="ts-card" key={p.id}><a href={p.href}><div className="ts-card-img"><img src={imageRoot+p.id+'.webp'} alt={p.alt} loading="lazy" width="480" height="270"/></div><div className="ts-card-copy"><span className="ts-card-icon" aria-hidden="true">{p.icon}</span><h3>{p.name}</h3><p>{p.description}</p><span className="ts-card-action">{p.action} →</span></div></a></article>)}</div></section>
    <section className="ts-wrap ts-partners" id="partners" aria-labelledby="ts-partner-heading"><p className="ts-section-kicker">ACADEMIC PARTNERSHIPS</p><div className="ts-partner"><div className="ts-partner-graphic" aria-hidden="true"><strong>09</strong><span>CAMPUS OPTIONS</span></div><div><h2 id="ts-partner-heading">Sri Raama Educational Institutions</h2><p>Explore intermediate education, integrated examination preparation and institutional campus options through our academic partnership.</p><a className="ts-btn ts-primary" href={partnerUrl}>Explore Sri Raama →</a><small>Partner site opens on the admissions website. Programme and campus details require confirmation.</small></div></div></section>
    <section id="about" className="ts-wrap ts-about"><p className="ts-section-kicker">OUR APPROACH</p><h2>Learning for every next step.</h2><p>Tiny Steps brings together English learning, academic exploration and institutional partnerships. Our focus is meaningful learning, curiosity and independent thinking.</p></section>
    <footer className="ts-footer"><strong>Tiny Steps Learning</strong><p><a href={paths[0].href}>English Learning</a> · <a href={paths[1].href}>Academy</a> · <a href="#partners">Partnerships</a></p><small>Development preview. No applications, payments or personal data collection are enabled.</small></footer>
  </main>;
}
