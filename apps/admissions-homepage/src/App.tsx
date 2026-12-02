import { useState, useRef, type PointerEvent } from 'react';
import './homepage.css';

const paths = [
  { id: 'english', name: 'English Learning', icon: 'Aa', description: 'Build strong foundations in reading, language and confident communication.', topics: ['Phonics & reading','Grammar','Public speaking'], href: 'https://tinystepslearning.com/', alt: 'Illustrative English learning experience', action: 'Explore English Learning' },
  { id: 'academy', name: 'Academy', icon: '∑', description: 'Explore concepts, develop problem-solving skills and prepare for future academic goals.', topics: ['School STEM · Classes 6–7 available','JEE & NEET','Entrance preparation'], href: 'https://academy.tinystepslearning.com/', alt: 'Illustrative STEM learning experience', action: 'Explore Academy' },
  { id: 'admissions', name: 'Admissions', icon: '↗', description: 'Discover institutions, academic pathways and campus options for your next step.', topics: ['Intermediate pathways','Campus discovery','Admission guidance'], href: '#partners', alt: 'Illustrative educational campus', action: 'Discover partnerships' },
] as const;
// Direct shortcuts to existing published programme entry points.
const heroProgrammes = [["IIT-JEE Advanced","https://academy.tinystepslearning.com/jee-advanced/"],["JEE Main","https://academy.tinystepslearning.com/jee/"],["NEET","https://academy.tinystepslearning.com/neet/"],["TG EAPCET","https://academy.tinystepslearning.com/tg-eapcet/"],["AP EAPCET","https://academy.tinystepslearning.com/ap-eapcet/"],["STEM","https://academy.tinystepslearning.com/classes-6-10/"],["English Communication","https://tinystepslearning.com/speaking"]] as const;
const imageRoot = '/images/homepage/';
const partnerUrl = '/sri-rama/';
const faqs = [
  { q: 'What is Tiny Steps Learning?', a: 'Tiny Steps Learning is an education platform bringing together English learning, academic foundations and institutional partnerships. Its English programmes focus on reading, language and communication.' },
  { q: 'How are English Learning and Academy different?', a: 'English Learning focuses on phonics, reading, grammar, communication and public speaking. Academy focuses on STEM foundations, concept learning and competitive examination preparation.' },
  { q: 'How can I explore Sri Raama admissions?', a: 'Visit the academic partnerships section and follow the Sri Raama link to explore the institutional experience. Confirm current eligibility, programmes, fees and campus availability with the institution.' },
  { q: 'Is Sri Raama the same institution as Tiny Steps?', a: 'No. Tiny Steps Learning and Sri Raama Educational Institutions are distinct organisations working together through an academic and institutional partnership.' },
] as const;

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
  const [paused, setPaused] = useState(false);
  const [direction, setDirection] = useState('center');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  function move(event: PointerEvent<HTMLElement>) {
    if (paused || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    setDirection(x < .35 ? 'left' : x > .65 ? 'right' : 'center');
  }
  return <main className={paused?"ts-home ts-paused":"ts-home"} id="main">
    <a className="ts-skip" href="#pathways" onClick={()=>setMenuOpen(false)}>Skip to learning pathways</a>
    <header className="ts-header" onKeyDown={event=>{if(event.key==='Escape'&&menuOpen){event.preventDefault();setMenuOpen(false);menuButton.current?.focus();}}}>
      <a className="ts-brand" href="/" aria-label="Tiny Steps Learning — Admissions home"><span aria-hidden="true" className="ts-mark"><span className="ts-mark-core">◈</span><span className="ts-mark-orbit"><svg className="ts-mark-sparkle" viewBox="0 0 12 12" focusable="false"><path d="M6 0 7.2 4.8 12 6 7.2 7.2 6 12 4.8 7.2 0 6 4.8 4.8Z" fill="currentColor"/></svg></span></span><span>Tiny Steps <strong>Learning</strong></span></a>
      <button ref={menuButton} className="ts-menu" type="button" aria-controls="ts-nav" aria-expanded={menuOpen} onClick={() => setMenuOpen(v=>!v)}>{menuOpen?'Close':'Menu'}</button>
      <nav id="ts-nav" className={menuOpen?'ts-nav ts-open':'ts-nav'} aria-label="Main navigation"><a href="/">Home</a><a href={paths[0].href}>English Learning</a><a href={paths[1].href}>Academy</a><a href="#partners" onClick={()=>setMenuOpen(false)}>Admissions</a><a href="#about" onClick={()=>setMenuOpen(false)}>About</a><a href="#faq" onClick={()=>setMenuOpen(false)}>FAQs</a></nav>
    </header>
    <section className={'ts-hero ts-'+direction} aria-labelledby="ts-headline" onPointerMove={move} onPointerLeave={()=>setDirection('center')}>
      <div className="ts-scene" aria-hidden="true"><picture><source media="(max-width: 700px)" srcSet={imageRoot+'hero-mobile.webp'}/><img src={imageRoot+'hero-master.webp'} alt="" fetchPriority="high" width="1648" height="928"/></picture><div className="ts-shade"/><div className="ts-hologram"><Globe/></div><div className="ts-light"/><div className="ts-sparks"><i/><i/><i/><i/><i/></div></div>
      <div className="ts-hero-inner"><div className="ts-copy"><p className="ts-kicker">THE NEXT GENERATION OF LEARNING</p><h1 id="ts-headline">Big ambitions. <em>Limitless learning.</em></h1><p className="ts-lead">From strong English foundations to advanced academic pathways, discover learning experiences designed for every stage.</p><div className="ts-actions"><a className="ts-btn ts-primary" href="#pathways">Explore our programmes</a><a className="ts-btn ts-secondary" href="#partners">Discover partnerships</a></div>
        <nav className="ts-hero-programmes" aria-label="Explore programmes directly">{heroProgrammes.map(([label,href])=><a key={href} href={href}>{label}</a>)}</nav>
      </div>
      </div>
    </section>
    <section className="ts-wrap ts-ecosystem" id="pathways" tabIndex={-1} aria-labelledby="ts-eco-heading"><p className="ts-section-kicker">EXPLORE TINY STEPS</p><h2 id="ts-eco-heading">One ecosystem. <span>Multiple possibilities.</span></h2><p className="ts-intro">Three learning pathways. One shared commitment to curiosity, confidence and progress.</p><div className="ts-grid">{paths.map(p=><article className="ts-card" key={p.id}><a href={p.href}><div className="ts-card-img"><img src={imageRoot+p.id+'.webp'} alt={p.alt} loading="lazy" width="480" height="270"/></div><div className="ts-card-copy"><span className="ts-card-icon" aria-hidden="true">{p.icon}</span><h3>{p.name}</h3><p>{p.description}</p><ul className="ts-topics" aria-label={p.name+" topics"}>{p.topics.map(topic=><li key={topic}>{topic}</li>)}</ul><span className="ts-card-action">{p.action} →</span></div></a></article>)}</div></section>
    <section className="ts-wrap ts-partners" id="partners" aria-labelledby="ts-partner-heading"><p className="ts-section-kicker">ACADEMIC PARTNERSHIPS</p><div className="ts-partner"><div className="ts-partner-graphic"><img src="/assets/sri-raama-logo.jpg" alt="Sri Raama Educational Institutions logo" width="180" height="85"/><span>6 CAMPUS PROFILES</span></div><div><h2 id="ts-partner-heading">Sri Raama Educational Institutions</h2><p>Explore Sri Raama’s intermediate education, integrated entrance preparation and six Hyderabad campus profiles, supported by our digital education and admissions technology partnership.</p><a className="ts-btn ts-primary" href={partnerUrl}>Explore Sri Raama →</a><small>Explore the institution’s programmes and campuses, then discover complementary digital learning through Tiny Steps Academy.</small><div className="ts-partner-links"><a href="/sri-rama/campuses/">Campus directory</a><a href="/sri-rama/programmes/">Academic programmes</a><a href="/sri-rama/apply/">Enquire about admissions</a><a href="/sri-rama/fees/">Fees &amp; admission guidance</a><a href="/sri-rama/digital-learning/">Digital learning partnership</a></div></div></div></section>
    <section id="about" className="ts-wrap ts-about" aria-labelledby="ts-about-heading"><p className="ts-section-kicker">OUR APPROACH</p><h2 id="ts-about-heading">Learning for every next step.</h2><p>Tiny Steps brings together English learning, academic exploration and institutional partnerships. Our focus is meaningful learning, curiosity and independent thinking.</p><div className="ts-principles"><article><span aria-hidden="true">01</span><h3>Understand before memorising.</h3><p>Build conceptual foundations through clear explanations and purposeful practice.</p></article><article><span aria-hidden="true">02</span><h3>Explore with curiosity.</h3><p>Develop confidence by asking questions, making connections and applying ideas.</p></article><article><span aria-hidden="true">03</span><h3>Take the next step.</h3><p>Discover pathways that match a learner’s interests, stage and academic goals.</p></article></div></section>
    <section id="faq" className="ts-wrap ts-faq" aria-labelledby="ts-faq-heading"><p className="ts-section-kicker">COMMON QUESTIONS</p><h2 id="ts-faq-heading">Get to know Tiny Steps.</h2><div className="ts-faq-list">{faqs.map(f=><details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div></section>
    <footer className="ts-footer"><strong>Tiny Steps Learning</strong><p><a href={paths[0].href}>English Learning</a> · <a href={paths[1].href}>Academy</a> · <a href="#partners">Partnerships</a></p><div className="ts-footer-bottom"><small>Explore programmes and admissions guidance. Contact the institution for current admission arrangements; online applications and payments are not available here.</small><button className="ts-motion-setting" type="button" aria-pressed={paused} onClick={()=>{setPaused(v=>!v);setDirection('center')}}>Reduce motion <span aria-hidden="true">{paused?'On':'Off'}</span></button></div></footer>
  </main>;
}
