import React, { useState } from 'react';
import { audioEngine } from '../game/audioEngine';
import type { EventId, PlayerProfile } from '../game/types';
import { EventBadgeIcon, GoldCoinIcon, HeartIcon, RareGemIcon } from './PharaonicIcons';

interface EventsHubModalProps {
  initialEvent: EventId;
  profile: PlayerProfile;
  onClose: () => void;
  onClaimLavaQuest: () => void;
  onDrawInfiniteCard: () => boolean;
  onTeamSendHelp: () => void;
  onClaimNileLeague: () => void;
  onBuildSphinx: () => boolean;
  onCrackRoyalVault: () => void;
  onClaimRocketRush: () => void;
  onPickSecretVaultTile: (index: number) => void;
  onResetSecretVault: () => boolean;
}

const ALL_EVENTS: Array<{ id: EventId; name: string; difficulty: string }> = [
  { id: 'lava_quest', name: 'Lava Quest', difficulty: 'Hard · Rare Gems' },
  { id: 'card_album', name: 'Card Album', difficulty: 'Infinite Cards' },
  { id: 'teams', name: 'Teams', difficulty: 'Guild Co-op' },
  { id: 'nile_league', name: 'Nile League', difficulty: 'Hard · Ranked' },
  { id: 'coop_sphinx', name: 'Co-op Sphinx', difficulty: 'Partner Build' },
  { id: 'royal_vault', name: 'Royal Vault', difficulty: 'Gem Bank' },
  { id: 'rocket_rush', name: 'Rocket Rush', difficulty: 'Hard · Speed' },
  { id: 'secret_vault', name: 'Secret Vault 3x3', difficulty: 'Hard · Mini-Game' },
];

export const EventsHubModal: React.FC<EventsHubModalProps> = ({
  initialEvent,
  profile,
  onClose,
  onClaimLavaQuest,
  onDrawInfiniteCard,
  onTeamSendHelp,
  onClaimNileLeague,
  onBuildSphinx,
  onCrackRoyalVault,
  onClaimRocketRush,
  onPickSecretVaultTile,
  onResetSecretVault,
}) => {
  const [activeEvent, setActiveEvent] = useState<EventId>(initialEvent);
  const [feedback, setFeedback] = useState<string | null>(null);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback((c) => (c === msg ? null : c)), 2300);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pharaonic Events Hub"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2.5 sm:p-5"
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-3xl bg-[#160f19] border-2 border-amber-400 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#221526] border-b border-amber-400/40 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-black text-xl sm:text-2xl text-amber-300">
              8 PHARAONIC EVENTS
            </h2>
            <p className="text-xs text-amber-100/75">
              Hard temple challenges award Rare Gems for Boosters &amp; Revives
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-black/50 border border-purple-400/60 tabular-nums">
              <RareGemIcon className="w-4 h-4" />
              <span className="text-xs font-black text-purple-200">{profile.rareGems}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                audioEngine.play('button_click');
                onClose();
              }}
              aria-label="Close Events Hub"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-black/55 border border-amber-400 text-amber-200 font-black cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* 8 Event Tabs */}
        <div
          role="tablist"
          aria-label="Event selection tabs"
          className="flex items-center gap-1.5 overflow-x-auto px-4 py-2.5 bg-[#120b16] border-b border-amber-500/25 shrink-0"
        >
          {ALL_EVENTS.map((ev) => {
            const active = activeEvent === ev.id;
            return (
              <button
                key={ev.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  audioEngine.play('button_click');
                  setActiveEvent(ev.id);
                }}
                className={`min-h-[42px] px-3 py-1.5 rounded-xl flex items-center gap-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-amber-500 text-[#231002] shadow'
                    : 'bg-[#221729] text-amber-100/85 hover:bg-[#30203a]'
                }`}
              >
                <EventBadgeIcon id={ev.id} className="w-5 h-5" />
                <span>{ev.name}</span>
              </button>
            );
          })}
        </div>

        {/* Event Detail Canvas */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {feedback && (
            <div className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-400 text-xs sm:text-sm font-bold text-emerald-200 text-center">
              {feedback}
            </div>
          )}

          {/* 1. LAVA QUEST */}
          {activeEvent === 'lava_quest' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="font-display font-black text-xl text-orange-300">
                    Lava Quest · 7-Stage Survival
                  </h3>
                  <p className="text-xs text-amber-100/80">
                    Win 7 temple stages without losing a life to split the Rare Gem Volcano Pool!
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-sm font-black text-purple-200">
                  <RareGemIcon className="w-5 h-5" />
                  <span>Grand Prize: +35 Rare Gems</span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-2">
                {[1, 2, 3, 4, 5, 6, 7].map((step) => {
                  const done = step <= profile.lavaStreak;
                  return (
                    <div
                      key={step}
                      className={`h-16 rounded-2xl border-2 flex flex-col items-center justify-center font-black tabular-nums ${
                        done
                          ? 'bg-gradient-to-b from-orange-500 to-red-700 border-amber-300 text-white'
                          : 'bg-black/45 border-orange-500/35 text-orange-200/50'
                      }`}
                    >
                      <span className="text-sm">{step}</span>
                      <span className="text-[10px]">{done ? 'Cleared' : 'Locked'}</span>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={profile.lavaClaimed}
                onClick={() => {
                  audioEngine.play('chest_complete');
                  onClaimLavaQuest();
                  notify(
                    profile.lavaStreak >= 7
                      ? 'Claimed +35 Rare Gems from Lava Quest!'
                      : 'Claimed +10 Rare Gems Lava Milestone!'
                  );
                }}
                className="w-full sm:w-auto min-h-[48px] px-6 rounded-2xl bg-gradient-to-b from-orange-400 to-red-600 disabled:opacity-45 text-white font-black text-sm cursor-pointer"
              >
                {profile.lavaClaimed
                  ? 'Lava Quest Reward Claimed'
                  : profile.lavaStreak >= 7
                  ? 'Claim +35 Rare Gems'
                  : `Claim Milestone (+10 Rare Gems · ${profile.lavaStreak}/7)`}
              </button>
            </div>
          )}

          {/* 2. CARD ALBUM (INFINITE CARDS) */}
          {activeEvent === 'card_album' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h3 className="font-display font-black text-xl text-purple-200">
                    Infinite Pharaonic Card Album
                  </h3>
                  <p className="text-xs text-amber-100/80 tabular-nums">
                    Collected {profile.collectedCards.length} unique cards · Every 9-card set awards +20 Rare Gems!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (onDrawInfiniteCard()) {
                      audioEngine.play('chest_complete');
                      notify('Opened Pharaonic Card Pack! New unique card added to your infinite album.');
                    } else {
                      notify('Need 150 Gold Coins to open a Card Pack.');
                    }
                  }}
                  className="min-h-[46px] px-5 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-600 text-[#231002] font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
                >
                  <GoldCoinIcon className="w-4 h-4" />
                  <span>Draw Infinite Card (150 Coins)</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {[...profile.collectedCards].reverse().slice(0, 12).map((card) => (
                  <div
                    key={card.id}
                    className="rounded-2xl p-3 border-2 border-amber-400/70 flex flex-col justify-between min-h-[112px]"
                    style={{
                      background: `linear-gradient(145deg, hsl(${card.hue}, 55%, 24%), #140d1a)`,
                    }}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold text-amber-200">
                      <span>Set {card.setIndex}</span>
                      <span>{card.rarity}</span>
                    </div>
                    <div className="font-display font-black text-sm text-white leading-tight my-1">
                      {card.title}
                    </div>
                    <div className="text-[10px] text-amber-100/75 tabular-nums">
                      Artifact #{card.index}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. TEAMS */}
          {activeEvent === 'teams' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="font-display font-black text-xl text-sky-300">
                    {profile.teamName}
                  </h3>
                  <p className="text-xs text-amber-100/80 tabular-nums">
                    Guild Rank #4 · Teammates Helped: {profile.teamMembersHelped}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.play('chest_fill');
                    onTeamSendHelp();
                    notify('Sent Hearts to guildmates! Earned +100 Gold Coins & refilled +1 Heart.');
                  }}
                  className="min-h-[46px] px-5 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
                >
                  <HeartIcon className="w-4 h-4" />
                  <span>Send Guild Hearts (+100 Coins)</span>
                </button>
              </div>
              <div className="divide-y divide-amber-500/20 rounded-2xl bg-black/40 border border-amber-500/30">
                {[
                  { name: 'Queen Nefertari', stage: 142, role: 'Leader' },
                  { name: 'Pharaoh Ramses', stage: 98, role: 'Officer' },
                  { name: 'You (Royal Architect)', stage: profile.highestStage, role: 'Champion' },
                  { name: 'Imhotep Master', stage: 54, role: 'Member' },
                ].map((m) => (
                  <div key={m.name} className="px-4 py-3 flex items-center justify-between text-xs sm:text-sm">
                    <div>
                      <div className="font-bold text-amber-100">{m.name}</div>
                      <div className="text-[11px] text-amber-100/60">{m.role}</div>
                    </div>
                    <div className="font-black text-amber-300 tabular-nums">Stage {m.stage}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. NILE LEAGUE */}
          {activeEvent === 'nile_league' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="font-display font-black text-xl text-amber-300">
                    Nile League Tournament
                  </h3>
                  <p className="text-xs text-amber-100/80">
                    Top 3 Pharaohs win massive Rare Gem purses! Every cleared screw adds +5 League Points.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={profile.nileLeagueClaimed}
                  onClick={() => {
                    audioEngine.play('chest_complete');
                    onClaimNileLeague();
                    notify('Claimed +20 Rare Gems Nile League Podium Chest!');
                  }}
                  className="min-h-[46px] px-5 rounded-2xl bg-purple-600 hover:bg-purple-500 disabled:opacity-45 text-white font-black text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <RareGemIcon className="w-4 h-4" />
                  <span>
                    {profile.nileLeagueClaimed ? 'Podium Claimed' : 'Claim Rank #3 (+20 Gems)'}
                  </span>
                </button>
              </div>
              <div className="divide-y divide-amber-500/20 rounded-2xl bg-black/40 border border-amber-500/35 tabular-nums">
                {[
                  { rank: 1, name: 'Horus_120Hz', pts: 640, prize: '50 Gems' },
                  { rank: 2, name: 'CleoSolver', pts: 515, prize: '30 Gems' },
                  { rank: 3, name: 'You', pts: profile.nileLeaguePoints, prize: '20 Gems' },
                  { rank: 4, name: 'AnubisBreaker', pts: 380, prize: '500 Coins' },
                ].map((row) => (
                  <div
                    key={row.rank}
                    className={`px-4 py-3 flex items-center justify-between text-xs sm:text-sm ${
                      row.name === 'You' ? 'bg-amber-500/15' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-display font-black text-amber-300 w-6">#{row.rank}</span>
                      <span className="font-bold text-white">{row.name}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-amber-200 font-bold">{row.pts} pts</span>
                      <span className="text-purple-300 font-bold">{row.prize}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. CO-OP SPHINX */}
          {activeEvent === 'coop_sphinx' && (
            <div className="space-y-4">
              <h3 className="font-display font-black text-xl text-amber-300">
                Co-op Golden Sphinx Build
              </h3>
              <p className="text-xs text-amber-100/80">
                Restore the Monumental Sphinx with your partner! Completing 100% unlocks +30 Rare Gems.
              </p>
              <div className="p-4 rounded-2xl bg-black/45 border border-amber-400/45 space-y-2">
                <div className="flex justify-between text-xs font-bold tabular-nums">
                  <span className="text-amber-200">Monument Restoration</span>
                  <span className="text-emerald-300">{profile.sphinxProgress}%</span>
                </div>
                <div className="h-4 rounded-full bg-black border border-amber-500/40 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${profile.sphinxProgress}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={profile.sphinxClaimed}
                onClick={() => {
                  if (onBuildSphinx()) {
                    audioEngine.play('chest_complete');
                    notify(
                      profile.sphinxProgress + 20 >= 100
                        ? 'Golden Sphinx Completed! Earned +30 Rare Gems!'
                        : 'Contributed sandstone blocks (+20% Sphinx progress)!'
                    );
                  } else {
                    notify('Need 120 Gold Coins to craft Sphinx blocks.');
                  }
                }}
                className="min-h-[48px] px-6 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 disabled:opacity-45 text-[#231002] font-black text-sm cursor-pointer"
              >
                {profile.sphinxClaimed
                  ? 'Golden Sphinx Completed!'
                  : 'Craft Sphinx Blocks (+20% · 120 Coins)'}
              </button>
            </div>
          )}

          {/* 6. ROYAL VAULT */}
          {activeEvent === 'royal_vault' && (
            <div className="space-y-4">
              <h3 className="font-display font-black text-xl text-purple-200">
                Royal Rare Gem Vault
              </h3>
              <p className="text-xs text-amber-100/80">
                Every cleared stage deposits bonus Rare Gems into your Royal Vault!
              </p>
              <div className="p-5 rounded-2xl bg-gradient-to-b from-purple-950/75 to-black/75 border-2 border-purple-400/70 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <RareGemIcon className="w-10 h-10" />
                  <div>
                    <div className="text-2xl font-black text-purple-100 tabular-nums">
                      {profile.royalVaultGems} Rare Gems
                    </div>
                    <div className="text-xs text-purple-200/75">Stored inside Royal Vault</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={profile.royalVaultGems <= 0}
                  onClick={() => {
                    audioEngine.play('victory');
                    onCrackRoyalVault();
                    notify(`Collected ${profile.royalVaultGems} Rare Gems from the Royal Vault!`);
                  }}
                  className="min-h-[46px] px-5 rounded-2xl bg-purple-600 hover:bg-purple-500 disabled:opacity-45 text-white font-black text-sm cursor-pointer"
                >
                  Collect Vault
                </button>
              </div>
            </div>
          )}

          {/* 7. ROCKET RUSH */}
          {activeEvent === 'rocket_rush' && (
            <div className="space-y-4">
              <h3 className="font-display font-black text-xl text-rose-300">
                Rocket Rush · Rapid Unscrew Race
              </h3>
              <p className="text-xs text-amber-100/80 tabular-nums">
                Screws cleared this race: <strong className="text-amber-300">{profile.rocketRushScrews}</strong> / 25 for Tier {profile.rocketRushClaimedTier + 1} Rare Gem Chest!
              </p>
              <div className="h-4 rounded-full bg-black border border-rose-500/45 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-yellow-300 transition-all duration-300"
                  style={{ width: `${Math.min(100, (profile.rocketRushScrews / 25) * 100)}%` }}
                />
              </div>
              <button
                type="button"
                disabled={profile.rocketRushScrews < 15}
                onClick={() => {
                  audioEngine.play('chest_complete');
                  onClaimRocketRush();
                  notify('Claimed Rocket Rush Reward: +14 Rare Gems & +1 Shuffle!');
                }}
                className="min-h-[48px] px-6 rounded-2xl bg-gradient-to-b from-rose-500 to-rose-700 disabled:opacity-45 text-white font-black text-sm cursor-pointer"
              >
                {profile.rocketRushScrews >= 15
                  ? 'Claim Rocket Rush (+14 Rare Gems & +1 Shuffle)'
                  : `Clear ${15 - profile.rocketRushScrews} more screws to unlock`}
              </button>
            </div>
          )}

          {/* 8. SECRET VAULT 3x3 (PLAYABLE MINI-GAME) */}
          {activeEvent === 'secret_vault' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="font-display font-black text-xl text-purple-200">
                    Secret Vault 3x3 Chamber
                  </h3>
                  <p className="text-xs text-amber-100/80 tabular-nums">
                    Tap pharaonic stone tiles to uncover Rare Gems, Boosters &amp; the +18 Gem Jackpot! Picks left:{' '}
                    <strong className="text-amber-300">{profile.secretVaultPicksLeft}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (onResetSecretVault()) {
                      audioEngine.play('booster_shuffle');
                      notify('New Secret Vault 3x3 chamber unlocked! +3 fresh picks.');
                    } else {
                      notify('Need 200 Gold Coins to open a fresh 3x3 chamber.');
                    }
                  }}
                  className="min-h-[42px] px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-black font-black text-xs cursor-pointer"
                >
                  New Chamber (200 Coins)
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
                {profile.secretVaultTiles.map((tile) => (
                  <button
                    key={tile.index}
                    type="button"
                    disabled={tile.revealed || profile.secretVaultPicksLeft <= 0}
                    onClick={() => {
                      audioEngine.play(tile.rewardType === 'jackpot' ? 'victory' : 'chest_complete');
                      onPickSecretVaultTile(tile.index);
                      notify(`Revealed: ${tile.label}!`);
                    }}
                    className={`aspect-square rounded-2xl border-2 p-2 flex flex-col items-center justify-center text-center transition-transform active:scale-95 cursor-pointer disabled:cursor-default ${
                      tile.revealed
                        ? tile.rewardType === 'jackpot'
                          ? 'bg-gradient-to-b from-purple-700 to-amber-700 border-amber-200 text-white'
                          : 'bg-[#22182c] border-purple-400/70 text-amber-100'
                        : 'bg-gradient-to-b from-[#33233d] to-[#1a1124] hover:from-[#432d52] border-amber-400/80 text-amber-300'
                    }`}
                  >
                    {tile.revealed ? (
                      <>
                        {tile.rewardType === 'coins' ? (
                          <GoldCoinIcon className="w-6 h-6 mb-1" />
                        ) : (
                          <RareGemIcon className="w-6 h-6 mb-1" />
                        )}
                        <span className="text-[11px] font-black leading-tight">{tile.label}</span>
                      </>
                    ) : (
                      <>
                        <span className="font-display font-black text-2xl">?</span>
                        <span className="text-[10px] text-amber-200/75">Tap Tile</span>
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
