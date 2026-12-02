'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Hash,
  Mic,
  ChevronDown,
  Check,
  Zap,
  Radio,
  Volume2,
  UserCheck,
  UserPlus,
  ArrowRight,
  LogIn,
} from 'lucide-react';
import { useSquadMatchmaking } from '../hooks/useSquadMatchmaking';
import { squadService } from '../services/squad.service';
import { useAppState } from '@/contexts/AppStateContext';
import { useAuth } from '@/contexts/AuthContext';
import { AuthModal } from '@/components/ui/AuthModal';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { voiceService } from '@/features/voice-lounges/services/voice.service';
import type { VoiceRoom } from '@/features/voice-lounges/types/voice.types';

const REGIONS = ['VN', 'SEA', 'NA', 'EUW', 'KR', 'OCE'];

interface ChannelCategory {
  title: string;
  dotColor: string;
  channels: { id: string; name: string; label: string; activeStyle: string }[];
}

export const GAME_ROLES_MAP: Record<string, { myRoles: string[]; squadRoles: string[] }> = {
  LoL: {
    myRoles: ['Top', 'Jungle', 'Mid', 'Bot', 'Support', 'Fill'],
    squadRoles: ['Top', 'Jungle', 'Mid', 'Bot', 'Support', 'Any'],
  },
  VAL: {
    myRoles: ['Duelist', 'Initiator', 'Controller', 'Sentinel', 'Fill'],
    squadRoles: ['Duelist', 'Initiator', 'Controller', 'Sentinel', 'Any'],
  },
  LQ: {
    myRoles: ['Caesar', 'Jungle', 'Mid', 'Dragon', 'Support', 'Fill'],
    squadRoles: ['Caesar', 'Jungle', 'Mid', 'Dragon', 'Support', 'Any'],
  },
  FF: {
    myRoles: ['Rusher', 'Sniper', 'Bomber', 'Support', 'Rifler', 'Fill'],
    squadRoles: ['Rusher', 'Sniper', 'Bomber', 'Support', 'Rifler', 'Any'],
  },
};

const ROLE_VIETNAMESE_LABELS: Record<string, string> = {
  Fill: 'Linh hoạt',
  Any: 'Bất kỳ',
};

export const GAME_CHANNELS_MAP: Record<string, ChannelCategory[]> = {
  LoL: [
    {
      title: 'ĐẤU HẠNG',
      dotColor: 'bg-gt-cyan',
      channels: [
        { id: 'ranked-solo-duo', name: 'ranked-solo-duo', label: 'Đơn / Đôi (Rank)', activeStyle: 'bg-gt-primary/15 border-l-2 border-gt-primary text-gt-cyan' },
        { id: 'flex-queue', name: 'flex-queue', label: 'Đấu Linh Hoạt', activeStyle: 'bg-gt-primary/15 border-l-2 border-gt-primary text-gt-cyan' },
      ],
    },
    {
      title: 'THƯỜNG & GIẢI TRÍ',
      dotColor: 'bg-gt-yellow',
      channels: [
        { id: 'aram', name: 'aram', label: 'ARAM Vui Vẻ', activeStyle: 'bg-gt-yellow/15 border-l-2 border-gt-yellow text-gt-yellow' },
        { id: 'normals', name: 'normals', label: 'Đấu Thường 5v5', activeStyle: 'bg-gt-yellow/15 border-l-2 border-gt-yellow text-gt-yellow' },
      ],
    },
  ],
  VAL: [
    {
      title: 'ĐẤU HẠNG & GIẢI',
      dotColor: 'bg-gt-red',
      channels: [
        { id: 'val-competitive', name: 'competitive', label: 'Competitive (Rank)', activeStyle: 'bg-gt-primary/15 border-l-2 border-gt-primary text-gt-cyan' },
        { id: 'val-premier', name: 'premier', label: 'Premier Team 5v5', activeStyle: 'bg-gt-primary/15 border-l-2 border-gt-primary text-gt-cyan' },
      ],
    },
    {
      title: 'THƯỜNG & GIẢI TRÍ',
      dotColor: 'bg-gt-yellow',
      channels: [
        { id: 'val-unrated', name: 'unrated', label: 'Unrated Giao Lưu', activeStyle: 'bg-gt-yellow/15 border-l-2 border-gt-yellow text-gt-yellow' },
        { id: 'val-swiftplay', name: 'swiftplay', label: 'Swiftplay Nhanh', activeStyle: 'bg-gt-yellow/15 border-l-2 border-gt-yellow text-gt-yellow' },
      ],
    },
  ],
  LQ: [
    {
      title: 'ĐẤU HẠNG',
      dotColor: 'bg-gt-blue',
      channels: [
        { id: 'lq-dau-hang', name: 'dau-hang-5v5', label: 'Đấu Hạng 5v5', activeStyle: 'bg-gt-primary/15 border-l-2 border-gt-primary text-gt-cyan' },
        { id: 'lq-dinh-cao', name: 'dinh-cao', label: 'Đấu Đỉnh Cao', activeStyle: 'bg-gt-primary/15 border-l-2 border-gt-primary text-gt-cyan' },
      ],
    },
    {
      title: 'THƯỜNG & GIẢI TRÍ',
      dotColor: 'bg-gt-yellow',
      channels: [
        { id: 'lq-dau-thuong', name: 'dau-thuong-5v5', label: 'Đấu Thường 5v5', activeStyle: 'bg-gt-yellow/15 border-l-2 border-gt-yellow text-gt-yellow' },
        { id: 'lq-aram', name: 'aram-lien-quan', label: 'Cờ / Giải Trí', activeStyle: 'bg-gt-yellow/15 border-l-2 border-gt-yellow text-gt-yellow' },
      ],
    },
  ],
  FF: [
    {
      title: 'LEO RANK',
      dotColor: 'bg-gt-orange',
      channels: [
        { id: 'ff-tu-chien-rank', name: 'tu-chien-cs-rank', label: 'Tử Chiến Xếp Hạng', activeStyle: 'bg-gt-primary/15 border-l-2 border-gt-primary text-gt-cyan' },
        { id: 'ff-sinh-ton-rank', name: 'sinh-ton-br-rank', label: 'Sinh Tồn Xếp Hạng', activeStyle: 'bg-gt-primary/15 border-l-2 border-gt-primary text-gt-cyan' },
      ],
    },
    {
      title: 'GIẢI TRÍ',
      dotColor: 'bg-gt-yellow',
      channels: [
        { id: 'ff-tu-chien-casual', name: 'tu-chien-casual', label: 'Tử Chiến Thường', activeStyle: 'bg-gt-yellow/15 border-l-2 border-gt-yellow text-gt-yellow' },
        { id: 'ff-sinh-ton-casual', name: 'sinh-ton-casual', label: 'Sinh Tồn Thường', activeStyle: 'bg-gt-yellow/15 border-l-2 border-gt-yellow text-gt-yellow' },
      ],
    },
  ],
};

const GAMES = [
  { id: 'LoL', backendGameId: 'league-of-legends', name: 'Liên Minh Huyền Thoại', color: 'border-gt-cyan text-gt-cyan' },
  { id: 'VAL', backendGameId: 'valorant', name: 'Valorant', color: 'border-gt-red text-gt-red' },
  { id: 'LQ', backendGameId: 'lien-quan', name: 'Liên Quân Mobile', color: 'border-gt-blue text-gt-blue' },
  { id: 'FF', backendGameId: 'free-fire', name: 'Free Fire', color: 'border-gt-orange text-gt-orange' },
];

const GAME_RANKS_MAP: Record<string, string[]> = {
  LoL: ['Sắt', 'Đồng', 'Bạc', 'Vàng', 'Bạch Kim', 'Lục Bảo', 'Kim Cương', 'Cao Thủ', 'Đại Cao Thủ', 'Thách Đấu'],
  VAL: ['Sắt', 'Đồng', 'Bạc', 'Vàng', 'Bạch Kim', 'Kim Cương', 'Siêu Việt', 'Bất Tử', 'Tỏa Sáng'],
  LQ: ['Đồng', 'Bạc', 'Vàng', 'Bạch Kim', 'Kim Cương', 'Tinh Anh', 'Cao Thủ', 'Đại Cao Thủ', 'Chiến Tướng', 'Chiến Thần', 'Thách Đấu'],
  FF: ['Đồng', 'Bạc', 'Vàng', 'Bạch Kim', 'Kim Cương', 'Huyền Thoại', 'Cao Thủ', 'Đại Cao Thủ'],
};

export const DiscordLobby: React.FC = () => {
  const { user } = useAuth();
  const { discordLobby, setDiscordLobby } = useAppState();
  const {
    selectedGame,
    selectedChannel,
    selectedRole,
    selectedRank,
    selectedRegion,
    neededRoles,
    micRequired,
  } = discordLobby;

  const [authOpen, setAuthOpen] = useState(false);
  const [liveRooms, setLiveRooms] = useState<VoiceRoom[]>([]);
  const [invitedPlayerIds, setInvitedPlayerIds] = useState<string[]>([]);
  const [inviteNotice, setInviteNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void voiceService
        .getVoiceRooms('all')
        .then((rooms) => {
          if (active) setLiveRooms(rooms);
        })
        .catch(() => {
          // ignore transient network errors
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  const setSelectedChannel = (val: string) => setDiscordLobby({ selectedChannel: val });
  const setSelectedRole = (val: string) => setDiscordLobby({ selectedRole: val });
  const setSelectedRank = (val: string) => setDiscordLobby({ selectedRank: val });
  const setSelectedRegion = (val: string) => setDiscordLobby({ selectedRegion: val });
  const setNeededRoles = (val: string[] | ((prev: string[]) => string[])) => {
    if (typeof val === 'function') {
      setDiscordLobby((prev) => ({ ...prev, neededRoles: val(prev.neededRoles) }));
    } else {
      setDiscordLobby({ neededRoles: val });
    }
  };
  const setMicRequired = (val: boolean | ((prev: boolean) => boolean)) => {
    if (typeof val === 'function') {
      setDiscordLobby((prev) => ({ ...prev, micRequired: val(prev.micRequired) }));
    } else {
      setDiscordLobby({ micRequired: val });
    }
  };

  const { isSearching, matchResult, error, startMatchmaking, resetMatchmaking } = useSquadMatchmaking();

  const currentRoles = GAME_ROLES_MAP[selectedGame] || GAME_ROLES_MAP.LoL;
  const currentCategories = GAME_CHANNELS_MAP[selectedGame] || GAME_CHANNELS_MAP.LoL;
  const activeGameMeta = GAMES.find((g) => g.id === selectedGame) || GAMES[0];
  const currentRanks = GAME_RANKS_MAP[selectedGame] || GAME_RANKS_MAP.LoL;
  const effectiveRank = currentRanks.includes(selectedRank)
    ? selectedRank
    : currentRanks[Math.min(4, currentRanks.length - 1)];

  const liveGameStats = useMemo(() => {
    const roomsForGame = liveRooms.filter((r) => r.gameId === activeGameMeta.backendGameId);
    const openRooms = roomsForGame.filter(
      (r) =>
        !r.isLocked &&
        !r.hasPassword &&
        r.visibility !== 'Private' &&
        r.visibility !== 'Clan Only' &&
        r.onlineCount < r.capacity
    );
    const totalOnline = roomsForGame.reduce((sum, r) => sum + r.onlineCount, 0);
    return {
      totalRooms: roomsForGame.length,
      openRoomsCount: openRooms.length,
      onlinePlayers: totalOnline,
    };
  }, [activeGameMeta.backendGameId, liveRooms]);

  const activeChannelLabel = useMemo(() => {
    for (const cat of currentCategories) {
      const found = cat.channels.find((c) => c.name === selectedChannel);
      if (found) return found.label;
    }
    return selectedChannel;
  }, [currentCategories, selectedChannel]);

  const handleSelectGame = (gameId: string) => {
    const ranks = GAME_RANKS_MAP[gameId] || GAME_RANKS_MAP.LoL;
    const roles = GAME_ROLES_MAP[gameId] || GAME_ROLES_MAP.LoL;
    const channelCat = GAME_CHANNELS_MAP[gameId] || GAME_CHANNELS_MAP.LoL;
    resetMatchmaking();
    setInvitedPlayerIds([]);
    setInviteNotice(null);
    setDiscordLobby({
      selectedGame: gameId,
      selectedRank: ranks[Math.min(4, ranks.length - 1)],
      selectedRole: roles.myRoles[0],
      neededRoles: [roles.squadRoles[1], roles.squadRoles[2]],
      selectedChannel: channelCat[0].channels[0].name,
    });
  };

  const toggleNeededRole = (role: string) => {
    if (role === 'Any') {
      setNeededRoles(['Any']);
    } else {
      setNeededRoles((prev) => {
        const withoutAny = prev.filter((r) => r !== 'Any');
        const next = withoutAny.includes(role)
          ? withoutAny.filter((r) => r !== role)
          : [...withoutAny, role];
        return next.length > 0 ? next : ['Any'];
      });
    }
  };

  const handleMatchmake = async () => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    setInvitedPlayerIds([]);
    setInviteNotice(null);
    await startMatchmaking({
      gameId: selectedGame,
      primaryRole: selectedRole,
      rank: effectiveRank,
      region: selectedRegion,
      neededRoles: neededRoles.length > 0 ? neededRoles : ['Any'],
      micRequired,
    });
  };

  const handleInviteMatchedPlayer = async (playerId: string, username: string) => {
    if (!matchResult?.roomId || invitedPlayerIds.includes(playerId)) return;
    setInviteNotice(null);
    try {
      const res = await squadService.invitePlayer(playerId, matchResult.roomId);
      if (res.success === false) {
        setInviteNotice(res.message);
        return;
      }
      setInvitedPlayerIds((prev) => [...prev, playerId]);
      setInviteNotice(`Đã gửi lời mời vào phòng tới ${username}.`);
    } catch (err) {
      setInviteNotice(err instanceof Error ? err.message : 'Không thể gửi lời mời.');
    }
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-[calc(100vh-64px)] relative">
      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />

      {/* Radar Search Overlay Modal when isSearching */}
      {isSearching && (
        <div className="absolute inset-0 z-50 bg-[#0B1220]/90 backdrop-blur-md flex flex-col items-center justify-center p-6 animate-fadeIn">
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center mb-8">
            <div className="absolute inset-0 rounded-full border border-gt-cyan/30 animate-sonar"></div>
            <div className="absolute inset-8 rounded-full border border-gt-cyan/20 animate-sonar" style={{ animationDelay: '0.8s' }}></div>
            <div className="absolute inset-16 rounded-full border border-gt-cyan/15 animate-sonar" style={{ animationDelay: '1.6s' }}></div>

            <div className="absolute inset-0 rounded-full border border-gt-cyan/20"></div>
            <div className="absolute inset-12 rounded-full border border-gt-border"></div>
            <div className="absolute inset-24 rounded-full border border-gt-border/60"></div>

            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-full h-px bg-gt-cyan/20"></div>
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-full w-px bg-gt-cyan/20"></div>
            </div>

            <div className="absolute inset-0 rounded-full overflow-hidden animate-radar">
              <div className="w-1/2 h-1/2 bg-gradient-to-br from-gt-cyan/40 to-transparent origin-bottom-right"></div>
            </div>

            <div className="absolute top-1/4 right-1/4 w-3 h-3 bg-gt-green rounded-full shadow-[0_0_10px_#22C55E] animate-ping"></div>
            <div className="absolute top-1/4 right-1/4 w-3 h-3 bg-gt-green rounded-full shadow-[0_0_10px_#22C55E]"></div>
            <div className="absolute bottom-1/3 left-1/4 w-2.5 h-2.5 bg-gt-cyan rounded-full shadow-[0_0_8px_#22D3EE] animate-pulse"></div>

            <div className="relative z-10 w-12 h-12 rounded-full bg-gt-bg border-2 border-gt-cyan flex items-center justify-center shadow-[0_0_20px_#22D3EE]">
              <Radio size={20} className="text-gt-cyan animate-pulse" />
            </div>
          </div>

          <div className="text-center space-y-2">
            <h3 className="font-heading text-xl sm:text-2xl font-bold text-white uppercase tracking-wider text-glow-cyan">
              ĐANG QUÉT PHÒNG &amp; ĐỒNG ĐỘI {activeGameMeta.name.toUpperCase()}...
            </h3>
            <p className="font-mono text-xs text-gt-cyan tracking-wider">
              KHU VỰC [{selectedRegion}] • RANK [{effectiveRank}] • VAI TRÒ CẦN [{neededRoles.join(', ')}]
            </p>
          </div>

          <div className="flex items-center gap-1.5 mt-6">
            <span className="w-1 bg-gt-cyan animate-eq-1 rounded-full"></span>
            <span className="w-1 bg-gt-cyan animate-eq-2 rounded-full"></span>
            <span className="w-1 bg-gt-cyan animate-eq-3 rounded-full"></span>
            <span className="w-1 bg-gt-cyan animate-eq-2 rounded-full"></span>
            <span className="w-1 bg-gt-cyan animate-eq-1 rounded-full"></span>
            <span className="font-mono text-[11px] text-gt-text-dim ml-2 uppercase">
              Đang kiểm tra phòng Voice còn trống &amp; người chơi sẵn sàng
            </span>
          </div>
        </div>
      )}

      {/* Left Sidebar: Game & Mode Selector */}
      <aside className="w-full md:w-[260px] bg-[#111C2E] border-b md:border-b-0 md:border-r border-gt-border flex flex-col flex-shrink-0 z-20">
        {/* Game Badge */}
        <div className="p-4 border-b border-gt-border bg-[#0B1220]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg border-2 border-gt-primary bg-gt-primary/10 flex items-center justify-center font-heading font-bold text-gt-cyan text-xs">
              {selectedGame}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-heading font-bold text-sm truncate text-white">
                {activeGameMeta.name}
              </h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-gt-green animate-pulse"></span>
                <span className="font-mono text-[11px] text-gt-text-dim">
                  {liveGameStats.openRoomsCount} phòng mở · {liveGameStats.onlinePlayers} online
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Mode Channels */}
        <div className="p-3 overflow-y-auto flex-1 space-y-5">
          {currentCategories.map((category) => (
            <div key={category.title}>
              <div className="px-2 mb-1.5 flex items-center justify-between">
                <span className="font-mono text-[10px] text-gt-text-dim uppercase tracking-widest font-bold">
                  {category.title}
                </span>
                <span className={`w-1.5 h-1.5 rounded-full ${category.dotColor}`}></span>
              </div>
              <div className="space-y-1">
                {category.channels.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChannel(ch.name)}
                    className={`w-full text-left px-3 py-2 font-mono text-xs flex justify-between items-center transition-all rounded-lg cursor-pointer ${
                      selectedChannel === ch.name
                        ? `${ch.activeStyle} font-bold`
                        : 'text-gt-text-dim hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Hash size={13} className="text-gt-cyan/70 shrink-0" />
                      {ch.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Game Switcher Tabs */}
        <div className="p-3 border-t border-gt-border bg-[#0B1220] grid grid-cols-4 gap-2">
          {GAMES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => handleSelectGame(g.id)}
              title={g.name}
              className={`h-9 rounded-lg border flex items-center justify-center font-heading font-bold text-xs transition-all cursor-pointer ${
                selectedGame === g.id
                  ? `${g.color} bg-[#18263B] shadow-[0_0_12px_rgba(34,211,238,0.25)]`
                  : 'border-gt-border text-gt-text-dim hover:border-gt-text hover:text-white'
              }`}
            >
              {g.id}
            </button>
          ))}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full bg-gt-bg overflow-y-auto">
        <header className="h-16 border-b border-gt-border flex items-center justify-between px-6 sm:px-8 flex-shrink-0 bg-[#0B1220]/90 backdrop-blur sticky top-0 z-10">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-gt-cyan text-xl font-mono">#</span>
            <h1 className="font-heading text-base sm:text-lg text-white font-bold truncate">
              {activeChannelLabel}
            </h1>
            <div className="h-4 w-px bg-gt-border hidden sm:block"></div>
            <span className="text-xs text-gt-text-dim font-mono hidden sm:inline">
              Ghép đội &amp; Tạo phòng tự động
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 bg-[#111C2E] border border-gt-border rounded-lg">
              <Volume2 size={13} className="text-gt-cyan mr-1" />
              <span className="w-1 bg-gt-cyan animate-eq-1 rounded-full"></span>
              <span className="w-1 bg-gt-cyan animate-eq-2 rounded-full"></span>
              <span className="w-1 bg-gt-cyan animate-eq-3 rounded-full"></span>
            </div>

            <div className="flex items-center gap-2 px-3 py-1 bg-gt-green/10 border border-gt-green/30 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-gt-green animate-pulse"></span>
              <span className="font-mono text-xs text-gt-green font-bold">
                {liveGameStats.openRoomsCount} PHÒNG SẴN SÀNG
              </span>
            </div>
          </div>
        </header>

        {/* Form Body */}
        <div className="flex-1 py-8 px-5 sm:px-10 max-w-5xl mx-auto w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Left: MY PROFILE */}
            <div className="space-y-6 bg-[#111C2E] border border-gt-border p-6 rounded-xl shadow-lg">
              <div className="border-b border-gt-border pb-3 flex items-center justify-between">
                <h2 className="font-heading text-sm text-gt-cyan font-bold uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-gt-cyan"></span>
                  Thông tin của bạn
                </h2>
                <span className="font-mono text-[10px] text-gt-text-dim uppercase">BƯỚC 01</span>
              </div>

              {/* I PLAY AS */}
              <div className="space-y-2.5">
                <label className="block font-mono text-xs text-gt-text-dim uppercase tracking-wider font-semibold">
                  Vai trò chính của bạn
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {currentRoles.myRoles.map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setSelectedRole(role)}
                      className={`py-2 px-2 font-mono text-xs transition-all border rounded-lg text-center cursor-pointer ${
                        selectedRole === role
                          ? 'bg-gt-primary text-white border-gt-primary font-bold shadow-[0_0_12px_rgba(59,130,246,0.35)]'
                          : 'bg-[#0B1220] text-gt-text-dim border-gt-border hover:border-gt-cyan/50 hover:text-white'
                      }`}
                    >
                      {ROLE_VIETNAMESE_LABELS[role] || role}
                    </button>
                  ))}
                </div>
              </div>

              {/* MY RANK */}
              <div className="space-y-2.5">
                <label className="block font-mono text-xs text-gt-text-dim uppercase tracking-wider font-semibold">
                  Bậc Rank hiện tại
                </label>
                <div className="relative">
                  <select
                    value={effectiveRank}
                    onChange={(e) => setSelectedRank(e.target.value)}
                    className="w-full bg-[#0B1220] border border-gt-border hover:border-gt-cyan text-white font-sans font-semibold text-sm px-4 py-2.5 rounded-lg appearance-none focus:outline-none focus:border-gt-cyan transition-colors cursor-pointer"
                  >
                    {currentRanks.map((rank) => (
                      <option key={rank} value={rank} className="bg-[#111C2E]">
                        {rank}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gt-cyan" />
                </div>
              </div>

              {/* REGION */}
              <div className="space-y-2.5">
                <label className="block font-mono text-xs text-gt-text-dim uppercase tracking-wider font-semibold">
                  Khu vực máy chủ
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {REGIONS.map((region) => (
                    <button
                      key={region}
                      type="button"
                      onClick={() => setSelectedRegion(region)}
                      className={`py-2 px-1 font-mono text-xs uppercase transition-all border rounded-lg text-center cursor-pointer ${
                        selectedRegion === region
                          ? 'bg-gt-cyan text-black border-gt-cyan font-bold'
                          : 'bg-[#0B1220] text-gt-text-dim border-gt-border hover:border-gt-cyan/50 hover:text-white'
                      }`}
                    >
                      {region}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: SQUAD REQUIREMENTS */}
            <div className="space-y-6 bg-[#111C2E] border border-gt-border p-6 rounded-xl shadow-lg">
              <div className="border-b border-gt-border pb-3 flex items-center justify-between">
                <h2 className="font-heading text-sm text-gt-yellow font-bold uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-gt-yellow"></span>
                  Yêu cầu đồng đội
                </h2>
                <span className="font-mono text-[10px] text-gt-text-dim uppercase">BƯỚC 02</span>
              </div>

              {/* ROLES NEEDED */}
              <div className="space-y-2.5">
                <label className="block font-mono text-xs text-gt-text-dim uppercase tracking-wider font-semibold">
                  Vị trí cần tuyển trong đội
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {currentRoles.squadRoles.map((role) => {
                    const isActive = neededRoles.includes(role);
                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => toggleNeededRole(role)}
                        className={`py-2 px-2 font-mono text-xs transition-all border rounded-lg text-center cursor-pointer ${
                          isActive
                            ? 'bg-gt-yellow text-black border-gt-yellow font-bold'
                            : 'bg-[#0B1220] text-gt-text-dim border-gt-border hover:border-gt-yellow/50 hover:text-white'
                        }`}
                      >
                        {ROLE_VIETNAMESE_LABELS[role] || role}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* COMMS */}
              <div className="space-y-2.5">
                <label className="block font-mono text-xs text-gt-text-dim uppercase tracking-wider font-semibold">
                  Giao tiếp Voice
                </label>
                <div>
                  <button
                    type="button"
                    onClick={() => setMicRequired(!micRequired)}
                    className={`inline-flex items-center gap-2 px-4 py-2 font-mono text-xs border rounded-lg transition-all cursor-pointer ${
                      micRequired
                        ? 'bg-gt-cyan/15 border-gt-cyan text-gt-cyan font-bold'
                        : 'bg-[#0B1220] border-gt-border text-gt-text-dim'
                    }`}
                  >
                    <Mic size={14} />
                    <span>{micRequired ? 'Bắt buộc có Micro' : 'Không bắt buộc Micro'}</span>
                    {micRequired && <Check size={14} className="text-gt-cyan" />}
                  </button>
                </div>
              </div>

              {/* MATCH CRITERIA PREVIEW */}
              <div className="space-y-2.5 pt-1">
                <label className="block font-mono text-xs text-gt-text-dim uppercase tracking-wider font-semibold">
                  Tóm tắt tiêu chí ghép đội
                </label>
                <div className="bg-[#0B1220] border border-gt-border p-4 rounded-lg">
                  <div className="font-heading text-xs sm:text-sm text-gt-green font-bold mb-2 flex items-center gap-2">
                    <Zap size={14} />
                    <span>
                      {ROLE_VIETNAMESE_LABELS[selectedRole] || selectedRole} →{' '}
                      {neededRoles.map((r) => ROLE_VIETNAMESE_LABELS[r] || r).join(', ')}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs font-mono text-gt-text-dim">
                    <span className="px-2 py-0.5 bg-[#18263B] border border-gt-border rounded text-white">
                      {effectiveRank}
                    </span>
                    <span className="px-2 py-0.5 bg-[#18263B] border border-gt-border rounded text-gt-yellow">
                      {selectedRegion}
                    </span>
                    <span className="px-2 py-0.5 bg-[#18263B] border border-gt-border rounded text-gt-cyan flex items-center gap-1">
                      Micro: {micRequired ? 'Có' : 'Tùy chọn'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action & Match Result */}
          <div className="max-w-2xl mx-auto space-y-5">
            <div className="max-w-md mx-auto text-center">
              <button
                type="button"
                onClick={() => void handleMatchmake()}
                disabled={isSearching}
                className="w-full bg-gt-primary hover:bg-blue-500 text-white font-heading text-sm sm:text-base uppercase py-4 px-10 rounded-xl shadow-[0_0_24px_rgba(59,130,246,0.4)] transition-all duration-200 font-bold tracking-wider flex items-center justify-center gap-2.5 active:scale-95 disabled:opacity-70 cursor-pointer"
              >
                {user ? <Zap size={18} /> : <LogIn size={18} />}
                <span>{user ? 'TÌM ĐỘI & GHÉP PHÒNG NGAY' : 'ĐĂNG NHẬP ĐỂ GHÉP ĐỘI'}</span>
              </button>
            </div>

            {matchResult && (
              <div className="p-6 bg-[#111C2E] border-2 border-gt-green/70 rounded-xl font-mono text-xs space-y-5 animate-fadeIn shadow-[0_0_24px_rgba(34,197,94,0.18)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gt-border">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-bold font-heading text-base text-white">
                      <UserCheck size={18} className="text-gt-green" />
                      <span>
                        {matchResult.createdNewRoom
                          ? 'ĐÃ TẠO PHÒNG SQUAD MỚI CHO BẠN!'
                          : 'ĐÃ TÌM THẤY PHÒNG VOICE PHÙ HỢP!'}
                      </span>
                    </div>
                    <p className="text-gt-text-dim text-xs">
                      Phòng:{' '}
                      <span className="text-gt-cyan font-bold">
                        {matchResult.roomName || matchResult.lobbyId}
                      </span>{' '}
                      · Sức chứa dự kiến:{' '}
                      <span className="text-white font-bold">
                        {matchResult.matchedCount ?? 1}/{matchResult.maxPlayers ?? 5}
                      </span>{' '}
                      người
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={matchResult.voiceChannelUrl}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-gt-primary hover:bg-blue-500 text-white font-heading font-bold text-xs uppercase rounded-lg transition-colors"
                    >
                      <span>Vào phòng Voice ngay</span>
                      <ArrowRight size={14} />
                    </Link>
                    <button
                      type="button"
                      onClick={resetMatchmaking}
                      className="px-3 py-2.5 border border-gt-border text-gt-text-dim hover:text-white hover:border-gt-cyan rounded-lg text-xs cursor-pointer transition-colors"
                    >
                      Ghép lại
                    </button>
                  </div>
                </div>

                {/* Matched Teammates */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wider text-gt-cyan font-bold">
                      Đồng đội gợi ý phù hợp ({matchResult.matchedPlayers?.length ?? 0})
                    </span>
                    {inviteNotice && (
                      <span className="text-[11px] text-gt-green">{inviteNotice}</span>
                    )}
                  </div>

                  {!matchResult.matchedPlayers || matchResult.matchedPlayers.length === 0 ? (
                    <p className="text-gt-text-dim text-xs py-2">
                      Chưa có người chơi sẵn sàng khớp hết bộ lọc — bạn có thể vào thẳng phòng Voice để chờ hoặc mời từ Danh sách người chơi.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {matchResult.matchedPlayers.map((mate) => {
                        const alreadyInvited = invitedPlayerIds.includes(mate.id);
                        return (
                          <div
                            key={mate.id}
                            className="p-3 bg-[#18263B] border border-gt-border rounded-lg flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <UserAvatar
                                username={mate.username}
                                avatarUrl={mate.avatarUrl}
                                avatarDecoration={mate.avatarDecoration}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="font-heading font-bold text-white text-xs truncate">
                                  {mate.username}
                                </div>
                                <div className="text-[11px] text-gt-text-dim truncate">
                                  {mate.rank} · {(mate.roles || []).slice(0, 2).join(', ')}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={alreadyInvited}
                              onClick={() => void handleInviteMatchedPlayer(mate.id, mate.username)}
                              className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                                alreadyInvited
                                  ? 'bg-gt-green/15 border border-gt-green/40 text-gt-green cursor-default'
                                  : 'bg-gt-primary/15 hover:bg-gt-primary border border-gt-primary/50 text-gt-cyan hover:text-white'
                              }`}
                            >
                              {alreadyInvited ? <Check size={12} /> : <UserPlus size={12} />}
                              <span>{alreadyInvited ? 'Đã mời' : 'Mời vào phòng'}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {error && (
              <div role="alert" className="p-3.5 rounded-lg border border-gt-red/60 bg-gt-red/10 text-gt-red font-mono text-xs text-center">
                {error}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
