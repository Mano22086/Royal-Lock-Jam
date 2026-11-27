import React, { useCallback, useEffect, useState } from 'react';
import { audioEngine } from './game/audioEngine';
import {
  purchaseBoosterWithGems,
  purchaseCosmeticWithCoins,
  purchaseReviveWithGems,
} from './game/economy';
import {
  createSecretVaultBoard,
  generateInfiniteAlbumCard,
  loadProfile,
  saveProfile,
} from './game/storage';
import type {
  BoosterType,
  EventId,
  PlayStatus,
  PlayerProfile,
  ScreenMode,
  StageRewards,
} from './game/types';
import { EventsHubModal } from './components/EventsHubModal';
import { GameBoard } from './components/GameBoard';
import { LuxuryShopModal } from './components/LuxuryShopModal';
import { StartScreen } from './components/StartScreen';
import { TempleWorldMap } from './components/TempleWorldMap';

function getInitialQueryParams(): { autostart: boolean; stageParam: number | null } {
  if (typeof window === 'undefined') return { autostart: false, stageParam: null };
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const rawStage = params.get('stage');
  const parsed = rawStage ? Number(rawStage) : NaN;
  return {
    autostart,
    stageParam: Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : null,
  };
}

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const queryInit = getInitialQueryParams();

  const [screen, setScreen] = useState<ScreenMode>(() =>
    queryInit.autostart ? 'playing' : 'title'
  );
  const [activeStageId, setActiveStageId] = useState<number>(
    () => queryInit.stageParam ?? profile.currentStage
  );
  const [playStatus, setPlayStatus] = useState<PlayStatus>('active');
  const [shopOpen, setShopOpen] = useState(false);
  const [activeEventModal, setActiveEventModal] = useState<EventId | null>(null);

  // Persist profile automatically
  useEffect(() => {
    saveProfile(profile);
    audioEngine.setMuted(profile.muted);
  }, [profile]);

  // Mirror state machine to document.body.dataset.state for accessibility & automation
  useEffect(() => {
    if (screen === 'title') {
      document.body.dataset.state = 'title';
    } else if (screen === 'map') {
      document.body.dataset.state = 'map';
    } else if (playStatus === 'paused') {
      document.body.dataset.state = 'paused';
    } else if (playStatus === 'victory' || playStatus === 'out_of_moves') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screen, playStatus]);

  const handleToggleMute = useCallback(() => {
    setProfile((p) => {
      const nextMuted = !p.muted;
      audioEngine.setMuted(nextMuted);
      return { ...p, muted: nextMuted };
    });
  }, []);

  const handleStartStage = useCallback((stageId: number) => {
    audioEngine.init();
    setActiveStageId(stageId);
    setPlayStatus('active');
    setScreen('playing');
  }, []);

  const handleUseBooster = useCallback((type: BoosterType): boolean => {
    let used = false;
    setProfile((p) => {
      const current = p.boosters[type] ?? 0;
      if (current <= 0) return p;
      used = true;
      return {
        ...p,
        boosters: {
          ...p.boosters,
          [type]: current - 1,
        },
      };
    });
    return used;
  }, []);

  const handleBuyBoosterWithGems = useCallback((type: BoosterType): boolean => {
    let ok = false;
    setProfile((p) => {
      const res = purchaseBoosterWithGems(p, type, 'gems', 1);
      ok = res.ok;
      return res.profile;
    });
    return ok;
  }, []);

  const handleBuyAndUseBooster = useCallback((type: BoosterType): boolean => {
    let ok = false;
    setProfile((p) => {
      const res = purchaseBoosterWithGems(p, type, 'gems', 1);
      if (!res.ok) return p;
      ok = true;
      return {
        ...res.profile,
        boosters: {
          ...res.profile.boosters,
          [type]: Math.max(0, res.profile.boosters[type] - 1),
        },
      };
    });
    return ok;
  }, []);

  const handleReviveWithGems = useCallback((): boolean => {
    let ok = false;
    setProfile((p) => {
      const res = purchaseReviveWithGems(p, 'gems');
      ok = res.ok;
      return res.profile;
    });
    return ok;
  }, []);

  const handleBuyCosmeticWithCoins = useCallback((cosmeticId: string): boolean => {
    let ok = false;
    setProfile((p) => {
      const res = purchaseCosmeticWithCoins(p, cosmeticId);
      ok = res.ok;
      return res.profile;
    });
    return ok;
  }, []);

  const handleStageVictory = useCallback((stageId: number, rewards: StageRewards) => {
    setProfile((p) => {
      const prevStars = p.stageStars[stageId] ?? 0;
      const nextStage = Math.max(p.currentStage, stageId + 1);
      return {
        ...p,
        currentStage: nextStage,
        highestStage: Math.max(p.highestStage, nextStage),
        coins: p.coins + rewards.coins,
        rareGems: p.rareGems + rewards.rareGems + rewards.bossBonusGems,
        stageStars: {
          ...p.stageStars,
          [stageId]: Math.max(prevStars, rewards.stars),
        },
        lavaStreak: Math.min(7, p.lavaStreak + 1),
        nileLeaguePoints: p.nileLeaguePoints + 45,
        royalVaultGems: p.royalVaultGems + 4,
      };
    });
  }, []);

  const handleScrewCleared = useCallback(() => {
    setProfile((p) => ({
      ...p,
      totalScrewsCleared: p.totalScrewsCleared + 1,
      rocketRushScrews: p.rocketRushScrews + 1,
      nileLeaguePoints: p.nileLeaguePoints + 5,
    }));
  }, []);

  return (
    <div className="w-full h-full overflow-hidden bg-[#0b090e]">
      {screen === 'title' && (
        <StartScreen
          currentStage={profile.currentStage}
          onStartMap={() => setScreen('map')}
          onQuickPlay={() => handleStartStage(profile.currentStage)}
        />
      )}

      {screen === 'map' && (
        <TempleWorldMap
          profile={profile}
          onStartStage={handleStartStage}
          onOpenShop={() => setShopOpen(true)}
          onOpenEvent={(ev) => setActiveEventModal(ev)}
          onToggleMute={handleToggleMute}
          onBackToTitle={() => setScreen('title')}
        />
      )}

      {screen === 'playing' && (
        <GameBoard
          stageId={activeStageId}
          profile={profile}
          onUseBooster={handleUseBooster}
          onBuyAndUseBooster={handleBuyAndUseBooster}
          onReviveWithGems={handleReviveWithGems}
          onStageVictory={handleStageVictory}
          onScrewCleared={handleScrewCleared}
          onNextStage={(nextId) => handleStartStage(nextId)}
          onBackToMap={() => setScreen('map')}
          onOpenShop={() => setShopOpen(true)}
          onToggleMute={handleToggleMute}
          onStatusChange={setPlayStatus}
        />
      )}

      {/* LUXURY SHOP MODAL */}
      {shopOpen && (
        <LuxuryShopModal
          profile={profile}
          onClose={() => setShopOpen(false)}
          onClaimDailyCombo={(dateStr, rareGems, coins, booster) => {
            setProfile((p) => {
              if (p.claimedDailyComboDate === dateStr) return p;
              return {
                ...p,
                claimedDailyComboDate: dateStr,
                rareGems: p.rareGems + rareGems,
                coins: p.coins + coins,
                boosters: {
                  ...p.boosters,
                  [booster]: (p.boosters[booster] ?? 0) + 1,
                },
              };
            });
          }}
          onBuyBoosterWithGems={handleBuyBoosterWithGems}
          onBuyCosmeticWithCoins={handleBuyCosmeticWithCoins}
        />
      )}

      {/* 8 PHARAONIC EVENTS MODAL */}
      {activeEventModal && (
        <EventsHubModal
          initialEvent={activeEventModal}
          profile={profile}
          onClose={() => setActiveEventModal(null)}
          onClaimLavaQuest={() => {
            setProfile((p) => {
              if (p.lavaClaimed) return p;
              const bonus = p.lavaStreak >= 7 ? 35 : 10;
              return { ...p, lavaClaimed: true, rareGems: p.rareGems + bonus };
            });
          }}
          onDrawInfiniteCard={() => {
            let ok = false;
            setProfile((p) => {
              if (p.coins < 150) return p;
              ok = true;
              const nextCard = generateInfiniteAlbumCard(p.collectedCards.length);
              const nextCards = [...p.collectedCards, nextCard];
              const completedSetBonus = nextCards.length % 9 === 0 ? 20 : 0;
              return {
                ...p,
                coins: p.coins - 150,
                collectedCards: nextCards,
                rareGems: p.rareGems + completedSetBonus,
              };
            });
            return ok;
          }}
          onTeamSendHelp={() => {
            setProfile((p) => ({
              ...p,
              coins: p.coins + 100,
              hearts: Math.min(p.maxHearts, p.hearts + 1),
              teamMembersHelped: p.teamMembersHelped + 1,
            }));
          }}
          onClaimNileLeague={() => {
            setProfile((p) => {
              if (p.nileLeagueClaimed) return p;
              return { ...p, nileLeagueClaimed: true, rareGems: p.rareGems + 20 };
            });
          }}
          onBuildSphinx={() => {
            let ok = false;
            setProfile((p) => {
              if (p.coins < 120 || p.sphinxClaimed) return p;
              ok = true;
              const nextProgress = Math.min(100, p.sphinxProgress + 20);
              const finished = nextProgress >= 100;
              return {
                ...p,
                coins: p.coins - 120,
                sphinxProgress: nextProgress,
                sphinxClaimed: finished,
                rareGems: p.rareGems + (finished ? 30 : 0),
              };
            });
            return ok;
          }}
          onCrackRoyalVault={() => {
            setProfile((p) => {
              if (p.royalVaultGems <= 0) return p;
              return {
                ...p,
                rareGems: p.rareGems + p.royalVaultGems,
                royalVaultGems: 0,
              };
            });
          }}
          onClaimRocketRush={() => {
            setProfile((p) => {
              if (p.rocketRushScrews < 15) return p;
              return {
                ...p,
                rocketRushScrews: Math.max(0, p.rocketRushScrews - 15),
                rocketRushClaimedTier: p.rocketRushClaimedTier + 1,
                rareGems: p.rareGems + 14,
                boosters: {
                  ...p.boosters,
                  shuffle: (p.boosters.shuffle ?? 0) + 1,
                },
              };
            });
          }}
          onPickSecretVaultTile={(index) => {
            setProfile((p) => {
              if (p.secretVaultPicksLeft <= 0) return p;
              const tile = p.secretVaultTiles[index];
              if (!tile || tile.revealed) return p;
              const nextTiles = p.secretVaultTiles.map((t) =>
                t.index === index ? { ...t, revealed: true } : t
              );
              let addGems = 0;
              let addCoins = 0;
              const nextBoosters = { ...p.boosters };
              if (tile.rewardType === 'gems' || tile.rewardType === 'jackpot') {
                addGems = tile.amount;
              } else if (tile.rewardType === 'coins') {
                addCoins = tile.amount;
              } else if (tile.rewardType === 'booster') {
                nextBoosters.hammer = (nextBoosters.hammer ?? 0) + 1;
              }
              return {
                ...p,
                rareGems: p.rareGems + addGems,
                coins: p.coins + addCoins,
                boosters: nextBoosters,
                secretVaultTiles: nextTiles,
                secretVaultPicksLeft: p.secretVaultPicksLeft - 1,
              };
            });
          }}
          onResetSecretVault={() => {
            let ok = false;
            setProfile((p) => {
              if (p.coins < 200) return p;
              ok = true;
              return {
                ...p,
                coins: p.coins - 200,
                secretVaultTiles: createSecretVaultBoard(Date.now() % 9999),
                secretVaultPicksLeft: 3,
              };
            });
            return ok;
          }}
        />
      )}
    </div>
  );
}
