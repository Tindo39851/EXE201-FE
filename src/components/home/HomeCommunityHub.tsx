'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Bot,
  Flame,
  Gamepad2,
  KeyRound,
  Lock,
  MessageSquare,
  Plus,
  Radio,
  Shield,
  Trophy,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { SocialFeedSection } from '@/features/social';
import { voiceService } from '@/features/voice-lounges/services/voice.service';
import type { GameHubItem, VoiceRoom } from '@/features/voice-lounges/types/voice.types';

const FEATURED_GAMES = [
  {
    id: 'valorant',
    name: 'Valorant',
    short: 'FPS',
    banner: '/games/valorant.webp',
  },
  {
    id: 'league-of-legends',
    name: 'Liên Minh Huyền Thoại',
    short: 'LMHT',
    banner: '/games/league-of-legends.webp',
  },
  {
    id: 'lien-quan',
    name: 'Liên Quân Mobile',
    short: 'Liên Quân',
    banner: '/games/lien-quan.webp',
  },
  {
    id: 'free-fire',
    name: 'Free Fire',
    short: 'FF',
    banner: '/games/free-fire.webp',
  },
];

export const HomeCommunityHub: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const [selectedGame, setSelectedGame] = useState<string>('all');
  const [centerTab, setCenterTab] = useState<'feed' | 'rooms'>('feed');
  const [games, setGames] = useState<GameHubItem[]>([]);
  const [rooms, setRooms] = useState<VoiceRoom[]>([]);
  const [loadingRooms, setLoadingRooms] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    const loadHubData = async () => {
      try {
        const [hubList, roomList] = await Promise.all([
          voiceService.getGameHubs(),
          voiceService.getVoiceRooms('all'),
        ]);
        if (!cancelled) {
          setGames(hubList);
          setRooms(roomList);
        }
      } catch {
        // ignore transient network errors on home hub
      } finally {
        if (!cancelled) setLoadingRooms(false);
      }
    };

    const initialTimer = window.setTimeout(() => void loadHubData(), 0);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void loadHubData();
    }, 15000);

    return () => {
      cancelled = true;
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, []);

  const gameStatsMap = useMemo(() => {
    const map = new Map<string, { rooms: number; online: number }>();
    for (const g of games) {
      map.set(g.id, { rooms: g.count, online: g.onlineCount ?? 0 });
    }
    return map;
  }, [games]);

  const filteredRooms = useMemo(() => {
    if (selectedGame === 'all') return rooms;
    return rooms.filter(r => r.gameId === selectedGame);
  }, [rooms, selectedGame]);

  const liveRoomsPreview = useMemo(() => {
    const sorted = [...filteredRooms].sort((a, b) => b.onlineCount - a.onlineCount);
    return sorted.slice(0, 6);
  }, [filteredRooms]);

  const selectedGameLabel =
    selectedGame === 'all'
      ? 'Tất cả tựa game'
      : FEATURED_GAMES.find(g => g.id === selectedGame)?.name || selectedGame;

  return (
    <div className="pt-20 pb-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
      {/* Compact Welcome Banner for Guests */}
      {!authLoading && !user && (
        <div className="mb-6 rounded-2xl border border-[#29384D] bg-gradient-to-r from-[#111C2E] via-[#111C2E] to-[#18263B] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-gt-cyan mb-1">
              <Flame size={14} className="text-amber-400" />
              Cộng đồng kết nối game thủ uy tín
            </div>
            <h1 className="font-heading text-xl sm:text-2xl font-bold text-white">
              Bảng tin cộng đồng, Phòng Voice &amp; Giao lưu theo từng tựa game
            </h1>
            <p className="text-xs sm:text-sm text-[#A7B4C7] mt-1">
              Đăng tin tìm đồng đội, vào phòng voice theo tựa game yêu thích hoặc trò chuyện cùng trợ lý AI Coach.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/voice-lounges"
              className="px-4 py-2.5 rounded-xl bg-gt-primary hover:bg-blue-500 text-white font-semibold text-xs transition-colors shadow-[0_0_16px_rgba(59,130,246,0.3)]"
            >
              Khám phá phòng Voice
            </Link>
            <Link
              href="/squad-finder"
              className="px-4 py-2.5 rounded-xl bg-[#18263B] border border-[#29384D] hover:border-gt-cyan text-white font-semibold text-xs transition-colors"
            >
              Tìm đồng đội
            </Link>
          </div>
        </div>
      )}

      {/* 3-Column Facebook Gaming Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Navigation & Game Categories */}
        <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-5.5rem)] lg:overflow-y-auto lg:pr-1">
          {/* Quick Functional Menu */}
          <div className="bg-[#111C2E] border border-[#29384D] rounded-2xl p-3 space-y-1">
            <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A7B4C7]">
              Danh mục chính
            </div>
            <Link
              href="/social-feed"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gt-primary/15 border border-gt-primary/30 text-[#60A5FA] font-semibold text-sm transition-colors"
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>Bảng tin cộng đồng</span>
            </Link>
            <Link
              href="/voice-lounges"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-200 hover:bg-white/[0.04] hover:text-gt-cyan font-medium text-sm transition-colors"
            >
              <Radio className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Phòng Voice / Room Chat</span>
            </Link>
            <Link
              href="/squad-finder"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-200 hover:bg-white/[0.04] hover:text-gt-cyan font-medium text-sm transition-colors"
            >
              <Users className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Tìm đồng đội (Squad)</span>
            </Link>
            <Link
              href="/ai-chat"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-200 hover:bg-white/[0.04] hover:text-gt-cyan font-medium text-sm transition-colors"
            >
              <Bot className="w-4 h-4 text-purple-400 shrink-0" />
              <span>Trợ lý AI Coach</span>
            </Link>
            <Link
              href="/tournament"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-200 hover:bg-white/[0.04] hover:text-gt-cyan font-medium text-sm transition-colors"
            >
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Giải đấu Esports</span>
            </Link>
            <Link
              href="/clan"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-200 hover:bg-white/[0.04] hover:text-gt-cyan font-medium text-sm transition-colors"
            >
              <Shield className="w-4 h-4 text-pink-400 shrink-0" />
              <span>Cộng đồng Clan</span>
            </Link>
          </div>

          {/* Filter by Game */}
          <div className="bg-[#111C2E] border border-gray-800/90 rounded-2xl p-3 space-y-1.5">
            <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
              Chia theo tựa game
            </div>

            <button
              type="button"
              onClick={() => setSelectedGame('all')}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-sm transition-colors cursor-pointer ${
                selectedGame === 'all'
                  ? 'bg-gt-cyan/15 border border-gt-cyan/40 text-gt-cyan font-semibold'
                  : 'text-gray-300 hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Gamepad2 className="w-4 h-4" />
                <span>Tất cả tựa game</span>
              </span>
              <span className="text-xs text-gray-400 tabular-nums">
                {gameStatsMap.get('all')?.online ?? 0} online
              </span>
            </button>

            {FEATURED_GAMES.map(game => {
              const stat = gameStatsMap.get(game.id);
              const isSelected = selectedGame === game.id;
              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => setSelectedGame(game.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-gt-cyan/15 border border-gt-cyan/40 text-gt-cyan'
                      : 'text-gray-200 hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Image
                      src={game.banner}
                      alt={game.name}
                      width={34}
                      height={44}
                      unoptimized
                      className="w-8 h-10 rounded-lg object-cover border border-gray-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{game.name}</div>
                      <div className="text-[11px] text-gray-400 tabular-nums">
                        {stat?.rooms ?? 0} phòng · {stat?.online ?? 0} người
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* CENTER COLUMN: Game Strip + Feed / Room Chat Tabs */}
        <section className="lg:col-span-6 space-y-5 min-w-0">
          {/* Story-like Game Selector Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {FEATURED_GAMES.map(game => {
              const stat = gameStatsMap.get(game.id);
              const isSelected = selectedGame === game.id;
              return (
                <button
                  key={game.id}
                  type="button"
                  data-keep-dark="true"
                  onClick={() =>
                    setSelectedGame(prev => (prev === game.id ? 'all' : game.id))
                  }
                  className={`group relative rounded-2xl overflow-hidden border text-left aspect-[4/5] transition-all cursor-pointer ${
                    isSelected
                      ? 'border-gt-cyan shadow-[0_0_20px_rgba(34,211,238,0.28)] ring-2 ring-gt-cyan/40'
                      : 'border-gray-800 hover:border-gt-cyan/60'
                  }`}
                >
                  <Image
                    src={game.banner}
                    alt={game.name}
                    fill
                    sizes="(max-width: 640px) 50vw, 180px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                  <div className="absolute top-2 right-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/70 border border-white/10 text-[10px] font-semibold text-emerald-300 backdrop-blur-sm tabular-nums">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      {stat?.online ?? 0}
                    </span>
                  </div>
                  <div className="absolute inset-x-2.5 bottom-2.5">
                    <div className="text-xs font-bold text-white leading-tight truncate">
                      {game.short}
                    </div>
                    <div className="text-[10px] text-gray-300 mt-0.5 tabular-nums">
                      {stat?.rooms ?? 0} phòng
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Center Feed / Room Chat Switcher */}
          <div className="bg-[#111C2E] border border-gray-800/90 rounded-2xl p-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCenterTab('feed')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  centerTab === 'feed'
                    ? 'bg-gt-cyan text-black'
                    : 'text-gray-300 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                Bảng tin ({selectedGameLabel})
              </button>
              <button
                type="button"
                onClick={() => setCenterTab('rooms')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  centerTab === 'rooms'
                    ? 'bg-gt-cyan text-black'
                    : 'text-gray-300 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Radio className="w-4 h-4" />
                Phòng Voice &amp; Chat ({filteredRooms.length})
              </button>
            </div>

            <Link
              href="/voice-lounges"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gt-cyan/15 border border-gt-cyan/40 text-gt-cyan hover:bg-gt-cyan hover:text-black text-xs font-bold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Tạo phòng
            </Link>
          </div>

          {/* Active Center Body */}
          {centerTab === 'feed' ? (
            <SocialFeedSection selectedGameFilter={selectedGame} embedded />
          ) : (
            <div className="space-y-3">
              {loadingRooms ? (
                <div className="bg-[#111C2E] border border-gray-800 rounded-2xl p-8 text-center text-sm text-gray-400">
                  Đang tải danh sách phòng Voice...
                </div>
              ) : filteredRooms.length === 0 ? (
                <div className="bg-[#111C2E] border border-gray-800 rounded-2xl p-8 text-center text-sm text-gray-400">
                  Chưa có phòng Voice nào đang mở cho {selectedGameLabel}.
                </div>
              ) : (
                filteredRooms.map(room => {
                  const isFull = room.onlineCount >= room.capacity;
                  return (
                    <div
                      key={room.id}
                      className="bg-[#111C2E] border border-gray-800 hover:border-gt-cyan/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                          <h3 className="font-bold text-white text-sm truncate">
                            {room.name}
                          </h3>
                          {room.isLocked && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] text-amber-300">
                              <Lock className="w-3 h-3" /> Đã khóa
                            </span>
                          )}
                          {room.hasPassword && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-[10px] text-cyan-300">
                              <KeyRound className="w-3 h-3" /> Mật khẩu
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
                          <span className="text-gt-cyan font-medium">{room.gameName}</span>
                          <span>•</span>
                          <span>{room.rankRequirement || room.tag}</span>
                          {room.playMode && (
                            <>
                              <span>•</span>
                              <span>{room.playMode}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-semibold text-gray-200 tabular-nums">
                          {room.onlineCount}/{room.capacity} người
                        </span>
                        <Link
                          href={`/voice-lounges?joinRoom=${encodeURIComponent(room.id)}`}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                            isFull
                              ? 'bg-gray-800 text-gray-400 pointer-events-none'
                              : 'bg-gt-cyan text-black hover:bg-cyan-300'
                          }`}
                        >
                          {isFull ? 'Đã đầy' : 'Vào phòng'}
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Live Rooms & Quick Profile/Wallet */}
        <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-5.5rem)] lg:overflow-y-auto lg:pr-1">
          <div className="bg-[#111C2E] border border-gray-800/90 rounded-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                  Phòng đang mở
                </h2>
              </div>
              <span className="text-[11px] text-gray-400 tabular-nums">
                {filteredRooms.length} phòng
              </span>
            </div>

            {liveRoomsPreview.length === 0 ? (
              <p className="text-xs text-gray-500 py-4 text-center">
                Chưa có phòng cho {selectedGameLabel}.
              </p>
            ) : (
              <div className="space-y-2.5">
                {liveRoomsPreview.map(room => (
                  <Link
                    key={room.id}
                    href={`/voice-lounges?joinRoom=${encodeURIComponent(room.id)}`}
                    className="block p-3 rounded-xl bg-[#0B1220] border border-gray-800/80 hover:border-gt-cyan/50 transition-colors group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white group-hover:text-gt-cyan truncate">
                        {room.name}
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-400 tabular-nums shrink-0">
                        {room.onlineCount}/{room.capacity}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-gray-400">
                      <span className="truncate">{room.gameName}</span>
                      <span>{room.playMode || room.rankRequirement || 'Giao lưu'}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            <Link
              href="/voice-lounges"
              className="block text-center py-2 rounded-xl border border-gray-800 hover:border-gt-cyan/50 text-xs font-semibold text-gt-cyan transition-colors"
            >
              Xem tất cả phòng Voice →
            </Link>
          </div>

          <div className="bg-[#111C2E] border border-gray-800/90 rounded-2xl p-4 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-2">
              Tiện ích nhanh
            </div>
            <Link
              href="/profile"
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-gray-200 hover:bg-white/[0.04] hover:text-gt-cyan transition-colors"
            >
              <UserCheck className="w-4 h-4 text-gt-cyan" />
              <span>Hồ sơ cá nhân &amp; Hồ sơ Squad</span>
            </Link>
            <Link
              href="/wallet"
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-gray-200 hover:bg-white/[0.04] hover:text-yellow-300 transition-colors"
            >
              <Wallet className="w-4 h-4 text-yellow-400" />
              <span>Ví điện tử &amp; Nạp tiền QR</span>
            </Link>
            <Link
              href="/ai-chat"
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-gray-200 hover:bg-white/[0.04] hover:text-purple-300 transition-colors"
            >
              <Bot className="w-4 h-4 text-purple-400" />
              <span>Hỏi chiến thuật với AI Coach</span>
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
};
