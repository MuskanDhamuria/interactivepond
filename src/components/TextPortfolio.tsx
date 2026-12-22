import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import cafePhoto from '../../data/images/muskan-cafe-landscape.png';

interface TextPortfolioProps { isNight: boolean; standalone?: boolean; onBack?: () => void }

const gifs = [
  '1b8ef690-efca-480f-8ee9-e957ee765c45','ddfb9ec7-bcd9-4e67-b2a6-d96133675e32','3f1e89dc-a66c-4eb6-a1d6-5038d1a82350','afa48aac-ccf0-48dd-8f26-7a56b26c4d21','89d97acf-a51b-4410-ae45-1bec4ecfc502','9473cb17-0074-4f84-b65c-3e8d04588f64','7d852a75-118b-4abb-acd0-36547b48b98d','63502f6d-f6e7-4223-8990-c30338b84a6f','13299bdf-dcf0-4c24-b804-07e22d112d53','882b7a26-d261-448f-81ec-323e323bd0fd','12ef846b-927b-4abc-86b9-87ad25f3d2ad','e012294b-de34-4222-9ef0-56d42bbf36cf','535c2658-44f0-4dd0-964a-9984d1d79e74','107c1aad-e4bb-4342-bb3e-660fefdf3431','75d3d025-0eec-493a-bd12-c34594d354a8','6aae6196-87e4-4189-85d0-cd495e3f0646','f65f7fc1-2c38-4509-b139-9f4c33d73a1c','dbfa6ae6-88a1-43b2-bddd-eb28bba381fb','179d3b2f-79ad-4b49-9a97-3f7afd313ee4','6394135c-baa5-4a93-9831-0d0ae16bc3c0','e39f85d8-8eaf-42cc-92e4-96a670223fb0',
].map((id) => `https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/${id}.gif`);

const sprite = 'https://images.higgs.ai/?default=1&output=webp&w=1280&q=85&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261202_120350_e698b006-fadf-43a1-8e14-19c4c49727a1.png';
const projectImages = [
  ['hf_20260412_055344_5eff02e0-87a5-41ce-b64f-eb08da8f33db.png','hf_20260412_055431_11d841fd-8b41-46a5-82e4-b04f2407a7d8.png','hf_20260412_055451_e317bf2d-28d4-48cc-86b0-6f72f25b6327.png'],
  ['hf_20260412_055654_911201c5-36d9-4bc6-bac7-331adfce159f.png','hf_20260412_055723_5ceda0b8-d9c2-4665-b2e3-83ba19ba76d1.png','hf_20260412_055753_adc5dcbd-a8e6-49c0-b43a-9b030d835cea.png'],
  ['hf_20260412_055759_963cfb0b-4bd1-4b0f-9d0a-09bd6cf95b2f.png','hf_20260412_060108_438f781a-9846-4dcc-89ab-c4e6cb830f5b.png','hf_20260412_055818_9d062121-ad7e-46b9-999a-1a6a692ef1ee.png'],
].map((set) => set.map((file) => `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(`https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/${file}`)}&w=1280&q=85`));

const services = [
  ['3D Modeling', 'Creation of detailed objects, characters, or environments tailored to specific client needs, ideal for games, products, and visualizations.'],
  ['Rendering', 'High-quality, photorealistic renders that showcase designs with custom lighting, textures, and materials to bring concepts to life.'],
  ['Motion Design', 'Dynamic animations and motion graphics that add energy and storytelling to brands, products, and digital experiences.'],
  ['Branding', 'Crafting cohesive visual identities — from logos to full brand systems — that communicate a clear and memorable presence.'],
  ['Web Design', 'Designing clean, modern, and conversion-focused websites with attention to layout, typography, and user experience.'],
];

function ContactButton() { return <a href="mailto:hello@mira.studio" className="mira-contact">Contact Me</a>; }
function Fade({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return <div className={`mira-fade ${className}`} style={{ '--delay': `${delay}s` } as CSSProperties}>{children}</div>;
}
function Sprite({ className, crop }: { className: string; crop: 'tl'|'tr'|'bl'|'br' }) { return <div className={`mira-sprite ${className}`}><img src={sprite} alt="" className={`mira-sprite-${crop}`} /></div>; }

export function TextPortfolio({ standalone = false, onBack }: TextPortfolioProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const marquee = useRef<HTMLElement>(null);
  const rowA = useRef<HTMLDivElement>(null);
  const rowB = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = scroller.current; const section = marquee.current; if (!root || !section) return;
    const update = () => { const offset = (root.scrollTop - section.offsetTop + root.clientHeight) * .3 - 200; if (rowA.current) rowA.current.style.transform = `translate3d(${offset}px,0,0)`; if (rowB.current) rowB.current.style.transform = `translate3d(${-offset}px,0,0)`; };
    root.addEventListener('scroll', update, { passive: true }); update(); return () => root.removeEventListener('scroll', update);
  }, []);

  return <div ref={scroller} className={`${standalone ? 'fixed inset-3 z-50 sm:inset-5 lg:inset-7' : 'h-full'} mira-page mira-page-framed`}>
    {standalone && <button onClick={onBack} className="mira-back" aria-label="Back to pond"><ArrowLeft /></button>}
    <section className="mira-hero editorial-hero" id="top">
      <div className="editorial-hero-composition">
        <div className="editorial-photo-stack" aria-label="Muskan at a café">
          <img className="editorial-layer-photo editorial-layer-back-a" src={cafePhoto} alt="" />
          <img className="editorial-layer-photo editorial-layer-back-b" src={cafePhoto} alt="" />
          <img className="editorial-layer-photo editorial-layer-main" src={cafePhoto} alt="Muskan at a café" />
        </div>
        <Fade delay={.2} className="editorial-title-wrap"><h1 className="editorial-title"><span>Muskan's</span><span>Portfolio</span></h1></Fade>
      </div>
      <a className="editorial-scroll" href="#selected-work">Scroll to explore ↓</a>
    </section>

    <section ref={marquee} className="mira-marquee" id="selected-work" aria-label="Selected motion work">
      {[gifs.slice(0,11), gifs.slice(11)].map((images, row) => <div key={row} ref={row === 0 ? rowA : rowB} className={`mira-marquee-row ${row ? 'mira-row-two' : ''}`}>{[...images,...images,...images].map((src,i) => <img key={`${src}-${i}`} src={src} alt="3D motion artwork" loading="lazy" />)}</div>)}
    </section>

    <section className="mira-about" id="about">
      <Sprite crop="tl" className="mira-prop mira-prop-tl"/><Sprite crop="tr" className="mira-prop mira-prop-tr"/><Sprite crop="bl" className="mira-prop mira-prop-bl"/><Sprite crop="br" className="mira-prop mira-prop-br"/>
      <Fade className="mira-about-content"><h2 className="mira-gradient mira-section-title">About me</h2><p>With more than five years of experience in design, i focus on branding, web design, and user experience, i truly enjoy working with businesses that aim to stand out and present their best image. Let's build something incredible together!</p><ContactButton /></Fade>
    </section>

    <section className="mira-services" id="services"><h2 className="mira-section-title">Services</h2><div className="mira-service-list">{services.map(([name, description], i) => <Fade key={name} delay={i*.1}><article className="mira-service"><strong>{String(i+1).padStart(2,'0')}</strong><div><h3>{name}</h3><p>{description}</p></div></article></Fade>)}</div></section>

    <section className="mira-projects" id="projects"><h2 className="mira-gradient mira-section-title">Project</h2><div className="mira-project-list">{[
      ['Nextlevel Studio','Client'],['Aura Brand Identity','Personal'],['Solaris Digital','Client']
    ].map(([name, category], i) => <div className="mira-project-slot" key={name}><article className="mira-project-card" style={{ top: `${96+i*28}px`, transform: `scale(${1-(2-i)*.03})` }}><header><strong>{String(i+1).padStart(2,'0')}</strong><div><span>{category}</span><h3>{name}</h3></div><a href="#contact">Live Project <ArrowUpRight /></a></header><div className="mira-project-grid"><div><img src={projectImages[i][0]} alt=""/><img src={projectImages[i][1]} alt=""/></div><img src={projectImages[i][2]} alt={`${name} project`} /></div></article></div>)}</div></section>

    <footer className="mira-footer" id="contact"><p>Have a sweet idea?</p><h2 className="mira-gradient">Let's create.</h2><ContactButton /><a href="#top">Back to top ↑</a></footer>
  </div>;
}
