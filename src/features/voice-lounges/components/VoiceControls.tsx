'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Headphones,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  MoreHorizontal,
  PhoneOff,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useMediaDeviceSelect } from '@livekit/components-react';
import { useVoiceSession } from '@/contexts/VoiceSessionContext';

interface VoiceControlsProps {
  isMuted: boolean;
  isDeafened: boolean;
  controlError?: string | null;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onMinimizeRoom?: () => void;
  onLeaveRoom: () => void;
}

const METER_SEGMENTS = 18;

export const VoiceControls: React.FC<VoiceControlsProps> = ({
  isMuted,
  isDeafened,
  controlError,
  onToggleMute,
  onToggleDeafen,
  onMinimizeRoom,
  onLeaveRoom,
}) => {
  const { outputVolume, setOutputVolume, sfxEnabled, setSfxEnabled } = useVoiceSession();
  const [openMenu, setOpenMenu] = useState<'devices' | 'more' | null>(null);
  const dockRef = useRef<HTMLDivElement>(null);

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
    if (!openMenu) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(event.target as Node)) {
        stopMicTest();
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        stopMicTest();
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu, stopMicTest]);

  const activeSegments = Math.round((micLevel / 100) * METER_SEGMENTS);
  const isDeviceMenuOpen = openMenu === 'devices';
  const isMoreMenuOpen = openMenu === 'more';

  return (
    <div ref={dockRef} className="relative flex flex-col items-center gap-2">
      {controlError && (
        <div
          role="alert"
          className="px-3 py-1 rounded-full border border-rose-500/40 bg-rose-950/90 text-[11px] font-mono text-rose-300 shadow-lg max-w-xs sm:max-w-md truncate"
        >
          {controlError}
        </div>
      )}

      {/* Audio Devices & Mic Test Popover */}
      {isDeviceMenuOpen && (
        <div
          role="dialog"
          aria-label="Cài đặt âm thanh nhanh"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 z-50 w-80 sm:w-96 max-w-[calc(100vw-2rem)] rounded-xl border border-gt-cyan/40 bg-[#111C2E] shadow-[0_14px_44px_rgba(0,0,0,0.92)] overflow-hidden"
        >
          {/* Popover Header */}
          <div className="px-4 py-2.5 border-b border-gray-800 bg-[#0F1522] flex items-center justify-between">
            <span className="text-xs font-orbitron font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-gt-cyan" />
              Cài đặt Âm thanh
            </span>
            <span className="text-[10px] font-mono text-gray-400">Âm thanh HD</span>
          </div>

          <div className="p-4 space-y-4 font-mono text-xs max-h-[65vh] overflow-y-auto">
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
                className="w-full rounded-lg border border-gray-700 bg-[#0B1220] px-2.5 py-2 text-xs text-white outline-none focus:border-gt-cyan"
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
            <div className="space-y-2 rounded-lg border border-gray-800 bg-[#0B1220] p-3">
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
                  className="w-full rounded-lg border border-gray-700 bg-[#0B1220] px-2.5 py-2 text-xs text-white outline-none focus:border-gt-cyan"
                >
                  {outputDevices.map((d, idx) => (
                    <option key={d.deviceId || `out_${idx}`} value={d.deviceId}>
                      {d.label || `Loa / Tai nghe ${idx + 1}`}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="px-2.5 py-2 rounded-lg border border-gray-800 bg-[#0B1220] text-[11px] text-gray-400">
                  Dùng thiết bị đầu ra mặc định của trình duyệt
                </div>
              )}
            </div>

            {/* Output Volume Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-gray-400">
                <span>Âm lượng phòng</span>
                <span className="text-gt-cyan font-bold tabular-nums">{Math.round(outputVolume * 100)}%</span>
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
            <div className="space-y-2 pt-2 border-t border-gray-800/80">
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
          </div>
        </div>
      )}

      {/* Three-Dots Extra Voice Mode Settings Popover */}
      {isMoreMenuOpen && (
        <div
          role="dialog"
          aria-label="Tùy chọn chế độ Voice"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 z-50 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-gray-700 bg-[#111C2E] shadow-[0_14px_44px_rgba(0,0,0,0.92)] overflow-hidden"
        >
          <div className="px-4 py-2.5 border-b border-gray-800 bg-[#0F1522] flex items-center justify-between">
            <span className="text-xs font-orbitron font-bold text-white uppercase tracking-wider">
              Tùy chọn Voice
            </span>
            <span className="text-[10px] font-mono text-gt-cyan">Chế độ phòng</span>
          </div>

          <div className="p-3 space-y-2 font-mono text-xs">
            <label className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#0B1220] border border-gray-800/80 text-gray-200 cursor-pointer">
              <span>Âm thanh vào / rời phòng (SFX)</span>
              <input
                type="checkbox"
                checked={sfxEnabled}
                onChange={(e) => setSfxEnabled(e.target.checked)}
                className="accent-gt-cyan"
              />
            </label>

            {onMinimizeRoom && (
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  onMinimizeRoom();
                }}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#0B1220] border border-gray-800/80 text-gray-200 hover:border-gt-cyan/50 hover:text-gt-cyan transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Minimize2 className="w-3.5 h-3.5" />
                  Thu nhỏ phòng voice
                </span>
              </button>
            )}

            <div className="pt-2 border-t border-gray-800/80 space-y-1.5">
              <div className="px-1 text-[10px] uppercase tracking-wider text-gray-500">
                Tính năng mở rộng (Sắp ra mắt)
              </div>
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#0B1220]/60 text-gray-500">
                <span className="flex items-center gap-2">
                  <MonitorUp className="w-3.5 h-3.5" />
                  Chia sẻ màn hình
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-400">
                  Sắp có
                </span>
              </div>
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#0B1220]/60 text-gray-500">
                <span className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  Khử ồn AI
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-400">
                  Sắp có
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Standalone Floating Discord-style Control Dock */}
      <div className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl border border-gray-800/90 bg-[#111C2E]/95 backdrop-blur-md shadow-[0_12px_36px_rgba(0,0,0,0.75)]">
        {/* Mic + Audio Device Chevron Split Group */}
        <div className="inline-flex items-center rounded-xl overflow-hidden border border-gray-700/80 bg-[#18263B]">
          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={isMuted}
            aria-label={isMuted ? 'Bật micro' : 'Tắt micro'}
            title={isMuted ? 'Bật micro' : 'Tắt micro'}
            className={`p-2.5 sm:p-3 transition-colors active:scale-95 cursor-pointer ${
              isMuted
                ? 'bg-rose-950/75 text-rose-400 hover:bg-rose-900/75'
                : 'text-gray-200 hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (isDeviceMenuOpen) {
                stopMicTest();
                setOpenMenu(null);
              } else {
                setOpenMenu('devices');
              }
            }}
            aria-expanded={isDeviceMenuOpen}
            aria-label="Cài đặt âm thanh & thiết bị"
            title="Cài đặt âm thanh & thiết bị"
            className={`px-2 py-2.5 sm:py-3 border-l border-gray-700/80 transition-colors cursor-pointer ${
              isDeviceMenuOpen
                ? 'bg-cyan-950/60 text-gt-cyan'
                : 'text-gray-300 hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${isDeviceMenuOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        {/* Deafen / Speaker Toggle */}
        <button
          type="button"
          onClick={onToggleDeafen}
          aria-pressed={isDeafened}
          aria-label={isDeafened ? 'Bật âm thanh phòng' : 'Tắt âm thanh phòng'}
          title={isDeafened ? 'Bật âm thanh phòng' : 'Tắt âm thanh phòng'}
          className={`p-2.5 sm:p-3 rounded-xl border transition-colors active:scale-95 cursor-pointer ${
            isDeafened
              ? 'bg-rose-950/70 border-rose-500/60 text-rose-400'
              : 'bg-[#18263B] border-gray-700/80 hover:bg-white/[0.06] text-gray-200 hover:text-white'
          }`}
        >
          {isDeafened ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {/* Three-Dots Extra Voice Mode Settings */}
        <button
          type="button"
          onClick={() => {
            stopMicTest();
            setOpenMenu((prev) => (prev === 'more' ? null : 'more'));
          }}
          aria-expanded={isMoreMenuOpen}
          aria-label="Tùy chọn chế độ Voice"
          title="Tùy chọn chế độ Voice"
          className={`p-2.5 sm:p-3 rounded-xl border transition-colors active:scale-95 cursor-pointer ${
            isMoreMenuOpen
              ? 'bg-cyan-950/60 border-gt-cyan/60 text-gt-cyan'
              : 'bg-[#18263B] border-gray-700/80 hover:bg-white/[0.06] text-gray-200 hover:text-white'
          }`}
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>

        {/* Disconnect Red Button */}
        <button
          type="button"
          onClick={onLeaveRoom}
          aria-label="Rời phòng voice"
          title="Rời phòng voice"
          className="px-3.5 py-2.5 sm:py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white transition-colors active:scale-95 ml-0.5 cursor-pointer"
        >
          <PhoneOff className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
