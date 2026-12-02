'use client';

import React from 'react';
import { KeyRound, Lock, LogIn, Radio, Users, Wifi } from 'lucide-react';
import type { VoiceRoom } from '../types/voice.types';

interface RoomTableProps {
  rooms: VoiceRoom[];
  canManageRoom?: (room: VoiceRoom) => boolean;
  onJoin: (room: VoiceRoom) => void;
}

const getPingColor = (ping: number) => {
  if (ping <= 40) return 'text-emerald-400';
  if (ping <= 80) return 'text-amber-400';
  return 'text-rose-400';
};

export const RoomTable: React.FC<RoomTableProps> = ({
  rooms,
  canManageRoom,
  onJoin,
}) => {
  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-800 bg-[#111C2E]/90 backdrop-blur-sm">
      <table className="w-full min-w-[760px] text-left border-collapse">
        <thead>
          <tr className="border-b border-gray-800/90 bg-[#0A0F17] text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            <th className="py-3.5 px-4">Phòng voice</th>
            <th className="py-3.5 px-4">Rank &amp; Chế độ</th>
            <th className="py-3.5 px-4">Thành viên</th>
            <th className="py-3.5 px-4">Ping</th>
            <th className="py-3.5 px-4 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800/70 text-sm">
          {rooms.map(room => {
            const isFull = room.onlineCount >= room.capacity;
            const canBypassLock = Boolean(canManageRoom?.(room));
            const lockedForUser = Boolean(room.isLocked && !canBypassLock);
            const fillPercent =
              room.capacity > 0
                ? Math.min(100, Math.round((room.onlineCount / room.capacity) * 100))
                : 0;

            return (
              <tr
                key={room.id}
                className="hover:bg-white/[0.03] transition-colors group"
              >
                {/* Room Name + Tags */}
                <td className="py-3.5 px-4 max-w-[300px]">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-2 h-2 rounded-full bg-gt-cyan shrink-0" />
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-white group-hover:text-gt-cyan transition-colors truncate">
                          {room.name}
                        </span>
                        {room.isLocked && (
                          <span
                            title="Phòng đang bị khóa"
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-medium text-amber-300 shrink-0"
                          >
                            <Lock className="w-3 h-3" />
                            Đã khóa
                          </span>
                        )}
                        {room.hasPassword && (
                          <span
                            title="Yêu cầu mật khẩu"
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-medium text-cyan-300 shrink-0"
                          >
                            <KeyRound className="w-3 h-3" />
                            Mật khẩu
                          </span>
                        )}
                      </div>
                      {room.description ? (
                        <p className="text-xs text-gray-400 truncate">
                          {room.description}
                        </p>
                      ) : room.personalityTags && room.personalityTags.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {room.personalityTags.slice(0, 3).map(tag => (
                            <span
                              key={tag}
                              className="text-[10px] px-2 py-0.5 rounded bg-gray-800/80 text-gray-300 border border-gray-700/70"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </td>

                {/* Rank & Play Mode */}
                <td className="py-3.5 px-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gt-cyan/10 border border-gt-cyan/30 text-xs font-medium text-gt-cyan">
                      {room.rankRequirement || room.tag || 'Mọi Rank'}
                    </span>
                    {room.playMode && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-gray-800/90 border border-gray-700 text-xs text-gray-300">
                        <Radio className="w-3 h-3 text-gray-400" />
                        {room.playMode}
                      </span>
                    )}
                  </div>
                </td>

                {/* Members */}
                <td className="py-3.5 px-4 w-44">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-white">
                        <Users className="w-3.5 h-3.5 text-gt-cyan" />
                        {room.onlineCount}/{room.capacity}
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          isFull ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {isFull ? 'Đã đầy' : 'Còn chỗ'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-gray-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isFull ? 'bg-rose-500' : 'bg-gt-cyan'
                        }`}
                        style={{ width: `${fillPercent}%` }}
                      />
                    </div>
                  </div>
                </td>

                {/* Ping */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-mono font-semibold ${getPingColor(
                      room.ping
                    )}`}
                  >
                    <Wifi className="w-3.5 h-3.5" />
                    {room.ping} ms
                  </span>
                </td>

                {/* Join Action */}
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    disabled={isFull || lockedForUser}
                    onClick={() => onJoin(room)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                      isFull
                        ? 'bg-gray-800 text-gray-500 border border-gray-700 cursor-not-allowed'
                        : lockedForUser
                          ? 'bg-amber-950/40 text-amber-300/70 border border-amber-500/30 cursor-not-allowed'
                          : 'bg-gt-cyan/15 text-gt-cyan border border-gt-cyan/50 hover:bg-gt-cyan hover:text-gt-bg cursor-pointer'
                    }`}
                  >
                    {lockedForUser ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : room.hasPassword && !canBypassLock ? (
                      <KeyRound className="w-3.5 h-3.5" />
                    ) : (
                      <LogIn className="w-3.5 h-3.5" />
                    )}
                    {isFull
                      ? 'Đã đầy'
                      : lockedForUser
                        ? 'Đã khóa'
                        : room.hasPassword && !canBypassLock
                          ? 'Mật khẩu'
                          : 'Tham gia'}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
