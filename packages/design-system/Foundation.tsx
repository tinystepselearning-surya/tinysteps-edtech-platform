import type { ReactNode } from 'react';
import './foundation.css';

export function Foundation({division, eyebrow, headline, description, children}: {
  division: string; eyebrow: string; headline: string; description: string; children: ReactNode;
}) {
  return <main className="shell">
    <header className="masthead"><span className="brand">Tiny Steps <strong>{division}</strong></span><span className="status">Development preview</span></header>
    <section className="hero" aria-labelledby="headline"><p className="eyebrow">{eyebrow}</p><h1 id="headline">{headline}</h1><p className="intro">{description}</p></section>
    <section className="features" aria-label="Planned capabilities">{children}</section>
    <footer>Development foundation only. No admissions, enrolments, payments or data collection are enabled.</footer>
  </main>;
}
export function Capability({title, children}: {title: string; children: ReactNode}) {
  return <article className="feature"><h2>{title}</h2><p>{children}</p></article>;
}
