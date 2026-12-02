'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Mic, MicOff, Volume2, VolumeX, PhoneOff, Maximize2, Users } from 'lucide-react';
import { useVoiceSession } from '@/contexts/VoiceSessionContext';
import { ConnectionState } from 'livekit-client';

export const PersistentVoiceBar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const {
    connectedRoom,
    connectionState,
    participants,
    isMuted,
    isDeafened,
    isRoomMinimized,
    setIsRoomMinimized,
    toggleMute,
    toggleDeafen,
    leaveRoom,
  } = useVoiceSession();

  // If not in a room, or already viewing the full active room on /voice-lounges, don't show floating mini-call
  if (!connectedRoom || (pathname === '/voice-lounges' && !isRoomMinimized)) {
    return null;
  }

  const isConnected = connectionState === ConnectionState.Connected;
  const activeCount = participants.length > 0 ? participants.length : (connectedRoom.onlineCount || 1);
  const capacity = connectedRoom.capacity || 10;

  const featuredParticipant =
    participants.find(p => p.isSpeaking) ||
    participants.find(p => p.isLocal) ||
    participants[0];

  const featuredName =
    featuredParticipant?.name ||
    featuredParticipant?.identity ||
    connectedRoom.members[0]?.username ||
    'Bạn';
  const featuredLetter = (featuredName || 'B')[0].toUpperCase();
  const isFeaturedSpeaking = Boolean(featuredParticipant?.isSpeaking);
  const isFeaturedMuted = featuredParticipant
    ? featuredParticipant.isLocal
      ? isMuted
      : !featuredParticipant.isMicrophoneEnabled
    : isMuted;

  const handleOpenRoom = () => {
    setIsRoomMinimized(false);
    router.push('/voice-lounges');
  };

  return (
    <aside
      aria-label="Cửa sổ cuộc gọi voice thu nhỏ"
      className="fixed bottom-5 right-5 z-50 w-72 rounded-2xl border border-gt-cyan/50 bg-[#111C2E]/95 shadow-[0_12px_40px_rgba(0,0,0,0.8),0_0_25px_rgba(34,211,238,0.2)] backdrop-blur-md overflow-hidden animate-in slide-in-from-bottom-4 duration-300"
    >
      {/* Top Header Bar */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-gray-800/80 bg-[#0F1522]">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isConnected
                ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]'
                : 'bg-amber-400 animate-pulse'
            }`}
          />
          <span className="font-orbitron font-bold text-xs text-white truncate">
            {connectedRoom.name}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald-300 bg-emerald-950/50 border border-emerald-500/30 px-2 py-0.5 rounded-full">
            <Users className="w-3 h-3" />
            <span>{activeCount}/{capacity}</span>
          </span>
          <button
            type="button"
            onClick={handleOpenRoom}
            title="Mở rộng phòng voice"
            aria-label="Mở rộng phòng voice"
            className="p-1.5 rounded-lg text-gray-400 hover:text-gt-cyan hover:bg-gray-800/70 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Middle Visual Stage (Google Meet style mini-call preview) */}
      <div
        onClick={handleOpenRoom}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpenRoom();
          }
        }}
        title="Bấm để mở lại giao diện phòng"
        className="relative h-32 px-4 py-3 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,_rgba(34,211,238,0.12)_0%,_#0B1220_75%)] cursor-pointer group"
      >
        <div className="relative">
          <div
            className={`w-14 h-14 rounded-full flex items-center justify-center font-orbitron font-bold text-xl transition-all duration-300 ${
              isFeaturedSpeaking
                ? 'border-2 border-emerald-400 bg-emerald-950/40 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.5)] scale-105'
                : 'border-2 border-gt-cyan/70 bg-cyan-950/30 text-gt-cyan shadow-[0_0_15px_rgba(34,211,238,0.2)]'
            }`}
          >
            {featuredLetter}
          </div>
          {isFeaturedMuted && (
            <span className="absolute -bottom-1 -right-1 bg-rose-600 text-white rounded-full p-1 border border-[#0B1220]">
              <MicOff className="w-3 h-3" />
            </span>
          )}
        </div>

        <div className="mt-2 text-center max-w-full">
          <div className="text-xs font-orbitron font-semibold text-white truncate px-2 group-hover:text-gt-cyan transition-colors">
            {featuredName}
          </div>
          <div className="text-[11px] font-mono text-gray-400">
            {isFeaturedSpeaking
              ? 'Đang nói...'
              : isConnected
              ? connectedRoom.gameName || 'Đã kết nối voice'
              : 'Đang kết nối...'}
          </div>
        </div>

        {/* Participant avatar chips if multiple people */}
        {participants.length > 1 && (
          <div className="absolute top-2.5 right-2.5 flex -space-x-1.5">
            {participants.slice(0, 3).map((p, idx) => (
              <div
                key={p.sid || idx}
                title={p.name || p.identity}
                className="w-6 h-6 rounded-full border border-[#0B1220] bg-[#151D2B] text-[10px] font-orbitron font-bold text-cyan-300 flex items-center justify-center"
              >
                {(p.name || p.identity || 'U')[0].toUpperCase()}
              </div>
            ))}
            {participants.length > 3 && (
              <div className="w-6 h-6 rounded-full border border-[#0B1220] bg-gray-800 text-[10px] font-mono text-gray-300 flex items-center justify-center">
                +{participants.length - 3}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Quick-Action Bar */}
      <div className="flex items-center justify-center gap-2.5 px-3 py-2.5 border-t border-gray-800/80 bg-[#111C2E]">
        <button
          type="button"
          onClick={() => void toggleMute()}
          aria-pressed={isMuted}
          aria-label={isMuted ? 'Bật micro' : 'Tắt micro'}
          title={isMuted ? 'Bật micro' : 'Tắt micro'}
          className={`p-2.5 rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer ${
            isMuted
              ? 'bg-rose-950/60 border-rose-500/60 text-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.3)]'
              : 'bg-[#18263B] border-gray-800 hover:border-gray-700 text-gray-200 hover:text-white'
          }`}
        >
          {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={toggleDeafen}
          aria-pressed={isDeafened}
          aria-label={isDeafened ? 'Bật âm thanh phòng' : 'Tắt âm thanh phòng'}
          title={isDeafened ? 'Bật âm thanh phòng' : 'Tắt âm thanh phòng'}
          className={`p-2.5 rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer ${
            isDeafened
              ? 'bg-rose-950/60 border-rose-500/60 text-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.3)]'
              : 'bg-[#18263B] border-gray-800 hover:border-gray-700 text-gray-200 hover:text-white'
          }`}
        >
          {isDeafened ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={handleOpenRoom}
          title="Mở giao diện phòng voice"
          className="px-3 py-2 rounded-xl bg-gt-cyan/20 border border-gt-cyan/50 text-gt-cyan hover:bg-gt-cyan hover:text-black font-mono text-xs transition-all duration-200 font-bold active:scale-95 cursor-pointer"
        >
          Mở phòng
        </button>

        <button
          type="button"
          onClick={() => void leaveRoom()}
          aria-label="Rời phòng voice"
          title="Rời phòng voice"
          className="p-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_15px_rgba(225,29,72,0.4)] hover:shadow-[0_0_20px_rgba(225,29,72,0.6)] transition-all duration-200 active:scale-95 cursor-pointer"
        >
          <PhoneOff className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
