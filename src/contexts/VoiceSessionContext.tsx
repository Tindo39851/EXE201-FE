'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  LiveKitRoom,
  RoomAudioRenderer,
  StartAudio,
  useConnectionState,
  useLocalParticipant,
  useParticipants,
  useRoomContext,
  useTrackToggle,
} from '@livekit/components-react';
import { ConnectionState, Participant, ParticipantEvent, RoomEvent, Track, TrackPublication } from 'livekit-client';
import { useAppState } from '@/contexts/AppStateContext';
import { useAuth } from '@/contexts/AuthContext';
import { voiceService } from '@/features/voice-lounges/services/voice.service';
import type { VoiceRoom, VoiceJoinCredentials } from '@/features/voice-lounges/types/voice.types';
import { getApiErrorMessage } from '@/services/api-client';
import { PersistentVoiceBar } from '@/features/voice-lounges/components/PersistentVoiceBar';
import {
  getVoiceSfxEnabled,
  playJoinSelfSfx,
  playLeaveSelfSfx,
  playPeerJoinedSfx,
  playPeerLeftSfx,
  setVoiceSfxEnabled,
} from '@/lib/voice-sfx';

const OUTPUT_VOLUME_KEY = 'gametrust_voice_output_volume';

export interface VoiceSessionContextType {
  connectedRoom: VoiceRoom | null;
  credentials: VoiceJoinCredentials | null;
  connectionState: ConnectionState;
  isConnecting: boolean;
  connectionError: string | null;
  mediaError: string | null;
  isMuted: boolean;
  isDeafened: boolean;
  outputVolume: number;
  sfxEnabled: boolean;
  participants: Participant[];
  isRoomMinimized: boolean;
  setIsRoomMinimized: (val: boolean) => void;
  joinRoom: (room: VoiceRoom, password?: string) => Promise<void>;
  leaveRoom: () => Promise<void>;
  toggleMute: () => Promise<void>;
  toggleDeafen: () => void;
  setOutputVolume: (vol: number) => void;
  setSfxEnabled: (enabled: boolean) => void;
  setConnectionError: (err: string | null) => void;
  setMediaError: (err: string | null) => void;
}

const VoiceSessionContext = createContext<VoiceSessionContextType | null>(null);

export const useVoiceSession = (): VoiceSessionContextType => {
  const context = useContext(VoiceSessionContext);
  if (!context) {
    throw new Error('useVoiceSession must be used within a VoiceSessionProvider');
  }
  return context;
};

interface ActiveBridgeProps {
  children: React.ReactNode;
  connectedRoom: VoiceRoom;
  credentials: VoiceJoinCredentials;
  isDeafened: boolean;
  setIsDeafened: React.Dispatch<React.SetStateAction<boolean>>;
  outputVolume: number;
  setOutputVolume: (vol: number) => void;
  sfxEnabled: boolean;
  setSfxEnabled: (enabled: boolean) => void;
  isConnecting: boolean;
  connectionError: string | null;
  mediaError: string | null;
  isRoomMinimized: boolean;
  setIsRoomMinimized: (val: boolean) => void;
  setConnectionError: (err: string | null) => void;
  setMediaError: (err: string | null) => void;
  joinRoom: (room: VoiceRoom, password?: string) => Promise<void>;
  leaveRoom: () => Promise<void>;
}

const ActiveVoiceSessionBridge: React.FC<ActiveBridgeProps> = ({
  children,
  connectedRoom,
  credentials,
  isDeafened,
  setIsDeafened,
  outputVolume,
  setOutputVolume,
  sfxEnabled,
  setSfxEnabled,
  isConnecting,
  connectionError,
  mediaError,
  isRoomMinimized,
  setIsRoomMinimized,
  setConnectionError,
  setMediaError,
  joinRoom,
  leaveRoom,
}) => {
  const room = useRoomContext();
  const connectionState = useConnectionState();
  const participants = useParticipants();
  const { localParticipant } = useLocalParticipant();
  const microphone = useTrackToggle({ source: Track.Source.Microphone });
  const [microphoneEventMuted, setMicrophoneEventMuted] = useState(false);

  const connectedAtRef = useRef<number | null>(null);
  const sfxEnabledRef = useRef(sfxEnabled);
  const isDeafenedRef = useRef(isDeafened);

  useEffect(() => {
    sfxEnabledRef.current = sfxEnabled;
  }, [sfxEnabled]);

  useEffect(() => {
    isDeafenedRef.current = isDeafened;
  }, [isDeafened]);

  useEffect(() => {
    if (connectionState === ConnectionState.Connected) {
      if (connectedAtRef.current === null) {
        connectedAtRef.current = Date.now();
      }
    } else {
      connectedAtRef.current = null;
    }
  }, [connectionState]);

  useEffect(() => {
    if (!room) return;
    const onPeerConnected = () => {
      if (
        connectedAtRef.current !== null &&
        Date.now() - connectedAtRef.current > 1200 &&
        sfxEnabledRef.current &&
        !isDeafenedRef.current
      ) {
        playPeerJoinedSfx();
      }
    };
    const onPeerDisconnected = () => {
      if (
        connectedAtRef.current !== null &&
        Date.now() - connectedAtRef.current > 1200 &&
        sfxEnabledRef.current &&
        !isDeafenedRef.current
      ) {
        playPeerLeftSfx();
      }
    };
    room.on(RoomEvent.ParticipantConnected, onPeerConnected);
    room.on(RoomEvent.ParticipantDisconnected, onPeerDisconnected);
    return () => {
      room.off(RoomEvent.ParticipantConnected, onPeerConnected);
      room.off(RoomEvent.ParticipantDisconnected, onPeerDisconnected);
    };
  }, [room]);

  useEffect(() => {
    if (!localParticipant) return;
    const onMuted = (pub: TrackPublication) => {
      if (pub.source === Track.Source.Microphone) setMicrophoneEventMuted(true);
    };
    const onUnmuted = (pub: TrackPublication) => {
      if (pub.source === Track.Source.Microphone) setMicrophoneEventMuted(false);
    };
    localParticipant.on(ParticipantEvent.TrackMuted, onMuted);
    localParticipant.on(ParticipantEvent.TrackUnmuted, onUnmuted);
    return () => {
      localParticipant.off(ParticipantEvent.TrackMuted, onMuted);
      localParticipant.off(ParticipantEvent.TrackUnmuted, onUnmuted);
    };
  }, [localParticipant]);

  const isMuted = !microphone.enabled || microphoneEventMuted;

  const toggleMute = useCallback(async () => {
    const nextEnabled = isMuted;
    try {
      setMediaError(null);
      const result = await microphone.toggle(nextEnabled);
      if (result !== false) {
        setMicrophoneEventMuted(!nextEnabled);
      }
    } catch (err) {
      setMediaError(getApiErrorMessage(err, 'Không thể thay đổi trạng thái microphone.'));
    }
  }, [microphone, isMuted, setMediaError]);

  const toggleDeafen = useCallback(() => {
    setIsDeafened(val => !val);
  }, [setIsDeafened]);

  const value: VoiceSessionContextType = useMemo(
    () => ({
      connectedRoom,
      credentials,
      connectionState,
      isConnecting,
      connectionError,
      mediaError,
      isMuted,
      isDeafened,
      outputVolume,
      sfxEnabled,
      participants,
      isRoomMinimized,
      setIsRoomMinimized,
      joinRoom,
      leaveRoom,
      toggleMute,
      toggleDeafen,
      setOutputVolume,
      setSfxEnabled,
      setConnectionError,
      setMediaError,
    }),
    [
      connectedRoom,
      credentials,
      connectionState,
      isConnecting,
      connectionError,
      mediaError,
      isMuted,
      isDeafened,
      outputVolume,
      sfxEnabled,
      participants,
      isRoomMinimized,
      setIsRoomMinimized,
      joinRoom,
      leaveRoom,
      toggleMute,
      toggleDeafen,
      setOutputVolume,
      setSfxEnabled,
      setConnectionError,
      setMediaError,
    ]
  );

  return (
    <VoiceSessionContext.Provider value={value}>
      {children}
      <PersistentVoiceBar />
    </VoiceSessionContext.Provider>
  );
};

export const VoiceSessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const { activeJoinedRoom, setActiveJoinedRoom } = useAppState();

  const [connectedRoom, setConnectedRoom] = useState<VoiceRoom | null>(null);
  const [credentials, setCredentials] = useState<VoiceJoinCredentials | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [isDeafened, setIsDeafened] = useState(false);
  const [outputVolume, setOutputVolumeState] = useState(1);
  const [sfxEnabled, setSfxEnabledState] = useState(true);
  const [isRoomMinimized, setIsRoomMinimized] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSfxEnabledState(getVoiceSfxEnabled());
      try {
        const rawVol = window.localStorage.getItem(OUTPUT_VOLUME_KEY);
        if (rawVol !== null) {
          const parsed = Number(rawVol);
          if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) {
            setOutputVolumeState(parsed);
          }
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const setOutputVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setOutputVolumeState(clamped);
    try {
      window.localStorage.setItem(OUTPUT_VOLUME_KEY, String(clamped));
    } catch {
      // ignore storage errors
    }
  }, []);

  const setSfxEnabled = useCallback((enabled: boolean) => {
    setSfxEnabledState(enabled);
    setVoiceSfxEnabled(enabled);
  }, []);

  // Core join room handler
  const joinRoom = useCallback(
    async (room: VoiceRoom, password?: string) => {
      if (authLoading) return;
      if (!user) {
        setConnectionError('Bạn cần đăng nhập trước khi tham gia voice room.');
        return;
      }

      // If already connected to this exact room with valid credentials, skip
      if (connectedRoom?.id === room.id && credentials) {
        return;
      }

      setIsConnecting(true);
      setConnectionError(null);
      setMediaError(null);

      try {
        await voiceService.joinRoom(room.id, { id: user.id, username: user.username }, password);
        const creds = await voiceService.createVoiceToken(room.id, password);
        setCredentials(creds);
        setConnectedRoom(room);
        setActiveJoinedRoom(room);
        if (sfxEnabled && !isDeafened) {
          playJoinSelfSfx();
        }
      } catch (err) {
        setConnectionError(getApiErrorMessage(err, 'Không thể lấy quyền tham gia voice room.'));
        setCredentials(null);
        setConnectedRoom(null);
      } finally {
        setIsConnecting(false);
      }
    },
    [authLoading, user, connectedRoom?.id, credentials, setActiveJoinedRoom, sfxEnabled, isDeafened]
  );

  // Core leave room handler
  const leaveRoom = useCallback(async () => {
    const wasConnected = Boolean(connectedRoom?.id || activeJoinedRoom?.id);
    const targetRoomId = connectedRoom?.id || activeJoinedRoom?.id;
    if (targetRoomId && user?.id) {
      try {
        await voiceService.leaveRoom(targetRoomId, user.id);
      } catch {
        // Ignored on leave
      }
    }
    if (wasConnected && sfxEnabled && !isDeafened) {
      playLeaveSelfSfx();
    }
    setCredentials(null);
    setConnectedRoom(null);
    setActiveJoinedRoom(null);
    setConnectionError(null);
    setMediaError(null);
  }, [connectedRoom?.id, activeJoinedRoom?.id, user, setActiveJoinedRoom, sfxEnabled, isDeafened]);

  // Keep in sync with AppState activeJoinedRoom
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      if (connectedRoom) {
        const timer = window.setTimeout(() => {
          setCredentials(null);
          setConnectedRoom(null);
        }, 0);
        return () => window.clearTimeout(timer);
      }
      return;
    }

    if (activeJoinedRoom && (!connectedRoom || connectedRoom.id !== activeJoinedRoom.id)) {
      const timer = window.setTimeout(() => {
        void joinRoom(activeJoinedRoom);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [activeJoinedRoom, connectedRoom, authLoading, user, joinRoom]);

  const handleDisconnected = useCallback(() => {
    void leaveRoom();
  }, [leaveRoom]);

  const handleLiveKitError = useCallback((err: Error) => {
    setConnectionError(err.message || 'Mất kết nối với LiveKit server.');
  }, []);

  const handleMediaDeviceFailure = useCallback((_e: unknown, kind?: string) => {
    setMediaError(`Không truy cập được thiết bị ${kind || 'microphone'}. Hãy kiểm tra quyền trình duyệt.`);
  }, []);

  // When credentials are present and connected to a room, render top-level LiveKitRoom
  if (credentials && connectedRoom) {
    return (
      <LiveKitRoom
        key={credentials.roomId}
        token={credentials.participantToken}
        serverUrl={credentials.serverUrl}
        connect={true}
        audio={true}
        video={false}
        onDisconnected={handleDisconnected}
        onError={handleLiveKitError}
        onMediaDeviceFailure={handleMediaDeviceFailure}
      >
        <RoomAudioRenderer muted={isDeafened} volume={outputVolume} />
        <StartAudio label="Bật âm thanh phòng" />
        <ActiveVoiceSessionBridge
          connectedRoom={connectedRoom}
          credentials={credentials}
          isDeafened={isDeafened}
          setIsDeafened={setIsDeafened}
          outputVolume={outputVolume}
          setOutputVolume={setOutputVolume}
          sfxEnabled={sfxEnabled}
          setSfxEnabled={setSfxEnabled}
          isConnecting={isConnecting}
          connectionError={connectionError}
          mediaError={mediaError}
          isRoomMinimized={isRoomMinimized}
          setIsRoomMinimized={setIsRoomMinimized}
          setConnectionError={setConnectionError}
          setMediaError={setMediaError}
          joinRoom={joinRoom}
          leaveRoom={leaveRoom}
        >
          {children}
        </ActiveVoiceSessionBridge>
      </LiveKitRoom>
    );
  }

  // Disconnected state context
  const disconnectedValue: VoiceSessionContextType = {
    connectedRoom: null,
    credentials: null,
    connectionState: ConnectionState.Disconnected,
    isConnecting,
    connectionError,
    mediaError,
    isMuted: false,
    isDeafened: false,
    outputVolume,
    sfxEnabled,
    participants: [],
    isRoomMinimized: false,
    setIsRoomMinimized: () => {},
    joinRoom,
    leaveRoom,
    toggleMute: async () => {},
    toggleDeafen: () => {},
    setOutputVolume,
    setSfxEnabled,
    setConnectionError,
    setMediaError,
  };

  return (
    <VoiceSessionContext.Provider value={disconnectedValue}>
      {children}
    </VoiceSessionContext.Provider>
  );
};
