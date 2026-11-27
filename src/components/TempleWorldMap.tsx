import React, { useMemo, useState } from 'react';
import { Volume2, VolumeX, ShoppingBag, Sparkles, ChevronLeft, ChevronRight, Skull, Play } from 'lucide-react';
import worldMapBg from '../assets/images/temple_world_map_bg_1795805666778.jpg';
import cleopatraImg from '../assets/images/cleopatra_avatar_1795805668078.jpg';
import anubisImg from '../assets/images/boss_anubis_portrait_1795805670062.jpg';
import { audioEngine } from '../game/audioEngine';
import { generateLevel, getTempleBoardTheme } from '../game/levelGenerator';
import type { EventId, PlayerProfile } from '../game/types';
import {
  EventBadgeIcon,
  GoldCoinIcon,
  HeartIcon,
  RareGemIcon,
  VictoryStarIcon,
} from './PharaonicIcons';

interface TempleWorldMapProps {
  profile: PlayerProfile;
  onStartStage: (stageId: number) => void;
  onOpenShop: () => void;
  onOpenEvent: (eventId: EventId) => void;
  onToggleMute: () => void;
  onBackToTitle: () => void;
}

const LEFT_EVENTS: Array<{ id: EventId; title: string; badgeText: string; isHard?: boolean }> = [
  { id: 'lava_quest', title: 'Lava Quest', badgeText: 'Hard · Gems', isHard: true },
  { id: 'card_album', title: 'Card Album', badgeText: 'Infinite' },
  { id: 'teams', title: 'Teams', badgeText: 'Guild' },
  { id: 'nile_league', title: 'Nile League', badgeText: 'Rank #3', isHard: true },
];

const RIGHT_EVENTS: Array<{ id: EventId; title: string; badgeText: string; isHard?: boolean }> = [
  { id: 'coop_sphinx', title: 'Co-op Sphinx', badgeText: 'Co-op' },
  { id: 'royal_vault', title: 'Royal Vault', badgeText: 'Gems' },
  { id: 'rocket_rush', title: 'Rocket Rush', badgeText: 'Race', isHard: true },
  { id: 'secret_vault', title: 'Secret 3x3', badgeText: 'Playable', isHard: true },
];

// Normalized winding Nile road coordinates for 10 nodes per chapter page
const NODE_POSITIONS: Array<{ x: number; y: number }> = [
  { x: 50, y: 88 },
  { x: 28, y: 79 },
  { x: 64, y: 71 },
  { x: 74, y: 61 },
  { x: 36, y: 54 },
  { x: 24, y: 45 },
  { x: 60, y: 38 },
  { x: 72, y: 29 },
  { x: 38, y: 21 },
  { x: 52, y: 12 },
];

export const TempleWorldMap: React.FC<TempleWorldMapProps> = ({
  profile,
  onStartStage,
  onOpenShop,
  onOpenEvent,
  onToggleMute,
  onBackToTitle,
}) => {
  const initialChapter = Math.floor((profile.currentStage - 1) / 10);
  const [chapterIndex, setChapterIndex] = useState(initialChapter);
  const [preLevelStage, setPreLevelStage] = useState<number | null>(null);
  const [jumpInput, setJumpInput] = useState('');

  const chapterStart = chapterIndex * 10 + 1;
  const chapterStages = useMemo(
    () => Array.from({ length: 10 }, (_, idx) => chapterStart + idx),
    [chapterStart]
  );

  const preLevelDef = useMemo(
    () => (preLevelStage ? generateLevel(preLevelStage) : null),
    [preLevelStage]
  );

  const handleSelectStage = (stageId: number) => {
    audioEngine.play('button_click');
    setPreLevelStage(stageId);
  };

  const handleJumpStage = (target: number) => {
    const clean = Math.max(1, Math.min(9999, Math.floor(target)));
    audioEngine.play('button_click');
    setChapterIndex(Math.floor((clean - 1) / 10));
    setPreLevelStage(clean);
  };

  // Build SVG path through chapter nodes
  const roadPath = useMemo(() => {
    return NODE_POSITIONS.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#120d12] flex flex-col">
      {/* Lush Temple World Map Backdrop */}
      <img
        src={worldMapBg}
        alt="Ancient Egyptian Nile Temple World Map"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/15 to-black/75 pointer-events-none" />

      {/* TOP PHARAONIC PALACE HEADER */}
      <header className="relative z-20 w-full px-3 sm:px-6 pt-2.5 pb-2">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2 bg-[#1b1210]/92 border-2 border-amber-400/75 rounded-2xl px-3 sm:px-5 py-2 shadow-[0_6px_22px_rgba(0,0,0,0.75)]">
          <button
            type="button"
            onClick={() => {
              audioEngine.play('button_click');
              onBackToTitle();
            }}
            className="font-display font-black text-amber-300 text-sm sm:text-base tracking-wider whitespace-nowrap shrink-0 cursor-pointer hover:text-amber-200"
          >
            ROYAL LOCK JAM
          </button>

          {/* Currency Counters: Coins, Rare Gems, Hearts */}
          <div className="flex items-center gap-3 sm:gap-5 tabular-nums">
            <button
              type="button"
              onClick={() => {
                audioEngine.play('button_click');
                onOpenShop();
              }}
              aria-label={`Gold Coins: ${profile.coins}`}
              className="flex items-center gap-1.5 min-h-[40px] px-2.5 rounded-xl bg-[#2a1b12] border border-amber-500/50 cursor-pointer hover:border-amber-300"
            >
              <GoldCoinIcon className="w-5 h-5 shrink-0" />
              <span className="text-xs sm:text-sm font-extrabold text-amber-200">
                {profile.coins.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioEngine.play('button_click');
                onOpenShop();
              }}
              aria-label={`Rare Gems: ${profile.rareGems}`}
              className="flex items-center gap-1.5 min-h-[40px] px-2.5 rounded-xl bg-[#231438] border border-purple-400/65 cursor-pointer hover:border-purple-300"
            >
              <RareGemIcon className="w-5 h-5 shrink-0" />
              <span className="text-xs sm:text-sm font-extrabold text-purple-200">
                {profile.rareGems}
              </span>
            </button>

            <div
              aria-label={`Hearts: ${profile.hearts} of ${profile.maxHearts}`}
              className="hidden sm:flex items-center gap-1.5 min-h-[40px] px-2.5 rounded-xl bg-[#2c121a] border border-rose-400/50"
            >
              <HeartIcon className="w-5 h-5 shrink-0" />
              <span className="text-xs sm:text-sm font-extrabold text-rose-200">
                {profile.hearts}/{profile.maxHearts}
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={profile.muted ? 'Unmute audio' : 'Mute audio'}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[#271d16] border border-amber-500/45 text-amber-200 hover:text-white cursor-pointer"
            >
              {profile.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* MIDDLE MAP STAGE: Left 4 Events | Winding Scarab Road | Right 4 Events */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto flex items-center justify-between px-2 sm:px-5 overflow-hidden">
        {/* Left Animated Event Badges (Events 1–4) */}
        <aside
          aria-label="Pharaonic Events Left"
          className="flex flex-col gap-2.5 z-20 shrink-0"
        >
          {LEFT_EVENTS.map((ev, idx) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => {
                audioEngine.play('button_click');
                onOpenEvent(ev.id);
              }}
              style={{ animationDelay: `${idx * 0.35}s` }}
              className="animate-badge-pulse group w-[66px] sm:w-[92px] py-2 px-1.5 rounded-2xl bg-[#1a1118]/92 hover:bg-[#2a1a26] border-2 border-amber-400/75 shadow-[0_6px_14px_rgba(0,0,0,0.7)] flex flex-col items-center gap-1 transition-transform active:scale-95 cursor-pointer"
            >
              <EventBadgeIcon id={ev.id} className="w-7 h-7 sm:w-8 sm:h-8" />
              <span className="text-[10px] sm:text-[11px] font-bold text-amber-100 leading-tight text-center truncate w-full">
                {ev.title}
              </span>
              <span className="text-[9px] font-semibold text-purple-300 leading-none">
                {ev.badgeText}
              </span>
            </button>
          ))}
        </aside>

        {/* Central Winding Temple Scarab Path */}
        <section className="relative flex-1 h-full max-w-[560px] mx-2 flex flex-col justify-between py-2">
          {/* Chapter Navigation Header */}
          <div className="flex items-center justify-between gap-2 bg-[#160f12]/88 border border-amber-400/55 rounded-xl px-3 py-1.5">
            <button
              type="button"
              onClick={() => {
                audioEngine.play('button_click');
                setChapterIndex((c) => Math.max(0, c - 1));
              }}
              disabled={chapterIndex === 0}
              aria-label="Previous temple chapter"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-amber-950/80 border border-amber-500/40 text-amber-200 disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="text-center">
              <div className="font-display font-bold text-xs sm:text-sm text-amber-200 tracking-wide">
                Temple Stages {chapterStart} – {chapterStart + 9}
              </div>
              <div className="text-[11px] text-amber-100/75">
                {chapterStart <= 1
                  ? 'Onboarding Sanctuary (1–10)'
                  : chapterStart + 9 === 50 || (chapterStart + 9) % 50 === 0
                  ? 'Boss King Anubis Approaches!'
                  : 'Hard Tactical Spike · Ice-Locked Screws'}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                audioEngine.play('button_click');
                setChapterIndex((c) => c + 1);
              }}
              aria-label="Next temple chapter"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-amber-950/80 border border-amber-500/40 text-amber-200 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Interactive Winding Path & Scarab Nodes */}
          <div className="relative flex-1 w-full my-1">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <path
                d={roadPath}
                fill="none"
                stroke="#291707"
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={roadPath}
                fill="none"
                stroke="#f5be3b"
                strokeWidth="1.6"
                strokeDasharray="2.5 2.5"
                strokeLinecap="round"
              />
            </svg>

            {chapterStages.map((stageId, idx) => {
              const pos = NODE_POSITIONS[idx];
              const isBoss = stageId % 50 === 0;
              const isHardStart = stageId === 11;
              const isCurrent = stageId === profile.currentStage;
              const stars = profile.stageStars[stageId] ?? 0;
              const cleared = stars > 0;

              return (
                <div
                  key={stageId}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
                >
                  {/* Hopping Cleopatra Avatar on Current Stage */}
                  {isCurrent && (
                    <div className="absolute -top-13 left-1/2 -translate-x-1/2 w-11 h-11 pointer-events-none animate-cleopatra-hop z-30">
                      <img
                        src={cleopatraImg}
                        alt="Cleopatra current stage marker"
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover border-2 border-amber-300 shadow-[0_4px_14px_rgba(0,0,0,0.85)] block"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleSelectStage(stageId)}
                    aria-label={
                      isBoss
                        ? `Boss Stage ${stageId} King Anubis`
                        : `Play Stage ${stageId}`
                    }
                    className={`relative min-w-[46px] min-h-[46px] sm:min-w-[52px] sm:min-h-[52px] rounded-full flex flex-col items-center justify-center border-2 font-display font-black text-sm sm:text-base tabular-nums shadow-[0_6px_14px_rgba(0,0,0,0.8)] transition-transform hover:scale-110 active:scale-95 cursor-pointer ${
                      isBoss
                        ? 'bg-gradient-to-b from-purple-700 via-fuchsia-900 to-black border-amber-300 text-amber-200 ring-2 ring-purple-400/70'
                        : isCurrent
                        ? 'bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 border-white text-[#231002] ring-2 ring-amber-300'
                        : cleared
                        ? 'bg-gradient-to-b from-emerald-500 to-emerald-800 border-amber-300 text-white'
                        : isHardStart
                        ? 'bg-gradient-to-b from-rose-600 to-rose-900 border-amber-300 text-amber-100'
                        : 'bg-gradient-to-b from-[#2f2336] to-[#17101c] border-amber-500/70 text-amber-100'
                    }`}
                  >
                    {isBoss ? (
                      <span className="flex items-center gap-0.5 text-xs">
                        <Skull className="w-3.5 h-3.5 text-amber-300" />
                        {stageId}
                      </span>
                    ) : (
                      <span>{stageId}</span>
                    )}
                    {stars > 0 && (
                      <div className="flex items-center -mt-0.5">
                        {[1, 2, 3].map((s) => (
                          <span
                            key={s}
                            className={`text-[9px] leading-none ${
                              s <= stars ? 'text-amber-300' : 'text-black/40'
                            }`}
                          >
                            ★
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Quick Jump Strip: Stage 1 / Stage 11 Spike / Stage 50 Boss Anubis / Infinite Jump */}
          <div className="flex items-center justify-center flex-wrap gap-1.5 bg-[#160f14]/88 border border-amber-500/40 rounded-xl px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => handleJumpStage(1)}
              className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-emerald-950/90 border border-emerald-400/50 text-emerald-200 hover:bg-emerald-900 cursor-pointer whitespace-nowrap"
            >
              Stage 1
            </button>
            <button
              type="button"
              onClick={() => handleJumpStage(11)}
              className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-rose-950/90 border border-rose-400/60 text-rose-200 hover:bg-rose-900 cursor-pointer whitespace-nowrap"
            >
              Stage 11 (Hard Spike)
            </button>
            <button
              type="button"
              onClick={() => handleJumpStage(50)}
              className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-purple-950/90 border border-purple-400/70 text-purple-200 hover:bg-purple-900 cursor-pointer whitespace-nowrap"
            >
              Stage 50 (Boss Anubis)
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const num = Number(jumpInput);
                if (Number.isFinite(num) && num >= 1) {
                  handleJumpStage(num);
                  setJumpInput('');
                }
              }}
              className="flex items-center gap-1"
            >
              <input
                type="number"
                min={1}
                max={9999}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                placeholder="Stage #"
                aria-label="Jump to infinite stage number"
                className="w-16 px-2 py-1 text-[11px] rounded-lg bg-black/60 border border-amber-500/40 text-amber-100 placeholder:text-amber-200/45 tabular-nums"
              />
              <button
                type="submit"
                className="px-2 py-1 text-[11px] font-bold rounded-lg bg-amber-600 text-black hover:bg-amber-500 cursor-pointer"
              >
                Go
              </button>
            </form>
          </div>
        </section>

        {/* Right Animated Event Badges (Events 5–8) */}
        <aside
          aria-label="Pharaonic Events Right"
          className="flex flex-col gap-2.5 z-20 shrink-0"
        >
          {RIGHT_EVENTS.map((ev, idx) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => {
                audioEngine.play('button_click');
                onOpenEvent(ev.id);
              }}
              style={{ animationDelay: `${(idx + 1) * 0.35}s` }}
              className="animate-badge-pulse group w-[66px] sm:w-[92px] py-2 px-1.5 rounded-2xl bg-[#1a1118]/92 hover:bg-[#2a1a26] border-2 border-amber-400/75 shadow-[0_6px_14px_rgba(0,0,0,0.7)] flex flex-col items-center gap-1 transition-transform active:scale-95 cursor-pointer"
            >
              <EventBadgeIcon id={ev.id} className="w-7 h-7 sm:w-8 sm:h-8" />
              <span className="text-[10px] sm:text-[11px] font-bold text-amber-100 leading-tight text-center truncate w-full">
                {ev.title}
              </span>
              <span className="text-[9px] font-semibold text-amber-300 leading-none">
                {ev.badgeText}
              </span>
            </button>
          ))}
        </aside>
      </div>

      {/* BOTTOM THUMB-ZONE ACTION DOCK */}
      <nav
        aria-label="World Map Navigation"
        className="relative z-20 w-full px-3 sm:px-6 pb-3 pt-1.5"
      >
        <div className="max-w-3xl mx-auto grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => {
              audioEngine.play('button_click');
              onOpenShop();
            }}
            className="min-h-[50px] rounded-2xl bg-[#1f1426]/95 hover:bg-[#2d1c38] border-2 border-purple-400/70 flex items-center justify-center gap-2 text-purple-100 font-bold text-sm cursor-pointer shadow-lg"
          >
            <ShoppingBag className="w-4 h-4 text-amber-300" />
            <span>Luxury Shop</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectStage(profile.currentStage)}
            className="min-h-[50px] rounded-2xl bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 hover:from-amber-200 hover:to-amber-600 border-2 border-amber-100 flex items-center justify-center gap-2 text-[#231002] font-display font-black text-sm sm:text-base shadow-[0_6px_20px_rgba(245,158,11,0.45)] cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Stage {profile.currentStage}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.play('button_click');
              onOpenEvent('secret_vault');
            }}
            className="min-h-[50px] rounded-2xl bg-[#1a1810]/95 hover:bg-[#2b2616] border-2 border-amber-400/70 flex items-center justify-center gap-2 text-amber-100 font-bold text-sm cursor-pointer shadow-lg"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>8 Events</span>
          </button>
        </div>
      </nav>

      {/* PRE-LEVEL FRAME MODAL ("ابدأ المستوى [N]") */}
      {preLevelDef && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pre-level Stage ${preLevelDef.levelId}`}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#291b14] via-[#1c1317] to-[#120c14] border-2 border-amber-400 shadow-[0_18px_48px_rgba(0,0,0,0.85)] overflow-hidden">
            {/* Ornate Header */}
            <div className="px-6 pt-5 pb-3 border-b border-amber-400/30 flex items-center justify-between">
              <div>
                <h2 className="font-display font-black text-xl text-amber-300">
                  Stage {preLevelDef.levelId}
                </h2>
                <p className="text-xs text-amber-100/80 font-arabic">
                  {preLevelDef.boardTheme.name} · {preLevelDef.boardTheme.arabicName} (#{preLevelDef.boardTheme.id}/20)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreLevelStage(null)}
                aria-label="Close pre-level dialog"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-black/40 border border-amber-400/40 text-amber-200 font-bold cursor-pointer hover:bg-black/60"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4">
              {preLevelDef.isBoss && (
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-purple-950/75 border border-purple-400/60">
                  <img
                    src={anubisImg}
                    alt="Boss King Anubis"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover border-2 border-amber-300 shrink-0"
                  />
                  <div>
                    <div className="font-display font-black text-sm text-amber-300">
                      BOSS KING ANUBIS
                    </div>
                    <p className="text-xs text-purple-100/90 mt-0.5">
                      Every completed Chest blasts Anubis HP! Defeat him for +25 bonus Rare Gems.
                    </p>
                  </div>
                </div>
              )}

              {/* Stage Specs Breakdown */}
              <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
                <div className="p-2.5 rounded-xl bg-black/40 border border-amber-500/30">
                  <div className="text-lg font-black text-amber-300">{preLevelDef.totalScrews}</div>
                  <div className="text-[11px] text-amber-100/75">Screws</div>
                </div>
                <div className="p-2.5 rounded-xl bg-black/40 border border-amber-500/30">
                  <div className="text-lg font-black text-sky-300">{preLevelDef.plates.length}</div>
                  <div className="text-[11px] text-amber-100/75">3D Plates</div>
                </div>
                <div className="p-2.5 rounded-xl bg-black/40 border border-amber-500/30">
                  <div className="text-lg font-black text-emerald-300">{preLevelDef.layerCount}</div>
                  <div className="text-[11px] text-amber-100/75">Layers</div>
                </div>
              </div>

              <div className="text-xs text-amber-100/85 flex items-center justify-between px-1">
                <span>
                  {preLevelDef.isOnboarding
                    ? 'Onboarding · Cleopatra Tutorial Active'
                    : 'Hard Tactical Spike · 5 Colors · Ice-Locked Screws'}
                </span>
                <span className="font-bold text-amber-300">
                  Board {preLevelDef.boardTheme.id}/20
                </span>
              </div>

              {/* Stars previously earned */}
              {(profile.stageStars[preLevelDef.levelId] ?? 0) > 0 && (
                <div className="flex items-center justify-center gap-2 py-1">
                  {[1, 2, 3].map((s) => (
                    <VictoryStarIcon
                      key={s}
                      filled={s <= (profile.stageStars[preLevelDef.levelId] ?? 0)}
                      className="w-8 h-8"
                    />
                  ))}
                </div>
              )}

              {/* Primary Arabic + English Start Button */}
              <button
                type="button"
                data-start-level="true"
                onClick={() => {
                  audioEngine.play('button_click');
                  const id = preLevelDef.levelId;
                  setPreLevelStage(null);
                  onStartStage(id);
                }}
                className="w-full min-h-[54px] rounded-2xl bg-gradient-to-b from-emerald-400 via-emerald-600 to-emerald-800 hover:from-emerald-300 hover:to-emerald-700 border-2 border-amber-200 text-white font-arabic font-black text-lg shadow-[0_8px_24px_rgba(16,185,129,0.45)] cursor-pointer active:scale-[0.98] transition-transform"
              >
                ابدأ المستوى {preLevelDef.levelId} · Start Stage
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
