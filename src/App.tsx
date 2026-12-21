import { Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PondCanvas } from './components/PondCanvas';
import { TextPortfolio } from './components/TextPortfolio';
import { portfolioConfig } from './config/portfolio';
import { PondAudio } from './pond/audio';

export function App() {
  const [isNight, setIsNight] = useState(false);
  const [textMode, setTextMode] = useState(false);
  const [audioOn, setAudioOn] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const audioRef = useRef<PondAudio | null>(null);

  useEffect(() => {
    document.title = portfolioConfig.pageTitle;
    const audio = new PondAudio();
    audioRef.current = audio;
    return () => {
      audio.dispose();
    };
  }, []);

  const handleToggleAudio = () => {
    if (!audioRef.current) return;
    const next = audioRef.current.toggle();
    setAudioOn(next);
  };

  const handleFirstInteract = useCallback(() => {
    setHasInteracted(true);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden select-none">
      {/* Live WebGL + Canvas 2D Interactive Pond */}
      <PondCanvas
        isNight={isNight}
        audioRef={audioRef}
        onFirstInteract={handleFirstInteract}
      />

      {/* Delicate outer pastel border frame matching the reference aesthetic */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-30 border-[3px] transition-colors duration-700 ${
          isNight ? 'border-[#a7b9ea]/35' : 'border-[#f4c6d7]/85'
        }`}
      />

      {/* Top-right subtle ambient audio & Day/Night controls */}
      <div
        data-pond-ui="true"
        className="fixed right-5 top-5 z-40 flex items-center gap-2.5 sm:right-7 sm:top-6"
      >
        <button
          type="button"
          onClick={handleToggleAudio}
          aria-label={audioOn ? 'Mute pond audio' : 'Enable ambient pond audio'}
          title={audioOn ? 'Mute ambient audio' : 'Play gentle pond audio'}
          className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-all hover:scale-105 active:scale-95 ${
            isNight
              ? 'bg-white/10 text-white/90 hover:bg-white/20'
              : 'bg-white/20 text-white hover:bg-white/35'
          }`}
        >
          {audioOn ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4 opacity-80" />
          )}
        </button>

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
        <p className="font-script text-2xl font-medium tracking-wide text-white/95 pond-hero-subtitle sm:text-3xl">
          {portfolioConfig.greeting}
        </p>

        <h1 className="font-serif text-[clamp(4.4rem,13vw,10.5rem)] font-normal leading-[0.88] tracking-[-0.02em] text-white pond-hero-title">
          {portfolioConfig.name}
        </h1>

        <p className="mt-4 max-w-xl font-serif text-base font-normal tracking-wide text-white/95 pond-hero-subtitle sm:text-xl">
          {portfolioConfig.tagline}
        </p>

        <p className="mt-1.5 font-sans text-xs font-medium tracking-wider text-white/85 pond-hero-subtitle sm:text-sm">
          {portfolioConfig.handle}
        </p>

        {/* Subtle interactive hint that fades after first click */}
        <p
          className={`mt-7 rounded-full bg-white/15 px-3.5 py-1 text-[11px] font-medium tracking-wide text-white/90 backdrop-blur-sm transition-opacity duration-700 ${
            hasInteracted ? 'opacity-0' : 'opacity-90'
          }`}
        >
          move cursor to ripple · click water to feed koi · tap a duck
        </p>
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
