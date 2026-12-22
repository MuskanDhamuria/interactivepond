import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PondCanvas } from './components/PondCanvas';
import { TextPortfolio } from './components/TextPortfolio';
import { portfolioConfig } from './config/portfolio';

const NIGHT_FIREFLIES = [
  [18, 30, 0.2, 5.8], [27, 61, 1.7, 7.1], [34, 24, 3.1, 6.3],
  [41, 72, 0.9, 7.8], [47, 18, 4.2, 6.7], [53, 64, 2.5, 5.9],
  [59, 28, 1.2, 7.4], [64, 57, 3.8, 6.1], [71, 22, 0.5, 8.2],
  [78, 68, 2.9, 6.6], [84, 35, 1.9, 7.6], [13, 52, 3.5, 6.9],
  [22, 79, 2.1, 8.4], [38, 43, 4.7, 6.4], [56, 80, 0.8, 7.2],
  [68, 42, 3.3, 8.0], [76, 15, 1.4, 6.2], [88, 58, 4.1, 7.5],
];

export function App() {
  const [isNight, setIsNight] = useState(true);
  const [textMode, setTextMode] = useState(false);

  useEffect(() => {
    document.title = portfolioConfig.pageTitle;
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden select-none">
      {/* Live WebGL + Canvas 2D Interactive Pond */}
      <PondCanvas isNight={isNight} />

      {/* Slow translucent mist softens the pond without blurring the UI. */}
      <div
        aria-hidden="true"
        className={`pond-fog pointer-events-none fixed inset-0 z-[5] transition-opacity duration-700 ${
          isNight ? 'opacity-10' : 'opacity-20'
        }`}
      />

      <div
        aria-hidden="true"
        className={`pond-vignette pointer-events-none fixed inset-0 z-[6] transition-opacity duration-700 ${
          isNight ? 'opacity-20' : 'opacity-75'
        }`}
      />

      <div
        aria-hidden="true"
        className={`pond-blue-haze pointer-events-none fixed inset-0 z-[7] transition-opacity duration-700 ${
          isNight ? 'opacity-[0.08]' : 'opacity-38'
        }`}
      />

      {/* Warm moon-lantern glow and foreground fireflies for night mode. */}
      <div
        aria-hidden="true"
        className={`pond-night-glow pointer-events-none fixed inset-0 z-[8] transition-opacity duration-1000 ${
          isNight ? 'opacity-10' : 'opacity-0'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[9] transition-opacity duration-1000 ${
          isNight ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {NIGHT_FIREFLIES.map(([left, top, delay, duration], index) => (
          <span
            key={index}
            className="pond-firefly"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              animationDelay: `${delay}s`,
              animationDuration: `${duration}s`,
            }}
          />
        ))}
      </div>

      {/* Delicate outer pastel border frame matching the reference aesthetic */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-[4px] z-30 rounded-lg border-[4px] transition-colors duration-700 ${
          isNight ? 'border-[#a7b9ea]/35' : 'border-[#f4c6d7]/85'
        }`}
      />

      {/* Top-right Day/Night control */}
      <div
        data-pond-ui="true"
        className="fixed right-5 top-5 z-40 flex items-center gap-2.5 sm:right-7 sm:top-6"
      >
        <button
          type="button"
          onClick={() => setIsNight((prev) => !prev)}
          aria-label={isNight ? 'Switch to sunlit day pond' : 'Switch to moonlit night pond'}
          title={isNight ? 'Daylight pond' : 'Moonlit night pond'}
          className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-all hover:scale-105 active:scale-95 ${
            isNight
              ? 'bg-white/10 text-[#f8e6a2] hover:bg-white/20'
              : 'bg-white/20 text-white hover:bg-white/35'
          }`}
        >
          {isNight ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Center Hero Typography (hidden smoothly when Text Mode is active) */}
      <div
        className={`pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center px-6 text-center transition-all duration-500 ${
          textMode ? 'scale-95 opacity-0' : 'scale-100 opacity-100'
        }`}
      >
        <p className="relative z-10 mb-3 font-script text-2xl font-medium tracking-wide text-white/95 pond-hero-subtitle sm:mb-5 sm:text-4xl">
          {portfolioConfig.greeting}
        </p>

        <h1 className="font-serif text-[clamp(5.2rem,15.5vw,18.5rem)] font-normal leading-[0.84] tracking-[-0.05em] text-white pond-hero-title">
          {portfolioConfig.name}
        </h1>

        <p className="mt-6 max-w-4xl font-serif text-base font-medium tracking-tight text-white/95 pond-hero-subtitle sm:text-[1.65rem]">
          {portfolioConfig.tagline}
        </p>

        {portfolioConfig.handle && (
          <p className="mt-2 font-serif text-sm font-semibold tracking-wide text-white/90 pond-hero-subtitle sm:text-lg">
            {portfolioConfig.handle}
          </p>
        )}

      </div>

      {/* Readable Text Portfolio View */}
      {textMode && <TextPortfolio isNight={isNight} />}

      {/* Bottom-center "text" toggle switch matching reference screenshot */}
      <div
        data-pond-ui="true"
        className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 sm:bottom-6"
      >
        <button
          type="button"
          role="switch"
          aria-checked={textMode}
          onClick={() => setTextMode((prev) => !prev)}
          className="group flex items-center gap-2.5 rounded-full px-3 py-1.5 transition-transform active:scale-95"
        >
          <span className="text-xs font-semibold tracking-wide text-white pond-hero-subtitle">
            text
          </span>
          <span
            className={`relative inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors duration-300 ${
              textMode
                ? isNight
                  ? 'bg-[#7dc4e8]'
                  : 'bg-[#1f6a8a]'
                : isNight
                  ? 'bg-white/30'
                  : 'bg-[#549bc2]/85'
            } shadow-inner`}
          >
            <span
              className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-300 ${
                textMode ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      </div>
    </main>
  );
}

export default App;
