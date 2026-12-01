'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  LiveKitRoom,
  RoomAudioRenderer,
  StartAudio,
  useConnectionState,
  useLocalParticipant,
  useParticipants,
  useTrackToggle,
} from '@livekit/components-react';
import { ConnectionState, Participant, ParticipantEvent, Track, TrackPublication } from 'livekit-client';
import { useAppState } from '@/contexts/AppStateContext';
import { useAuth } from '@/contexts/AuthContext';
import { voiceService } from '@/features/voice-lounges/services/voice.service';
import type { VoiceRoom, VoiceJoinCredentials } from '@/features/voice-lounges/types/voice.types';
import { getApiErrorMessage } from '@/services/api-client';
import { PersistentVoiceBar } from '@/features/voice-lounges/components/PersistentVoiceBar';

export interface VoiceSessionContextType {
  connectedRoom: VoiceRoom | null;
  credentials: VoiceJoinCredentials | null;
  connectionState: ConnectionState;
  isConnecting: boolean;
  connectionError: string | null;
  mediaError: string | null;
  isMuted: boolean;
  isDeafened: boolean;
  participants: Participant[];
  isRoomMinimized: boolean;
  setIsRoomMinimized: (val: boolean) => void;
  joinRoom: (room: VoiceRoom, password?: string) => Promise<void>;
  leaveRoom: () => Promise<void>;
  toggleMute: () => Promise<void>;
  toggleDeafen: () => void;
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
  const connectionState = useConnectionState();
  const participants = useParticipants();
  const { localParticipant } = useLocalParticipant();
  const microphone = useTrackToggle({ source: Track.Source.Microphone });
  const [microphoneEventMuted, setMicrophoneEventMuted] = useState(false);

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
      participants,
      isRoomMinimized,
      setIsRoomMinimized,
      joinRoom,
      leaveRoom,
      toggleMute,
      toggleDeafen,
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
      participants,
      isRoomMinimized,
      setIsRoomMinimized,
      joinRoom,
      leaveRoom,
      toggleMute,
      toggleDeafen,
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
  const [isRoomMinimized, setIsRoomMinimized] = useState(false);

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
      } catch (err) {
        setConnectionError(getApiErrorMessage(err, 'Không thể lấy quyền tham gia voice room.'));
        setCredentials(null);
        setConnectedRoom(null);
      } finally {
        setIsConnecting(false);
      }
    },
    [authLoading, user, connectedRoom?.id, credentials, setActiveJoinedRoom]
  );

  // Core leave room handler
  const leaveRoom = useCallback(async () => {
    const targetRoomId = connectedRoom?.id || activeJoinedRoom?.id;
    if (targetRoomId && user?.id) {
      try {
        await voiceService.leaveRoom(targetRoomId, user.id);
      } catch {
        // Ignored on leave
      }
    }
    setCredentials(null);
    setConnectedRoom(null);
    setActiveJoinedRoom(null);
    setConnectionError(null);
    setMediaError(null);
  }, [connectedRoom?.id, activeJoinedRoom?.id, user, setActiveJoinedRoom]);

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
        token={credentials.participantToken}
        serverUrl={credentials.serverUrl}
        connect={true}
        audio={true}
        video={false}
        onDisconnected={handleDisconnected}
        onError={handleLiveKitError}
        onMediaDeviceFailure={handleMediaDeviceFailure}
      >
        <RoomAudioRenderer muted={isDeafened} />
        <StartAudio label="Bật âm thanh phòng" />
        <ActiveVoiceSessionBridge
          connectedRoom={connectedRoom}
          credentials={credentials}
          isDeafened={isDeafened}
          setIsDeafened={setIsDeafened}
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
    participants: [],
    isRoomMinimized: false,
    setIsRoomMinimized: () => {},
    joinRoom,
    leaveRoom,
    toggleMute: async () => {},
    toggleDeafen: () => {},
    setConnectionError,
    setMediaError,
  };

  return (
    <VoiceSessionContext.Provider value={disconnectedValue}>
      {children}
    </VoiceSessionContext.Provider>
  );
};
