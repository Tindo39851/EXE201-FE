'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { squadService } from '@/features/squads/services/squad.service';
import type { SquadInvite } from '@/features/squads/types/squad.types';
import { getApiErrorMessage } from '@/services/api-client';
import {
  ArrowLeft,
  Ban,
  Check,
  Clock,
  Inbox,
  RefreshCw,
  Send,
  Shield,
  Users,
} from 'lucide-react';

type InviteTab = 'received' | 'sent' | 'history';

const STATUS_BADGE: Record<SquadInvite['status'], { label: string; className: string }> = {
  PENDING: {
    label: 'Đang chờ',
    className: 'text-gt-yellow border-gt-yellow/40 bg-gt-yellow/10',
  },
  ACCEPTED: {
    label: 'Đã chấp nhận',
    className: 'text-gt-green border-gt-green/40 bg-gt-green/10',
  },
  DECLINED: {
    label: 'Đã từ chối',
    className: 'text-gt-red border-gt-red/40 bg-gt-red/10',
  },
  CANCELLED: {
    label: 'Đã hủy',
    className: 'text-gray-300 border-gray-600/50 bg-gray-800/40',
  },
};

export default function InvitesPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [invites, setInvites] = useState<SquadInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<InviteTab>('received');

  const fetchInvites = useCallback(async () => {
    if (!user) {
      setInvites([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await squadService.getMyInvites();
      setInvites(data);
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Không thể tải danh sách lời mời.'));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const t = window.setTimeout(() => void fetchInvites(), 0);
    const onInvitesUpdated = () => void fetchInvites();
    window.addEventListener('invites:updated', onInvitesUpdated);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('invites:updated', onInvitesUpdated);
    };
  }, [fetchInvites]);

  const { receivedPending, sentPending, history } = useMemo(() => {
    const me = user?.username.toLowerCase() ?? '';
    const recv: SquadInvite[] = [];
    const sent: SquadInvite[] = [];
    const hist: SquadInvite[] = [];
    for (const inv of invites) {
      const isSender = Boolean(me && inv.invitedBy?.toLowerCase() === me);
      if (inv.status === 'PENDING') {
        if (isSender) sent.push(inv);
        else recv.push(inv);
      } else {
        hist.push(inv);
      }
    }
    return { receivedPending: recv, sentPending: sent, history: hist };
  }, [invites, user]);

  const handleRespond = async (id: string, accept: boolean, isSender: boolean) => {
    setActingId(id);
    setErrorMsg(null);
    try {
      const res = await squadService.respondToInvite(id, accept);
      const nextStatus: SquadInvite['status'] = accept
        ? 'ACCEPTED'
        : isSender
        ? 'CANCELLED'
        : 'DECLINED';
      setInvites((prev) => prev.map((inv) => (inv.id === id ? { ...inv, status: nextStatus } : inv)));
      window.dispatchEvent(new CustomEvent('invites:updated'));
      if (accept && res.roomId) {
        router.push(`/voice-lounges?joinRoom=${encodeURIComponent(res.roomId)}`);
      }
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Không thể xử lý lời mời.'));
    } finally {
      setActingId(null);
    }
  };

  const displayedList =
    activeTab === 'received' ? receivedPending : activeTab === 'sent' ? sentPending : history;

  return (
    <div className="min-h-screen bg-gt-bg text-gt-text flex flex-col font-rajdhani selection:bg-gt-cyan selection:text-black">
      <Navbar />

      <main className="pt-24 pb-20 px-4 md:px-8 max-w-5xl mx-auto w-full flex-1 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="section-label text-gt-cyan mb-1">Ghép đội &amp; Thông báo</div>
            <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-white flex items-center gap-2.5">
              Quản lý lời mời đội
              <Users size={24} strokeWidth={1.6} className="text-gt-cyan" />
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/squad-finder"
              className="px-3.5 py-1.5 rounded-lg bg-gt-cyan/15 border border-gt-cyan/40 text-gt-cyan hover:bg-gt-cyan hover:text-black font-sans text-xs font-semibold transition-colors"
            >
              Tìm đồng đội →
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-gt-cyan hover:text-white transition-colors group"
            >
              <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
              <span>Quay lại trang chủ</span>
            </Link>
          </div>
        </div>

        {authLoading ? (
          <div className="py-16 text-center font-mono text-xs text-gt-cyan">Đang kiểm tra tài khoản...</div>
        ) : !user ? (
          <div className="bg-[#111C2E] border border-[#29384D] rounded-2xl p-10 text-center space-y-3">
            <Shield size={28} className="mx-auto text-gt-red" />
            <h2 className="font-heading text-lg font-semibold text-white">Chưa đăng nhập</h2>
            <p className="text-xs text-gt-text-dim max-w-md mx-auto">
              Vui lòng đăng nhập ở thanh điều hướng phía trên để xem và quản lý lời mời ghép đội của bạn.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Tabs + Refresh */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#29384D] pb-1.5">
              <div className="flex flex-wrap sm:flex-nowrap gap-1.5">
                {([
                  { id: 'received' as InviteTab, label: 'Lời mời nhận được', count: receivedPending.length, icon: <Inbox size={14} /> },
                  { id: 'sent' as InviteTab, label: 'Lời mời đã gửi', count: sentPending.length, icon: <Send size={14} /> },
                  { id: 'history' as InviteTab, label: 'Lịch sử', count: history.length, icon: <Clock size={14} /> },
                ]).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2 font-sans text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                      activeTab === tab.id
                        ? 'bg-gt-cyan text-black font-semibold'
                        : 'text-gt-text-dim hover:text-white hover:bg-gt-bg-card-hover'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[11px] font-mono tabular-nums ${
                        activeTab === tab.id ? 'bg-black/20' : 'bg-white/10'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => void fetchInvites()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#29384D] text-xs font-mono text-gt-text-dim hover:text-gt-cyan hover:border-gt-cyan/50 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                Làm mới
              </button>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 text-xs">
                {errorMsg}
              </div>
            )}

            <div className="bg-[#111C2E] border border-[#29384D] rounded-2xl p-4 sm:p-5">
              {loading ? (
                <div className="min-h-[240px] flex items-center justify-center font-mono text-xs text-gt-cyan">
                  Đang tải danh sách lời mời...
                </div>
              ) : displayedList.length === 0 ? (
                <div className="min-h-[240px] flex flex-col items-center justify-center text-center text-xs text-gt-text-dim space-y-2.5">
                  <Users size={28} className="text-gt-text-dim/50" />
                  <p>
                    {activeTab === 'received'
                      ? 'Bạn chưa có lời mời ghép đội nào đang chờ.'
                      : activeTab === 'sent'
                      ? 'Bạn chưa gửi lời mời nào đang chờ phản hồi.'
                      : 'Chưa có lịch sử lời mời nào.'}
                  </p>
                </div>
              ) : (
                <div className="max-h-[420px] sm:max-h-[480px] overflow-y-auto pr-1 space-y-3">
                  {displayedList.map((invite) => {
                    const isSender = Boolean(invite.invitedBy?.toLowerCase() === user.username.toLowerCase());
                    const isPending = invite.status === 'PENDING';
                    const targetName = invite.recipientUsername || invite.playerId || 'Người chơi';
                    const badge = STATUS_BADGE[invite.status] || STATUS_BADGE.PENDING;

                    return (
                      <div
                        key={invite.id}
                        className="p-4 rounded-xl bg-[#0B1220] border border-[#29384D] hover:border-gt-cyan/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-colors"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {isSender ? (
                              <span className="text-gt-text-dim">
                                Bạn đã mời <strong className="font-heading text-white font-semibold">{targetName}</strong>
                              </span>
                            ) : (
                              <span className="text-gt-text-dim">
                                <strong className="font-heading text-white font-semibold">
                                  {invite.invitedBy || 'Đội trưởng'}
                                </strong>{' '}
                                mời bạn vào đội
                              </span>
                            )}
                            <span className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-medium ${badge.className}`}>
                              {badge.label}
                            </span>
                          </div>
                          {invite.roomId && (
                            <div className="text-[11px] font-mono text-gt-text-dim">
                              Phòng Voice: <span className="text-gt-cyan">{invite.roomId}</span>
                            </div>
                          )}
                        </div>

                        {isPending && !isSender ? (
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={actingId === invite.id}
                              onClick={() => void handleRespond(invite.id, true, false)}
                              className="px-3.5 py-2 rounded-lg bg-gt-green/15 hover:bg-gt-green/25 text-gt-green border border-gt-green/50 font-sans text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Check size={13} />
                              Chấp nhận &amp; Vào phòng
                            </button>
                            <button
                              type="button"
                              disabled={actingId === invite.id}
                              onClick={() => void handleRespond(invite.id, false, false)}
                              className="px-3 py-2 rounded-lg bg-gt-red/15 hover:bg-gt-red/25 text-gt-red border border-gt-red/50 font-sans text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Ban size={13} />
                              Từ chối
                            </button>
                          </div>
                        ) : isPending && isSender ? (
                          <button
                            type="button"
                            disabled={actingId === invite.id}
                            onClick={() => void handleRespond(invite.id, false, true)}
                            className="px-3.5 py-2 rounded-lg bg-[#111C2E] hover:bg-gt-red/15 text-gt-text hover:text-gt-red border border-[#29384D] hover:border-gt-red/50 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 shrink-0 self-start sm:self-auto"
                          >
                            Hủy lời mời
                          </button>
                        ) : invite.status === 'ACCEPTED' && invite.roomId ? (
                          <Link
                            href={`/voice-lounges?joinRoom=${encodeURIComponent(invite.roomId)}`}
                            className="px-3.5 py-1.5 rounded-lg border border-gt-cyan/40 text-gt-cyan hover:bg-gt-cyan/10 text-xs font-semibold shrink-0 self-start sm:self-auto transition-colors"
                          >
                            Vào phòng Voice →
                          </Link>
                        ) : (
                          <span className="text-[11px] font-mono text-gt-text-dim shrink-0">Đã xử lý</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
