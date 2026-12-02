'use client';

import React, { useState } from 'react';
import { getApiErrorMessage } from '@/services/api-client';
import { Mic, Check } from 'lucide-react';
import { UserAvatar } from '@/components/ui/UserAvatar';
import type { PlayerProfile } from '../types/squad.types';

const colorStyles = {
  cyan: {
    border: 'border-gt-cyan/35',
    badge: 'bg-gt-cyan/10 text-gt-cyan border-gt-cyan/35',
    dot: 'bg-gt-cyan',
    glowHover: 'hover:border-[#384C68]',
    text: 'text-gt-cyan',
  },
  magenta: {
    border: 'border-gt-magenta/35',
    badge: 'bg-gt-magenta/10 text-gt-magenta border-gt-magenta/35',
    dot: 'bg-gt-magenta',
    glowHover: 'hover:border-[#384C68]',
    text: 'text-gt-magenta',
  },
  green: {
    border: 'border-gt-green/35',
    badge: 'bg-gt-green/10 text-gt-green border-gt-green/35',
    dot: 'bg-gt-green',
    glowHover: 'hover:border-[#384C68]',
    text: 'text-gt-green',
  },
  red: {
    border: 'border-gt-red/35',
    badge: 'bg-gt-red/10 text-gt-red border-gt-red/35',
    dot: 'bg-gt-red',
    glowHover: 'hover:border-[#384C68]',
    text: 'text-gt-red',
  },
  yellow: {
    border: 'border-gt-yellow/35',
    badge: 'bg-gt-yellow/10 text-gt-yellow border-gt-yellow/35',
    dot: 'bg-gt-yellow',
    glowHover: 'hover:border-[#384C68]',
    text: 'text-gt-yellow',
  },
  purple: {
    border: 'border-gt-purple/35',
    badge: 'bg-gt-purple/10 text-gt-purple border-gt-purple/35',
    dot: 'bg-gt-purple',
    glowHover: 'hover:border-[#384C68]',
    text: 'text-gt-purple',
  },
  orange: {
    border: 'border-gt-orange/35',
    badge: 'bg-gt-orange/10 text-gt-orange border-gt-orange/35',
    dot: 'bg-gt-orange',
    glowHover: 'hover:border-[#384C68]',
    text: 'text-gt-orange',
  },
  blue: {
    border: 'border-gt-blue/35',
    badge: 'bg-gt-blue/10 text-gt-blue border-gt-blue/35',
    dot: 'bg-gt-blue',
    glowHover: 'hover:border-[#384C68]',
    text: 'text-gt-blue',
  },
};

interface PlayerCardComponentProps {
  player: PlayerProfile;
  isAlreadyInvited?: boolean;
  onInvite?: (playerId: string) => Promise<{ success?: boolean; message?: string } | void> | unknown;
}

export const PlayerCard: React.FC<PlayerCardComponentProps> = ({
  player,
  isAlreadyInvited = false,
  onInvite,
}) => {
  const [invited, setInvited] = useState(false);
  const [sendingInvite, setSendingInvite] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const currentStyle = colorStyles[player.accentColor] || colorStyles.cyan;
  const isSent = Boolean(isAlreadyInvited || invited);

  const handleInvite = async () => {
    if (isSent || sendingInvite) return;
    setSendingInvite(true);
    setInviteError(null);
    try {
      if (onInvite) {
        const res = await onInvite(player.id);
        if (res && typeof res === 'object' && 'success' in res && res.success === false) {
          setInviteError(
            'message' in res && typeof res.message === 'string' && res.message
              ? res.message
              : 'Không thể gửi lời mời.'
          );
          return;
        }
      }
      setInvited(true);
    } catch (err: unknown) {
      setInviteError(getApiErrorMessage(err, 'Vui lòng đăng nhập để gửi lời mời'));
    } finally {
      setSendingInvite(false);
    }
  };

  return (
    <div className={`relative bg-[#111C2E] border border-[#29384D] rounded-xl p-5 flex flex-col gap-4 transition-colors duration-150 ${currentStyle.glowHover} group`}>
      {/* Header Row */}
      <div className="flex justify-between items-start gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <UserAvatar
            username={player.username}
            avatarUrl={player.avatarUrl}
            avatarDecoration={player.avatarDecoration}
            isPremium={Boolean(player.isPremium)}
            fallbackClassName={`bg-[#0B1220] ${currentStyle.border} ${currentStyle.text}`}
            size="lg"
            shape="rounded"
          />

          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="font-heading font-semibold text-base text-white group-hover:text-gt-cyan transition-colors truncate">
                {player.username}
              </h3>
              <span className="font-mono text-[11px] text-gt-text-dim shrink-0">[{player.timezone}]</span>
            </div>

            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-sans text-xs text-gt-text-dim font-medium">{player.game}</span>
              <span className="text-gt-border-bright text-xs">•</span>
              <span className="font-sans text-xs flex items-center gap-1.5 text-gt-text">
                <span className={`w-1.5 h-1.5 rounded-full ${currentStyle.dot}`}></span>
                {player.rank}
              </span>
            </div>
          </div>
        </div>

        <span className={`font-mono text-[11px] font-medium px-2 py-0.5 border ${currentStyle.badge} rounded-md shrink-0`}>
          {player.status}
        </span>
      </div>

      {/* Description */}
      <p className="text-sm text-gt-text-dim leading-relaxed line-clamp-2 min-h-[42px] break-words [overflow-wrap:anywhere] group-hover:text-gt-text transition-colors">
        {player.description}
      </p>

      {/* Roles & Tags */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {player.roles.map((role, idx) => (
          <span
            key={idx}
            className="px-2.5 py-1 bg-[#0B1220] border border-[#29384D] text-gt-text font-mono text-[11px] rounded-md"
          >
            {role}
          </span>
        ))}

        {player.micAvailable && (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-gt-green/10 border border-gt-green/30 text-gt-green font-mono text-[11px] rounded-md">
            <Mic size={11} />
            <span>Mic</span>
          </span>
        )}
      </div>

      {player.secondaryGames && player.secondaryGames.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-gt-text-dim">
          <span>Game phụ:</span>
          {player.secondaryGames.map((sg) => (
            <span
              key={sg}
              className="px-2 py-0.5 rounded-md bg-gt-cyan/10 border border-gt-cyan/30 text-gt-cyan"
            >
              {sg}
            </span>
          ))}
        </div>
      )}

      {inviteError && (
        <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-2.5 py-1.5 text-xs text-rose-300">
          {inviteError}
        </div>
      )}

      {/* Card Footer */}
      <div className="mt-auto pt-4 border-t border-[#29384D]/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-gt-cyan"></span>
            <span className="font-semibold text-white">{player.repScore.toFixed(1)}</span>
            <span className="text-[11px] text-gt-text-dim">Uy tín</span>
          </div>

          <span className="text-gt-border-bright">•</span>

          <div className="text-gt-text-dim text-xs">
            {player.winRate} <span className="opacity-70">WR</span>
          </div>
        </div>

        <button
          type="button"
          disabled={isSent || sendingInvite}
          onClick={handleInvite}
          className={`px-3.5 py-1.5 border font-sans text-xs font-semibold rounded-lg transition-colors duration-150 ${
            isSent
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 cursor-default'
              : 'border-gt-cyan/70 text-gt-cyan hover:bg-gt-cyan hover:text-black active:scale-[0.98] cursor-pointer disabled:opacity-50'
          }`}
        >
          {isSent ? (
            <span className="flex items-center gap-1">
              <Check size={12} /> Đã gửi lời mời
            </span>
          ) : sendingInvite ? (
            'Đang gửi...'
          ) : (
            'Mời đội'
          )}
        </button>
      </div>
    </div>
  );
};
