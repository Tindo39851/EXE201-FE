'use client';

import React from 'react';
import { MicOff, Volume2, VolumeX, Crown, UserMinus, LoaderCircle } from 'lucide-react';
import type { VoiceMember } from '../types/voice.types';

export type PlayerSlotDensity = 'solo' | 'duo' | 'quad' | 'medium' | 'compact';

interface PlayerSlotProps {
  member?: VoiceMember | null;
  isEmpty?: boolean;
  density?: PlayerSlotDensity;
  canKick?: boolean;
  isKicking?: boolean;
  onKick?: () => void;
  onOpenProfile?: () => void;
}

const DENSITY_STYLES: Record<
  PlayerSlotDensity,
  {
    card: string;
    avatar: string;
    name: string;
    meta: string;
    muteBadge: string;
    deafenBadge: string;
    muteIcon: string;
  }
> = {
  solo: {
    card: 'min-h-[300px] sm:min-h-[360px] w-full max-w-[460px] p-6',
    avatar: 'w-28 h-28 text-4xl',
    name: 'text-lg',
    meta: 'text-xs',
    muteBadge: '-bottom-1 -right-1 p-1.5',
    deafenBadge: '-bottom-1 -left-1 p-1.5',
    muteIcon: 'w-4 h-4',
  },
  duo: {
    card: 'min-h-[260px] sm:min-h-[310px] w-full p-5',
    avatar: 'w-24 h-24 text-3xl',
    name: 'text-base',
    meta: 'text-xs',
    muteBadge: '-bottom-1 -right-1 p-1.5',
    deafenBadge: '-bottom-1 -left-1 p-1.5',
    muteIcon: 'w-4 h-4',
  },
  quad: {
    card: 'min-h-[210px] sm:min-h-[240px] w-full p-4',
    avatar: 'w-20 h-20 text-2xl',
    name: 'text-sm',
    meta: 'text-[11px]',
    muteBadge: '-bottom-1 -right-1 p-1',
    deafenBadge: '-bottom-1 -left-1 p-1',
    muteIcon: 'w-3.5 h-3.5',
  },
  medium: {
    card: 'min-h-[180px] w-full p-4',
    avatar: 'w-16 h-16 text-xl',
    name: 'text-sm',
    meta: 'text-[11px]',
    muteBadge: '-bottom-0.5 -right-0.5 p-1',
    deafenBadge: '-bottom-0.5 -left-0.5 p-1',
    muteIcon: 'w-3 h-3',
  },
  compact: {
    card: 'min-h-[156px] w-full p-3',
    avatar: 'w-14 h-14 text-lg',
    name: 'text-xs',
    meta: 'text-[10px]',
    muteBadge: '-bottom-0.5 -right-0.5 p-1',
    deafenBadge: '-bottom-0.5 -left-0.5 p-1',
    muteIcon: 'w-3 h-3',
  },
};

export const PlayerSlot: React.FC<PlayerSlotProps> = ({
  member,
  isEmpty,
  density = 'medium',
  canKick = false,
  isKicking = false,
  onKick,
  onOpenProfile,
}) => {
  if (isEmpty || !member) {
    return null;
  }

  const isCurrentUser = member.isCurrentUser || member.username === 'YOU';
  const isHost = member.isHost;
  const size = DENSITY_STYLES[density];

  return (
    <div
      role="group"
      aria-label={`${member.username}, micro ${member.muted ? 'đang tắt' : 'đang bật'}, loa ${member.deafened ? 'đang tắt' : 'đang bật'}`}
      className={`relative rounded-2xl flex flex-col items-center justify-between transition-all duration-300 ${size.card} ${
        member.isSpeaking ? 'ring-2 ring-emerald-400/70' : ''
      } ${
        isCurrentUser
          ? 'bg-[#111C2E] border-2 border-gt-cyan shadow-[0_0_24px_rgba(34,211,238,0.22)]'
          : isHost
          ? 'bg-[#111C2E] border-2 border-amber-400/80 shadow-[0_0_20px_rgba(251,191,36,0.18)]'
          : 'bg-[#111C2E]/90 border border-gray-800/80 hover:border-gray-700'
      }`}
    >
      {/* Top badges / status */}
      <div className="w-full flex items-center justify-between gap-2 min-h-[24px]">
        <div className="flex min-w-0 items-center gap-1">
          {isHost && (
            <span
              title="Chủ phòng"
              className="flex items-center gap-1 text-[10px] font-mono font-semibold text-amber-300 bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-500/30"
            >
              <Crown className="w-3 h-3 fill-current" />
              <span className="hidden sm:inline">CHỦ PHÒNG</span>
            </span>
          )}
          {member.isSpeaking && (
            <span className="flex items-center gap-1 text-[10px] font-mono font-semibold text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-500/40">
              <Volume2 className="w-3 h-3 animate-pulse" />
              <span className="hidden lg:inline">ĐANG NÓI</span>
            </span>
          )}
          {!isHost && !member.isSpeaking && <span />}
        </div>

        {isCurrentUser && (
          <span className="text-[10px] font-orbitron font-bold text-gt-cyan bg-cyan-950/80 px-2 py-0.5 rounded-full border border-gt-cyan/50 tracking-wider">
            BẠN
          </span>
        )}
        {canKick && (
          <button
            type="button"
            disabled={isKicking}
            onClick={onKick}
            title={`Mời ${member.username} ra khỏi phòng`}
            aria-label={`Mời ${member.username} ra khỏi phòng`}
            className="ml-auto inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-950/40 px-2 py-0.5 text-[10px] font-mono font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
          >
            {isKicking ? <LoaderCircle className="w-3 h-3 animate-spin" /> : <UserMinus className="w-3 h-3" />}
            <span>KICK</span>
          </button>
        )}
      </div>

      {/* Avatar Circle */}
      <button
        type="button"
        onClick={() => onOpenProfile?.()}
        aria-disabled={!onOpenProfile}
        aria-label={onOpenProfile ? `Mở hồ sơ ${member.username}` : undefined}
        className={`relative z-10 my-3 rounded-full pointer-events-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gt-cyan ${onOpenProfile ? 'cursor-pointer' : 'cursor-default'}`}
      >
        <div
          className={`rounded-full flex items-center justify-center font-orbitron font-bold transition-all duration-300 ${size.avatar} ${
            member.isSpeaking
              ? 'border-2 border-emerald-400 bg-emerald-950/25 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.4)]'
              : isCurrentUser
              ? 'border-2 border-gt-cyan bg-cyan-950/20 text-gt-cyan shadow-[0_0_18px_rgba(34,211,238,0.3)]'
              : isHost
              ? 'border-2 border-amber-400 bg-amber-950/30 text-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.3)]'
              : 'border border-gray-700 bg-gray-900 text-gray-200'
          }`}
        >
          {member.avatarLetter || member.username[0].toUpperCase()}
        </div>

        {/* Muted Icon Badge */}
        {member.muted && (
          <div
            title="Micro đang tắt"
            className={`absolute bg-rose-600 text-white rounded-full shadow-md border border-[#111C2E] ${size.muteBadge}`}
          >
            <MicOff className={size.muteIcon} />
          </div>
        )}
        {member.deafened && (
          <div
            title="Loa đang tắt"
            className={`absolute bg-amber-600 text-white rounded-full shadow-md border border-[#111C2E] ${size.deafenBadge}`}
          >
            <VolumeX className={size.muteIcon} />
          </div>
        )}
        {isHost && (
          <div
            title="Chủ phòng"
            className="absolute -right-2 -top-2 rounded-full border border-amber-400 bg-amber-950 p-1.5 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.45)]"
          >
            <Crown className="h-4 w-4 fill-current" />
          </div>
        )}
      </button>

      {/* User Info */}
      <div className="text-center w-full">
        <h4 className={`font-orbitron font-bold tracking-wide text-white truncate ${size.name}`}>
          {member.username}
        </h4>
        <div className={`flex items-center justify-center gap-1.5 font-mono text-gray-400 mt-1 ${size.meta}`}>
          <span>{member.connectionQuality || member.role || 'Thành viên'}</span>
          <span>·</span>
          <span className="text-gray-300">{member.rank || 'Chưa xếp hạng'}</span>
        </div>
      </div>

    </div>
  );
};
