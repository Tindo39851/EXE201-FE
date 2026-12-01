'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Volume2, VolumeX, PhoneOff, ChevronDown, Check } from 'lucide-react';
import { useMediaDeviceSelect } from '@livekit/components-react';
import type { VoiceRoom } from '../types/voice.types';

interface VoiceControlsProps {
  room: VoiceRoom;
  isMuted: boolean;
  isDeafened: boolean;
  connectionState: string;
  controlError?: string | null;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onLeaveRoom: () => void;
}

export const VoiceControls: React.FC<VoiceControlsProps> = ({
  room,
  isMuted,
  isDeafened,
  connectionState,
  controlError,
  onToggleMute,
  onToggleDeafen,
  onLeaveRoom,
}) => {
  const [isDeviceMenuOpen, setIsDeviceMenuOpen] = useState(false);
  const deviceMenuRef = useRef<HTMLDivElement>(null);
  const { devices, activeDeviceId, setActiveMediaDevice } = useMediaDeviceSelect({
    kind: 'audioinput',
    requestPermissions: false,
  });

  useEffect(() => {
    if (!isDeviceMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (deviceMenuRef.current && !deviceMenuRef.current.contains(event.target as Node)) {
        setIsDeviceMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDeviceMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDeviceMenuOpen]);

  return (
    <div className="bg-[#0B0F17] border-t border-gray-800/80 px-6 py-3 flex items-center justify-between gap-4">
      {/* Left: Connection State & Room Info */}
      <div className="min-w-0">
        <div className="text-[10px] font-mono uppercase tracking-wider text-gray-500">
          ĐANG TRONG PHÒNG
        </div>
        <div className="font-orbitron font-semibold text-white text-xs tracking-wide truncate">
          {room.name}
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-400 mt-0.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#10b981]" />
          <span>{connectionState === 'connected' ? 'ĐÃ KẾT NỐI' : connectionState.toUpperCase()}</span>
        </div>
        {controlError && <p className="mt-1 text-[10px] text-rose-400">{controlError}</p>}
      </div>

      {/* Right: Audio / Voice Action Buttons */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Mic Toggle */}
        <button
          type="button"
          onClick={onToggleMute}
          aria-pressed={isMuted}
          aria-label={isMuted ? 'Bật micro' : 'Tắt micro'}
          title={isMuted ? 'Bật micro' : 'Tắt micro'}
          className={`p-3 rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer ${
            isMuted
              ? 'bg-rose-950/60 border-rose-500/60 text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.3)]'
              : 'bg-[#121824] border-gray-800 hover:border-gray-700 text-gray-200 hover:text-white'
          }`}
        >
          {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        {/* Deafen / Speaker Toggle */}
        <button
          type="button"
          onClick={onToggleDeafen}
          aria-pressed={isDeafened}
          aria-label={isDeafened ? 'Bật âm thanh phòng' : 'Tắt âm thanh phòng'}
          title={isDeafened ? 'Bật âm thanh phòng' : 'Tắt âm thanh phòng'}
          className={`p-3 rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer ${
            isDeafened
              ? 'bg-rose-950/60 border-rose-500/60 text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.3)]'
              : 'bg-[#121824] border-gray-800 hover:border-gray-700 text-gray-200 hover:text-white'
          }`}
        >
          {isDeafened ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {/* Audio Input Device Selector Modal/Popover */}
        <div ref={deviceMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setIsDeviceMenuOpen(prev => !prev)}
            aria-expanded={isDeviceMenuOpen}
            aria-label="Chọn thiết bị micro"
            title="Chọn thiết bị micro"
            className={`p-3 rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer ${
              isDeviceMenuOpen
                ? 'bg-cyan-950/50 border-gt-cyan/60 text-gt-cyan'
                : 'bg-[#121824] border-gray-800 hover:border-gt-cyan/50 text-gray-200 hover:text-white'
            }`}
          >
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isDeviceMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {isDeviceMenuOpen && (
            <div
              role="dialog"
              aria-label="Danh sách thiết bị micro"
              className="absolute bottom-full right-0 mb-2 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-gt-cyan/40 bg-[#0B0F17] shadow-[0_12px_40px_rgba(0,0,0,0.9)] overflow-hidden"
            >
              <div className="px-3.5 py-2.5 border-b border-gray-800 bg-[#0F1522] flex items-center justify-between">
                <span className="text-xs font-rajdhani font-semibold text-gray-200">
                  Thiết bị Micro đầu vào
                </span>
                <span className="text-[11px] font-mono text-gray-500">
                  {devices.length} thiết bị
                </span>
              </div>

              <div className="max-h-56 overflow-y-auto p-1.5 space-y-1">
                {devices.length === 0 ? (
                  <div className="px-3 py-4 text-center text-xs font-rajdhani text-gray-400">
                    Không tìm thấy thiết bị micro nào.
                  </div>
                ) : (
                  devices.map((device, index) => {
                    const isSelected = device.deviceId === activeDeviceId;
                    const label = device.label || `Micro ${index + 1}`;
                    return (
                      <button
                        key={device.deviceId || `mic_${index}`}
                        type="button"
                        onClick={() => {
                          void setActiveMediaDevice(device.deviceId);
                          setIsDeviceMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-rajdhani transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-gt-cyan/15 text-gt-cyan font-semibold border border-gt-cyan/40'
                            : 'text-gray-300 hover:bg-[#151D2B] hover:text-white border border-transparent'
                        }`}
                      >
                        <span className="truncate">{label}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-gt-cyan shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Disconnect Button */}
        <button
          type="button"
          onClick={onLeaveRoom}
          aria-label="Rời phòng voice"
          title="Rời phòng voice"
          className="p-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_20px_rgba(225,29,72,0.4)] hover:shadow-[0_0_25px_rgba(225,29,72,0.6)] transition-all duration-200 active:scale-95 ml-1 cursor-pointer"
        >
          <PhoneOff className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
