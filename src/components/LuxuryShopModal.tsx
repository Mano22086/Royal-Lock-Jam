import React, { useMemo, useState } from 'react';
import shopBannerImg from '../assets/images/royal_vault_shop_banner_1795805670029.jpg';
import { audioEngine } from '../game/audioEngine';
import { GOLD_COIN_COSMETICS, ORDERED_BOOSTERS } from '../game/economy';
import { todayIsoDate } from '../game/rng';
import { getDailyPharaohCombo } from '../game/storage';
import type { BoosterType, PlayerProfile } from '../game/types';
import {
  BoosterIcon,
  GoldCoinIcon,
  RareGemIcon,
  ShopBundleArt,
} from './PharaonicIcons';

interface LuxuryShopModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onClaimDailyCombo: (dateStr: string, rareGems: number, coins: number, booster: BoosterType) => void;
  onBuyBoosterWithGems: (type: BoosterType) => boolean;
  onBuyCosmeticWithCoins: (cosmeticId: string) => boolean;
}

const VAULT_PACKS: Array<{
  tier: 1 | 2 | 3 | 4;
  name: string;
  arabicName: string;
  gems: number;
  coins: number;
  boosters: string;
}> = [
  {
    tier: 1,
    name: 'Scarab Starter Vault',
    arabicName: 'خزينة الجعران الملكية',
    gems: 80,
    coins: 1500,
    boosters: '2x Hammer · 2x Magnet',
  },
  {
    tier: 2,
    name: 'Cleopatra Gem Trove',
    arabicName: 'كنز جواهر كليوباترا',
    gems: 220,
    coins: 4000,
    boosters: '4x All Boosters',
  },
  {
    tier: 3,
    name: 'Luxor Grand Treasury',
    arabicName: 'خزينة الأقصر الكبرى',
    gems: 550,
    coins: 10000,
    boosters: '8x All Boosters',
  },
  {
    tier: 4,
    name: 'Pharaoh Imperial Vault',
    arabicName: 'الخزينة الفرعونية العظمى',
    gems: 1400,
    coins: 25000,
    boosters: '20x All Boosters',
  },
];

export const LuxuryShopModal: React.FC<LuxuryShopModalProps> = ({
  profile,
  onClose,
  onClaimDailyCombo,
  onBuyBoosterWithGems,
  onBuyCosmeticWithCoins,
}) => {
  const dateStr = useMemo(() => todayIsoDate(), []);
  const dailyCombo = useMemo(() => getDailyPharaohCombo(dateStr), [dateStr]);
  const alreadyClaimedToday = profile.claimedDailyComboDate === dateStr;
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((c) => (c === msg ? null : c)), 2400);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Royal Luxury Shop"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2.5 sm:p-5"
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-3xl bg-[#160f19] border-2 border-amber-400 shadow-[0_24px_70px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden">
        {/* Opulent Banner Header */}
        <div className="relative h-32 sm:h-40 shrink-0 overflow-hidden border-b border-amber-400/40">
          <img
            src={shopBannerImg}
            alt="Royal Egyptian Luxury Treasure Vault"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#160f19] via-black/45 to-black/30" />

          <div className="absolute top-3 right-3 flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/75 border border-amber-400/60 tabular-nums">
              <GoldCoinIcon className="w-4 h-4" />
              <span className="text-xs font-black text-amber-200">{profile.coins.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/75 border border-purple-400/70 tabular-nums">
              <RareGemIcon className="w-4 h-4" />
              <span className="text-xs font-black text-purple-200">{profile.rareGems}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                audioEngine.play('button_click');
                onClose();
              }}
              aria-label="Close Luxury Shop"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-black/80 border border-amber-400 text-amber-200 font-black cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="absolute bottom-3 left-5">
            <h2 className="font-display font-black text-2xl sm:text-3xl text-amber-300 text-stroke-gold">
              LUXURY PHARAOH SHOP
            </h2>
            <p className="text-xs text-amber-100/85">
              Rare Gems exclusively unlock Boosters &amp; Revives · Gold Coins unlock Royal Cosmetics
            </p>
          </div>
        </div>

        {/* Scrollable Luxury Shop Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {notice && (
            <div className="p-3 rounded-xl bg-purple-950/90 border border-amber-300 text-xs sm:text-sm font-bold text-amber-200 text-center">
              {notice}
            </div>
          )}

          {/* 1. DAILY PHARAOH COMBO (YYYY-MM-DD) */}
          <section className="rounded-2xl bg-gradient-to-r from-[#2b1a10] via-[#24152b] to-[#1a1126] border-2 border-amber-300/80 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <div className="text-xs font-bold text-amber-300 tabular-nums">
                DAILY PHARAOH COMBO · {dailyCombo.date}
              </div>
              <h3 className="font-display font-black text-xl text-white">
                {dailyCombo.title} · <span className="font-arabic">{dailyCombo.arabicTitle}</span>
              </h3>
              <p className="text-xs text-amber-100/80">
                Includes +{dailyCombo.rareGems} Rare Gems, +{dailyCombo.coins} Gold Coins, and +1 Free Booster!
              </p>
            </div>
            <button
              type="button"
              disabled={alreadyClaimedToday}
              onClick={() => {
                audioEngine.play('chest_complete');
                onClaimDailyCombo(
                  dailyCombo.date,
                  dailyCombo.rareGems,
                  dailyCombo.coins,
                  dailyCombo.booster
                );
                showNotice(`Claimed ${dailyCombo.date} Pharaoh Combo!`);
              }}
              className="min-w-[170px] min-h-[48px] px-5 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-600 disabled:from-stone-700 disabled:to-stone-800 disabled:text-stone-400 text-[#231002] font-black text-sm cursor-pointer disabled:cursor-default whitespace-nowrap"
            >
              {alreadyClaimedToday ? `Claimed (${dateStr})` : 'Claim Daily Gift'}
            </button>
          </section>

          {/* 2. HIGH-VALUE REAL-MONEY VAULT PACKS (shop_bundle_1..4 with BLANK PRICE SLOTS!) */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display font-bold text-lg text-amber-200">
                Imperial Vault Packs
              </h3>
              <span className="text-xs text-amber-100/65">
                Storefront billing slots ready
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {VAULT_PACKS.map((pack) => (
                <div
                  key={pack.tier}
                  className="rounded-2xl bg-gradient-to-b from-[#281b31] to-[#17101f] border border-amber-400/65 p-4 flex flex-col items-center text-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="font-display font-black text-sm text-amber-300">
                      {pack.name}
                    </div>
                    <div className="font-arabic text-[11px] text-amber-100/75">
                      {pack.arabicName}
                    </div>
                  </div>

                  <ShopBundleArt tier={pack.tier} />

                  <div className="space-y-1 text-xs tabular-nums">
                    <div className="flex items-center justify-center gap-1.5 font-black text-purple-200">
                      <RareGemIcon className="w-4 h-4" />
                      <span>{pack.gems.toLocaleString()} Rare Gems</span>
                    </div>
                    <div className="flex items-center justify-center gap-1.5 font-bold text-amber-200">
                      <GoldCoinIcon className="w-4 h-4" />
                      <span>{pack.coins.toLocaleString()} Coins</span>
                    </div>
                    <div className="text-[11px] text-amber-100/70">{pack.boosters}</div>
                  </div>

                  {/* INTENTIONALLY BLANK PRICE SLOT UNDER HIGH-VALUE REAL-MONEY VAULT PACKS */}
                  <button
                    type="button"
                    data-testid={`vault-pack-price-slot-${pack.tier}`}
                    aria-label={`${pack.name} storefront price slot`}
                    onClick={() => {
                      audioEngine.play('button_click');
                      showNotice(`${pack.name}: Connect store billing SKU to display regional price.`);
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-700 hover:from-emerald-400 border border-amber-200/80 shadow-inner cursor-pointer"
                  >
                    <span className="sr-only">Price slot</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 3. RARE GEM BOOSTER ARMORY (STRICTLY RARE GEMS ONLY) */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display font-bold text-lg text-purple-200">
                Booster Armory (Rare Gems Only)
              </h3>
              <span className="text-xs text-purple-200/70">
                Ordered 1–4 · Rare Gems Exclusive
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {ORDERED_BOOSTERS.map((b) => (
                <div
                  key={b.type}
                  className="rounded-2xl bg-[#1f1529] border border-purple-400/50 p-3.5 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <BoosterIcon type={b.type} className="w-8 h-8 shrink-0" />
                    <div>
                      <div className="font-bold text-sm text-amber-100">
                        {b.order}. {b.name}
                      </div>
                      <div className="text-[11px] text-emerald-300 tabular-nums">
                        Owned: {profile.boosters[b.type] ?? 0}
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-amber-100/75 leading-snug">{b.description}</p>
                  <button
                    type="button"
                    onClick={() => {
                      if (onBuyBoosterWithGems(b.type)) {
                        audioEngine.play('chest_fill');
                        showNotice(`Purchased +1 ${b.name} with ${b.gemCost} Rare Gems!`);
                      } else {
                        showNotice(`Not enough Rare Gems (need ${b.gemCost}).`);
                      }
                    }}
                    className="w-full min-h-[42px] rounded-xl bg-purple-700 hover:bg-purple-600 border border-purple-300/70 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
                  >
                    <RareGemIcon className="w-4 h-4" />
                    <span>Buy · {b.gemCost} Gems</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 4. GOLD COIN COSMETICS (BOARD FRAMES) */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display font-bold text-lg text-amber-200">
                Royal Board Frames (Gold Coins)
              </h3>
              <span className="text-xs text-amber-100/70">Cosmetic board trims</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {GOLD_COIN_COSMETICS.map((item) => {
                const owned = profile.ownedCosmetics.includes(item.id);
                const equipped = profile.equippedFrame === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#1e1714] border border-amber-500/45 p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-9 h-9 rounded-xl border-2 shrink-0"
                        style={{
                          borderColor: item.previewAccent,
                          backgroundColor: `${item.previewAccent}25`,
                        }}
                      />
                      <div>
                        <div className="font-bold text-xs sm:text-sm text-amber-100">{item.name}</div>
                        <div className="font-arabic text-[11px] text-amber-100/70">
                          {item.arabicName}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onBuyCosmeticWithCoins(item.id)) {
                          audioEngine.play('button_click');
                          showNotice(
                            owned ? `Equipped ${item.name}!` : `Unlocked & equipped ${item.name}!`
                          );
                        } else {
                          showNotice(`Need ${item.coinCost} Gold Coins.`);
                        }
                      }}
                      className={`w-full min-h-[42px] rounded-xl font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer tabular-nums ${
                        equipped
                          ? 'bg-emerald-800 border border-emerald-300 text-emerald-100'
                          : owned
                          ? 'bg-amber-900/70 border border-amber-400 text-amber-100'
                          : 'bg-amber-600 hover:bg-amber-500 text-black'
                      }`}
                    >
                      {equipped ? (
                        <span>Equipped</span>
                      ) : owned ? (
                        <span>Equip Frame</span>
                      ) : (
                        <>
                          <GoldCoinIcon className="w-4 h-4" />
                          <span>{item.coinCost.toLocaleString()} Coins</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
