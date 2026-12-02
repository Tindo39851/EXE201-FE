'use client';

import React from 'react';
import { Wifi, Users, MicOff, Lock, KeyRound } from 'lucide-react';
import type { VoiceRoom, VoiceMember } from '../types/voice.types';

interface RoomCardProps {
  room: VoiceRoom;
  canBypassLock?: boolean;
  onJoin: (room: VoiceRoom) => void;
}

export const RoomCard: React.FC<RoomCardProps> = ({ room, canBypassLock = false, onJoin }) => {
  const isFull = room.onlineCount >= room.capacity;
  const lockedForUser = Boolean(room.isLocked && !canBypassLock);
  const fillPercentage = Math.min(100, Math.round((room.onlineCount / room.capacity) * 100));

  // Determine tag style colors
  const getTagStyle = (tag: string) => {
    switch (tag) {
      case 'Diamond Rank':
      case 'Diamond':
      case 'Kim Cương':
      case 'Ascendant':
      case 'Emerald':
      case 'Tinh Anh':
      case 'Bạch Kim':
      case 'Platinum':
        return 'bg-cyan-950/40 text-cyan-400 border-cyan-500/30';
      case 'Casual':
      case 'Đấu thường':
      case 'Sinh Tồn (BR)':
        return 'bg-emerald-950/40 text-emerald-400 border-emerald-500/30';
      case 'Climbing':
      case 'Leo Rank':
      case 'Leo Rank (Climbing)':
      case 'Heroic Ranked':
      case 'Heroic':
      case 'Elite Heroic':
        return 'bg-rose-950/40 text-rose-400 border-rose-500/30';
      case 'Clan Internal':
      case 'Master':
      case 'Elite Master':
      case 'Cao Thủ':
      case 'Đại Cao Thủ':
      case 'Chiến Tướng':
      case 'Chiến Thần':
      case 'Grandmaster':
      case 'Radiant':
      case 'Challenger':
      case 'Thách Đấu':
        return 'bg-amber-950/40 text-amber-400 border-amber-500/30 shadow-[0_0_8px_rgba(251,191,36,0.2)]';
      case 'Rank Tryhard':
      case 'Immortal':
      case 'Tryhard':
      case 'Booyah Tryhard':
        return 'bg-purple-950/40 text-purple-400 border-purple-500/30';
      case 'Tất cả rank':
      case 'All Ranks':
        return 'bg-blue-950/40 text-blue-400 border-blue-500/30';
      default:
        return 'bg-gray-800/40 text-gray-300 border-gray-700/50';
    }
  };

  // Determine progress bar color
  const getProgressBarColor = () => {
    if (isFull) return 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]';
    if (fillPercentage >= 75) return 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]';
    return 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.4)]';
  };

  // Build slot items up to room capacity (clamped to max 8 for clean card display)
  const displayCapacity = Math.min(room.capacity, 8);
  const slots: (VoiceMember | null)[] = [];
  for (let i = 0; i < displayCapacity; i++) {
    slots.push(room.members[i] || null);
  }

  const displayRank = room.rankRequirement || room.tag;

  return (
    <div className="group relative bg-[#111C2E]/90 border border-gray-800/80 hover:border-gt-cyan/50 rounded-xl p-5 transition-all duration-300 hover:shadow-[0_8px_30px_rgba(0,0,0,0.6)] flex flex-col justify-between">
      {/* Top Header: Title, Member Counter & Ping */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <h3 className="font-orbitron font-semibold text-white text-base tracking-wide truncate group-hover:text-gt-cyan transition-colors min-w-0">
            {room.name}
          </h3>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-mono font-semibold tabular-nums ${
                isFull
                  ? 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                  : fillPercentage >= 75
                  ? 'bg-amber-950/40 border-amber-500/40 text-amber-300'
                  : 'bg-[#0B1220] border-gray-800 text-gray-200'
              }`}
            >
              <Users className="w-3 h-3 text-gt-cyan" />
              {room.onlineCount}/{room.capacity}
            </span>
            <div className="flex items-center gap-1 text-[11px] font-mono text-emerald-400">
              <Wifi className="w-3.5 h-3.5" />
              <span>{room.ping}ms</span>
            </div>
          </div>
        </div>

        {/* Badges: Tag, Play Mode & Visibility */}
        <div className="flex items-center gap-2 mb-6 flex-wrap">
          <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${getTagStyle(displayRank)}`}>
            {displayRank}
          </span>
          {room.playMode && (
            <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${getTagStyle(room.playMode)}`}>
              {room.playMode}
            </span>
          )}
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-gray-400">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                room.visibility === 'Public' ? 'bg-emerald-400 shadow-[0_0_6px_#10b981]' : 'bg-amber-400'
              }`}
            />
            <span>
              {room.visibility === 'Public'
                ? 'Công khai'
                : room.visibility === 'Clan Only'
                ? 'Chỉ Clan'
                : room.visibility === 'Private'
                ? 'Riêng tư'
                : room.visibility}
            </span>
          </div>
          {room.isLocked && (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-amber-500/40 bg-amber-950/40 text-amber-300">
              <Lock className="w-2.5 h-2.5" />
              Đã khóa
            </span>
          )}
          {room.hasPassword && (
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-cyan-500/40 bg-cyan-950/40 text-cyan-300">
              <KeyRound className="w-2.5 h-2.5" />
              Mật khẩu
            </span>
          )}
        </div>

        {(room.personalityTags?.length || room.description) && (
          <div className="mb-5 space-y-2">
            {!!room.personalityTags?.length && (
              <div className="flex flex-wrap gap-1.5">
                {room.personalityTags.map(tag => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-full border border-gt-magenta/30 bg-gt-magenta/10 text-[10px] font-mono text-pink-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            {room.description && (
              <p
                title={room.description}
                className="text-xs leading-relaxed text-gray-400 font-rajdhani line-clamp-2 break-words"
              >
                {room.description}
              </p>
            )}
          </div>
        )}

        {/* Avatars Row */}
        <div className="flex items-center gap-2 mb-3 overflow-hidden">
          {slots.map((member, index) => {
            if (member) {
              const isHost = member.isHost || index === 0;
              return (
                <div
                  key={member.id || index}
                  className={`relative items-center justify-center shrink-0 ${index >= 5 ? 'hidden sm:flex' : 'flex'}`}
                  title={member.username}
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-orbitron font-bold text-xs transition-transform duration-200 group-hover:scale-105 ${
                      isHost
                        ? 'border-2 border-amber-400 text-amber-400 bg-amber-950/20 shadow-[0_0_10px_rgba(251,191,36,0.3)]'
                        : 'border border-gray-700 bg-gray-900/90 text-cyan-300'
                    }`}
                  >
                    {member.avatarLetter || member.username[0].toUpperCase()}
                  </div>
                  {member.muted && (
                    <span className="absolute -bottom-0.5 -right-0.5 bg-rose-500 text-white rounded-full p-0.5">
                      <MicOff className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>
              );
            }

            // Empty Slot
            return (
              <div
                key={`empty_${index}`}
                className={`w-9 h-9 rounded-full border border-dashed border-gray-800 items-center justify-center text-gray-600 text-xs font-mono shrink-0 ${index >= 5 ? 'hidden sm:flex' : 'flex'}`}
              >
                +
              </div>
            );
          })}
        </div>

        {/* Capacity Progress Bar */}
        <div className="w-full h-1 bg-gray-800/80 rounded-full overflow-hidden mb-6">
          <div
            className={`h-full transition-all duration-500 rounded-full ${getProgressBarColor()}`}
            style={{ width: `${fillPercentage}%` }}
          />
        </div>
      </div>

      {/* Card Footer: Game & Join Button */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-800/40">
        <div className="flex items-center gap-1.5 text-xs font-mono text-gray-400">
          <Users className="w-3.5 h-3.5 text-gray-500" />
          <span>{room.gameName}</span>
        </div>

        {isFull ? (
          <button
            disabled
            className="px-4 py-1.5 rounded-lg font-orbitron font-bold text-[11px] tracking-wider uppercase bg-gray-800/60 text-gray-500 cursor-not-allowed border border-gray-700/30"
          >
            ĐÃ ĐẦY
          </button>
        ) : lockedForUser ? (
          <button
            disabled
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-orbitron font-bold text-[11px] tracking-wider uppercase bg-amber-950/40 text-amber-300/70 cursor-not-allowed border border-amber-500/30"
          >
            <Lock className="w-3 h-3" />
            ĐÃ KHÓA
          </button>
        ) : (
          <button
            onClick={() => onJoin(room)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-orbitron font-bold text-[11px] tracking-wider uppercase bg-cyan-950/40 text-gt-cyan border border-gt-cyan/40 hover:bg-gt-cyan hover:text-gt-bg hover:shadow-[0_0_15px_rgba(34,211,238,0.4)] transition-all duration-200 active:scale-95 cursor-pointer"
          >
            {room.hasPassword && !canBypassLock && <KeyRound className="w-3 h-3" />}
            {room.hasPassword && !canBypassLock ? 'NHẬP MẬT KHẨU' : 'VÀO PHÒNG'}
          </button>
        )}
      </div>
    </div>
  );
};
