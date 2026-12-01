'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { GameFilterTabs } from './GameFilterTabs';
import { RoomCard } from './RoomCard';
import { CreateRoomModal } from './CreateRoomModal';
import { ActiveRoom } from './ActiveRoom';
import { useVoiceRooms } from '../hooks/useVoiceRooms';
import type { VoiceRoom } from '../types/voice.types';
import { useAppState } from '@/contexts/AppStateContext';
import { useVoiceSession } from '@/contexts/VoiceSessionContext';

export const VoiceLoungesSection: React.FC = () => {
  const searchParams = useSearchParams();
  const joinRoomParam = searchParams.get('joinRoom') || searchParams.get('roomId');

  const { activeJoinedRoom, setActiveJoinedRoom } = useAppState();
  const { isRoomMinimized, setIsRoomMinimized, leaveRoom } = useVoiceSession();
  const [hasAutoJoined, setHasAutoJoined] = useState(false);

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

  // Automatically join target room if coming from AI Recommendation or Squad Finder with ?joinRoom=...
  useEffect(() => {
    if (!joinRoomParam || hasAutoJoined || rooms.length === 0) return;
    const timeout = window.setTimeout(() => {
      const match = rooms.find(r => r.id.toLowerCase() === joinRoomParam.toLowerCase());

      if (match) {
        setActiveJoinedRoom(match);
        setHasAutoJoined(true);
      }
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [joinRoomParam, hasAutoJoined, rooms]);

  // If user is currently in a room, render the inside room view (Screenshot 2)
  if (activeJoinedRoom && !isRoomMinimized) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <ActiveRoom
          initialRoom={activeJoinedRoom}
          onLeave={() => {
            setActiveJoinedRoom(null);
            setIsRoomMinimized(false);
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
            <span>-- HOME</span>
            <span>/</span>
            <span className="text-gt-cyan">VOICE LOUNGES</span>
          </div>
          <div className="flex items-baseline gap-3">
            <h1 className="font-orbitron font-extrabold text-2xl lg:text-3xl text-white tracking-wider">
              VOICE LOUNGES
            </h1>
            <span className="text-[11px] font-mono text-gray-400 tracking-wider">
              VOICE ROOMS · LIVE · {rawRoomsCount} ROOMS ACTIVE
            </span>
          </div>
        </div>

        {/* Live Players Online Counter */}
        <div className="flex items-center gap-2 self-start sm:self-auto bg-[#0D121B]/80 border border-gray-800 px-3.5 py-1.5 rounded-full text-xs font-mono text-emerald-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#10b981]" />
          <span className="font-bold">{totalPlayersOnline}</span>
          <span className="text-gray-400">PLAYERS ONLINE</span>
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
              onClick={() => void leaveRoom()}
              className="px-4 py-2 rounded-xl border border-rose-500/50 bg-rose-950/30 text-rose-300 hover:bg-rose-600 hover:text-white text-xs font-mono font-bold tracking-wider uppercase transition-all"
            >
              Rời phòng
            </button>
          </div>
        </div>
      )}

      {/* Filter Tabs & Search & Create */}
      <GameFilterTabs
        games={games}
        activeGameId={activeGameId}
        onSelectGame={setActiveGameId}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onCreateRoomClick={() => setIsCreateModalOpen(true)}
      />

      {error && (
        <div role="alert" className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-rose-500/40 bg-rose-950/20 px-4 py-3 text-sm text-rose-300">
          <span>{error}</span>
          <button onClick={() => void refreshRooms()} className="shrink-0 rounded border border-rose-400/50 px-3 py-1 text-xs hover:bg-rose-500/10">
            Thử lại
          </button>
        </div>
      )}

      {/* Rooms Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-56 bg-[#0D121B]/60 rounded-xl border border-gray-800"
            />
          ))}
        </div>
      ) : rooms.length === 0 ? (
        <div className="py-20 text-center bg-[#0D121B]/40 rounded-2xl border border-dashed border-gray-800">
          <p className="font-orbitron text-gray-400 text-sm tracking-wide">
            NO ACTIVE VOICE LOUNGES FOUND
          </p>
          <p className="text-xs font-mono text-gray-500 mt-2">
            Be the first operative to deploy a room in this sector.
          </p>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="mt-4 px-4 py-2 bg-gt-cyan/20 border border-gt-cyan/50 text-gt-cyan hover:bg-gt-cyan hover:text-gt-bg text-xs font-mono uppercase tracking-wider rounded-lg transition-all"
          >
            + Create Room
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.map(room => (
            <RoomCard
              key={room.id}
              room={room}
              onJoin={joined => setActiveJoinedRoom(joined)}
            />
          ))}
        </div>
      )}

      {/* Modal for creating a new room */}
      <CreateRoomModal
        isOpen={isCreateModalOpen}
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
