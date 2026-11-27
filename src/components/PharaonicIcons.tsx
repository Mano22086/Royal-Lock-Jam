import React from 'react';
import type { BoosterType, EventId, ScrewColor } from '../game/types';
import { SCREW_PALETTE } from '../game/spriteFactory';

export const RoyalLogoEmblem: React.FC<{ className?: string }> = ({ className = 'w-full max-w-[440px]' }) => (
  <svg
    viewBox="0 0 520 170"
    className={className}
    role="img"
    aria-label="Royal Lock Jam"
  >
    <defs>
      <linearGradient id="goldPlaque" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fff7c2" />
        <stop offset="35%" stopColor="#f5be3b" />
        <stop offset="72%" stopColor="#c57f14" />
        <stop offset="100%" stopColor="#7a4506" />
      </linearGradient>
      <linearGradient id="lapisPanel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1b3a7a" />
        <stop offset="50%" stopColor="#0e2048" />
        <stop offset="100%" stopColor="#181232" />
      </linearGradient>
      <filter id="emblemShadow" x="-10%" y="-10%" width="120%" height="130%">
        <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000000" floodOpacity="0.65" />
      </filter>
    </defs>

    {/* Winged Solar Crest */}
    <g filter="url(#emblemShadow)">
      <path
        d="M80 42 C135 18 190 16 260 28 C330 16 385 18 440 42 C398 54 352 54 260 44 C168 54 122 54 80 42 Z"
        fill="url(#goldPlaque)"
        stroke="#432305"
        strokeWidth="3"
      />
      {/* Central Scarab Jewel */}
      <circle cx="260" cy="30" r="18" fill="#172554" stroke="url(#goldPlaque)" strokeWidth="4" />
      <polygon points="260,17 271,30 260,43 249,30" fill="#22d3ee" stroke="#e0f2fe" strokeWidth="1.5" />

      {/* Main Pharaonic Plaque */}
      <path
        d="M36 56 L484 56 L502 98 L478 148 L42 148 L18 98 Z"
        fill="url(#lapisPanel)"
        stroke="url(#goldPlaque)"
        strokeWidth="5"
      />
      <path
        d="M46 66 L474 66 L488 98 L468 138 L52 138 L32 98 Z"
        fill="none"
        stroke="rgba(254,240,138,0.45)"
        strokeWidth="1.5"
      />

      {/* Corner Ruby & Emerald Rivets */}
      <circle cx="52" cy="102" r="7" fill="#e11d48" stroke="#fde68a" strokeWidth="2" />
      <circle cx="468" cy="102" r="7" fill="#10b981" stroke="#fde68a" strokeWidth="2" />

      {/* Carved Gold Title Typography */}
      <text
        x="260"
        y="108"
        textAnchor="middle"
        fill="url(#goldPlaque)"
        stroke="#2a1302"
        strokeWidth="5"
        paintOrder="stroke fill"
        style={{
          fontFamily: "'Cinzel', Georgia, serif",
          fontWeight: 900,
          fontSize: '42px',
          letterSpacing: '3px',
        }}
      >
        ROYAL LOCK JAM
      </text>
      <text
        x="260"
        y="132"
        textAnchor="middle"
        fill="#fde68a"
        style={{
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          fontWeight: 700,
          fontSize: '12px',
          letterSpacing: '4px',
        }}
      >
        PHARAONIC 3D SCREW SANCTUARY
      </text>
    </g>
  </svg>
);

export const GoldCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <circle cx="14" cy="14" r="12.5" fill="#92400e" stroke="#451a03" strokeWidth="1.5" />
    <circle cx="14" cy="13.2" r="10.8" fill="#fbbf24" stroke="#fef08a" strokeWidth="1.5" />
    <circle cx="14" cy="13.2" r="7.5" fill="none" stroke="#b45309" strokeWidth="1.4" />
    <path d="M14 8.2 L16.2 13.2 L14 18.2 L11.8 13.2 Z" fill="#fef3c7" />
  </svg>
);

export const RareGemIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <polygon
      points="14,2 24,10 19.5,25.5 8.5,25.5 4,10"
      fill="#7c3aed"
      stroke="#1e1b4b"
      strokeWidth="1.6"
    />
    <polygon points="14,3.5 22,10.5 14,15 6,10.5" fill="#c084fc" />
    <polygon points="14,3.5 18.5,10.5 14,14 9.5,10.5" fill="#e9d5ff" />
    <polygon points="6,10.5 14,15 9.2,24" fill="#6d28d9" />
    <polygon points="22,10.5 14,15 18.8,24" fill="#9333ea" />
    <circle cx="11" cy="8" r="1.4" fill="#ffffff" />
  </svg>
);

export const HeartIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <path
      d="M14 24.5 C14 24.5 3.5 17.8 3.5 10.4 C3.5 6.8 6.4 4.2 9.7 4.2 C11.8 4.2 13.2 5.3 14 6.8 C14.8 5.3 16.2 4.2 18.3 4.2 C21.6 4.2 24.5 6.8 24.5 10.4 C24.5 17.8 14 24.5 14 24.5 Z"
      fill="#e11d48"
      stroke="#4c0519"
      strokeWidth="1.6"
    />
    <path
      d="M8.5 8.2 C7.3 8.8 6.7 10 6.8 11.4"
      fill="none"
      stroke="#fda4af"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const VictoryStarIcon: React.FC<{ filled?: boolean; className?: string }> = ({
  filled = true,
  className = 'w-12 h-12',
}) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <polygon
      points="24,4 30,16.5 44,18.2 33.8,27.8 36.4,41.6 24,34.8 11.6,41.6 14.2,27.8 4,18.2 18,16.5"
      fill={filled ? '#fbbf24' : '#33271e'}
      stroke={filled ? '#fef08a' : '#574232'}
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    {filled && (
      <polygon
        points="24,9 28,17.5 37,18.8 30.5,24.8 32,33.5 24,29"
        fill="rgba(255,255,255,0.28)"
      />
    )}
  </svg>
);

export const ColoredChestArt: React.FC<{
  color: ScrewColor;
  filled: number;
  pulse?: boolean;
}> = ({ color, filled, pulse }) => {
  const pal = SCREW_PALETTE[color];
  return (
    <div
      className={`relative flex flex-col items-center transition-transform duration-200 ${
        pulse ? 'scale-110' : 'scale-100'
      }`}
    >
      <svg viewBox="0 0 96 68" className="w-[82px] h-[58px] sm:w-[92px] sm:h-[64px] drop-shadow-[0_5px_8px_rgba(0,0,0,0.65)]">
        {/* Chest Lid */}
        <path
          d="M10 22 Q48 4 86 22 L86 30 L10 30 Z"
          fill={pal.main}
          stroke="#f5c451"
          strokeWidth="3"
        />
        {/* Chest Body */}
        <rect
          x="10"
          y="28"
          width="76"
          height="34"
          rx="8"
          fill={pal.dark}
          stroke="#f5c451"
          strokeWidth="3"
        />
        {/* Gold Center Clasp */}
        <rect x="42" y="21" width="12" height="14" rx="3" fill="#fde047" stroke="#78350f" strokeWidth="1.5" />
        {/* 3 Screw Sockets inside chest */}
        {[0, 1, 2].map((slotIdx) => {
          const cx = 26 + slotIdx * 22;
          const isOccupied = slotIdx < filled;
          return (
            <g key={slotIdx}>
              <circle
                cx={cx}
                cy="47"
                r="8.5"
                fill={isOccupied ? pal.main : '#160d0a'}
                stroke={isOccupied ? pal.rim : '#785a3a'}
                strokeWidth="2"
              />
              {isOccupied && (
                <path
                  d={`M${cx - 4} 47 L${cx + 4} 47 M${cx} 43 L${cx} 51`}
                  stroke="#1c0d04"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}
      </svg>
      <span className="mt-0.5 text-[11px] font-bold tracking-wide text-amber-100 tabular-nums text-stroke-dark">
        {filled}/3 · {pal.label}
      </span>
    </div>
  );
};

export const BufferSocketArt: React.FC<{
  screwColor: ScrewColor | null;
  isExtra?: boolean;
}> = ({ screwColor, isExtra }) => {
  const pal = screwColor ? SCREW_PALETTE[screwColor] : null;
  return (
    <div
      className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center border-2 shadow-inner transition-transform duration-150 ${
        isExtra
          ? 'border-amber-300 bg-[#2a1d0c]'
          : 'border-[#9c7238] bg-[#181116]'
      }`}
    >
      <div className="w-8 h-8 rounded-full bg-[#090609] shadow-[inset_0_3px_6px_rgba(0,0,0,0.9)] flex items-center justify-center">
        {pal && (
          <svg viewBox="0 0 36 36" className="w-8 h-8 drop-shadow">
            <circle cx="18" cy="18" r="14" fill={pal.main} stroke={pal.rim} strokeWidth="2.4" />
            <path
              d="M12 18 L24 18 M18 12 L18 24"
              stroke="#1f0d06"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="13" cy="13" r="2.2" fill="rgba(255,255,255,0.75)" />
          </svg>
        )}
      </div>
    </div>
  );
};

export const BoosterIcon: React.FC<{ type: BoosterType; className?: string }> = ({
  type,
  className = 'w-7 h-7',
}) => {
  switch (type) {
    case 'extra_hole':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="12" fill="#2c1d0d" stroke="#fbbf24" strokeWidth="2.6" />
          <circle cx="16" cy="16" r="6" fill="#09070a" stroke="#fde68a" strokeWidth="1.5" />
          <path d="M23 5 V13 M19 9 H27" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'hammer':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="14" y="12" width="4.5" height="17" rx="2" fill="#a16207" stroke="#451a03" strokeWidth="1.4" transform="rotate(-35 16 20)" />
          <rect x="6" y="4" width="18" height="9" rx="3" fill="#fbbf24" stroke="#451a03" strokeWidth="1.8" transform="rotate(-35 15 9)" />
          <path d="M23 11 L28 8 M24 16 L29 15" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'magnet':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M8 7 V17 A8 8 0 0 0 24 17 V7"
            fill="none"
            stroke="#e11d48"
            strokeWidth="5.5"
            strokeLinecap="butt"
          />
          <rect x="5" y="5" width="6" height="5" fill="#fde047" stroke="#451a03" strokeWidth="1" />
          <rect x="21" y="5" width="6" height="5" fill="#fde047" stroke="#451a03" strokeWidth="1" />
          <circle cx="16" cy="24" r="3" fill="#22d3ee" />
        </svg>
      );
    case 'shuffle':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M5 11 H11 L20 21 H26 M23 18 L27 21 L23 24"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M5 21 H11 L20 11 H26 M23 8 L27 11 L23 14"
            fill="none"
            stroke="#fde047"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

export const EventBadgeIcon: React.FC<{ id: EventId; className?: string }> = ({
  id,
  className = 'w-6 h-6',
}) => {
  switch (id) {
    case 'lava_quest':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <path d="M14 3 C18 9 22 12 22 17.5 A8 8 0 1 1 6 17.5 C6 13 10 9 14 3 Z" fill="#f97316" stroke="#7c2d12" strokeWidth="1.5" />
          <path d="M14 10 C16 13 18 15 18 18 A4 4 0 1 1 10 18 C10 15 12 13 14 10 Z" fill="#fde047" />
        </svg>
      );
    case 'card_album':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <rect x="4" y="6" width="14" height="18" rx="2.5" fill="#7c3aed" stroke="#e9d5ff" strokeWidth="1.5" transform="rotate(-8 11 15)" />
          <rect x="10" y="4" width="14" height="18" rx="2.5" fill="#fbbf24" stroke="#451a03" strokeWidth="1.5" transform="rotate(6 17 13)" />
          <polygon points="17,9 20,13 17,17 14,13" fill="#22d3ee" />
        </svg>
      );
    case 'teams':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <path d="M14 3 L24 7 V14 C24 20 19.5 23.8 14 26 C8.5 23.8 4 20 4 14 V7 Z" fill="#2563eb" stroke="#fde047" strokeWidth="1.8" />
          <circle cx="14" cy="12" r="3" fill="#fef08a" />
          <path d="M9.5 19 C10.5 16.5 17.5 16.5 18.5 19" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'nile_league':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <path d="M8 5 H20 V12 A6 6 0 0 1 8 12 Z" fill="#fbbf24" stroke="#78350f" strokeWidth="1.5" />
          <path d="M14 18 V22 M10 23 H18" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M8 7 H4 V10 A3 3 0 0 0 8 12 M20 7 H24 V10 A3 3 0 0 1 20 12" fill="none" stroke="#fbbf24" strokeWidth="2" />
        </svg>
      );
    case 'coop_sphinx':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <polygon points="14,4 25,22 3,22" fill="#d97706" stroke="#fef08a" strokeWidth="1.6" />
          <polygon points="14,9 20,20 8,20" fill="#fbbf24" />
          <circle cx="14" cy="15" r="2.2" fill="#10b981" />
        </svg>
      );
    case 'royal_vault':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <rect x="4" y="7" width="20" height="16" rx="3" fill="#92400e" stroke="#fde047" strokeWidth="1.8" />
          <circle cx="14" cy="15" r="4" fill="#fbbf24" stroke="#451a03" strokeWidth="1.5" />
          <circle cx="14" cy="15" r="1.5" fill="#7c3aed" />
        </svg>
      );
    case 'rocket_rush':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <path d="M14 3 C18 7 20 12 19 18 L9 18 C8 12 10 7 14 3 Z" fill="#e11d48" stroke="#fef08a" strokeWidth="1.5" />
          <circle cx="14" cy="11" r="2.4" fill="#38bdf8" />
          <path d="M11 19 L14 25 L17 19" fill="#fbbf24" />
        </svg>
      );
    case 'secret_vault':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <rect x="4" y="4" width="20" height="20" rx="3" fill="#1e1b4b" stroke="#c084fc" strokeWidth="1.8" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={7 + c * 5}
                y={7 + r * 5}
                width="3.6"
                height="3.6"
                rx="0.8"
                fill={r === 1 && c === 1 ? '#fde047' : '#a855f7'}
              />
            ))
          )}
        </svg>
      );
  }
};

export const ShopBundleArt: React.FC<{ tier: 1 | 2 | 3 | 4 }> = ({ tier }) => {
  const accent =
    tier === 1 ? '#38bdf8' : tier === 2 ? '#10b981' : tier === 3 ? '#c084fc' : '#fbbf24';
  return (
    <svg viewBox="0 0 110 76" className="w-24 h-16 drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]" aria-hidden="true">
      <ellipse cx="55" cy="64" rx="42" ry="8" fill="rgba(0,0,0,0.45)" />
      <rect x="18" y="28" width="74" height="34" rx="8" fill="#5c2d0c" stroke="#fbbf24" strokeWidth="3" />
      <path d="M16 30 Q55 6 94 30 Z" fill="#854d0e" stroke="#fde047" strokeWidth="3" />
      {/* Overflowing Rare Gems */}
      <polygon points="40,30 48,18 56,30 48,38" fill="#a855f7" stroke="#f3e8ff" strokeWidth="1.4" />
      <polygon points="56,30 65,16 74,30 65,38" fill={accent} stroke="#ffffff" strokeWidth="1.4" />
      <polygon points="28,32 35,22 42,32 35,38" fill="#fbbf24" stroke="#fef9c3" strokeWidth="1.4" />
      <rect x="49" y="34" width="12" height="12" rx="3" fill="#fde047" stroke="#451a03" strokeWidth="1.5" />
    </svg>
  );
};
