export interface PortfolioProject {
  title: string;
  year: string;
  category: string;
  description: string;
  tags: string[];
  link?: string;
  repo?: string;
}

export interface PortfolioExperience {
  role: string;
  organization: string;
  period: string;
  summary: string;
}

export interface PortfolioSocial {
  label: string;
  href: string;
}

export interface PortfolioConfig {
  /** Small cursive greeting above your name */
  greeting: string;
  /** Large centerpiece display name */
  name: string;
  /** One-line subtitle below your name */
  tagline: string;
  /** Handle or short domain shown beneath the tagline */
  handle: string;
  /** Browser tab title */
  pageTitle: string;
  /** About section paragraphs displayed in Text mode */
  about: {
    headline: string;
    paragraphs: string[];
    interests: string[];
  };
  /** Featured projects displayed in Text mode */
  projects: PortfolioProject[];
  /** Experience / timeline entries displayed in Text mode */
  experience: PortfolioExperience[];
  /** Contact email and social links */
  contact: {
    email: string;
    note: string;
    socials: PortfolioSocial[];
  };
}

/**
 * Edit this single file to personalize your Interactive Pond portfolio.
 */
export const portfolioConfig: PortfolioConfig = {
  greeting: "hello, it's",
  name: 'Your Name',
  tagline: 'exploring creative technology, hardware & building on the internet',
  handle: '@yourhandle',
  pageTitle: 'Your Name — Interactive Pond Portfolio',

  about: {
    headline: 'A quiet corner of the internet for playful software & tactile craft.',
    paragraphs: [
      'I design and build expressive interfaces, interactive graphics, and thoughtful web tools that feel alive.',
      'Currently exploring real-time shaders, physical computing, and calm digital spaces inspired by nature.',
    ],
    interests: [
      'Creative Coding & WebGL',
      'Human-Computer Interaction',
      'Hardware Prototyping',
      'Design Systems',
    ],
  },

  projects: [
    {
      title: 'Koi & Caustics Pond',
      year: '2026',
      category: 'Interactive WebGL',
      description:
        'A real-time water refraction shader paired with articulated boids kinematics, interactive feeding pellets, and procedural flora.',
      tags: ['TypeScript', 'WebGL', 'Canvas 2D', 'Web Audio'],
      link: 'https://example.com',
      repo: 'https://github.com',
    },
    {
      title: 'Sunbeam Synth',
      year: '2025',
      category: 'Hardware & Audio',
      description:
        'A pocket-sized ambient synthesizer translating ambient light levels into lush pentatonic FM soundscapes.',
      tags: ['Embedded C++', 'DSP', 'PCB Design'],
      link: 'https://example.com',
    },
    {
      title: 'Paperlight Reader',
      year: '2025',
      category: 'Product & Design',
      description:
        'A distraction-free long-form reading companion with spatial margin notes and gentle circadian typography.',
      tags: ['React', 'Local-First', 'Typography'],
      repo: 'https://github.com',
    },
    {
      title: 'Tidepool Notes',
      year: '2024',
      category: 'Creative Tooling',
      description:
        'Infinite spatial canvas for collecting sketches, shader experiments, and field recordings.',
      tags: ['Canvas', 'CRDTs', 'Vite'],
      link: 'https://example.com',
    },
  ],

  experience: [
    {
      role: 'Creative Technologist',
      organization: 'Studio / Lab Name',
      period: '2025 — Present',
      summary:
        'Prototyping interactive web experiences, real-time visualizers, and experimental hardware interfaces.',
    },
    {
      role: 'Design Engineer',
      organization: 'Previous Team',
      period: '2023 — 2025',
      summary:
        'Built responsive product surfaces, micro-interactions, and accessible component libraries.',
    },
  ],

  contact: {
    email: 'hello@yourdomain.com',
    note: 'Always happy to chat about creative engineering, whimsical web projects, or collaborations.',
    socials: [
      { label: 'GitHub', href: 'https://github.com' },
      { label: 'X / Twitter', href: 'https://x.com' },
      { label: 'LinkedIn', href: 'https://linkedin.com' },
      { label: 'Instagram', href: 'https://instagram.com' },
    ],
  },
};
