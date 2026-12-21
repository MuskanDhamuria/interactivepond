import { ArrowUpRight, Mail, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { portfolioConfig } from '../config/portfolio';

interface TextPortfolioProps {
  isNight: boolean;
}

type SectionTab = 'about' | 'projects' | 'experience' | 'contact';

export function TextPortfolio({ isNight }: TextPortfolioProps) {
  const [activeTab, setActiveTab] = useState<SectionTab>('projects');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = () => {
    void navigator.clipboard?.writeText(portfolioConfig.contact.email);
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 1800);
  };

  const panelClasses = isNight
    ? 'bg-[#09182c]/78 text-[#eef5ff] border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.55)]'
    : 'bg-white/76 text-[#123142] border-white/75 shadow-[0_24px_80px_rgba(12,68,92,0.22)]';

  const mutedText = isNight ? 'text-[#b3c9e6]' : 'text-[#396277]';
  const cardClasses = isNight
    ? 'bg-white/5 hover:bg-white/10 border-white/10'
    : 'bg-white/65 hover:bg-white/90 border-[#b8dfea]';

  const tabs: { id: SectionTab; label: string }[] = [
    { id: 'about', label: 'About' },
    { id: 'projects', label: 'Projects' },
    { id: 'experience', label: 'Experience' },
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <div
      data-pond-ui="true"
      className="fixed inset-0 z-20 flex items-center justify-center p-4 pb-20 pt-16 sm:p-8 sm:pb-24"
    >
      <div
        className={`relative flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-3xl border backdrop-blur-xl transition-colors duration-500 ${panelClasses}`}
      >
        {/* Header Bar */}
        <div
          className={`flex flex-wrap items-center justify-between gap-4 border-b px-6 py-5 sm:px-8 ${
            isNight ? 'border-white/10' : 'border-[#cce7ef]'
          }`}
        >
          <div>
            <p className="font-script text-lg leading-none opacity-85">
              {portfolioConfig.greeting}
            </p>
            <div className="mt-1 flex items-baseline gap-3">
              <h1 className="font-serif text-3xl font-medium tracking-tight sm:text-4xl">
                {portfolioConfig.name}
              </h1>
              <span className={`text-xs font-medium ${mutedText}`}>
                {portfolioConfig.handle}
              </span>
            </div>
          </div>

          {/* Section Switcher */}
          <nav
            aria-label="Portfolio sections"
            className={`flex items-center gap-1 rounded-full p-1 ${
              isNight ? 'bg-white/8' : 'bg-[#d8eff6]/80'
            }`}
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all sm:text-sm ${
                    active
                      ? isNight
                        ? 'bg-[#7dc4e8] text-[#07182b] shadow-sm'
                        : 'bg-[#174d66] text-white shadow-sm'
                      : `${mutedText} hover:opacity-100 opacity-80`
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8 sm:py-7">
          {activeTab === 'about' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-medium leading-snug sm:text-3xl">
                  {portfolioConfig.about.headline}
                </h2>
                <div className={`mt-4 space-y-3 text-sm leading-relaxed sm:text-base ${mutedText}`}>
                  {portfolioConfig.about.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-70">
                  <Sparkles className="h-3.5 w-3.5" />
                  Exploring
                </h3>
                <div className="flex flex-wrap gap-2">
                  {portfolioConfig.about.interests.map((interest) => (
                    <span
                      key={interest}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                        isNight
                          ? 'border-white/15 bg-white/5 text-[#d7e8ff]'
                          : 'border-[#bae0eb] bg-white/80 text-[#1b5068]'
                      }`}
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'projects' && (
            <div className="grid gap-4 sm:grid-cols-2">
              {portfolioConfig.projects.map((project) => (
                <article
                  key={project.title}
                  className={`group flex flex-col justify-between rounded-2xl border p-5 transition-all duration-200 ${cardClasses}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs opacity-70">
                      <span className="font-medium uppercase tracking-wider">
                        {project.category}
                      </span>
                      <span>{project.year}</span>
                    </div>
                    <h2 className="mt-2 font-serif text-2xl font-medium tracking-tight">
                      {project.title}
                    </h2>
                    <p className={`mt-2 text-sm leading-relaxed ${mutedText}`}>
                      {project.description}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {project.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                            isNight
                              ? 'bg-white/10 text-[#cce0fa]'
                              : 'bg-[#e1f3f8] text-[#1c5973]'
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {(project.link || project.repo) && (
                      <div className="flex items-center gap-4 pt-1 text-xs font-medium">
                        {project.link && (
                          <a
                            href={project.link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
                          >
                            Live demo
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {project.repo && (
                          <a
                            href={project.repo}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 opacity-80 underline-offset-4 hover:opacity-100 hover:underline"
                          >
                            Source
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          {activeTab === 'experience' && (
            <div className="space-y-4">
              {portfolioConfig.experience.map((item) => (
                <div
                  key={`${item.role}-${item.organization}`}
                  className={`rounded-2xl border p-5 transition-colors ${cardClasses}`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-serif text-xl font-medium sm:text-2xl">
                      {item.role}
                    </h2>
                    <span className={`text-xs font-medium ${mutedText}`}>
                      {item.period}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm font-medium opacity-85">
                    {item.organization}
                  </p>
                  <p className={`mt-2.5 text-sm leading-relaxed ${mutedText}`}>
                    {item.summary}
                  </p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-medium sm:text-3xl">
                  Say hello
                </h2>
                <p className={`mt-2 max-w-xl text-sm leading-relaxed sm:text-base ${mutedText}`}>
                  {portfolioConfig.contact.note}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={`mailto:${portfolioConfig.contact.email}`}
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-transform active:scale-95 ${
                    isNight
                      ? 'bg-[#7dc4e8] text-[#07182b] hover:bg-[#9ad3f0]'
                      : 'bg-[#174d66] text-white hover:bg-[#1e607f]'
                  }`}
                >
                  <Mail className="h-4 w-4" />
                  {portfolioConfig.contact.email}
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className={`rounded-full border px-4 py-2.5 text-xs font-medium transition-colors ${
                    isNight
                      ? 'border-white/20 hover:bg-white/10'
                      : 'border-[#aed7e4] hover:bg-white/80'
                  }`}
                >
                  {copiedEmail ? 'Copied!' : 'Copy email'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                {portfolioConfig.contact.socials.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${cardClasses}`}
                  >
                    {social.label}
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
