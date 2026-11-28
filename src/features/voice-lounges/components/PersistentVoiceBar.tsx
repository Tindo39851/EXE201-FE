'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Mic, MicOff, Volume2, VolumeX, PhoneOff, ExternalLink, Radio } from 'lucide-react';
import { useVoiceSession } from '@/contexts/VoiceSessionContext';
import { ConnectionState } from 'livekit-client';

export const PersistentVoiceBar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const {
    connectedRoom,
    connectionState,
    isMuted,
    isDeafened,
    isRoomMinimized,
    setIsRoomMinimized,
    toggleMute,
    toggleDeafen,
    leaveRoom,
  } = useVoiceSession();

  // If not in a room, or already viewing the full active room on /voice-lounges, don't show floating bar
  if (!connectedRoom || (pathname === '/voice-lounges' && !isRoomMinimized)) {
    return null;
  }

  const isConnected = connectionState === ConnectionState.Connected;

  return (
    <aside
      aria-label="Active voice session"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-[#0B0F17]/95 border border-gt-cyan/50 shadow-[0_0_25px_rgba(0,240,255,0.3)] rounded-2xl px-5 py-3 backdrop-blur-md animate-in slide-in-from-bottom-4 duration-300"
    >
      {/* Left Status: Pulse indicator & Room info */}
      <div className="flex items-center gap-3 pr-3.5 border-r border-gray-800">
        <div className="relative flex items-center justify-center">
          <span
            className={`w-3 h-3 rounded-full block ${
              isConnected
                ? 'bg-emerald-400 shadow-[0_0_10px_#10b981]'
                : 'bg-amber-400 shadow-[0_0_10px_#f59e0b]'
            }`}
          />
          {isConnected && (
            <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping absolute inset-0 opacity-75" />
          )}
        </div>

        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold flex items-center gap-1">
              <Radio className="w-3 h-3 inline" />
              <span>{isConnected ? 'VOICE CONNECTED' : 'CONNECTING...'}</span>
            </span>
            <span className="text-[10px] font-mono text-gray-500">
              {connectedRoom.ping || 20}ms
            </span>
          </div>

          <button
            onClick={() => {
              setIsRoomMinimized(false);
              router.push('/voice-lounges');
            }}
            className="font-orbitron font-bold text-white text-xs hover:text-gt-cyan transition-colors flex items-center gap-1.5 text-left group"
            title="Quay lại giao diện phòng voice"
          >
            <span className="max-w-[160px] truncate">{connectedRoom.name}</span>
            <span className="text-[10px] font-mono text-gray-400">· {connectedRoom.gameName || 'Room'}</span>
            <ExternalLink className="w-3 h-3 text-gt-cyan opacity-80 group-hover:opacity-100 transition-opacity shrink-0" />
          </button>
        </div>
      </div>

      {/* Right Controls: Mic, Deafen, Return, Disconnect */}
      <div className="flex items-center gap-2">
        {/* Mic Toggle */}
        <button
          onClick={() => void toggleMute()}
          title={isMuted ? 'Bật Microphone' : 'Tắt Microphone'}
          className={`p-2.5 rounded-xl border transition-all duration-200 active:scale-95 ${
            isMuted
              ? 'bg-rose-950/60 border-rose-500/60 text-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.3)]'
              : 'bg-[#121824] border-gray-800 hover:border-gray-700 text-gray-200 hover:text-white'
          }`}
        >
          {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        {/* Deafen Toggle */}
        <button
          onClick={toggleDeafen}
          title={isDeafened ? 'Bật âm thanh phòng' : 'Tắt âm thanh phòng (Deafen)'}
          className={`p-2.5 rounded-xl border transition-all duration-200 active:scale-95 ${
            isDeafened
              ? 'bg-rose-950/60 border-rose-500/60 text-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.3)]'
              : 'bg-[#121824] border-gray-800 hover:border-gray-700 text-gray-200 hover:text-white'
          }`}
        >
          {isDeafened ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {/* Return to Room Button */}
        <button
          onClick={() => {
            setIsRoomMinimized(false);
            router.push('/voice-lounges');
          }}
          title="Mở giao diện phòng voice"
          className="px-3 py-2 rounded-xl bg-gt-cyan/20 border border-gt-cyan/50 text-gt-cyan hover:bg-gt-cyan hover:text-black font-mono text-xs uppercase tracking-wider transition-all duration-200 font-bold active:scale-95"
        >
          Mở phòng
        </button>

        {/* Disconnect Button */}
        <button
          onClick={() => void leaveRoom()}
          title="Ngắt kết nối voice room"
          className="p-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_15px_rgba(225,29,72,0.4)] hover:shadow-[0_0_20px_rgba(225,29,72,0.6)] transition-all duration-200 active:scale-95 ml-1"
        >
          <PhoneOff className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
