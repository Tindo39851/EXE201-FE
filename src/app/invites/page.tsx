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
            <h1 className="font-orbitron text-3xl md:text-4xl font-black uppercase text-white tracking-wider flex items-center gap-3">
              QUẢN LÝ LỜI MỜI ĐỘI
              <Users size={28} className="text-gt-cyan" />
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/squad-finder"
              className="px-3.5 py-1.5 rounded-sm bg-gt-cyan/15 border border-gt-cyan/50 text-gt-cyan hover:bg-gt-cyan hover:text-black font-mono text-xs font-bold uppercase transition-colors"
            >
              Tìm đồng đội →
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-gt-cyan hover:text-white transition-colors group tracking-wider uppercase"
            >
              <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
              <span>Quay lại trang chủ</span>
            </Link>
          </div>
        </div>

        {authLoading ? (
          <div className="py-16 text-center font-mono text-xs text-gt-cyan">Đang kiểm tra tài khoản...</div>
        ) : !user ? (
          <div className="bg-[#111C2E] border border-gt-border rounded-xl p-10 text-center space-y-3">
            <Shield size={32} className="mx-auto text-gt-red" />
            <h2 className="font-orbitron text-lg font-bold text-white uppercase">Chưa đăng nhập</h2>
            <p className="font-mono text-xs text-gt-text-dim max-w-md mx-auto">
              Vui lòng đăng nhập ở thanh điều hướng phía trên để xem và quản lý lời mời ghép đội của bạn.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Tabs + Refresh */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gt-border/80">
              <div className="flex overflow-x-auto gap-1">
                {([
                  { id: 'received' as InviteTab, label: 'Lời mời nhận được', count: receivedPending.length, icon: <Inbox size={14} /> },
                  { id: 'sent' as InviteTab, label: 'Lời mời đã gửi', count: sentPending.length, icon: <Send size={14} /> },
                  { id: 'history' as InviteTab, label: 'Lịch sử', count: history.length, icon: <Clock size={14} /> },
                ]).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-3 font-mono text-xs uppercase tracking-wider transition-all cyber-cut-sm cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                      activeTab === tab.id
                        ? 'bg-gt-cyan text-black font-bold shadow-[0_0_15px_rgba(34,211,238,0.4)]'
                        : 'text-gt-text-dim hover:text-white hover:bg-gt-bg-card-hover'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-black/30">
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => void fetchInvites()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 mb-1 rounded-sm border border-gt-border text-xs font-mono text-gt-text-dim hover:text-gt-cyan hover:border-gt-cyan transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                Làm mới
              </button>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 font-mono text-xs">
                {errorMsg}
              </div>
            )}

            <div className="bg-[#111C2E] border border-gt-border rounded-xl p-5">
              {loading ? (
                <div className="py-12 text-center font-mono text-xs text-gt-cyan">
                  Đang tải danh sách lời mời...
                </div>
              ) : displayedList.length === 0 ? (
                <div className="py-12 text-center font-mono text-xs text-gt-text-dim space-y-2">
                  <Users size={30} className="mx-auto text-gt-text-dim/40" />
                  <p>
                    {activeTab === 'received'
                      ? 'Bạn chưa có lời mời ghép đội nào đang chờ.'
                      : activeTab === 'sent'
                      ? 'Bạn chưa gửi lời mời nào đang chờ phản hồi.'
                      : 'Chưa có lịch sử lời mời nào.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {displayedList.map((invite) => {
                    const isSender = Boolean(invite.invitedBy?.toLowerCase() === user.username.toLowerCase());
                    const isPending = invite.status === 'PENDING';
                    const targetName = invite.recipientUsername || invite.playerId || 'Người chơi';
                    const badge = STATUS_BADGE[invite.status] || STATUS_BADGE.PENDING;

                    return (
                      <div
                        key={invite.id}
                        className="p-4 rounded-lg bg-[#0B1220] border border-gt-border hover:border-gt-cyan/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-mono text-xs transition-colors"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {isSender ? (
                              <span className="text-gray-300">
                                Bạn đã mời <strong className="font-orbitron text-white uppercase">{targetName}</strong>
                              </span>
                            ) : (
                              <span className="text-gray-300">
                                <strong className="font-orbitron text-white uppercase">
                                  {invite.invitedBy || 'Đội trưởng'}
                                </strong>{' '}
                                mời bạn vào đội
                              </span>
                            )}
                            <span className={`px-2 py-0.5 rounded-sm border text-[10px] font-bold uppercase ${badge.className}`}>
                              {badge.label}
                            </span>
                          </div>
                          {invite.roomId && (
                            <div className="text-[11px] text-gt-text-dim">
                              Phòng Voice: <span className="text-gt-cyan">{invite.roomId}</span>
                            </div>
                          )}
                        </div>

                        {isPending && !isSender ? (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={actingId === invite.id}
                              onClick={() => void handleRespond(invite.id, true, false)}
                              className="px-3.5 py-2 rounded-sm bg-gt-green/20 hover:bg-gt-green text-gt-green hover:text-black border border-gt-green font-orbitron text-[11px] font-bold uppercase flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                            >
                              <Check size={13} />
                              Chấp nhận &amp; Vào phòng
                            </button>
                            <button
                              type="button"
                              disabled={actingId === invite.id}
                              onClick={() => void handleRespond(invite.id, false, false)}
                              className="px-3 py-2 rounded-sm bg-gt-red/15 hover:bg-gt-red text-gt-red hover:text-white border border-gt-red font-orbitron text-[11px] font-bold uppercase flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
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
                            className="px-3.5 py-2 rounded-sm bg-gray-900 hover:bg-gt-red/20 text-gray-300 hover:text-rose-300 border border-gray-700 hover:border-rose-500/50 text-[11px] font-semibold transition cursor-pointer disabled:opacity-50 shrink-0"
                          >
                            Hủy lời mời
                          </button>
                        ) : invite.status === 'ACCEPTED' && invite.roomId ? (
                          <Link
                            href={`/voice-lounges?joinRoom=${encodeURIComponent(invite.roomId)}`}
                            className="px-3.5 py-1.5 rounded-sm border border-gt-cyan/40 text-gt-cyan hover:bg-gt-cyan/10 text-[11px] font-bold uppercase shrink-0"
                          >
                            Vào phòng Voice →
                          </Link>
                        ) : (
                          <span className="text-[11px] text-gt-text-dim italic shrink-0">Đã xử lý</span>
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
