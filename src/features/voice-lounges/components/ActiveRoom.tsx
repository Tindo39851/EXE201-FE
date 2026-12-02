'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  KeyRound,
  LoaderCircle,
  Lock,
  MessageSquare,
  Minimize2,
  Pencil,
  Unlock,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import { ConnectionState, Participant, RemoteParticipant, Track } from 'livekit-client';
import { PlayerSlot, type PlayerSlotDensity } from './PlayerSlot';
import { PlayerProfileModal } from '@/features/connections/components/PlayerProfileModal';
import { RoomChat } from './RoomChat';
import { VoiceControls } from './VoiceControls';
import { useVoiceRoom } from '../hooks/useVoiceRoom';
import { voiceService } from '../services/voice.service';
import type { VoiceMember, VoiceRoom } from '../types/voice.types';
import { useAuth } from '@/contexts/AuthContext';
import { useAppState } from '@/contexts/AppStateContext';
import { useVoiceSession } from '@/contexts/VoiceSessionContext';
import { getApiErrorMessage } from '@/services/api-client';

interface ActiveRoomProps {
  initialRoom: VoiceRoom;
  fullViewport?: boolean;
  onRoomRenamed?: (newName: string) => void;
  onLeave: () => void;
}

function formatConnectionQuality(raw?: unknown): string {
  const q = String(raw || '').toLowerCase();
  if (q === 'excellent') return 'Kết nối tốt';
  if (q === 'good') return 'Ổn định';
  if (q === 'poor') return 'Mạng yếu';
  if (q === 'lost') return 'Mất kết nối';
  return 'Đang kết nối...';
}

const participantToMember = (
  participant: Participant,
  ownerId?: string,
  ownerUsername?: string
): VoiceMember => ({
  id: participant.sid,
  userId: participant.identity,
  username: participant.name || participant.identity,
  avatarLetter: (participant.name || participant.identity || 'U')[0].toUpperCase(),
  avatarColor: participant.isLocal ? '#22D3EE' : '#FFD700',
  muted: !participant.isMicrophoneEnabled,
  deafened: participant.attributes.gametrustDeafened === 'true',
  isSpeaking: participant.isSpeaking,
  isCurrentUser: participant.isLocal,
  isHost:
    participant.identity === ownerId ||
    Boolean(ownerUsername && (participant.name || participant.identity).toLowerCase() === ownerUsername.toLowerCase()),
  joinedAt: participant.joinedAt?.toISOString(),
  connectionQuality: formatConnectionQuality(participant.connectionQuality),
});

const ConnectedRoomView: React.FC<{
  room: VoiceRoom;
  fullViewport?: boolean;
  onRoomRenamed?: (newName: string) => void;
  onLeave: () => void;
}> = ({ room: initialRoom, fullViewport = false, onRoomRenamed, onLeave }) => {
  const { user } = useAuth();
  const { setActiveJoinedRoom } = useAppState();
  const {
    connectionState,
    participants,
    isMuted,
    isDeafened,
    outputVolume,
    mediaError,
    voiceStats,
    setIsRoomMinimized,
    toggleMute,
    toggleDeafen,
    leaveRoom,
  } = useVoiceSession();

  const {
    room: restRoom,
    messages,
    sendMessage,
    editMessage,
    deleteMessage,
    error: roomSyncError,
    refreshRoom,
  } = useVoiceRoom(initialRoom.id);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [isPingHovered, setIsPingHovered] = useState(false);
  const [isPingPinned, setIsPingPinned] = useState(false);
  const isPingPopoverOpen = isPingHovered || isPingPinned;
  const pingPopoverRef = useRef<HTMLDivElement>(null);
  const [isTogglingLock, setIsTogglingLock] = useState(false);
  const [isRenamingRoom, setIsRenamingRoom] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [isSavingRename, setIsSavingRename] = useState(false);
  const [lockActionError, setLockActionError] = useState<string | null>(null);
  const [kickingMemberId, setKickingMemberId] = useState<string | null>(null);
  const [participantVolumes, setParticipantVolumes] = useState<Record<string, number>>({});
  const previousParticipantVolumesRef = useRef<Record<string, number>>({});
  const [selectedMember, setSelectedMember] = useState<VoiceMember | null>(null);

  const syncedOwnerId = restRoom?.ownerId || initialRoom.ownerId;
  const syncedOwnerUsername = restRoom?.ownerUsername || initialRoom.ownerUsername;

  const members = useMemo(
    () => participants.map(participant => participantToMember(participant, syncedOwnerId, syncedOwnerUsername)),
    [participants, syncedOwnerId, syncedOwnerUsername]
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

  const canManageRoom = Boolean(
    user && (
      user.id === currentRoom.ownerId ||
      user.username.toLowerCase() === currentRoom.ownerUsername?.toLowerCase() ||
      user.role === 'ADMIN'
    )
  );

  useEffect(() => {
    participants.forEach((participant) => {
      if (!(participant instanceof RemoteParticipant)) return;
      const individualVolume = participantVolumes[participant.identity] ?? 100;
      participant.setVolume((individualVolume / 100) * outputVolume, Track.Source.Microphone);
    });
  }, [outputVolume, participantVolumes, participants]);

  const handleParticipantVolumeChange = useCallback((participantIdentity: string, volume: number) => {
    const normalized = Math.min(100, Math.max(0, Math.round(volume)));
    if (normalized > 0) {
      previousParticipantVolumesRef.current[participantIdentity] = normalized;
    }
    setParticipantVolumes((current) => ({ ...current, [participantIdentity]: normalized }));
  }, []);

  const handleToggleParticipantMute = useCallback((participantIdentity: string) => {
    const currentVolume = participantVolumes[participantIdentity] ?? 100;
    if (currentVolume > 0) {
      previousParticipantVolumesRef.current[participantIdentity] = currentVolume;
      handleParticipantVolumeChange(participantIdentity, 0);
      return;
    }
    handleParticipantVolumeChange(
      participantIdentity,
      previousParticipantVolumesRef.current[participantIdentity] ?? 100
    );
  }, [handleParticipantVolumeChange, participantVolumes]);

  const activeSelectedMember = useMemo(
    () => selectedMember
      ? members.find(member => member.userId === selectedMember.userId) || null
      : null,
    [members, selectedMember]
  );

  const handleKickMember = useCallback(async (member: VoiceMember) => {
    if (!canManageRoom || member.isCurrentUser || kickingMemberId) return;
    if (!window.confirm(`Mời ${member.username} ra khỏi phòng Voice?`)) return;
    setKickingMemberId(member.userId);
    setLockActionError(null);
    try {
      await voiceService.kickMember(currentRoom.id, member.userId);
      await refreshRoom();
    } catch (err) {
      setLockActionError(getApiErrorMessage(err, `Không thể mời ${member.username} ra khỏi phòng.`));
    } finally {
      setKickingMemberId(null);
    }
  }, [canManageRoom, currentRoom.id, kickingMemberId, refreshRoom]);

  const handleToggleLock = useCallback(async () => {
    if (!canManageRoom || isTogglingLock) return;
    setIsTogglingLock(true);
    setLockActionError(null);
    try {
      await voiceService.updateRoom(currentRoom.id, { locked: !currentRoom.isLocked });
      await refreshRoom();
    } catch (err) {
      setLockActionError(getApiErrorMessage(err, 'Không thể thay đổi trạng thái khóa phòng.'));
    } finally {
      setIsTogglingLock(false);
    }
  }, [canManageRoom, currentRoom.id, currentRoom.isLocked, isTogglingLock, refreshRoom]);

  const handleRenameSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = renameDraft.trim();
      if (!canManageRoom || !trimmed || isSavingRename) return;
      setIsSavingRename(true);
      setLockActionError(null);
      try {
        await voiceService.updateRoom(currentRoom.id, { name: trimmed });
        await refreshRoom();
        setActiveJoinedRoom({ ...currentRoom, name: trimmed });
        onRoomRenamed?.(trimmed);
        setIsRenamingRoom(false);
      } catch (err) {
        setLockActionError(getApiErrorMessage(err, 'Không thể đổi tên phòng.'));
      } finally {
        setIsSavingRename(false);
      }
    },
    [canManageRoom, currentRoom, isSavingRename, onRoomRenamed, refreshRoom, renameDraft, setActiveJoinedRoom]
  );

  useEffect(() => {
    if (!isPingPopoverOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (pingPopoverRef.current && !pingPopoverRef.current.contains(event.target as Node)) {
        setIsPingPinned(false);
        setIsPingHovered(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsPingPinned(false);
        setIsPingHovered(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPingPopoverOpen]);

  const isVoiceConnected = connectionState === ConnectionState.Connected;
  const pingColorClass = !isVoiceConnected
    ? 'border-amber-500/40 bg-amber-950/40 text-amber-300'
    : voiceStats.lastPingMs !== null && voiceStats.lastPingMs > 150
    ? 'border-rose-500/45 bg-rose-950/45 text-rose-300'
    : voiceStats.lastPingMs !== null && voiceStats.lastPingMs >= 80
    ? 'border-amber-500/45 bg-amber-950/45 text-amber-300'
    : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300';

  const pingLabel = !isVoiceConnected
    ? '...'
    : voiceStats.lastPingMs !== null
    ? `${voiceStats.lastPingMs} ms`
    : '-- ms';

  const memberCount = members.length;
  const memberDensity: PlayerSlotDensity =
    memberCount <= 1
      ? 'solo'
      : memberCount === 2
      ? 'duo'
      : memberCount <= 4
      ? 'quad'
      : memberCount <= 6
      ? 'medium'
      : 'compact';

  const gridClassName =
    memberCount <= 1
      ? 'flex items-center justify-center w-full max-w-2xl mx-auto'
      : memberCount <= 4
      ? 'grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 w-full max-w-4xl mx-auto'
      : memberCount <= 6
      ? 'grid grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-5xl mx-auto'
      : 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5 w-full max-w-6xl mx-auto';

  const capacity = currentRoom.capacity || 10;
  const isRoomFull = currentRoom.onlineCount >= capacity;
  const isNearFull = !isRoomFull && currentRoom.onlineCount / capacity >= 0.8;
  const counterBadgeClass = isRoomFull
    ? 'bg-rose-950/60 border-rose-500/50 text-rose-300'
    : isNearFull
    ? 'bg-amber-950/60 border-amber-500/50 text-amber-300'
    : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300';

  return (
    <div
      className={`flex flex-col bg-[#0B1220] overflow-hidden ${
        fullViewport
          ? 'flex-1 h-full'
          : 'h-[calc(100vh-140px)] min-h-[600px] border border-gray-800/80 rounded-2xl shadow-2xl'
      }`}
    >
      {/* Room Header */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-gray-800/80 bg-[#111C2E] flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Live Ping Counter Badge + Discord Stats Popover */}
          <div
            ref={pingPopoverRef}
            className="relative"
            onMouseEnter={() => setIsPingHovered(true)}
            onMouseLeave={() => setIsPingHovered(false)}
          >
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setIsPingPinned((prev) => !prev);
              }}
              aria-expanded={isPingPopoverOpen}
              aria-pressed={isPingPinned}
              aria-label="Chi tiết độ trễ kết nối voice"
              title="Chi tiết Ping & mất gói"
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border font-mono text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${pingColorClass}`}
            >
              <Wifi className="w-3.5 h-3.5 shrink-0" />
              <span>{pingLabel}</span>
            </button>

            {isPingPopoverOpen && (
              <div
                role="dialog"
                aria-label="Thống kê kết nối voice"
                onMouseDown={(event) => event.stopPropagation()}
                className="absolute left-0 top-full mt-2 z-50 min-w-[236px] rounded-xl border border-gray-700 bg-[#0B1220] p-3 text-xs font-mono shadow-2xl space-y-1.5"
              >
                <div className="flex items-center justify-between gap-3 text-gray-300">
                  <span>Average ping:</span>
                  <span className="font-bold text-white tabular-nums">
                    {voiceStats.averagePingMs !== null ? `${voiceStats.averagePingMs} ms` : '-- ms'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-gray-300">
                  <span>Last ping:</span>
                  <span className="font-bold text-white tabular-nums">
                    {voiceStats.lastPingMs !== null ? `${voiceStats.lastPingMs} ms` : '-- ms'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-gray-300">
                  <span>Outbound packet loss rate:</span>
                  <span className="font-bold text-white tabular-nums">
                    {voiceStats.outboundPacketLossRate !== null
                      ? `${voiceStats.outboundPacketLossRate.toFixed(1)}%`
                      : '0.0%'}
                  </span>
                </div>
              </div>
            )}
          </div>
          {isRenamingRoom ? (
            <form onSubmit={(e) => void handleRenameSubmit(e)} className="flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                maxLength={60}
                value={renameDraft}
                onChange={(e) => setRenameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setIsRenamingRoom(false);
                }}
                placeholder="Tên phòng mới..."
                className="bg-[#18263B] border border-gt-cyan/70 rounded-lg px-2.5 py-1 font-orbitron font-bold text-sm text-white outline-none w-52 sm:w-64"
              />
              <button
                type="submit"
                disabled={isSavingRename || !renameDraft.trim()}
                aria-label="Lưu tên phòng"
                className="p-1.5 rounded-lg bg-gt-cyan/20 border border-gt-cyan/50 text-gt-cyan hover:bg-gt-cyan hover:text-black transition cursor-pointer disabled:opacity-40"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsRenamingRoom(false)}
                aria-label="Hủy đổi tên phòng"
                className="p-1.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-1.5">
              <h2 className="font-orbitron font-bold text-white text-base tracking-wide">{currentRoom.name}</h2>
              {canManageRoom && (
                <button
                  type="button"
                  onClick={() => {
                    setRenameDraft(currentRoom.name);
                    setIsRenamingRoom(true);
                  }}
                  aria-label="Đổi tên phòng"
                  title="Đổi tên phòng"
                  className="p-1 rounded text-gray-500 hover:text-gt-cyan hover:bg-gray-800/70 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
          <div
            title="Số người đang trong phòng"
            className={`flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-1 rounded-full border ${counterBadgeClass}`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{currentRoom.onlineCount} / {capacity}</span>
          </div>
          <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950/40 border border-cyan-500/30 px-2.5 py-0.5 rounded">
            {currentRoom.rankRequirement || currentRoom.tag}
          </span>
          {currentRoom.playMode && (
            <span className="text-[11px] font-mono text-purple-400 bg-purple-950/40 border border-purple-500/30 px-2.5 py-0.5 rounded">
              {currentRoom.playMode}
            </span>
          )}
          {currentRoom.isLocked && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-300 bg-amber-950/40 border border-amber-500/40 px-2.5 py-0.5 rounded">
              <Lock className="w-3 h-3" />
              Đã khóa
            </span>
          )}
          {currentRoom.hasPassword && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-300 bg-cyan-950/40 border border-cyan-500/40 px-2.5 py-0.5 rounded">
              <KeyRound className="w-3 h-3" />
              Mật khẩu
            </span>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          {canManageRoom && (
            <button
              type="button"
              disabled={isTogglingLock}
              onClick={() => void handleToggleLock()}
              title={currentRoom.isLocked ? 'Mở khóa phòng cho thành viên khác vào' : 'Khóa phòng không cho người mới vào'}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors cursor-pointer disabled:opacity-50 ${
                currentRoom.isLocked
                  ? 'border-amber-500/50 bg-amber-950/40 text-amber-300 hover:bg-amber-500/20'
                  : 'border-gray-700 bg-gray-900/60 text-gray-300 hover:border-amber-500/50 hover:text-amber-300'
              }`}
            >
              {currentRoom.isLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{currentRoom.isLocked ? 'Mở khóa' : 'Khóa phòng'}</span>
            </button>
          )}
          {!isChatOpen && (
            <button
              type="button"
              onClick={() => setIsChatOpen(true)}
              title="Mở khung chat phòng"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gt-cyan/40 bg-cyan-950/30 hover:bg-gt-cyan/15 text-xs font-mono text-gt-cyan transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Mở chat</span>
              {messages.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-gt-cyan text-black font-bold text-[10px]">
                  {messages.length}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsRoomMinimized(true)}
            title="Thu nhỏ để xem danh sách phòng (vẫn giữ voice)"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-700 bg-gray-900/60 hover:border-gt-cyan/50 hover:text-gt-cyan text-xs font-mono text-gray-300 transition-colors cursor-pointer"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Thu nhỏ</span>
          </button>
        </div>
      </div>

      {/* Main Content Area: Voice Users Stage (+ Standalone Floating Dock) & Full-Height Room Chat */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        <div className="relative flex-1 flex flex-col min-w-0 min-h-[260px] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-950/10 via-[#0B1220] to-[#0B1220]">
          <div className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 flex items-center justify-center overflow-y-auto">
            {memberCount === 0 ? (
              <div className="flex items-center gap-2 text-xs font-mono text-gray-400">
                <LoaderCircle className="w-4 h-4 animate-spin text-gt-cyan" />
                <span>Đang đồng bộ thành viên...</span>
              </div>
            ) : (
              <div className={gridClassName}>
                {members.map(member => (
                  <PlayerSlot
                    key={member.id}
                    member={member}
                    density={memberDensity}
                    canKick={canManageRoom && !member.isCurrentUser}
                    isKicking={kickingMemberId === member.userId}
                    onKick={() => void handleKickMember(member)}
                    onOpenProfile={member.isCurrentUser ? undefined : () => setSelectedMember(member)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Standalone Floating Voice Controls (Discord-style centered dock in Voice area) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-4 sm:bottom-5 z-20 flex justify-center px-3">
            <div className="pointer-events-auto">
              <VoiceControls
                isMuted={isMuted}
                isDeafened={isDeafened}
                controlError={mediaError || roomSyncError || lockActionError}
                onToggleMute={() => void toggleMute()}
                onToggleDeafen={toggleDeafen}
                onMinimizeRoom={() => setIsRoomMinimized(true)}
                onLeaveRoom={() => void handleLeave()}
              />
            </div>
          </div>
        </div>

        {isChatOpen && (
          <div className="h-[44%] md:h-full shrink-0 flex">
            <RoomChat
              messages={messages}
              currentUserId={user?.id}
              canModerateMessages={canManageRoom}
              onSendMessage={sendMessage}
              onEditMessage={editMessage}
              onDeleteMessage={deleteMessage}
              onCollapse={() => setIsChatOpen(false)}
            />
          </div>
        )}
      </div>

      <PlayerProfileModal
        member={activeSelectedMember}
        isOpen={Boolean(activeSelectedMember)}
        onClose={() => setSelectedMember(null)}
        canKick={Boolean(activeSelectedMember && canManageRoom && !activeSelectedMember.isCurrentUser)}
        isKicking={Boolean(activeSelectedMember && kickingMemberId === activeSelectedMember.userId)}
        onKick={() => {
          if (activeSelectedMember) void handleKickMember(activeSelectedMember);
        }}
        localVolume={activeSelectedMember ? participantVolumes[activeSelectedMember.userId] ?? 100 : 100}
        onLocalVolumeChange={(volume) => {
          if (activeSelectedMember) handleParticipantVolumeChange(activeSelectedMember.userId, volume);
        }}
        onToggleLocalMute={() => {
          if (activeSelectedMember) handleToggleParticipantMute(activeSelectedMember.userId);
        }}
      />
    </div>
  );
};

export const ActiveRoom: React.FC<ActiveRoomProps> = ({
  initialRoom,
  fullViewport = false,
  onRoomRenamed,
  onLeave,
}) => {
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
      fullViewport={fullViewport}
      onRoomRenamed={onRoomRenamed}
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
  detail?: string;
  action?: () => void;
}) => (
  <div className="min-h-[520px] rounded-2xl border border-gray-800 bg-[#0B1220] flex items-center justify-center p-8">
    <div className="max-w-md text-center space-y-4">
      <div className="mx-auto w-14 h-14 rounded-full border border-gray-700 flex items-center justify-center text-gt-cyan">
        {icon}
      </div>
      <h2 className="font-orbitron font-bold text-white">{title}</h2>
      {detail && <p className="text-sm text-gray-400">{detail}</p>}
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
