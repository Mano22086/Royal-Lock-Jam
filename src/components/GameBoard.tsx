import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, RotateCcw, Volume2, VolumeX, MapPin, Play, Tv } from 'lucide-react';
import cleopatraImg from '../assets/images/cleopatra_avatar_1795805668078.jpg';
import anubisImg from '../assets/images/boss_anubis_portrait_1795805670062.jpg';
import { audioEngine } from '../game/audioEngine';
import {
  ORDERED_BOOSTERS,
  REVIVE_EXTRA_HOLE_GEM_COST,
  computeStageRewards,
} from '../game/economy';
import {
  BOARD_LOGICAL_HEIGHT,
  BOARD_LOGICAL_WIDTH,
  generateLevel,
} from '../game/levelGenerator';
import { RoyalPhysicsSimulation, type HudSnapshot } from '../game/physicsEngine';
import { loadSpriteCache, type SpriteCache } from '../game/spriteFactory';
import type { BoosterType, PlayStatus, PlayerProfile, StageRewards } from '../game/types';
import {
  BoosterIcon,
  BufferSocketArt,
  ColoredChestArt,
  GoldCoinIcon,
  RareGemIcon,
  VictoryStarIcon,
} from './PharaonicIcons';

interface GameBoardProps {
  stageId: number;
  profile: PlayerProfile;
  onUseBooster: (type: BoosterType) => boolean;
  onBuyAndUseBooster: (type: BoosterType) => boolean;
  onReviveWithGems: () => boolean;
  onStageVictory: (stageId: number, rewards: StageRewards) => void;
  onScrewCleared: () => void;
  onNextStage: (nextStageId: number) => void;
  onBackToMap: () => void;
  onOpenShop: () => void;
  onToggleMute: () => void;
  onStatusChange: (status: PlayStatus) => void;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  stageId,
  profile,
  onUseBooster,
  onBuyAndUseBooster,
  onReviveWithGems,
  onStageVictory,
  onScrewCleared,
  onNextStage,
  onBackToMap,
  onOpenShop,
  onToggleMute,
  onStatusChange,
}) => {
  const level = useMemo(() => generateLevel(stageId), [stageId]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const simRef = useRef<RoyalPhysicsSimulation | null>(null);
  const spritesRef = useRef<SpriteCache | null>(null);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 400, h: 410 });

  const [restartToken, setRestartToken] = useState(0);
  const [status, setStatus] = useState<PlayStatus>('active');
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    levelId: stageId,
    chests: level.chestQueue.slice(0, 3).map((color, idx) => ({
      id: `init_${idx}`,
      color,
      filled: 0,
      enteringProgress: 1,
      pulseTimer: 0,
    })),
    remainingChestsCount: Math.max(0, level.chestQueue.length - 3),
    bufferHoles: Array.from({ length: 5 }, (_, index) => ({ index, screwColor: null })),
    screwsRemaining: level.totalScrews,
    totalScrews: level.totalScrews,
    bossHp: level.bossMaxHp,
    bossMaxHp: level.bossMaxHp,
    bossHitFlash: 0,
    hammerAimMode: false,
    elapsedSeconds: 0,
    bufferPeakUsed: 0,
  }));

  const [showTutorial, setShowTutorial] = useState<boolean>(Boolean(level.tutorialTip));
  const [streakBanner, setStreakBanner] = useState<{ key: number; label: string; tier: number } | null>(null);
  const [victoryRewards, setVictoryRewards] = useState<StageRewards | null>(null);
  const [adWatching, setAdWatching] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Store latest callbacks in refs so the canvas/simulation never tears down on HUD re-renders!
  const callbacksRef = useRef({
    onStageVictory,
    onScrewCleared,
    onStatusChange,
  });
  callbacksRef.current = { onStageVictory, onScrewCleared, onStatusChange };

  const flashToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2100);
  }, []);

  useEffect(() => {
    callbacksRef.current.onStatusChange(status);
  }, [status]);

  // Reset tutorial when stage changes
  useEffect(() => {
    setShowTutorial(Boolean(level.tutorialTip));
    setVictoryRewards(null);
    setStatus('active');
    setAdWatching(false);
  }, [level]);

  // Update cosmetic frame live without tearing down physics
  useEffect(() => {
    simRef.current?.setEquippedFrame(profile.equippedFrame);
  }, [profile.equippedFrame]);

  // Mount Canvas + 120Hz Physics Loop once per stage/restart
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let lastTime = performance.now();

    const startSim = async () => {
      const sprites = await loadSpriteCache();
      if (cancelled) return;
      spritesRef.current = sprites;

      const sim = new RoyalPhysicsSimulation(
        level,
        sprites,
        {
          onHudUpdate: (snap) => {
            if (!cancelled) setHud(snap);
          },
          onStreakAnnounce: (label, voiceIndex) => {
            if (cancelled) return;
            setStreakBanner({ key: Date.now() + voiceIndex, label, tier: voiceIndex });
          },
          onVictory: (elapsedSeconds, bufferPeakUsed) => {
            if (cancelled) return;
            const rewards = computeStageRewards(level.levelId, elapsedSeconds, bufferPeakUsed);
            setVictoryRewards(rewards);
            setStatus('victory');
            callbacksRef.current.onStageVictory(level.levelId, rewards);
          },
          onOutOfMoves: () => {
            if (cancelled) return;
            setStatus('out_of_moves');
          },
          onScrewCleared: () => {
            callbacksRef.current.onScrewCleared();
          },
        },
        profile.equippedFrame
      );

      simRef.current = sim;

      // Sync canvas size cleanly via ResizeObserver (exact 1:1 CSS-to-backing-store mapping)
      const updateCanvasSize = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = Math.max(240, Math.floor(rect.width));
        const cssH = Math.max(240, Math.floor(rect.height));
        sizeRef.current = { w: cssW, h: cssH };
        const targetW = Math.floor(cssW * dpr);
        const targetH = Math.floor(cssH * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
      };

      updateCanvasSize();
      const ro = new ResizeObserver(updateCanvasSize);
      if (stageContainerRef.current) {
        ro.observe(stageContainerRef.current);
      }

      const tick = (now: number) => {
        if (cancelled) return;
        const rawDt = (now - lastTime) / 1000;
        lastTime = now;

        sim.step(rawDt);

        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            ctx.save();
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            sim.render(ctx, sizeRef.current.w, sizeRef.current.h);
            ctx.restore();
          }
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);

      return () => {
        ro.disconnect();
      };
    };

    let cleanupObserver: (() => void) | undefined;
    startSim().then((fn) => {
      cleanupObserver = fn;
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      cleanupObserver?.();
      simRef.current?.destroy();
      simRef.current = null;
    };
  }, [level, restartToken]);

  // Sync paused state to simulation
  useEffect(() => {
    simRef.current?.setPaused(status !== 'active');
  }, [status]);

  // Keyboard shortcuts: P / Escape = Pause, M = Mute, R = Restart, 1-4 = Boosters
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (status === 'active') setStatus('paused');
        else if (status === 'paused') setStatus('active');
      } else if (e.key.toLowerCase() === 'm') {
        onToggleMute();
      } else if (e.key.toLowerCase() === 'r' && (status === 'active' || status === 'paused')) {
        setRestartToken((t) => t + 1);
        setStatus('active');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, onToggleMute]);

  // Convert live pointer event to logical 400x410 board coordinates
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const sim = simRef.current;
    if (!canvas || !sim || status !== 'active') return;
    audioEngine.init();

    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const scale = Math.min(rect.width / BOARD_LOGICAL_WIDTH, rect.height / BOARD_LOGICAL_HEIGHT);
    const offsetX = (rect.width - BOARD_LOGICAL_WIDTH * scale) * 0.5;
    const offsetY = (rect.height - BOARD_LOGICAL_HEIGHT * scale) * 0.5;

    const logicalX = (px - offsetX) / scale;
    const logicalY = (py - offsetY) / scale;
    sim.handleBoardClick(logicalX, logicalY);
  };

  // Trigger ordered boosters (1: Extra Hole, 2: Hammer Smash, 3: Scarab Magnet, 4: Shuffle)
  const handleBoosterClick = (type: BoosterType) => {
    const sim = simRef.current;
    if (!sim || status !== 'active') return;
    audioEngine.init();

    const owned = profile.boosters[type] ?? 0;
    const executeBooster = (): boolean => {
      switch (type) {
        case 'extra_hole':
          if (hud.bufferHoles.length >= 7) {
            flashToast('Maximum 7 Buffer Holes reached!');
            return false;
          }
          return sim.addExtraBufferHole();
        case 'hammer':
          return sim.smashPlateWithHammer();
        case 'magnet':
          return sim.useScarabMagnet();
        case 'shuffle':
          return sim.useShuffleBooster();
      }
    };

    if (owned > 0) {
      if (executeBooster()) {
        onUseBooster(type);
      }
      return;
    }

    // 0 in stock -> STRICT ECONOMY RULE: Rare Gems ONLY!
    const def = ORDERED_BOOSTERS.find((b) => b.type === type)!;
    if (profile.rareGems >= def.gemCost) {
      if (executeBooster()) {
        onBuyAndUseBooster(type);
        flashToast(`Bought ${def.name} for ${def.gemCost} Rare Gems!`);
      }
    } else {
      flashToast(`Need ${def.gemCost} Rare Gems for ${def.name}!`);
      onOpenShop();
    }
  };

  const handleWatchAdRevive = () => {
    if (adWatching) return;
    audioEngine.play('button_click');
    setAdWatching(true);
    setTimeout(() => {
      setAdWatching(false);
      if (simRef.current?.addExtraBufferHole()) {
        setStatus('active');
        flashToast('+1 Extra Hole unlocked!');
      }
    }, 1100);
  };

  const handleGemRevive = () => {
    audioEngine.play('button_click');
    if (onReviveWithGems()) {
      if (simRef.current?.addExtraBufferHole()) {
        setStatus('active');
        flashToast(`+1 Extra Hole unlocked (${REVIVE_EXTRA_HOLE_GEM_COST} Rare Gems)!`);
      }
    } else {
      flashToast(`Need ${REVIVE_EXTRA_HOLE_GEM_COST} Rare Gems to revive!`);
      onOpenShop();
    }
  };

  const bossHpPercent =
    hud.bossMaxHp > 0 ? Math.max(0, Math.round((hud.bossHp / hud.bossMaxHp) * 100)) : 0;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0e0a12] flex flex-col items-center">
      {/* Subtle ambient background glow matching the active Temple Board Theme */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          background: `radial-gradient(circle at 50% 25%, ${level.boardTheme.accentHex}33, #09060d 72%)`,
        }}
      />

      {/* TOP GAMEPLAY HUD STRIP */}
      <header className="relative z-20 w-full max-w-2xl px-2.5 sm:px-4 pt-2 pb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.play('button_click');
              onBackToMap();
            }}
            aria-label="Return to Temple Map"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#22171b] border border-amber-400/60 flex items-center justify-center text-amber-200 hover:bg-[#312126] cursor-pointer"
          >
            <MapPin className="w-4 h-4" />
          </button>

          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-black text-sm sm:text-base text-amber-300 tabular-nums">
                Stage {level.levelId}
              </span>
              {level.isBoss && (
                <span className="text-[10px] font-black text-purple-200 bg-purple-900/90 border border-purple-400/70 px-1.5 py-0.5 rounded">
                  BOSS
                </span>
              )}
              {level.isHardSpike && !level.isBoss && (
                <span className="text-[10px] font-bold text-rose-200 bg-rose-950/90 border border-rose-400/60 px-1.5 py-0.5 rounded">
                  HARD
                </span>
              )}
            </div>
            <div className="text-[11px] text-amber-100/70 tabular-nums">
              {level.boardTheme.name} · {hud.screwsRemaining}/{hud.totalScrews} screws
            </div>
          </div>
        </div>

        {/* Right Utility & Rare Gems */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#221436] border border-purple-400/60 tabular-nums">
            <RareGemIcon className="w-4 h-4" />
            <span className="text-xs font-extrabold text-purple-100">{profile.rareGems}</span>
          </div>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={profile.muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#20161a] border border-amber-500/45 flex items-center justify-center text-amber-200 cursor-pointer"
          >
            {profile.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.play('button_click');
              setRestartToken((t) => t + 1);
              setStatus('active');
            }}
            aria-label="Restart stage (R)"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#20161a] border border-amber-500/45 flex items-center justify-center text-amber-200 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.play('button_click');
              setStatus((s) => (s === 'paused' ? 'active' : 'paused'));
            }}
            aria-label="Pause game (P)"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#20161a] border border-amber-500/45 flex items-center justify-center text-amber-200 cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* BOSS KING ANUBIS BAR (Every 50th Stage) */}
      {level.isBoss && (
        <div className="relative z-20 w-full max-w-xl px-3 pb-1">
          <div
            className={`flex items-center gap-3 p-2 rounded-2xl border-2 transition-colors ${
              hud.bossHitFlash > 0
                ? 'bg-amber-900/80 border-amber-200'
                : 'bg-[#1a0d26]/95 border-purple-400/80'
            }`}
          >
            <img
              src={anubisImg}
              alt="Boss King Anubis"
              referrerPolicy="no-referrer"
              className={`w-12 h-12 rounded-xl object-cover border-2 border-amber-300 shrink-0 transition-transform ${
                hud.bossHitFlash > 0 ? 'scale-110' : 'scale-100'
              }`}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs font-black">
                <span className="font-display text-amber-300 tracking-wide">
                  KING ANUBIS · BOSS STAGE {level.levelId}
                </span>
                <span className="text-purple-200 tabular-nums">
                  {hud.bossHp} / {hud.bossMaxHp} HP
                </span>
              </div>
              <div className="mt-1.5 h-3.5 w-full rounded-full bg-[#0c0712] border border-amber-400/60 overflow-hidden p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-fuchsia-600 via-rose-500 to-amber-400 transition-all duration-300"
                  style={{ width: `${bossHpPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3 ACTIVE COLORED CHESTS + QUEUE COUNTER */}
      <section
        aria-label="Active Colored Chests"
        className="relative z-20 w-full max-w-xl px-3 pt-1 flex items-center justify-center gap-3 sm:gap-5"
      >
        {hud.chests.map((chest) => (
          <ColoredChestArt
            key={chest.id}
            color={chest.color}
            filled={chest.filled}
            pulse={chest.pulseTimer > 0}
          />
        ))}
        {hud.remainingChestsCount > 0 && (
          <div className="flex flex-col items-center justify-center px-2.5 py-1.5 rounded-xl bg-[#1b1218] border border-amber-500/40 tabular-nums">
            <span className="text-xs font-black text-amber-300">+{hud.remainingChestsCount}</span>
            <span className="text-[10px] text-amber-100/70">Next</span>
          </div>
        )}
      </section>

      {/* 5+ BUFFER HOLE SOCKETS */}
      <section
        aria-label="Buffer Hole Sockets"
        className="relative z-20 w-full max-w-xl px-3 py-1.5 flex items-center justify-center gap-2 sm:gap-2.5"
      >
        {hud.bufferHoles.map((hole) => (
          <BufferSocketArt
            key={hole.index}
            screwColor={hole.screwColor}
            isExtra={hole.lockedExtra}
          />
        ))}
      </section>

      {/* MAIN 120 FPS PHYSICS CANVAS STAGE */}
      <div
        ref={stageContainerRef}
        data-screws-remaining={hud.screwsRemaining}
        data-boss-hp={hud.bossHp}
        className="relative z-10 flex-1 w-full max-w-[540px] min-h-0 px-2 pb-1 flex items-center justify-center"
      >
        <canvas
          ref={canvasRef}
          data-testid="royal-physics-canvas"
          onPointerDown={handleCanvasPointerDown}
          className="w-full h-full touch-none cursor-pointer block"
        />

        {/* 10-Second Rapid-Unscrew Streak Center Announcer (voice_1..voice_6) */}
        {streakBanner && (
          <div
            key={streakBanner.key}
            aria-live="polite"
            className="pointer-events-none absolute left-1/2 top-1/2 z-40 animate-streak-pop"
          >
            <div className="font-display font-black text-3xl sm:text-5xl tracking-wider text-amber-300 text-stroke-gold whitespace-nowrap">
              {streakBanner.label}
            </div>
          </div>
        )}

        {/* Transient Booster Toast */}
        {toastMsg && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-xl bg-[#1b1224]/95 border border-amber-400/80 text-xs font-bold text-amber-200 shadow-lg whitespace-nowrap">
            {toastMsg}
          </div>
        )}
      </div>

      {/* Cleopatra Tutorial Dialog on Stages 1–10 (docked cleanly below canvas so 0 screws are obstructed) */}
      {showTutorial && level.tutorialTip && status === 'active' && (
        <div className="relative z-20 w-full max-w-xl px-2.5 sm:px-4 pb-1">
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-[#1c1316]/95 border border-amber-400/80 shadow-lg">
            <img
              src={cleopatraImg}
              alt="Cleopatra Tutorial"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border-2 border-amber-300 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="text-[11px] font-black text-amber-300 flex items-center gap-1.5 flex-wrap">
                <span>{level.tutorialTip.title}</span>
                <span aria-hidden="true">·</span>
                <span dir="rtl" className="font-arabic">{level.tutorialTip.arabicTitle}</span>
              </div>
              <p className="text-[11px] text-amber-100/90 leading-snug">
                {level.tutorialTip.body}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTutorial(false)}
              aria-label="Dismiss Cleopatra tutorial"
              className="min-w-[36px] min-h-[36px] rounded-xl bg-amber-500 text-black font-black text-xs cursor-pointer shrink-0"
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM 4 ORDERED BOOSTERS DOCK (1: Extra Hole, 2: Hammer Smash, 3: Scarab Magnet, 4: Shuffle) */}
      <footer
        aria-label="Ordered Boosters"
        className="relative z-20 w-full max-w-xl px-2.5 sm:px-4 pb-2.5 pt-1"
      >
        <div className="grid grid-cols-4 gap-2">
          {ORDERED_BOOSTERS.map((booster) => {
            const count = profile.boosters[booster.type] ?? 0;
            return (
              <button
                key={booster.type}
                type="button"
                onClick={() => handleBoosterClick(booster.type)}
                aria-label={`${booster.order}: ${booster.name} (${
                  count > 0 ? `${count} owned` : `${booster.gemCost} Rare Gems`
                })`}
                className="relative min-h-[62px] py-1.5 px-1.5 rounded-2xl bg-gradient-to-b from-[#2b1d28] to-[#170f18] hover:from-[#3a2636] border-2 border-amber-400/75 flex flex-col items-center justify-center gap-0.5 shadow-lg active:scale-95 transition-transform cursor-pointer"
              >
                <span className="absolute top-1 left-1.5 text-[10px] font-black text-amber-300/75 tabular-nums">
                  {booster.order}
                </span>
                <BoosterIcon type={booster.type} className="w-6 h-6" />
                <span className="text-[10px] sm:text-[11px] font-bold text-amber-100 leading-none truncate w-full text-center">
                  {booster.name}
                </span>
                {count > 0 ? (
                  <span className="text-[10px] font-black text-emerald-300 tabular-nums">
                    x{count}
                  </span>
                ) : (
                  <span className="flex items-center gap-0.5 text-[10px] font-black text-purple-200 tabular-nums">
                    <RareGemIcon className="w-3 h-3" />
                    {booster.gemCost}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </footer>

      {/* PAUSE MODAL */}
      {status === 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#1b1218] border-2 border-amber-400 p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-display font-black text-2xl text-amber-300">PAUSED</h2>
            <p className="text-xs text-amber-100/80">
              Stage {level.levelId} · {level.boardTheme.name}
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setStatus('active')}
                className="w-full min-h-[48px] rounded-2xl bg-gradient-to-b from-amber-300 to-amber-600 text-[#231002] font-display font-black text-base cursor-pointer"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={() => {
                  setRestartToken((t) => t + 1);
                  setStatus('active');
                }}
                className="w-full min-h-[46px] rounded-2xl bg-[#2a1d26] border border-amber-400/60 text-amber-100 font-bold text-sm cursor-pointer"
              >
                Restart Stage
              </button>
              <button
                type="button"
                onClick={onBackToMap}
                className="w-full min-h-[46px] rounded-2xl bg-black/40 border border-amber-500/35 text-amber-200/90 font-bold text-sm cursor-pointer"
              >
                Back to Temple Map
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LARGE VICTORY FRAME MODAL */}
      {status === 'victory' && victoryRewards && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Victory Stage ${level.levelId}`}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#2f1e10] via-[#1c1216] to-[#110a12] border-2 border-amber-300 p-6 text-center space-y-5 shadow-[0_20px_60px_rgba(245,158,11,0.35)]">
            <div className="space-y-1">
              <div className="text-xs font-bold text-emerald-300 tracking-widest">
                STAGE {level.levelId} CLEARED
              </div>
              <h2 className="font-display font-black text-3xl text-amber-300 text-stroke-gold">
                {level.isBoss ? 'ANUBIS DEFEATED!' : 'ROYAL VICTORY!'}
              </h2>
            </div>

            {/* 3 Victory Stars */}
            <div className="flex items-center justify-center gap-3 py-1">
              {[1, 2, 3].map((s) => (
                <VictoryStarIcon
                  key={s}
                  filled={s <= victoryRewards.stars}
                  className={s === 2 ? 'w-16 h-16 -mt-3' : 'w-12 h-12'}
                />
              ))}
            </div>

            {/* Mastery Stats & Rewards */}
            <div className="grid grid-cols-3 gap-2.5 tabular-nums">
              <div className="p-3 rounded-2xl bg-black/45 border border-amber-500/40 flex flex-col items-center gap-1">
                <GoldCoinIcon className="w-6 h-6" />
                <div className="text-base font-black text-amber-200">+{victoryRewards.coins}</div>
                <div className="text-[10px] text-amber-100/70">Gold Coins</div>
              </div>
              <div className="p-3 rounded-2xl bg-black/45 border border-purple-400/55 flex flex-col items-center gap-1">
                <RareGemIcon className="w-6 h-6" />
                <div className="text-base font-black text-purple-200">
                  +{victoryRewards.rareGems + victoryRewards.bossBonusGems}
                </div>
                <div className="text-[10px] text-purple-200/80">Rare Gems</div>
              </div>
              <div className="p-3 rounded-2xl bg-black/45 border border-amber-500/40 flex flex-col items-center justify-center gap-1">
                <div className="text-base font-black text-sky-300">{hud.elapsedSeconds}s</div>
                <div className="text-[10px] text-amber-100/70">Clear Time</div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={() => {
                  audioEngine.play('button_click');
                  onNextStage(level.levelId + 1);
                }}
                className="w-full min-h-[54px] rounded-2xl bg-gradient-to-b from-emerald-400 via-emerald-600 to-emerald-800 border-2 border-amber-200 text-white font-display font-black text-lg flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Next Stage ({level.levelId + 1})</span>
              </button>
              <button
                type="button"
                onClick={onBackToMap}
                className="w-full min-h-[44px] rounded-2xl bg-black/45 border border-amber-500/40 text-amber-200 font-bold text-sm cursor-pointer"
              >
                Return to Temple Map
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OUT OF MOVES MODAL ("شاهد إعلان (+1 خانة إضافية!)") */}
      {status === 'out_of_moves' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Out of Moves"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#2c1218] via-[#1c0e16] to-[#110810] border-2 border-rose-400 p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-display font-black text-2xl text-rose-200">
              OUT OF MOVES!
            </h2>
            <p className="text-xs sm:text-sm text-amber-100/85">
              All Buffer Holes are full with {hud.screwsRemaining} screws remaining. Open +1 Extra Hole to keep your streak alive!
            </p>

            {/* Primary Pharaonic Ad Button (Arabic exact copy required) */}
            <button
              type="button"
              disabled={adWatching}
              onClick={handleWatchAdRevive}
              className="w-full min-h-[54px] px-4 rounded-2xl bg-gradient-to-b from-emerald-400 via-emerald-600 to-emerald-800 hover:from-emerald-300 border-2 border-amber-200 text-white font-arabic font-black text-base flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(16,185,129,0.45)] cursor-pointer disabled:opacity-70"
            >
              <Tv className="w-5 h-5 shrink-0" />
              <span>
                {adWatching
                  ? 'جاري فتح الخانة الإضافية...'
                  : 'شاهد إعلان (+1 خانة إضافية!)'}
              </span>
            </button>

            {/* Rare Gems ONLY Revive */}
            <button
              type="button"
              onClick={handleGemRevive}
              className="w-full min-h-[50px] px-4 rounded-2xl bg-gradient-to-b from-purple-600 to-purple-900 hover:from-purple-500 border-2 border-purple-300 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <RareGemIcon className="w-5 h-5" />
              <span>Revive +1 Extra Hole ({REVIVE_EXTRA_HOLE_GEM_COST} Rare Gems)</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                data-start="true"
                onClick={() => {
                  audioEngine.play('button_click');
                  setRestartToken((t) => t + 1);
                  setStatus('active');
                }}
                className="min-h-[44px] rounded-xl bg-amber-600/90 text-black font-black text-sm cursor-pointer"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={onBackToMap}
                className="min-h-[44px] rounded-xl bg-black/50 border border-amber-500/40 text-amber-200 font-bold text-sm cursor-pointer"
              >
                Temple Map
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
