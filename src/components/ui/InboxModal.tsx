'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X, Bell, Users, Check, Ban, Radio, UserPlus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { squadService } from '@/features/squads/services/squad.service';
import type { SquadInvite } from '@/features/squads/types/squad.types';
import { getApiErrorMessage } from '@/services/api-client';
import { connectionService } from '@/features/connections/services/connection.service';
import type { FriendRequestItem } from '@/features/connections/types/connection.types';

interface InboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInvitesLoaded?: (invites: SquadInvite[]) => void;
}

const STATUS_LABEL: Record<SquadInvite['status'], string> = {
  PENDING: 'Đang chờ',
  ACCEPTED: 'Đã chấp nhận',
  DECLINED: 'Đã từ chối',
  CANCELLED: 'Đã hủy',
};

export const InboxModal: React.FC<InboxModalProps> = ({
  isOpen,
  onClose,
  onInvitesLoaded,
}) => {
  const router = useRouter();
  const { user } = useAuth();
  const [invites, setInvites] = useState<SquadInvite[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const onInvitesLoadedRef = useRef(onInvitesLoaded);

  useEffect(() => {
    onInvitesLoadedRef.current = onInvitesLoaded;
  }, [onInvitesLoaded]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setActionError(null);
      try {
        const [data, friendships] = await Promise.all([
          squadService.getMyInvites(),
          connectionService.getFriendRequests(),
        ]);
        if (!cancelled) {
          setInvites(data);
          setFriendRequests(friendships);
          onInvitesLoadedRef.current?.(data);
        }
      } catch (err) {
        if (!cancelled) {
          setActionError(getApiErrorMessage(err, 'Không thể tải danh sách thông báo.'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [isOpen]);

  const handleRespond = async (id: string, accept: boolean, isSender: boolean) => {
    setActingId(id);
    setActionError(null);
    try {
      const res = await squadService.respondToInvite(id, accept);
      const nextStatus: SquadInvite['status'] = accept
        ? 'ACCEPTED'
        : isSender
        ? 'CANCELLED'
        : 'DECLINED';
      setInvites(prev =>
        prev.map(inv => (inv.id === id ? { ...inv, status: nextStatus } : inv))
      );
      window.dispatchEvent(new CustomEvent('invites:updated'));
      if (accept && res.roomId) {
        onClose();
        router.push(`/voice-lounges?joinRoom=${encodeURIComponent(res.roomId)}`);
      }
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Không thể xử lý lời mời.'));
    } finally {
      setActingId(null);
    }
  };

  const handleFriendRespond = async (requestId: string, action: 'ACCEPT' | 'DECLINE') => {
    setActingId(requestId);
    setActionError(null);
    try {
      const result = await connectionService.respondToFriendRequest(requestId, action);
      setFriendRequests(current => current.map(item => (
        item.requestId === requestId
          ? { ...item, relationship: result.relationship, direction: result.direction }
          : item
      )));
      window.dispatchEvent(new CustomEvent('friends:updated'));
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Không thể xử lý lời mời kết bạn.'));
    } finally {
      setActingId(null);
    }
  };

  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="absolute inset-0" onClick={onClose}></div>

      <div className="relative z-10 w-full max-w-lg bg-[#111C2E] border-2 border-gt-cyan p-6 sm:p-7 rounded-sm cyber-cut shadow-[0_0_50px_rgba(34,211,238,0.4)]">
        <button
          onClick={onClose}
          aria-label="Đóng hộp thư"
          className="absolute top-4 right-4 text-gt-text-dim hover:text-gt-cyan p-1 transition-colors cursor-pointer"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-3 mb-5 pb-3 border-b border-gt-border/70">
          <div className="w-10 h-10 rounded-sm bg-gt-cyan/20 border border-gt-cyan flex items-center justify-center text-gt-cyan cyber-cut-sm">
            <Bell size={20} />
          </div>
          <div>
            <div className="section-label text-gt-cyan text-[10px] font-mono uppercase">
              Thông báo đội hình
            </div>
            <h2 className="font-orbitron text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
              HỘP THƯ &amp; LỜI MỜI
              <Radio size={14} className="text-gt-cyan animate-pulse" />
            </h2>
          </div>
        </div>

        {actionError && (
          <div role="alert" className="mb-4 rounded-sm border border-rose-500/40 bg-rose-950/30 px-3.5 py-2 text-xs text-rose-300">
            {actionError}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-gt-text-dim font-mono text-xs">
            Đang tải thông báo và lời mời...
          </div>
        ) : invites.length === 0 && friendRequests.length === 0 ? (
          <div className="py-12 text-center font-mono space-y-2">
            <Users size={32} className="mx-auto text-gt-text-dim/40" />
            <p className="text-xs text-gt-text-dim">Chưa có lời mời mới.</p>
            <p className="text-[11px] text-gt-text-dim/60">
              Lời mời kết bạn và ghép đội sẽ hiển thị tại đây.
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
            {friendRequests.filter(item => item.direction === 'INCOMING' || item.relationship !== 'PENDING').map(request => (
              <div
                key={`friend-${request.requestId}`}
                className="bg-[#0B1220] border border-cyan-500/30 p-3.5 rounded-sm flex items-center justify-between gap-3 font-mono text-xs hover:border-gt-cyan/60 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-gray-300">
                    <UserPlus size={14} className="shrink-0 text-gt-cyan" />
                    <span>
                      <strong className="font-orbitron text-white">{request.senderUsername}</strong>{' '}
                      {request.direction === 'INCOMING' && request.relationship === 'PENDING'
                        ? 'muốn kết bạn với bạn'
                        : request.relationship === 'FRIENDS'
                        ? 'đã trở thành bạn bè'
                        : 'lời mời kết bạn đã được xử lý'}
                    </span>
                  </div>
                  <span className="text-[10px] uppercase text-gt-text-dim">Lời mời kết bạn</span>
                </div>
                {request.direction === 'INCOMING' && request.relationship === 'PENDING' ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <button type="button" disabled={actingId === request.requestId} onClick={() => void handleFriendRespond(request.requestId, 'ACCEPT')} className="flex items-center gap-1 rounded-sm border border-gt-green bg-gt-green/20 px-2.5 py-1.5 text-[11px] font-bold text-gt-green hover:bg-gt-green hover:text-black disabled:opacity-50">
                      <Check size={12} /> Chấp nhận
                    </button>
                    <button type="button" disabled={actingId === request.requestId} onClick={() => void handleFriendRespond(request.requestId, 'DECLINE')} className="flex items-center gap-1 rounded-sm border border-gt-red bg-gt-red/15 px-2.5 py-1.5 text-[11px] font-bold text-gt-red hover:bg-gt-red hover:text-white disabled:opacity-50">
                      <Ban size={12} /> Từ chối
                    </button>
                  </div>
                ) : (
                  <span className="shrink-0 text-[10px] text-gt-text-dim">Đã xong</span>
                )}
              </div>
            ))}
            {invites.map((invite) => {
              const isPending = invite.status === 'PENDING';
              const isSender = Boolean(
                user && invite.invitedBy?.toLowerCase() === user.username.toLowerCase()
              );
              const targetName = invite.recipientUsername || invite.playerId || 'Người chơi';

              return (
                <div
                  key={invite.id}
                  className="bg-[#0B1220] border border-gt-border p-3.5 rounded-sm flex items-center justify-between gap-3 font-mono text-xs hover:border-gt-cyan/40 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {isSender ? (
                        <span className="text-gray-300">
                          Bạn đã mời{' '}
                          <strong className="font-orbitron text-white uppercase">
                            {targetName}
                          </strong>
                        </span>
                      ) : (
                        <span className="text-gray-300">
                          <strong className="font-orbitron text-white uppercase">
                            {invite.invitedBy || 'Đội trưởng'}
                          </strong>{' '}
                          mời bạn vào đội
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-gt-text-dim flex items-center gap-2">
                      <span>{isSender ? 'Lời mời đã gửi' : 'Lời mời nhận được'}</span>
                      <span>•</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-sm uppercase font-bold ${
                          invite.status === 'ACCEPTED'
                            ? 'text-gt-green border border-gt-green/40 bg-gt-green/10'
                            : invite.status === 'DECLINED'
                            ? 'text-gt-red border border-gt-red/40 bg-gt-red/10'
                            : invite.status === 'CANCELLED'
                            ? 'text-gray-300 border border-gray-600/50 bg-gray-800/40'
                            : 'text-gt-yellow border border-gt-yellow/40 bg-gt-yellow/10'
                        }`}
                      >
                        {STATUS_LABEL[invite.status] || invite.status}
                      </span>
                    </div>
                  </div>

                  {isPending && !isSender ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleRespond(invite.id, true, false)}
                        disabled={actingId === invite.id}
                        className="px-3 py-1.5 bg-gt-green/20 hover:bg-gt-green text-gt-green hover:text-black border border-gt-green font-orbitron text-[11px] font-bold uppercase rounded-sm cyber-cut-sm transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Check size={12} />
                        <span>Chấp nhận</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRespond(invite.id, false, false)}
                        disabled={actingId === invite.id}
                        className="px-2.5 py-1.5 bg-gt-red/15 hover:bg-gt-red text-gt-red hover:text-white border border-gt-red font-orbitron text-[11px] font-bold uppercase rounded-sm cyber-cut-sm transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Ban size={12} />
                        <span>Từ chối</span>
                      </button>
                    </div>
                  ) : isPending && isSender ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleRespond(invite.id, false, true)}
                        disabled={actingId === invite.id}
                        className="px-2.5 py-1.5 bg-gray-900 hover:bg-gt-red/20 text-gray-300 hover:text-rose-300 border border-gray-700 hover:border-rose-500/50 font-mono text-[11px] font-semibold rounded-sm transition-all cursor-pointer disabled:opacity-50"
                      >
                        Hủy lời mời
                      </button>
                    </div>
                  ) : (
                    <div className="text-[11px] text-gt-text-dim italic font-mono shrink-0">
                      Đã xong
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-gt-border/70 flex items-center justify-between gap-2 font-mono text-xs">
          <span className="text-[11px] text-gt-text-dim">Xem toàn bộ nhận/gửi &amp; lịch sử</span>
          <Link
            href="/invites"
            onClick={onClose}
            className="text-gt-cyan hover:text-white font-bold uppercase transition-colors"
          >
            Quản lý tất cả lời mời →
          </Link>
        </div>
      </div>
    </div>
  );
};
