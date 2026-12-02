'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { Gamepad2, Plus, Radio, Search, Users } from 'lucide-react';
import type { GameHubItem } from '../types/voice.types';

interface GameBannerMeta {
  src: string;
  subtitle: string;
  accentClass: string;
}

const GAME_BANNER_META: Record<string, GameBannerMeta> = {
  'league-of-legends': {
    src: '/games/league-of-legends.webp',
    subtitle: 'MOBA 5v5 • Leo Rank / ARAM',
    accentClass: 'group-hover:border-amber-400/70 group-hover:shadow-[0_0_28px_rgba(251,191,36,0.2)]',
  },
  valorant: {
    src: '/games/valorant.webp',
    subtitle: 'FPS Tactical • Đấu Hạng / Casual',
    accentClass: 'group-hover:border-rose-400/70 group-hover:shadow-[0_0_28px_rgba(244,63,94,0.2)]',
  },
  'lien-quan': {
    src: '/games/lien-quan.webp',
    subtitle: 'MOBA Mobile • Leo Rank / Giao Lưu',
    accentClass: 'group-hover:border-cyan-400/70 group-hover:shadow-[0_0_28px_rgba(34,211,238,0.22)]',
  },
  'free-fire': {
    src: '/games/free-fire.webp',
    subtitle: 'Battle Royale • Sinh Tồn Squad',
    accentClass: 'group-hover:border-orange-400/70 group-hover:shadow-[0_0_28px_rgba(251,146,60,0.2)]',
  },
};

interface GameBannerGridProps {
  games: GameHubItem[];
  loading?: boolean;
  onSelectGame: (gameId: string) => void;
  onCreateRoomClick: () => void;
}

export const GameBannerGrid: React.FC<GameBannerGridProps> = ({
  games,
  loading = false,
  onSelectGame,
  onCreateRoomClick,
}) => {
  const [gameSearch, setGameSearch] = useState('');

  const gameCards = useMemo(
    () => games.filter(g => g.id !== 'all'),
    [games]
  );

  const filteredGames = useMemo(() => {
    const q = gameSearch.trim().toLowerCase();
    if (!q) return gameCards;
    return gameCards.filter(g => {
      const subtitle = GAME_BANNER_META[g.id]?.subtitle.toLowerCase() ?? '';
      return (
        g.name.toLowerCase().includes(q) ||
        g.shortName.toLowerCase().includes(q) ||
        subtitle.includes(q)
      );
    });
  }, [gameCards, gameSearch]);

  const totalRooms = useMemo(
    () => gameCards.reduce((sum, g) => sum + g.count, 0),
    [gameCards]
  );
  const totalOnline = useMemo(
    () => gameCards.reduce((sum, g) => sum + (g.onlineCount ?? 0), 0),
    [gameCards]
  );

  return (
    <div className="space-y-6">
      {/* Top Search & Summary Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={gameSearch}
            onChange={e => setGameSearch(e.target.value)}
            placeholder="Tìm game bạn muốn chơi..."
            aria-label="Tìm game"
            className="w-full bg-[#111C2E]/90 border border-gray-800 focus:border-gt-cyan rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#111C2E]/80 border border-gray-800 text-xs text-gray-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <strong className="text-white font-semibold">{totalOnline}</strong> đang online
            </span>
            <span className="text-gray-700">•</span>
            <span className="inline-flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-gt-cyan" />
              <strong className="text-white font-semibold">{totalRooms}</strong> phòng
            </span>
          </div>

          <button
            type="button"
            onClick={onCreateRoomClick}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gt-cyan text-gt-bg hover:bg-cyan-300 text-xs font-bold uppercase tracking-wider transition-all shadow-[0_0_16px_rgba(34,211,238,0.28)] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tạo phòng
          </button>
        </div>
      </div>

      {/* Section Prompt */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-gray-300">
          <Gamepad2 className="w-4 h-4 text-gt-cyan" />
          <span>Chọn tựa game để xem danh sách phòng voice đang mở</span>
        </div>
      </div>

      {/* CurseForge-style Portrait Banner Grid */}
      {loading && gameCards.length === 0 ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-[3/4] rounded-2xl bg-[#111C2E]/70 border border-gray-800" />
              <div className="h-4 w-2/3 rounded bg-gray-800" />
              <div className="h-3 w-1/2 rounded bg-gray-800/70" />
            </div>
          ))}
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="py-16 text-center bg-[#111C2E]/40 rounded-2xl border border-dashed border-gray-800">
          <p className="text-gray-300 text-sm font-medium">
            Không tìm thấy tựa game phù hợp với &ldquo;{gameSearch}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setGameSearch('')}
            className="mt-3 text-xs text-gt-cyan hover:underline cursor-pointer"
          >
            Xem tất cả game
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredGames.map(game => {
            const meta = GAME_BANNER_META[game.id];
            const online = game.onlineCount ?? 0;

            return (
              <button
                key={game.id}
                type="button"
                onClick={() => onSelectGame(game.id)}
                className="group text-left focus:outline-none cursor-pointer"
              >
                {/* Portrait Cover Art */}
                <div
                  data-keep-dark="true"
                  className={`relative aspect-[3/4] w-full rounded-2xl overflow-hidden border border-gray-800/90 bg-[#111C2E] transition-all duration-300 group-hover:-translate-y-1 ${
                    meta?.accentClass ?? 'group-hover:border-gt-cyan/70'
                  }`}
                >
                  {meta?.src ? (
                    <Image
                      src={meta.src}
                      alt={game.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      priority
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-950">
                      <Gamepad2 className="w-12 h-12 text-gray-600" />
                    </div>
                  )}

                  {/* Subtle bottom gradient for hover CTA */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25 opacity-70 group-hover:opacity-90 transition-opacity" />

                  {/* Live online pill on poster corner */}
                  <div className="absolute top-3 right-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md border ${
                        online > 0
                          ? 'bg-emerald-950/80 border-emerald-400/40 text-emerald-300'
                          : 'bg-black/65 border-white/10 text-gray-300'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          online > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-gray-500'
                        }`}
                      />
                      {online} đang voice
                    </span>
                  </div>

                  {/* Hover Action Hint */}
                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between opacity-90 group-hover:opacity-100 transition-opacity">
                    <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-lg bg-black/70 border border-white/15 text-white backdrop-blur-sm">
                      {game.shortName}
                    </span>
                    <span className="text-xs font-semibold px-3 py-1 rounded-lg bg-gt-cyan/90 text-gt-bg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                      Vào sảnh →
                    </span>
                  </div>
                </div>

                {/* Clean CurseForge-style Title & Stats Below Poster */}
                <div className="mt-3 px-0.5 space-y-1">
                  <h3 className="text-base font-bold text-white group-hover:text-gt-cyan transition-colors truncate">
                    {game.name}
                  </h3>
                  {meta?.subtitle && (
                    <p className="text-xs text-gray-400 truncate">{meta.subtitle}</p>
                  )}
                  <div className="flex items-center gap-4 pt-1 text-xs text-gray-400">
                    <span className="inline-flex items-center gap-1.5 text-gray-200 font-medium">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      {online} người
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-gt-cyan" />
                      {game.count} phòng
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
