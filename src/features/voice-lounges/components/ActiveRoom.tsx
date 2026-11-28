'use client';

import React, { useCallback, useMemo } from 'react';
import { AlertTriangle, LoaderCircle, Users, Minimize2 } from 'lucide-react';
import { ConnectionState, Participant } from 'livekit-client';
import { PlayerSlot } from './PlayerSlot';
import { RoomChat } from './RoomChat';
import { VoiceControls } from './VoiceControls';
import { useVoiceRoom } from '../hooks/useVoiceRoom';
import type { VoiceMember, VoiceRoom } from '../types/voice.types';
import { useAuth } from '@/contexts/AuthContext';
import { useVoiceSession } from '@/contexts/VoiceSessionContext';

interface ActiveRoomProps {
  initialRoom: VoiceRoom;
  onLeave: () => void;
}

const participantToMember = (participant: Participant, ownerId?: string): VoiceMember => ({
  id: participant.sid,
  userId: participant.identity,
  username: participant.name || participant.identity,
  avatarLetter: (participant.name || participant.identity || 'U')[0].toUpperCase(),
  avatarColor: participant.isLocal ? '#00F0FF' : '#FFD700',
  muted: !participant.isMicrophoneEnabled,
  isSpeaking: participant.isSpeaking,
  isCurrentUser: participant.isLocal,
  isHost: participant.identity === ownerId,
  joinedAt: participant.joinedAt?.toISOString(),
  connectionQuality: String(participant.connectionQuality || 'unknown').toUpperCase(),
});

const ConnectedRoomView: React.FC<{
  room: VoiceRoom;
  onLeave: () => void;
}> = ({ room: initialRoom, onLeave }) => {
  const {
    connectionState,
    participants,
    isMuted,
    isDeafened,
    mediaError,
    setIsRoomMinimized,
    toggleMute,
    toggleDeafen,
    leaveRoom,
  } = useVoiceSession();

  const { room: restRoom, messages, sendMessage, error: roomSyncError } = useVoiceRoom(initialRoom.id);

  const members = useMemo(
    () => participants.map(participant => participantToMember(participant, initialRoom.ownerId)),
    [participants, initialRoom.ownerId]
  );

  const currentRoom = useMemo<VoiceRoom>(() => ({
    ...(restRoom || initialRoom),
    members,
    onlineCount: members.length > 0 ? members.length : (restRoom?.onlineCount || initialRoom.onlineCount || 1),
  }), [restRoom, initialRoom, members]);

  const handleLeave = useCallback(async () => {
    try {
      await leaveRoom();
    } finally {
      onLeave();
    }
  }, [leaveRoom, onLeave]);

  const displaySlots: Array<VoiceMember | null> = [...members];
  while (displaySlots.length < Math.min(currentRoom.capacity || 8, 8)) displaySlots.push(null);

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] min-h-[600px] bg-[#07090E] border border-gray-800/80 rounded-2xl overflow-hidden shadow-2xl">
      {/* Room Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800/80 bg-[#0B0F17]">
        <div className="flex items-center gap-3">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              connectionState === ConnectionState.Connected
                ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]'
                : 'bg-amber-400'
            }`}
          />
          <h2 className="font-orbitron font-bold text-white text-base tracking-wide">{currentRoom.name}</h2>
          <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950/40 border border-cyan-500/30 px-2.5 py-0.5 rounded">
            {currentRoom.rankRequirement || currentRoom.tag}
          </span>
          {currentRoom.playMode && (
            <span className="text-[11px] font-mono text-purple-400 bg-purple-950/40 border border-purple-500/30 px-2.5 py-0.5 rounded">
              {currentRoom.playMode}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-mono text-gray-400">
            <Users className="w-4 h-4 text-gray-500" />
            <span>{currentRoom.onlineCount}/{currentRoom.capacity}</span>
          </div>

          <button
            onClick={() => setIsRoomMinimized(true)}
            title="Thu nhỏ để xem danh sách phòng (vẫn giữ voice)"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-700 bg-gray-900/60 hover:border-gt-cyan/50 hover:text-gt-cyan text-xs font-mono text-gray-300 transition-colors"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Thu nhỏ</span>
          </button>
        </div>
      </div>

      {/* Main Content Area: Player Slots & Room Chat */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        <div className="flex-1 p-8 flex items-center justify-center overflow-x-auto bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-950/10 via-[#07090E] to-[#07090E]">
          <div className="flex flex-wrap items-center justify-center gap-6 max-w-5xl">
            {displaySlots.slice(0, 8).map((member, index) => (
              <PlayerSlot key={member?.id || `empty_${index}`} member={member} isEmpty={!member} />
            ))}
          </div>
        </div>
        <RoomChat messages={messages} onSendMessage={sendMessage} />
      </div>

      {/* Bottom Voice Controls */}
      <VoiceControls
        room={currentRoom}
        isMuted={isMuted}
        isDeafened={isDeafened}
        connectionState={connectionState}
        controlError={mediaError || roomSyncError}
        onToggleMute={() => void toggleMute()}
        onToggleDeafen={toggleDeafen}
        onLeaveRoom={() => void handleLeave()}
      />
    </div>
  );
};

export const ActiveRoom: React.FC<ActiveRoomProps> = ({ initialRoom, onLeave }) => {
  const { user, loading: authLoading } = useAuth();
  const {
    connectedRoom,
    credentials,
    isConnecting,
    connectionError,
    joinRoom,
    setConnectionError,
  } = useVoiceSession();

  // If user is not authenticated
  if (!authLoading && !user) {
    return (
      <VoiceStatus
        icon={<AlertTriangle className="w-7 h-7 text-rose-400" />}
        title="Cần đăng nhập"
        detail="Bạn cần đăng nhập trước khi tham gia voice room."
      />
    );
  }

  // If in progress of requesting token
  if (authLoading || isConnecting || (!credentials && !connectionError)) {
    return (
      <VoiceStatus
        icon={<LoaderCircle className="w-7 h-7 animate-spin" />}
        title="Đang kết nối voice room"
        detail="Đang xin token WebRTC an toàn từ backend..."
      />
    );
  }

  // If connection failed
  if (connectionError && !credentials) {
    return (
      <VoiceStatus
        icon={<AlertTriangle className="w-7 h-7 text-rose-400" />}
        title="Không thể kết nối voice"
        detail={connectionError}
        action={() => {
          setConnectionError(null);
          void joinRoom(initialRoom);
        }}
      />
    );
  }

  // Already connected in global session
  return (
    <ConnectedRoomView
      room={connectedRoom || initialRoom}
      onLeave={onLeave}
    />
  );
};

const VoiceStatus = ({
  icon,
  title,
  detail,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
  action?: () => void;
}) => (
  <div className="min-h-[520px] rounded-2xl border border-gray-800 bg-[#07090E] flex items-center justify-center p-8">
    <div className="max-w-md text-center space-y-4">
      <div className="mx-auto w-14 h-14 rounded-full border border-gray-700 flex items-center justify-center text-gt-cyan">
        {icon}
      </div>
      <h2 className="font-orbitron font-bold text-white">{title}</h2>
      <p className="text-sm text-gray-400">{detail}</p>
      {action && (
        <button
          onClick={action}
          className="px-4 py-2 rounded-lg border border-gt-cyan text-gt-cyan hover:bg-cyan-950/40"
        >
          Thử lại
        </button>
      )}
    </div>
  </div>
);
