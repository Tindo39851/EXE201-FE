'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  Headphones,
  Mic,
  MicOff,
  PhoneOff,
  Settings,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useMediaDeviceSelect } from '@livekit/components-react';
import { useVoiceSession } from '@/contexts/VoiceSessionContext';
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

const METER_SEGMENTS = 18;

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
  const { outputVolume, setOutputVolume, sfxEnabled, setSfxEnabled } = useVoiceSession();
  const [isDeviceMenuOpen, setIsDeviceMenuOpen] = useState(false);
  const deviceMenuRef = useRef<HTMLDivElement>(null);

  const {
    devices: inputDevices,
    activeDeviceId: activeInputId,
    setActiveMediaDevice: setActiveInputDevice,
  } = useMediaDeviceSelect({
    kind: 'audioinput',
    requestPermissions: false,
  });

  const {
    devices: outputDevices,
    activeDeviceId: activeOutputId,
    setActiveMediaDevice: setActiveOutputDevice,
  } = useMediaDeviceSelect({
    kind: 'audiooutput',
    requestPermissions: false,
  });

  // Live Mic Level Meter State
  const [isTestingMic, setIsTestingMic] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micTestError, setMicTestError] = useState<string | null>(null);

  const micStreamRef = useRef<MediaStream | null>(null);
  const micAudioCtxRef = useRef<AudioContext | null>(null);
  const micRafRef = useRef<number | null>(null);

  const stopMicTest = useCallback(() => {
    if (micRafRef.current !== null) {
      window.cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }
    if (micAudioCtxRef.current && micAudioCtxRef.current.state !== 'closed') {
      void micAudioCtxRef.current.close().catch(() => {});
    }
    micAudioCtxRef.current = null;
    setIsTestingMic(false);
    setMicLevel(0);
  }, []);

  const startMicTest = useCallback(async () => {
    stopMicTest();
    setMicTestError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicTestError('Trình duyệt không hỗ trợ kiểm tra micro.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: activeInputId ? { deviceId: { exact: activeInputId } } : true,
        video: false,
      });
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) {
        stream.getTracks().forEach((t) => t.stop());
        setMicTestError('Thiết bị không hỗ trợ Web Audio.');
        return;
      }
      const audioCtx = new Ctor();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      micStreamRef.current = stream;
      micAudioCtxRef.current = audioCtx;
      setIsTestingMic(true);

      const buffer = new Uint8Array(analyser.fftSize);
      const sampleLoop = () => {
        if (!micAudioCtxRef.current || micAudioCtxRef.current.state === 'closed') return;
        analyser.getByteTimeDomainData(buffer);
        let sumSquares = 0;
        for (let i = 0; i < buffer.length; i += 1) {
          const centered = (buffer[i] - 128) / 128;
          sumSquares += centered * centered;
        }
        const rms = Math.sqrt(sumSquares / buffer.length);
        const scaled = Math.min(100, Math.round(rms * 280));
        setMicLevel(scaled);
        micRafRef.current = window.requestAnimationFrame(sampleLoop);
      };
      micRafRef.current = window.requestAnimationFrame(sampleLoop);
    } catch {
      stopMicTest();
      setMicTestError('Không thể truy cập micro. Hãy cấp quyền micro cho trình duyệt.');
    }
  }, [activeInputId, stopMicTest]);

  useEffect(() => {
    return () => {
      stopMicTest();
    };
  }, [stopMicTest]);

  useEffect(() => {
    if (!isDeviceMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (deviceMenuRef.current && !deviceMenuRef.current.contains(event.target as Node)) {
        stopMicTest();
        setIsDeviceMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        stopMicTest();
        setIsDeviceMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDeviceMenuOpen, stopMicTest]);

  const activeSegments = Math.round((micLevel / 100) * METER_SEGMENTS);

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

        {/* Discord-style Audio Settings Popover */}
        <div ref={deviceMenuRef} className="relative">
          <button
            type="button"
            onClick={() => {
              if (isDeviceMenuOpen) {
                stopMicTest();
              }
              setIsDeviceMenuOpen((prev) => !prev);
            }}
            aria-expanded={isDeviceMenuOpen}
            aria-label="Cài đặt âm thanh & thiết bị"
            title="Cài đặt âm thanh & thiết bị"
            className={`p-3 rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer ${
              isDeviceMenuOpen
                ? 'bg-cyan-950/50 border-gt-cyan/60 text-gt-cyan'
                : 'bg-[#121824] border-gray-800 hover:border-gt-cyan/50 text-gray-200 hover:text-white'
            }`}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${isDeviceMenuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {isDeviceMenuOpen && (
            <div
              role="dialog"
              aria-label="Cài đặt âm thanh nhanh"
              className="absolute bottom-full right-0 mb-2 z-50 w-80 sm:w-96 max-w-[calc(100vw-2rem)] rounded-xl border border-gt-cyan/40 bg-[#0B0F17] shadow-[0_14px_44px_rgba(0,0,0,0.92)] overflow-hidden"
            >
              {/* Popover Header */}
              <div className="px-4 py-2.5 border-b border-gray-800 bg-[#0F1522] flex items-center justify-between">
                <span className="text-xs font-orbitron font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-gt-cyan" />
                  Cài đặt Âm thanh
                </span>
                <span className="text-[10px] font-mono text-gray-400">LiveKit Audio</span>
              </div>

              <div className="p-4 space-y-4 font-mono text-xs max-h-[70vh] overflow-y-auto">
                {/* Input Device */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                    <Mic className="w-3 h-3 text-gt-cyan" />
                    Thiết bị Micro đầu vào
                  </label>
                  <select
                    value={activeInputId || ''}
                    onChange={(e) => {
                      stopMicTest();
                      void setActiveInputDevice(e.target.value);
                    }}
                    className="w-full rounded-lg border border-gray-700 bg-[#080D15] px-2.5 py-2 text-xs text-white outline-none focus:border-gt-cyan"
                  >
                    {inputDevices.length === 0 ? (
                      <option value="">Mặc định hệ thống</option>
                    ) : (
                      inputDevices.map((d, idx) => (
                        <option key={d.deviceId || `in_${idx}`} value={d.deviceId}>
                          {d.label || `Micro ${idx + 1}`}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {/* Mic Input Level Meter */}
                <div className="space-y-2 rounded-lg border border-gray-800 bg-[#080D15] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase tracking-wider text-gray-300">
                      Kiểm tra mức Micro
                    </span>
                    <button
                      type="button"
                      onClick={() => (isTestingMic ? stopMicTest() : void startMicTest())}
                      className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition cursor-pointer ${
                        isTestingMic
                          ? 'bg-rose-500/20 border border-rose-500/50 text-rose-300 hover:bg-rose-500/30'
                          : 'bg-gt-cyan/20 border border-gt-cyan/50 text-gt-cyan hover:bg-gt-cyan/30'
                      }`}
                    >
                      {isTestingMic ? 'Dừng kiểm tra' : 'Kiểm tra mic'}
                    </button>
                  </div>

                  <div
                    className="grid gap-1 h-3 items-center"
                    style={{ gridTemplateColumns: `repeat(${METER_SEGMENTS}, minmax(0, 1fr))` }}
                    aria-label={`Mức tín hiệu mic ${micLevel}%`}
                  >
                    {Array.from({ length: METER_SEGMENTS }, (_, idx) => {
                      const active = isTestingMic && idx < activeSegments;
                      const barColor =
                        idx >= 14
                          ? 'bg-rose-400'
                          : idx >= 10
                          ? 'bg-amber-400'
                          : 'bg-emerald-400';
                      return (
                        <span
                          key={idx}
                          className={`h-full rounded-[2px] transition-colors duration-75 ${
                            active ? barColor : 'bg-gray-800'
                          }`}
                        />
                      );
                    })}
                  </div>
                  {micTestError && (
                    <p role="alert" className="text-[10px] text-rose-400">
                      {micTestError}
                    </p>
                  )}
                </div>

                {/* Output Device */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                    <Headphones className="w-3 h-3 text-gt-cyan" />
                    Thiết bị Loa / Tai nghe
                  </label>
                  {outputDevices.length > 0 ? (
                    <select
                      value={activeOutputId || ''}
                      onChange={(e) => void setActiveOutputDevice(e.target.value)}
                      className="w-full rounded-lg border border-gray-700 bg-[#080D15] px-2.5 py-2 text-xs text-white outline-none focus:border-gt-cyan"
                    >
                      {outputDevices.map((d, idx) => (
                        <option key={d.deviceId || `out_${idx}`} value={d.deviceId}>
                          {d.label || `Loa / Tai nghe ${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="px-2.5 py-2 rounded-lg border border-gray-800 bg-[#080D15] text-[11px] text-gray-400">
                      Dùng thiết bị đầu ra mặc định của trình duyệt
                    </div>
                  )}
                </div>

                {/* Output Volume Slider */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-gray-400">
                    <span>Âm lượng phòng</span>
                    <span className="text-gt-cyan font-bold">{Math.round(outputVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(outputVolume * 100)}
                    onChange={(e) => setOutputVolume(Number(e.target.value) / 100)}
                    className="w-full accent-gt-cyan cursor-pointer"
                  />
                </div>

                {/* Quick Toggles */}
                <div className="space-y-2 pt-1 border-t border-gray-800/80">
                  <label className="flex items-center justify-between gap-2 text-xs text-gray-200 cursor-pointer">
                    <span>Tắt tiếng toàn phòng (Deafen)</span>
                    <input
                      type="checkbox"
                      checked={isDeafened}
                      onChange={onToggleDeafen}
                      className="accent-gt-cyan"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 text-xs text-gray-200 cursor-pointer">
                    <span>Âm thanh vào / rời phòng (SFX)</span>
                    <input
                      type="checkbox"
                      checked={sfxEnabled}
                      onChange={(e) => setSfxEnabled(e.target.checked)}
                      className="accent-gt-cyan"
                    />
                  </label>
                </div>

                {/* Footer Link to Full Settings */}
                <div className="pt-2 border-t border-gray-800 flex justify-between items-center">
                  <Link
                    href="/settings"
                    onClick={() => {
                      stopMicTest();
                      setIsDeviceMenuOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 text-[11px] text-gt-cyan hover:text-white transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Cài đặt hệ thống →
                  </Link>
                </div>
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
