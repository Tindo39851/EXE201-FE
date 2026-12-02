'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Crown,
  LoaderCircle,
  MessageCircle,
  Send,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { getApiErrorMessage } from '@/services/api-client';
import type { VoiceMember } from '@/features/voice-lounges/types/voice.types';
import { connectionService } from '../services/connection.service';
import type { DirectMessage, PlayerRelationship } from '../types/connection.types';

interface PlayerProfileModalProps {
  member: VoiceMember | null;
  isOpen: boolean;
  onClose: () => void;
  canKick?: boolean;
  isKicking?: boolean;
  onKick?: () => void;
  localVolume?: number;
  onLocalVolumeChange?: (volume: number) => void;
  onToggleLocalMute?: () => void;
  showVoiceControls?: boolean;
  openChatInitially?: boolean;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  member,
  isOpen,
  onClose,
  canKick = false,
  isKicking = false,
  onKick,
  localVolume = 100,
  onLocalVolumeChange,
  onToggleLocalMute,
  showVoiceControls = true,
  openChatInitially = false,
}) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<PlayerRelationship | null>(null);
  const [loading, setLoading] = useState(false);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [messageDraft, setMessageDraft] = useState('');
  const [sending, setSending] = useState(false);
  const messageEndRef = useRef<HTMLDivElement>(null);
  const memberUserId = member?.userId;
  const memberIsCurrentUser = member?.isCurrentUser;

  const loadProfile = useCallback(async () => {
    if (!memberUserId || memberIsCurrentUser) return;
    setLoading(true);
    setError(null);
    try {
      const nextProfile = await connectionService.getRelationship(memberUserId);
      setProfile(nextProfile);
      if (openChatInitially && nextProfile.relationship === 'FRIENDS') {
        setChatOpen(true);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải hồ sơ người chơi.'));
    } finally {
      setLoading(false);
    }
  }, [memberIsCurrentUser, memberUserId, openChatInitially]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      setProfile(null);
      setChatOpen(false);
      setMessages([]);
      setMessageDraft('');
      void loadProfile();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isOpen, loadProfile]);

  const loadMessages = useCallback(async () => {
    if (!member || profile?.relationship !== 'FRIENDS') return;
    try {
      setMessages(await connectionService.getMessages(member.userId));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải tin nhắn riêng.'));
    }
  }, [member, profile?.relationship]);

  useEffect(() => {
    if (!isOpen || !chatOpen || profile?.relationship !== 'FRIENDS') return;
    const initialTimer = window.setTimeout(() => void loadMessages(), 0);
    const pollTimer = window.setInterval(() => void loadMessages(), 2500);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(pollTimer);
    };
  }, [chatOpen, isOpen, loadMessages, profile?.relationship]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useBodyScrollLock(isOpen);

  if (!isOpen || !member) return null;

  const handleSendFriendRequest = async () => {
    setActing(true);
    setError(null);
    try {
      const result = await connectionService.sendFriendRequest(member.userId);
      setProfile(current => current ? { ...current, ...result } : result);
      window.dispatchEvent(new CustomEvent('friends:updated'));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể gửi lời mời kết bạn.'));
      await loadProfile();
    } finally {
      setActing(false);
    }
  };

  const handleRespond = async (action: 'ACCEPT' | 'DECLINE') => {
    if (!profile?.requestId) return;
    setActing(true);
    setError(null);
    try {
      const result = await connectionService.respondToFriendRequest(profile.requestId, action);
      setProfile(current => current ? { ...current, ...result } : result);
      window.dispatchEvent(new CustomEvent('friends:updated'));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể xử lý lời mời kết bạn.'));
    } finally {
      setActing(false);
    }
  };

  const handleSendMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    const content = messageDraft.trim();
    if (!content || sending) return;
    setSending(true);
    setError(null);
    try {
      const sent = await connectionService.sendMessage(member.userId, content);
      setMessages(current => [...current.filter(item => item.id !== sent.id), sent]);
      setMessageDraft('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể gửi tin nhắn.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-3 backdrop-blur-md">
      <button type="button" className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Đóng hồ sơ" />
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cyan-500/50 bg-[#111C2E] shadow-[0_0_55px_rgba(34,211,238,0.24)]">
        <div className="flex items-start justify-between border-b border-gray-700/80 p-5">
          <div className="flex min-w-0 items-center gap-4">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-gt-cyan bg-cyan-950/30 font-orbitron text-2xl font-black text-gt-cyan">
              {member.avatarLetter || member.username[0]?.toUpperCase()}
              {member.isHost && (
                <span title="Chủ phòng" className="absolute -right-1 -top-1 rounded-full border border-amber-400 bg-amber-950 p-1 text-amber-300">
                  <Crown className="h-4 w-4 fill-current" />
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-orbitron text-xl font-black text-white">{member.username}</h2>
                {member.isHost && <span className="rounded-full border border-amber-500/40 bg-amber-950/50 px-2 py-0.5 text-[10px] font-bold text-amber-300">CHỦ PHÒNG</span>}
                {profile?.premium && <span className="rounded-full border border-amber-500/40 px-2 py-0.5 text-[10px] font-bold text-amber-300">PREMIUM</span>}
              </div>
              <p className="mt-1 font-mono text-xs text-gray-400">{member.connectionQuality || 'Đang kết nối'} · {member.rank || 'Chưa xếp hạng'}</p>
              {profile?.reputationScore !== undefined && (
                <p className="mt-1 flex items-center gap-1 text-xs text-emerald-300"><ShieldCheck className="h-3.5 w-3.5" /> Uy tín {profile.reputationScore}/100</p>
              )}
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white" aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          {error && <div role="alert" className="mb-4 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-300">{error}</div>}
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-400"><LoaderCircle className="h-4 w-4 animate-spin" /> Đang tải hồ sơ...</div>
          ) : (
            <div className="space-y-4">
              {showVoiceControls && !member.isCurrentUser && (
                <div className="rounded-xl border border-gray-700 bg-[#0B1220] p-4">
                  <div className="mb-2 flex items-center justify-between text-xs font-mono">
                    <span className="text-gray-400">ÂM LƯỢNG RIÊNG TRÊN MÁY BẠN</span>
                    <span className={localVolume === 0 ? 'font-bold text-rose-300' : 'font-bold text-gt-cyan'}>{localVolume}%</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => onToggleLocalMute?.()} className={`flex h-9 w-9 items-center justify-center rounded-lg border ${localVolume === 0 ? 'border-rose-500/50 bg-rose-950 text-rose-300' : 'border-cyan-500/40 bg-cyan-950 text-gt-cyan'}`}>
                      {localVolume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                    <input type="range" min={0} max={100} step={5} value={localVolume} onChange={event => onLocalVolumeChange?.(Number(event.target.value))} className="h-2 flex-1 cursor-pointer accent-cyan-400" aria-label={`Âm lượng ${member.username}`} />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {profile?.relationship === 'NONE' && (
                  <button type="button" disabled={acting} onClick={() => void handleSendFriendRequest()} className="inline-flex items-center gap-2 rounded-lg bg-gt-cyan px-4 py-2 text-xs font-black text-black hover:bg-cyan-300 disabled:opacity-50">
                    {acting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} THÊM BẠN
                  </button>
                )}
                {profile?.relationship === 'PENDING' && profile.direction === 'OUTGOING' && (
                  <span className="rounded-lg border border-amber-500/40 bg-amber-950/40 px-4 py-2 text-xs font-bold text-amber-300">ĐANG CHỜ PHẢN HỒI</span>
                )}
                {profile?.relationship === 'PENDING' && profile.direction === 'INCOMING' && (
                  <>
                    <button type="button" disabled={acting} onClick={() => void handleRespond('ACCEPT')} className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-black text-black disabled:opacity-50"><Check className="h-4 w-4" /> CHẤP NHẬN</button>
                    <button type="button" disabled={acting} onClick={() => void handleRespond('DECLINE')} className="inline-flex items-center gap-2 rounded-lg border border-rose-500/50 bg-rose-950/40 px-4 py-2 text-xs font-bold text-rose-300 disabled:opacity-50"><X className="h-4 w-4" /> TỪ CHỐI</button>
                  </>
                )}
                {profile?.relationship === 'FRIENDS' && (
                  <button type="button" onClick={() => setChatOpen(current => !current)} className="inline-flex items-center gap-2 rounded-lg bg-gt-cyan px-4 py-2 text-xs font-black text-black hover:bg-cyan-300"><MessageCircle className="h-4 w-4" /> {chatOpen ? 'ĐÓNG CHAT' : 'NHẮN TIN'}</button>
                )}
                {canKick && (
                  <button type="button" disabled={isKicking} onClick={() => onKick?.()} className="inline-flex items-center gap-2 rounded-lg border border-rose-500/50 bg-rose-950/40 px-4 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50">
                    {isKicking ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <UserMinus className="h-4 w-4" />} KICK KHỎI PHÒNG
                  </button>
                )}
              </div>

              {chatOpen && profile?.relationship === 'FRIENDS' && (
                <div className="overflow-hidden rounded-xl border border-gray-700 bg-[#0B1220]">
                  <div className="border-b border-gray-700 px-4 py-3 text-xs font-bold text-white">Chat riêng với {member.username}</div>
                  <div className="h-64 space-y-2 overflow-y-auto p-4">
                    {messages.length === 0 && <p className="py-8 text-center text-xs text-gray-500">Chưa có tin nhắn. Hãy bắt đầu cuộc trò chuyện.</p>}
                    {messages.map(message => {
                      const mine = message.senderId === user?.id;
                      return (
                        <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[78%] rounded-2xl px-3 py-2 text-sm ${mine ? 'bg-gt-cyan text-black' : 'bg-[#18263B] text-white'}`}>
                            <p className="whitespace-pre-wrap break-words">{message.content}</p>
                            <p className={`mt-1 text-[9px] ${mine ? 'text-black/60' : 'text-gray-500'}`}>{new Date(message.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</p>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messageEndRef} />
                  </div>
                  <form onSubmit={event => void handleSendMessage(event)} className="flex gap-2 border-t border-gray-700 p-3">
                    <input value={messageDraft} onChange={event => setMessageDraft(event.target.value)} maxLength={2000} placeholder="Nhập tin nhắn riêng..." className="min-w-0 flex-1 rounded-lg border border-gray-700 bg-[#111C2E] px-3 py-2 text-sm text-white outline-none focus:border-gt-cyan" />
                    <button type="submit" disabled={!messageDraft.trim() || sending} className="flex h-10 w-10 items-center justify-center rounded-lg bg-gt-cyan text-black disabled:opacity-40" aria-label="Gửi tin nhắn">
                      {sending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
