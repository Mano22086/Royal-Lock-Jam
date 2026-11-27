import React, { useEffect } from 'react';
import startScreenBg from '../assets/images/start_screen_royal_lock_jam_1795805664567.jpg';
import cleopatraImg from '../assets/images/cleopatra_avatar_1795805668078.jpg';
import { audioEngine } from '../game/audioEngine';
import { RoyalLogoEmblem } from './PharaonicIcons';

interface StartScreenProps {
  currentStage: number;
  onStartMap: () => void;
  onQuickPlay: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  currentStage,
  onStartMap,
  onQuickPlay,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        audioEngine.init();
        audioEngine.play('button_click');
        onStartMap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStartMap]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0a0810] flex flex-col items-center justify-between">
      {/* Full-Bleed Illustrated Key-Art Backdrop */}
      <img
        src={startScreenBg}
        alt="Royal Lock Jam golden Egyptian temple gates"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
      />
      {/* Measured top & bottom negative-space scrims for crisp contrast */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/15 to-black/85 pointer-events-none" />

      {/* Top Negative-Space Zone: Custom SVG Pharaonic Title Lockup */}
      <header className="relative z-10 w-full flex flex-col items-center pt-6 sm:pt-9 px-4">
        <RoyalLogoEmblem className="w-full max-w-[360px] sm:max-w-[460px] animate-float-slow" />
      </header>

      {/* Bottom Negative-Space Zone: Primary CTA + Cleopatra Welcome */}
      <section className="relative z-10 w-full max-w-md flex flex-col items-center gap-4 pb-8 sm:pb-10 px-6">
        <div className="flex items-center gap-3 bg-[#150f19]/90 border border-amber-400/50 rounded-2xl px-4 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.7)]">
          <img
            src={cleopatraImg}
            alt="Queen Cleopatra"
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-full object-cover border-2 border-amber-300 shrink-0"
          />
          <p className="text-xs sm:text-sm text-amber-100 leading-snug">
            <span className="font-bold text-amber-300">Cleopatra:</span> Unlock 3D glass, wood &amp; gold plates from Stage 1 to Boss King Anubis!
          </p>
        </div>

        <div className="w-full flex flex-col sm:flex-row items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={() => {
              audioEngine.init();
              audioEngine.play('button_click');
              onStartMap();
            }}
            className="w-full flex-1 min-h-[54px] px-6 py-3 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 hover:from-amber-200 hover:to-amber-600 active:scale-[0.98] border-2 border-amber-200 shadow-[0_8px_28px_rgba(245,158,11,0.45)] text-[#241002] font-display font-black text-lg tracking-wider transition-transform cursor-pointer flex items-center justify-center gap-2.5 whitespace-nowrap"
          >
            <span>PLAY</span>
            <span aria-hidden="true" className="opacity-65">·</span>
            <span dir="rtl" className="font-arabic font-black">ابدأ اللعب</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.init();
              audioEngine.play('button_click');
              onQuickPlay();
            }}
            className="w-full sm:w-auto min-h-[54px] px-5 py-3 rounded-2xl bg-[#182852]/95 hover:bg-[#1f356c] active:scale-[0.98] border-2 border-amber-400/70 text-amber-100 font-bold text-sm tracking-wide transition-transform cursor-pointer whitespace-nowrap"
          >
            Stage {currentStage}
          </button>
        </div>

        <p className="text-[11px] sm:text-xs text-amber-200/80 tracking-wide text-center whitespace-nowrap">
          Enter or Space to Start · 120Hz Physics · 20 Temple Boards
        </p>
      </section>
    </main>
  );
};
