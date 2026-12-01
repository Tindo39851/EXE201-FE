'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  LayoutGrid,
  Lock,
  Plus,
  Search,
  Table2,
  Users,
  X,
} from 'lucide-react';
import { GameBannerGrid } from './GameBannerGrid';
import { RoomCard } from './RoomCard';
import { RoomTable } from './RoomTable';
import { CreateRoomModal } from './CreateRoomModal';
import { ActiveRoom } from './ActiveRoom';
import { useVoiceRooms } from '../hooks/useVoiceRooms';
import { voiceService } from '../services/voice.service';
import type { VoiceRoom } from '../types/voice.types';
import { useAppState } from '@/contexts/AppStateContext';
import { useAuth } from '@/contexts/AuthContext';
import { useVoiceSession } from '@/contexts/VoiceSessionContext';
import { getApiErrorMessage } from '@/services/api-client';

let consumedJoinRoomId: string | null = null;

export const VoiceLoungesSection: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const joinRoomParam = searchParams.get('joinRoom') || searchParams.get('roomId');

  const { user } = useAuth();
  const { activeJoinedRoom, setActiveJoinedRoom } = useAppState();
  const { isRoomMinimized, setIsRoomMinimized, leaveRoom } = useVoiceSession();
  const [joinError, setJoinError] = useState<string | null>(null);
  const [passwordTargetRoom, setPasswordTargetRoom] = useState<VoiceRoom | null>(null);
  const [roomPasswordInput, setRoomPasswordInput] = useState('');
  const [showRoomPassword, setShowRoomPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);

  const canManageRoom = useCallback(
    (room: VoiceRoom) =>
      Boolean(user && (user.id === room.ownerId || user.role === 'ADMIN')),
    [user]
  );

  const handleRequestJoinRoom = useCallback(
    (room: VoiceRoom) => {
      setJoinError(null);
      if (room.isLocked && !canManageRoom(room)) {
        setJoinError('Phòng này hiện đang bị khóa bởi chủ phòng.');
        return;
      }
      if (room.hasPassword && !canManageRoom(room)) {
        setPasswordTargetRoom(room);
        setRoomPasswordInput('');
        setShowRoomPassword(false);
        setPasswordError(null);
        return;
      }
      setIsRoomMinimized(false);
      setActiveJoinedRoom(room);
    },
    [canManageRoom, setActiveJoinedRoom, setIsRoomMinimized]
  );

  const closePasswordModal = useCallback(() => {
    if (isVerifyingPassword) return;
    setPasswordTargetRoom(null);
    setRoomPasswordInput('');
    setShowRoomPassword(false);
    setPasswordError(null);
  }, [isVerifyingPassword]);

  useEffect(() => {
    if (!passwordTargetRoom) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePasswordModal();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [passwordTargetRoom, closePasswordModal]);

  const handlePasswordSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!passwordTargetRoom || !roomPasswordInput.trim() || isVerifyingPassword) return;
    setIsVerifyingPassword(true);
    setPasswordError(null);
    try {
      const joined = await voiceService.joinRoom(
        passwordTargetRoom.id,
        user ? { id: user.id, username: user.username } : undefined,
        roomPasswordInput.trim()
      );
      setPasswordTargetRoom(null);
      setRoomPasswordInput('');
      setShowRoomPassword(false);
      setIsRoomMinimized(false);
      setActiveJoinedRoom(joined);
    } catch (err) {
      setPasswordError(
        getApiErrorMessage(err, 'Mật khẩu phòng không chính xác.')
      );
    } finally {
      setIsVerifyingPassword(false);
    }
  };

  const {
    games,
    rooms,
    rawRoomsCount,
    activeGameId,
    setActiveGameId,
    searchQuery,
    setSearchQuery,
    totalPlayersOnline,
    loading,
    error,
    isCreateModalOpen,
    setIsCreateModalOpen,
    handleCreateRoom,
    refreshRooms,
  } = useVoiceRooms();

  const roomsRef = useRef<VoiceRoom[]>(rooms);
  const joinHandlerRef = useRef(handleRequestJoinRoom);

  useEffect(() => {
    roomsRef.current = rooms;
  }, [rooms]);

  useEffect(() => {
    joinHandlerRef.current = handleRequestJoinRoom;
  }, [handleRequestJoinRoom]);

  // Automatically join target room if coming from AI Recommendation or Squad Finder with ?joinRoom=...
  useEffect(() => {
    if (!joinRoomParam) {
      consumedJoinRoomId = null;
      return;
    }
    if (consumedJoinRoomId === joinRoomParam) return;
    const requestedRoomId = joinRoomParam;
    let cancelled = false;

    const timeout = window.setTimeout(async () => {
      consumedJoinRoomId = requestedRoomId;

      let targetRoom = roomsRef.current.find(
        r => r.id.toLowerCase() === requestedRoomId.toLowerCase()
      );
      if (!targetRoom) {
        try {
          targetRoom = (await voiceService.getRoomDetails(requestedRoomId)) ?? undefined;
        } catch {
          targetRoom = undefined;
        }
      }

      if (cancelled) return;
      router.replace('/voice-lounges', { scroll: false });
      if (targetRoom) {
        joinHandlerRef.current(targetRoom);
      } else {
        setJoinError('Không tìm thấy phòng Voice được yêu cầu hoặc phòng đã đóng.');
      }
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [joinRoomParam, router]);

  // If user is currently in a room, render the inside room view
  if (activeJoinedRoom && !isRoomMinimized) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <ActiveRoom
          initialRoom={activeJoinedRoom}
          onLeave={() => {
            consumedJoinRoomId = null;
            setActiveJoinedRoom(null);
            setIsRoomMinimized(false);
            if (joinRoomParam) {
              router.replace('/voice-lounges', { scroll: false });
            }
          }}
        />
      </div>
    );
  }

  // Otherwise, render the Room Listing grid (Screenshot 1)
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Subheader Breadcrumbs & Live Telemetry */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-gray-500 uppercase tracking-widest mb-1">
            <span>Trang chủ</span>
            <span>/</span>
            <span className="text-gt-cyan">Phòng Voice</span>
          </div>
          <div className="flex items-baseline gap-3 flex-wrap">
            <h1 className="font-orbitron font-extrabold text-2xl lg:text-3xl text-white tracking-wider">
              PHÒNG VOICE
            </h1>
            <span className="text-xs font-mono text-gray-400 tracking-wider">
              {rawRoomsCount} phòng đang mở
            </span>
          </div>
        </div>

        {/* Live Players Online Counter */}
        <div className="flex items-center gap-2 self-start sm:self-auto bg-[#0D121B]/80 border border-gray-800 px-3.5 py-1.5 rounded-full text-xs font-mono text-emerald-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#10b981]" />
          <span className="font-bold">{totalPlayersOnline}</span>
          <span className="text-gray-400">người đang voice</span>
        </div>
      </div>

      {/* Active Voice Session Banner when Minimized */}
      {activeJoinedRoom && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-gt-cyan/50 bg-[#0B0F17]/90 px-5 py-3 shadow-[0_0_15px_rgba(0,240,255,0.15)]">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#10b981]" />
            <div>
              <div className="text-[10px] font-mono text-emerald-400 font-bold tracking-wider uppercase">
                ĐANG KẾT NỐI VOICE CHAT
              </div>
              <div className="font-orbitron font-bold text-white text-sm">
                {activeJoinedRoom.name}{' '}
                <span className="text-xs font-mono text-gray-400 font-normal">({activeJoinedRoom.gameName})</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsRoomMinimized(false)}
              className="px-4 py-2 rounded-xl border border-gt-cyan bg-gt-cyan/20 text-gt-cyan hover:bg-gt-cyan hover:text-black text-xs font-mono font-bold tracking-wider uppercase transition-all"
            >
              Mở lại phòng
            </button>
            <button
              onClick={() => {
                consumedJoinRoomId = null;
                void leaveRoom();
              }}
              className="px-4 py-2 rounded-xl border border-rose-500/50 bg-rose-950/30 text-rose-300 hover:bg-rose-600 hover:text-white text-xs font-mono font-bold tracking-wider uppercase transition-all cursor-pointer"
            >
              Rời phòng
            </button>
          </div>
        </div>
      )}

      {/* Filter / 2-step Game Banner -> Room List */}
      {(error || joinError) && (
        <div role="alert" className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-rose-500/40 bg-rose-950/20 px-4 py-3 text-sm text-rose-300">
          <span>{joinError || error}</span>
          <div className="flex items-center gap-2 shrink-0">
            {error && (
              <button onClick={() => void refreshRooms()} className="rounded border border-rose-400/50 px-3 py-1 text-xs hover:bg-rose-500/10 cursor-pointer">
                Thử lại
              </button>
            )}
            {joinError && (
              <button onClick={() => setJoinError(null)} className="rounded border border-rose-400/50 px-3 py-1 text-xs hover:bg-rose-500/10 cursor-pointer">
                Đóng
              </button>
            )}
          </div>
        </div>
      )}

      {activeGameId === 'all' ? (
        <GameBannerGrid
          games={games}
          loading={loading}
          onSelectGame={gameId => {
            setSearchQuery('');
            setActiveGameId(gameId);
          }}
          onCreateRoomClick={() => setIsCreateModalOpen(true)}
        />
      ) : (
        <VoiceRoomListView
          selectedGame={games.find(g => g.id === activeGameId)}
          activeGameId={activeGameId}
          rooms={rooms}
          loading={loading}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onBackToGames={() => {
            setSearchQuery('');
            setActiveGameId('all');
          }}
          onCreateRoomClick={() => setIsCreateModalOpen(true)}
          canManageRoom={canManageRoom}
          onJoinRoom={handleRequestJoinRoom}
        />
      )}

      {/* Room Password Prompt Modal */}
      {passwordTargetRoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Nhập mật khẩu phòng"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={closePasswordModal}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-gt-cyan/50 bg-[#0B0F17] p-6 shadow-[0_0_40px_rgba(0,240,255,0.18)] space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-orbitron font-bold text-base text-white">
                    Phòng yêu cầu mật khẩu
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[260px]">
                    {passwordTargetRoom.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closePasswordModal}
                aria-label="Đóng"
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800/70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label htmlFor="join-room-password" className="block text-xs font-mono text-gray-300 uppercase tracking-wider mb-2">
                  Mật khẩu phòng
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="join-room-password"
                    type={showRoomPassword ? 'text' : 'password'}
                    autoFocus
                    maxLength={64}
                    placeholder="Nhập mật khẩu để vào phòng..."
                    value={roomPasswordInput}
                    onChange={e => setRoomPasswordInput(e.target.value)}
                    className="w-full bg-[#121824] border border-gray-800 focus:border-gt-cyan rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRoomPassword(prev => !prev)}
                    aria-label={showRoomPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
                  >
                    {showRoomPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {passwordError && (
                <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-3.5 py-2 text-xs text-rose-300">
                  {passwordError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={closePasswordModal}
                  className="px-4 py-2 rounded-xl border border-gray-800 text-xs font-medium text-gray-300 hover:text-white hover:bg-gray-800/60 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={!roomPasswordInput.trim() || isVerifyingPassword}
                  className="px-4 py-2 rounded-xl bg-gt-cyan text-gt-bg hover:bg-cyan-300 text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-40 cursor-pointer"
                >
                  {isVerifyingPassword ? 'Đang kiểm tra...' : 'Vào phòng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal for creating a new room */}
      <CreateRoomModal
        key={`${activeGameId}-${isCreateModalOpen ? 'open' : 'closed'}`}
        isOpen={isCreateModalOpen}
        defaultGameId={activeGameId !== 'all' ? activeGameId : undefined}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={async dto => {
          const created = await handleCreateRoom(dto);
          if (created) {
            setIsRoomMinimized(false);
            setActiveJoinedRoom(created);
          }
          return created;
        }}
      />
    </div>
  );
};

interface VoiceRoomListViewProps {
  selectedGame?: { id: string; name: string; shortName: string; count: number; onlineCount?: number };
  activeGameId: string;
  rooms: VoiceRoom[];
  loading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onBackToGames: () => void;
  onCreateRoomClick: () => void;
  canManageRoom: (room: VoiceRoom) => boolean;
  onJoinRoom: (room: VoiceRoom) => void;
}

const VoiceRoomListView: React.FC<VoiceRoomListViewProps> = ({
  selectedGame,
  activeGameId,
  rooms,
  loading,
  searchQuery,
  onSearchChange,
  onBackToGames,
  onCreateRoomClick,
  canManageRoom,
  onJoinRoom,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem('gametrust_voice_view_mode');
        if (saved === 'grid' || saved === 'table') {
          setViewMode(saved);
        }
      } catch {
        // ignore localStorage access errors
      }
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  const handleViewModeChange = (mode: 'grid' | 'table') => {
    setViewMode(mode);
    try {
      window.localStorage.setItem('gametrust_voice_view_mode', mode);
    } catch {
      // ignore localStorage access errors
    }
  };

  return (
    <div className="space-y-6">
      {/* Room List Toolbar: Back to Game Banners + Search + Grid/Table Toggle + Create */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-gray-800/80">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToGames}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0D121B] border border-gray-800 hover:border-gt-cyan/60 text-xs font-semibold text-gray-200 hover:text-gt-cyan transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Chọn game khác
          </button>

          <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-[#0D121B]/70 border border-gray-800/90">
            <span className="text-sm font-bold text-white">
              {selectedGame?.name ?? activeGameId}
            </span>
            <span className="text-gray-700">•</span>
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300 font-medium">
              <Users className="w-3.5 h-3.5" />
              {selectedGame?.onlineCount ?? 0} đang voice
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search rooms */}
          <div className="relative flex-1 sm:flex-initial sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              placeholder="Tìm phòng, rank, tag..."
              aria-label="Tìm kiếm phòng"
              className="w-full bg-[#0D121B] border border-gray-800 focus:border-gt-cyan rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 outline-none transition-colors"
            />
          </div>

          {/* Grid / Table view toggle */}
          <div
            role="group"
            aria-label="Chế độ hiển thị phòng"
            className="inline-flex items-center p-1 rounded-xl bg-[#0D121B] border border-gray-800"
          >
            <button
              type="button"
              onClick={() => handleViewModeChange('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-gt-cyan/20 text-gt-cyan border border-gt-cyan/40'
                  : 'text-gray-400 hover:text-white border border-transparent'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Dạng lưới
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange('table')}
              aria-pressed={viewMode === 'table'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-gt-cyan/20 text-gt-cyan border border-gt-cyan/40'
                  : 'text-gray-400 hover:text-white border border-transparent'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Dạng bảng
            </button>
          </div>

          {/* Create Room CTA */}
          <button
            type="button"
            onClick={onCreateRoomClick}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gt-cyan text-gt-bg hover:bg-cyan-300 text-xs font-bold uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(0,240,255,0.28)] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tạo phòng
          </button>
        </div>
      </div>

      {/* Rooms Content (Grid or Table) */}
      {loading ? (
        viewMode === 'table' ? (
          <div className="space-y-2.5 animate-pulse">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-14 bg-[#0D121B]/60 rounded-xl border border-gray-800"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-56 bg-[#0D121B]/60 rounded-xl border border-gray-800"
              />
            ))}
          </div>
        )
      ) : rooms.length === 0 ? (
        <div className="py-20 text-center bg-[#0D121B]/40 rounded-2xl border border-dashed border-gray-800">
          <p className="text-gray-300 text-sm font-semibold">
            Chưa có phòng voice nào đang mở cho tựa game này
          </p>
          <p className="text-xs text-gray-500 mt-2">
            Hãy là người đầu tiên tạo phòng và rủ đồng đội vào chơi cùng!
          </p>
          <button
            type="button"
            onClick={onCreateRoomClick}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-gt-cyan/20 border border-gt-cyan/50 text-gt-cyan hover:bg-gt-cyan hover:text-gt-bg text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tạo phòng ngay
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <RoomTable rooms={rooms} canManageRoom={canManageRoom} onJoin={onJoinRoom} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.map(room => (
            <RoomCard
              key={room.id}
              room={room}
              canBypassLock={canManageRoom(room)}
              onJoin={onJoinRoom}
            />
          ))}
        </div>
      )}
    </div>
  );
};
