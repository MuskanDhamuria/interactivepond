import { ArrowLeft, ArrowUpRight, Download } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import aboutFlower from '../../data/images/about-flower-background-v2.png';
import cafePhoto from '../../data/images/muskan-cafe-landscape.png';
import { portfolioData, resolveDataAsset, resumeUrl } from '../config/portfolioData';

interface Props { isNight: boolean; standalone?: boolean; onBack?: () => void }
type Details = { tech?: string[]; duration?: string; role?: string; highlights: string[] };
type Project = { id: string; title: string; description: string; thumbnail?: string; trailerUrl?: string; cardVideoUrl?: string; details?: Details; liveUrl?: string; githubUrl?: string };

function Fade({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return <div className={`mira-fade ${className}`} style={{ '--delay': `${delay}s` } as CSSProperties}>{children}</div>;
}

function Media({ path, alt, className = '', autoplay = false }: { path?: string; alt: string; className?: string; autoplay?: boolean }) {
  const src = resolveDataAsset(path);
  if (!src) return null;
  return /\.(mp4|mov)$/i.test(path ?? '')
    ? <video className={className} src={src} autoPlay={autoplay} muted playsInline loop={autoplay} controls={!autoplay} preload="metadata" />
    : <img className={className} src={src} alt={alt} loading="lazy" />;
}

function ExternalLink({ href, children }: { href?: string; children: ReactNode }) {
  if (!href) return null;
  return <a href={resolveDataAsset(href) ?? href} target="_blank" rel="noreferrer">{children}<ArrowUpRight /></a>;
}

function ProjectShelf({ projects }: { projects: Project[] }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const project = projects[active];
  const move = (step: number) => setActive((current) => (current + step + projects.length) % projects.length);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (open && event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!project) return null;
  return <section className="project-bookshelf" id="projects" aria-label="Project bookshelf" tabIndex={0} onKeyDown={(event) => { if (event.key === 'ArrowLeft') move(-1); if (event.key === 'ArrowRight') move(1); if (event.key === 'Enter') setOpen(true); }}>
    <header className="project-shelf-header"><p>Selected work · Digital archive</p><h2>Projects</h2><span>{String(active + 1).padStart(2,'0')} / {String(projects.length).padStart(2,'0')}</span></header>
    <div className="project-shelf-stage" aria-live="polite">
      {projects.map((item, index) => {
        const raw = index - active;
        const offset = Math.abs(raw) > projects.length / 2 ? raw - Math.sign(raw) * projects.length : raw;
        const isActive = index === active;
        return <button key={item.id} className={`project-book ${isActive ? 'is-active' : ''}`} style={{ '--book-offset': offset, '--book-x': `${offset * 68 + (offset ? Math.sign(offset) * 116 : 0)}px` } as CSSProperties} onClick={() => isActive ? setOpen(true) : setActive(index)} aria-label={`${isActive ? 'Open' : 'Select'} ${item.title}`}>
          <span className="project-book-spine"><b>{item.title}</b><small>{String(index + 1).padStart(2,'0')}</small></span>
          <span className="project-book-cover"><Media path={item.thumbnail ?? item.cardVideoUrl ?? item.trailerUrl} alt=""/><i>A Muskan project</i><b>{item.title}</b><small>{item.details?.role ?? 'Selected work'}</small></span>
        </button>;
      })}
    </div>
    <button className="project-shelf-arrow project-shelf-prev" onClick={() => move(-1)} aria-label="Previous project">←</button>
    <button className="project-shelf-arrow project-shelf-next" onClick={() => move(1)} aria-label="Next project">→</button>
    <button className="project-shelf-open" onClick={() => setOpen(true)} aria-label={`Open ${project.title}`}>Open ↗</button>
    <div className="project-shelf-caption"><p>{project.details?.role ?? 'Featured project'}</p><h3>{project.title}</h3><span>{project.details?.duration ?? 'Selected project'}</span></div>
    {open && <div className="project-detail-sheet" role="dialog" aria-modal="true" aria-label={`${project.title} project details`}>
      <button className="project-detail-close" onClick={() => setOpen(false)}>Close ×</button>
      <div className="project-detail-copy"><p>{project.details?.role ?? 'Featured project'}</p><h3>{project.title}</h3><span>{project.details?.duration}</span><div className="data-description">{project.description}</div>{project.details?.tech && <div className="project-detail-tech">{project.details.tech.join(' · ')}</div>}<div className="data-links"><ExternalLink href={project.liveUrl}>Live project</ExternalLink><ExternalLink href={project.githubUrl}>Source code</ExternalLink></div></div>
      <div className="project-detail-art"><Media path={project.thumbnail ?? project.cardVideoUrl ?? project.trailerUrl} alt={project.title}/></div>
    </div>}
  </section>;
}

export function TextPortfolio({ standalone = false, onBack }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const projects = portfolioData.featuredProjects as Project[];
  const email = portfolioData.connect.find((item) => item.url.startsWith('mailto:'))?.url ?? '#contact';

  const contactButton = <a href={email} className="mira-contact">Contact Me</a>;

  return <div ref={scroller} className={`${standalone ? 'fixed inset-3 z-50 sm:inset-5 lg:inset-7' : 'h-full'} mira-page mira-page-framed`}>
    {standalone && <button onClick={onBack} className="mira-back" aria-label="Back to pond"><ArrowLeft /></button>}

    <section className="mira-hero editorial-hero" id="top">
      <div className="editorial-hero-composition">
        <div className="editorial-photo-stack" aria-label="Muskan at a café"><img className="editorial-layer-photo editorial-layer-back-a" src={cafePhoto} alt=""/><img className="editorial-layer-photo editorial-layer-back-b" src={cafePhoto} alt=""/><img className="editorial-layer-photo editorial-layer-main" src={cafePhoto} alt="Muskan at a café"/></div>
        <Fade delay={.2} className="editorial-title-wrap"><h1 className="editorial-title"><span>Muskan's</span><span>Portfolio</span></h1></Fade>
      </div>
    </section>

    <section className="editorial-about" id="about">
      <img className="editorial-about-backdrop" src={aboutFlower} alt="" aria-hidden="true" />
      <Fade className="editorial-about-panel">
        <p className="editorial-about-label">About me</p>
        <div className="editorial-about-story">
          <Media path="images/about-muskan-portrait-v4.png" alt={portfolioData.hero.name} className="editorial-about-video" />
          <div className="editorial-about-copy">
            <p>I'm an Information Systems undergraduate at Singapore Management University, double majoring in Product Development and Cybersecurity, with a passion for building intelligent, secure and user-centric systems.</p>
            <p>I'm fascinated by the intersection of artificial intelligence, software engineering and cybersecurity, and how these disciplines can come together to create innovative, resilient and meaningful solutions that address real-world user needs.</p>
            <p>Driven by curiosity and a love for problem-solving, I strive to bridge technical innovation with human-centred design, creating technology that is not only powerful and secure, but also intuitive, purposeful and impactful.</p>
            <div className="data-actions">{contactButton}{resumeUrl && <a className="data-resume" href={resumeUrl} download><Download/>Download resume</a>}</div>
          </div>
        </div>
      </Fade>
    </section>

    <section className="mira-services" id="skills"><h2 className="mira-section-title">Skills</h2><p className="mira-skills-hint">Technical notebook · Vol. 01</p><div className="mira-service-list">{portfolioData.skills.categories.map((category, i) => <Fade key={category.id} delay={i*.06}><article className="mira-service"><strong>{String(i+1).padStart(2,'0')}</strong><div><h3>{category.title}</h3><div className="data-chips">{category.skills.map((skill) => <span key={skill}>{skill}</span>)}</div></div></article></Fade>)}</div></section>

    <ProjectShelf projects={projects}/>

    <section className="data-light-section" id="experience"><h2 className="mira-section-title">Experience</h2><div className="data-timeline">{portfolioData.workExperience.map((item, i) => <article key={`${item.id}-${item.company}`}><span>{String(i+1).padStart(2,'0')}</span><Media path={item.thumbnail} alt={item.company}/><div><p>{item.details.duration}</p><h3>{item.title}</h3><h4>{item.company}</h4><div className="data-description">{item.description}</div>{item.details.highlights.length > 0 && <ul>{item.details.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>}<ExternalLink href={'recommendationletter' in item ? item.recommendationletter : undefined}>Recommendation</ExternalLink></div></article>)}</div></section>

    <section className="data-dark-section" id="education"><h2 className="mira-gradient mira-section-title">Education</h2><div className="data-education-grid">{[...portfolioData.education.university,...portfolioData.education.jc].map((item) => <article key={item.id}><Media path={item.thumbnail} alt={item.institution}/><p>{item.period}</p><h3>{item.institution}</h3><h4>{item.degree}</h4><ul>{item.details.achievements.map((achievement) => <li key={achievement}>{achievement}</li>)}</ul><div className="data-chips data-chips-dark">{item.details.courses.map((course) => <span key={course}>{course}</span>)}</div><ExternalLink href={item.details.graduationCertificate.url}>{item.details.graduationCertificate.label}</ExternalLink></article>)}</div></section>

    <section className="data-light-section" id="awards"><h2 className="mira-section-title">Awards</h2><div className="data-award-grid">{portfolioData.awards.map((award) => <article key={`${award.id}-${award.title}`}><Media path={award.thumbnail} alt={award.title}/><div><p>{award.date}</p><h3>{award.title}</h3><div className="data-description">{award.description}</div><ExternalLink href={award.githubUrl}>View work</ExternalLink></div></article>)}</div></section>

    <section className="data-dark-section" id="certificates"><h2 className="mira-gradient mira-section-title">Certificates</h2><div className="data-certificate-grid">{portfolioData.certificates.map((certificate) => <article key={certificate.id}><Media path={certificate.thumbnail} alt={certificate.title}/><p>{certificate.organization} · {certificate.date}</p><h3>{certificate.title}</h3><div className="data-description">{certificate.details.description || certificate.description}</div><div className="data-chips data-chips-dark">{certificate.details.skills.map((skill) => <span key={skill}>{skill}</span>)}</div><ExternalLink href={certificate.url}>View credential</ExternalLink></article>)}</div></section>

    <footer className="mira-footer" id="contact"><p>Let's connect</p><h2 className="mira-gradient">Say hello.</h2><div className="data-socials">{portfolioData.connect.map((item) => <a key={item.id} href={item.url} target={item.url.startsWith('mailto:') ? undefined : '_blank'} rel="noreferrer"><strong>{item.title}</strong><span>{item.description}</span><ArrowUpRight/></a>)}</div>{contactButton}<a href="#top">Back to top ↑</a></footer>
  </div>;
}
