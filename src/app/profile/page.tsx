'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import { useAuth } from '@/contexts/AuthContext';
import { tournamentService } from '@/features/tournaments/services/tournament.service';
import { walletService } from '@/features/wallet/services/wallet.service';
import { squadService } from '@/features/squads/services/squad.service';
import { MySquadProfileModal } from '@/features/squads/components/MySquadProfileModal';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { AvatarEditorModal } from '@/components/ui/AvatarEditorModal';
import { AVATAR_PRESETS, isAvatarImageUrl } from '@/lib/avatar';
import type { TournamentRegistration } from '@/features/tournaments/types/tournament.types';
import type { PlayerProfile } from '@/features/squads/types/squad.types';
import {
  ArrowLeft,
  Award,
  Camera,
  CheckCircle,
  Clock,
  Frame,
  Pencil,
  Shield,
  Trash2,
  Trophy,
} from 'lucide-react';

const HEATMAP_PATTERN = [
  0, 1, 0, 2, 1, 2, 0,
  1, 0, 2, 2, 0, 1, 2,
  0, 2, 1, 0, 2, 2, 1,
  1, 0, 0, 2, 1, 0, 0,
];

const SLOT_STYLE = {
  backgroundImage:
    'repeating-linear-gradient(135deg, transparent 0 10px, rgba(34, 211, 238, 0.025) 10px 20px)',
};

export default function ProfilePage() {
  const { user, loading, updateProfile } = useAuth();
  const [tournaments, setTournaments] = useState<TournamentRegistration[]>([]);
  const [loadingTournaments, setLoadingTournaments] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [squadProfile, setSquadProfile] = useState<PlayerProfile | null>(null);
  const [squadModalOpen, setSquadModalOpen] = useState(false);

  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarModalTab, setAvatarModalTab] = useState<'avatar' | 'decoration'>('avatar');
  const avatarMenuRef = useRef<HTMLDivElement>(null);

  const refreshSquadProfile = useCallback(async () => {
    if (!user) return;
    try {
      const profile = await squadService.getMyProfile();
      setSquadProfile(profile);
    } catch {
      // ignore if not initialized yet
    }
  }, [user]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void walletService.getBalance().then((bal) => setWalletBalance(bal)).catch(() => {});
    }, 0);
    const handleBalanceUpdate = (event: Event) => {
      const balance = (event as CustomEvent<unknown>).detail;
      if (typeof balance === 'number') setWalletBalance(balance);
      else void walletService.getBalance().then((bal) => setWalletBalance(bal)).catch(() => {});
    };
    window.addEventListener('wallet:balance-updated', handleBalanceUpdate);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('wallet:balance-updated', handleBalanceUpdate);
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    const timer = window.setTimeout(async () => {
      setLoadingTournaments(true);
      try {
        const [data] = await Promise.all([
          tournamentService.getMyTournaments(),
          refreshSquadProfile(),
        ]);
        setTournaments(data);
      } finally {
        setLoadingTournaments(false);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [user, refreshSquadProfile]);

  useEffect(() => {
    if (!avatarMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(e.target as Node)) {
        setAvatarMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAvatarMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [avatarMenuOpen]);

  const handleSavePreset = async (presetClass: string) => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      await updateProfile({ avatarUrl: presetClass });
      setSaveSuccess(true);
      window.setTimeout(() => setSaveSuccess(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const openAvatarEditor = (tab: 'avatar' | 'decoration') => {
    setAvatarMenuOpen(false);
    setAvatarModalTab(tab);
    setAvatarModalOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B1220] text-gt-text flex flex-col font-rajdhani">
        <Navbar />
        <div className="flex-1 flex items-center justify-center font-mono text-sm text-gt-cyan">
          Đang tải hồ sơ cá nhân...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0B1220] text-gt-text flex flex-col font-rajdhani">
        <Navbar />
        <main className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-sm bg-gt-red/20 border border-gt-red flex items-center justify-center text-gt-red mb-4 cyber-cut">
            <Shield size={32} />
          </div>
          <h1 className="font-orbitron text-2xl font-black text-white uppercase mb-2">
            CHƯA ĐĂNG NHẬP
          </h1>
          <p className="font-mono text-xs text-gt-text-dim mb-6 max-w-sm">
            Vui lòng đăng nhập ở thanh điều hướng phía trên để xem hồ sơ cá nhân, ví tiền và giải đấu đã đăng ký.
          </p>
          <Link
            href="/"
            className="px-6 py-2.5 bg-gt-cyan text-black font-orbitron text-xs font-bold uppercase cyber-cut glow-cyan"
          >
            Về trang chủ
          </Link>
        </main>
      </div>
    );
  }

  const displayBalance = walletBalance !== null ? walletBalance : (user.walletBalance ?? 0);
  const repScore = Math.max(0, Math.min(100, user.reputationScore ?? 100));
  const hasRank = Boolean(squadProfile?.rank && squadProfile.rank !== 'Chưa xếp hạng');
  const activePreset = user.avatarUrl || AVATAR_PRESETS[0].className;
  const hasCustomImage = isAvatarImageUrl(user.avatarUrl);
  const rolesList = squadProfile?.roles?.length ? squadProfile.roles : ['Flex'];

  return (
    <div
      className="min-h-screen text-[#E6ECF7] font-rajdhani selection:bg-gt-cyan selection:text-black"
      style={{
        background:
          'radial-gradient(800px 300px at 50% 0%, rgba(34, 211, 238, 0.10), transparent), #0B1220',
      }}
    >
      <Navbar />

      <MySquadProfileModal
        isOpen={squadModalOpen}
        onClose={() => setSquadModalOpen(false)}
        onProfileSaved={() => void refreshSquadProfile()}
      />

      <AvatarEditorModal
        isOpen={avatarModalOpen}
        initialTab={avatarModalTab}
        username={user.username}
        currentAvatarUrl={user.avatarUrl}
        currentDecoration={user.avatarDecoration}
        onClose={() => setAvatarModalOpen(false)}
        onSave={async (payload) => {
          await updateProfile(payload);
          setSaveSuccess(true);
          window.setTimeout(() => setSaveSuccess(false), 2000);
        }}
      />

      <main className="pt-24 pb-16 px-4 sm:px-6 lg:px-10 max-w-[1440px] mx-auto space-y-5">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-cyan-400">
              — Tài khoản thành viên
            </div>
            <h1 className="font-orbitron text-3xl md:text-4xl font-black uppercase text-white tracking-[0.06em] mt-1.5">
              HỒ SƠ CÁ NHÂN
            </h1>
          </div>

          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#A7B4C7] hover:text-cyan-400 transition-colors group"
            >
              <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
              <span>Quay lại trang chủ</span>
            </Link>
          </div>
        </div>

        {/* 3-Column Bento Grid 2D */}
        <div className="grid grid-cols-1 xl:grid-cols-[330px_1fr_330px] gap-5 items-stretch">
          {/* LEFT COLUMN */}
          <div className="flex flex-col gap-4">
            {/* User Identity & Wallet Panel */}
            <div className="bg-[#111C2E] border border-[#18263B] rounded-xl p-4 sm:p-5 flex flex-col gap-3.5">
              <div className="flex items-center gap-4">
                {/* Interactive Discord-style Avatar */}
                <div className="relative shrink-0" ref={avatarMenuRef}>
                  <button
                    type="button"
                    onClick={() => setAvatarMenuOpen((prev) => !prev)}
                    aria-haspopup="menu"
                    aria-expanded={avatarMenuOpen}
                    title="Chỉnh sửa ảnh đại diện & khung viền"
                    className="relative group block rounded-xl cursor-pointer focus:outline-none"
                  >
                    <UserAvatar
                      username={user.username}
                      avatarUrl={user.avatarUrl}
                      avatarDecoration={user.avatarDecoration}
                      size="xl"
                      shape="rounded"
                      className={
                        user.isPremium && !user.avatarDecoration
                          ? 'shadow-[0_0_26px_rgba(251,191,36,0.22)]'
                          : ''
                      }
                    />
                    <span className="absolute inset-0 rounded-xl bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 text-[10px] font-mono uppercase text-white">
                      <Camera size={18} className="text-cyan-400" />
                      Đổi
                    </span>
                  </button>

                  {avatarMenuOpen && (
                    <div
                      role="menu"
                      className="absolute left-0 top-[92px] z-30 w-52 rounded-xl bg-[#111C2E] border border-[#29384D] shadow-[0_12px_32px_rgba(0,0,0,0.75)] py-1.5 font-mono text-xs"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => openAvatarEditor('avatar')}
                        className="w-full px-3.5 py-2 text-left text-gray-200 hover:bg-cyan-400/10 hover:text-cyan-300 flex items-center gap-2 cursor-pointer"
                      >
                        <Camera size={14} className="text-cyan-400" />
                        Đổi ảnh đại diện
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => openAvatarEditor('decoration')}
                        className="w-full px-3.5 py-2 text-left text-gray-200 hover:bg-cyan-400/10 hover:text-cyan-300 flex items-center gap-2 cursor-pointer"
                      >
                        <Frame size={14} className="text-amber-400" />
                        Đổi khung viền
                      </button>
                      {hasCustomImage && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setAvatarMenuOpen(false);
                            void updateProfile({ removeAvatar: true });
                          }}
                          className="w-full px-3.5 py-2 text-left text-rose-300 hover:bg-rose-500/10 flex items-center gap-2 border-t border-[#18263B] mt-1 pt-2 cursor-pointer"
                        >
                          <Trash2 size={14} />
                          Xóa ảnh đại diện
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Username & Status */}
                <div className="min-w-0 flex-1">
                  <div className="font-orbitron text-lg font-black text-white leading-tight break-all uppercase">
                    {user.username}
                  </div>
                  <div
                    className={`font-mono text-[10px] uppercase tracking-[0.14em] mt-1.5 ${
                      user.isPremium ? 'text-amber-400' : 'text-cyan-400'
                    }`}
                  >
                    {user.isPremium
                      ? 'Premium · Thành viên'
                      : user.role === 'ADMIN'
                      ? 'Quản trị viên'
                      : 'Thành viên'}
                  </div>
                  <div className="font-mono text-[11px] text-[#A7B4C7] truncate mt-1">
                    {user.email}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="bg-[#111C2E] border border-[#18263B] rounded-[10px] px-3.5 py-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7B4C7]">
                    Điểm uy tín
                  </span>
                  <b className="block text-[17px] font-bold text-cyan-400 mt-1 tabular-nums">
                    {repScore} / 100
                  </b>
                </div>
                <div className="bg-[#111C2E] border border-[#18263B] rounded-[10px] px-3.5 py-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7B4C7]">
                    Ví
                  </span>
                  <b className="block text-[17px] font-bold text-amber-400 mt-1 tabular-nums truncate">
                    {displayBalance.toLocaleString('vi-VN')} đ
                  </b>
                </div>
              </div>

              <Link
                href="/wallet"
                className="h-11 rounded-[10px] border border-amber-400 text-amber-400 hover:bg-amber-400/10 font-orbitron font-bold text-xs tracking-[0.04em] uppercase flex items-center justify-center transition-colors"
              >
                Nạp tiền / Ví
              </Link>
            </div>

            {/* Avatar Frame Color Picker */}
            <div className="bg-[#111C2E] border border-[#18263B] rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7B4C7]">
                  Màu khung ảnh đại diện
                </span>
                {saveSuccess ? (
                  <span className="text-emerald-400 font-mono text-[10px] flex items-center gap-1 font-bold">
                    <CheckCircle size={11} /> Đã lưu
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAvatarEditor('avatar')}
                    className="font-mono text-[10px] text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    Tải ảnh &amp; Khung →
                  </button>
                )}
              </div>

              <div className="flex gap-2.5 flex-wrap">
                {AVATAR_PRESETS.map((preset) => {
                  const isActive = activePreset === preset.className;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={saving}
                      title={preset.label}
                      onClick={() => void handleSavePreset(preset.className)}
                      style={{
                        ...preset.swatchStyle,
                        ...(isActive
                          ? { boxShadow: `0 0 0 2px #0B1220, 0 0 0 4px ${preset.swatchStyle.borderColor}` }
                          : {}),
                      }}
                      className="w-9 h-9 rounded-[7px] border flex items-center justify-center font-orbitron font-bold text-xs transition-transform hover:scale-105 cursor-pointer disabled:opacity-60"
                    >
                      {user.username.charAt(0).toUpperCase()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Badges & Achievements Placeholder Slot */}
            <div
              style={SLOT_STYLE}
              className="flex-1 min-h-[120px] border border-dashed border-[#29384D] rounded-xl flex flex-col items-center justify-center gap-2.5 px-4 py-5 text-[#A7B4C7]"
            >
              <Award size={26} strokeWidth={1.6} />
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-center">
                Huy hiệu &amp; thành tích · Sắp ra mắt
              </span>
            </div>
          </div>

          {/* CENTER COLUMN */}
          <div className="flex flex-col gap-4 min-w-0">
            {/* Hero Panel: My Squad Profile */}
            <div
              className="border border-[#29384D] rounded-xl p-5"
              style={{
                background:
                  'linear-gradient(135deg, rgba(59, 130, 246, 0.10), transparent 50%), #111C2E',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-cyan-400">
                    — Hồ sơ tìm đồng đội
                  </div>
                  <h2 className="font-heading text-xl font-bold text-white uppercase tracking-wide mt-1.5">
                    HỒ SƠ SQUAD CỦA BẠN
                  </h2>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSquadModalOpen(true)}
                    aria-label="Chỉnh sửa hồ sơ squad"
                    title="Chỉnh sửa hồ sơ squad"
                    className="w-11 h-11 rounded-[10px] bg-[#18263B] border border-[#29384D] hover:border-gt-primary text-cyan-400 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Pencil size={17} />
                  </button>
                  <Link
                    href="/squad-finder"
                    className="h-11 px-5 rounded-[10px] bg-gt-primary hover:bg-blue-500 text-white font-heading font-semibold text-xs tracking-[0.04em] uppercase flex items-center justify-center shadow-[0_0_22px_rgba(59,130,246,0.3)] transition-all"
                  >
                    Tìm đội ngay
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4">
                {/* Rank Block */}
                <div className="bg-[#111C2E] border border-[#18263B] rounded-[10px] px-3 py-5 flex flex-col items-center justify-center text-center gap-2">
                  <svg
                    width="76"
                    height="76"
                    viewBox="0 0 96 96"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M48 6l36 21v42L48 90 12 69V27z"
                      stroke="#fbbf24"
                      strokeWidth="2.5"
                      strokeDasharray={hasRank ? undefined : '6 6'}
                    />
                    {hasRank ? (
                      <path
                        d="M48 26l14 22-14 22-14-22 14-22z"
                        stroke="#fbbf24"
                        strokeWidth="3"
                        fill="rgba(251,191,36,0.16)"
                      />
                    ) : (
                      <path
                        d="M48 34v28M34 48h28"
                        stroke="#fbbf24"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    )}
                  </svg>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7B4C7]">
                    Bậc xếp hạng
                  </div>
                  <div className="text-lg font-bold text-amber-400">
                    {squadProfile?.rank || 'Chưa xếp hạng'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSquadModalOpen(true)}
                    className="h-8 px-3.5 rounded-lg border border-amber-400 text-amber-400 hover:bg-amber-400/10 font-mono text-xs transition-colors cursor-pointer"
                  >
                    {hasRank ? 'Đổi rank' : 'Thêm rank'}
                  </button>
                </div>

                {/* 2x2 Info Cells + Bio */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-[#111C2E] border border-[#18263B] rounded-[10px] px-3.5 py-3">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7B4C7]">
                      Tựa game chính
                    </span>
                    <b className="block text-[17px] text-white mt-1">
                      {squadProfile?.game || 'Valorant'}
                    </b>
                    {squadProfile?.secondaryGames && squadProfile.secondaryGames.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {squadProfile.secondaryGames.slice(0, 3).map((sg) => (
                          <span
                            key={sg}
                            className="px-2 py-0.5 rounded-full bg-cyan-400/10 border border-cyan-400/30 text-[10px] font-mono text-cyan-300"
                          >
                            {sg}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-[#111C2E] border border-[#18263B] rounded-[10px] px-3.5 py-3">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7B4C7]">
                      Khu vực
                    </span>
                    <b className="block text-[17px] text-white mt-1">
                      {squadProfile?.timezone || 'TP. Hồ Chí Minh'}
                    </b>
                  </div>

                  <div className="bg-[#111C2E] border border-[#18263B] rounded-[10px] px-3.5 py-3">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7B4C7]">
                      Mic &amp; trạng thái
                    </span>
                    <b className="block text-[15px] text-[#86EFAC] mt-1">
                      {squadProfile?.micAvailable !== false ? 'Có mic' : 'Không mic'} ·{' '}
                      {squadProfile?.status === 'LFG' || !squadProfile ? 'Đang tìm đội' : 'Đang ẩn'}
                    </b>
                  </div>

                  <div className="bg-[#111C2E] border border-[#18263B] rounded-[10px] px-3.5 py-3">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7B4C7]">
                      Vai trò
                    </span>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {rolesList.map((role) => (
                        <span
                          key={role}
                          className="inline-flex items-center h-7 px-3 rounded-full bg-[#2A1020] border border-[#7A2350] text-[#F9A8D4] font-bold text-xs"
                        >
                          {role}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-2 bg-[#111C2E] border border-[#18263B] border-l-[3px] border-l-cyan-400 rounded-[10px] px-3.5 py-3">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7B4C7]">
                      Lời nhắn
                    </span>
                    <p className="text-[15px] font-medium text-white mt-1 leading-snug">
                      {squadProfile?.description
                        ? `“${squadProfile.description}”`
                        : '“Đang tìm đồng đội leo rank cùng GameTrust!”'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Registered Tournaments */}
            <div className="bg-[#111C2E] border border-[#18263B] rounded-xl p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-amber-400">
                    — Lịch sử đăng ký giải đấu
                  </div>
                  <h2 className="font-orbitron text-lg font-black text-white uppercase tracking-wide mt-1">
                    GIẢI ĐẤU ĐÃ ĐĂNG KÝ
                  </h2>
                </div>
                <Link
                  href="/tournament"
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-cyan-400 hover:text-cyan-300 transition-colors"
                >
                  Xem giải đấu →
                </Link>
              </div>

              {loadingTournaments ? (
                <div className="mt-4 py-6 text-center font-mono text-xs text-[#A7B4C7]">
                  Đang tải danh sách giải đấu...
                </div>
              ) : tournaments.length === 0 ? (
                <div
                  style={SLOT_STYLE}
                  className="mt-3.5 min-h-[84px] border border-dashed border-[#29384D] rounded-xl px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[#A7B4C7]"
                >
                  <div className="flex items-center gap-3">
                    <Trophy size={26} strokeWidth={1.5} className="shrink-0" />
                    <span className="text-[13px] text-[#A7B4C7]">
                      Bạn chưa đăng ký tham gia giải đấu nào.
                    </span>
                  </div>
                  <Link
                    href="/tournament"
                    className="h-9 px-4 rounded-lg border border-amber-400 text-amber-400 hover:bg-amber-400/10 font-orbitron font-bold text-xs uppercase flex items-center justify-center shrink-0 transition-colors"
                  >
                    Đăng ký giải đấu
                  </Link>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {tournaments.map((reg, idx) => (
                    <div
                      key={reg.id || idx}
                      className="bg-[#111C2E] border border-[#18263B] hover:border-amber-400/50 p-3.5 rounded-[10px] space-y-2 font-mono text-xs transition-colors"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <span className="font-orbitron font-bold text-white text-sm uppercase truncate">
                          {reg.teamName || 'Đội thi đấu'}
                        </span>
                        <span className="px-2 py-0.5 bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] uppercase font-bold rounded-full shrink-0">
                          {reg.status || 'ĐÃ XÁC NHẬN'}
                        </span>
                      </div>
                      <div className="text-[#A7B4C7] text-[11px]">
                        Đội trưởng Discord: <span className="text-cyan-300">{reg.captainDiscord}</span>
                      </div>
                      <div className="text-[#A7B4C7] text-[10px] flex items-center gap-1 pt-1 border-t border-[#18263B]">
                        <Clock size={11} />
                        <span>Giải đấu: {reg.tournamentId || 'ESPORTS OPEN'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Coming-Soon Slots */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
              <div
                style={SLOT_STYLE}
                className="min-h-[110px] border border-dashed border-[#29384D] rounded-xl flex items-center justify-center px-4 text-[#A7B4C7]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-center">
                  Lịch sử trận đấu · Sắp ra mắt
                </span>
              </div>
              <div
                style={SLOT_STYLE}
                className="min-h-[110px] border border-dashed border-[#29384D] rounded-xl flex items-center justify-center px-4 text-[#A7B4C7]"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-center">
                  Agent pool &amp; thống kê · Sắp ra mắt
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="flex flex-col gap-4">
            {/* Reputation Standing Card */}
            <div className="bg-[#111C2E] border border-[#18263B] rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-400">
                  — Tài khoản tin cậy
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Đã xác thực
                </span>
              </div>

              <div className="flex items-center gap-4 my-4">
                <div
                  className="w-[84px] h-[84px] rounded-full flex items-center justify-center shrink-0"
                  style={{
                    background: `conic-gradient(#22d3ee 0 ${repScore}%, #18263B ${repScore}% 100%)`,
                  }}
                >
                  <div className="w-[66px] h-[66px] rounded-full bg-[#111C2E] flex items-center justify-center font-orbitron text-2xl font-bold text-cyan-400 tabular-nums">
                    {repScore}
                  </div>
                </div>
                <div className="font-orbitron text-base font-black text-white leading-tight uppercase">
                  ĐỘ UY TÍN
                  <br />
                  CỘNG ĐỒNG
                </div>
              </div>

              <div className="flex justify-between items-center py-2.5 border-t border-[#18263B] text-[13px] text-[#A7B4C7]">
                <span>Tình trạng tài khoản</span>
                <b className={repScore >= 70 ? 'text-emerald-400' : 'text-amber-400'}>
                  {repScore >= 70 ? 'Tốt' : 'Cần cải thiện'}
                </b>
              </div>
              <div className="flex justify-between items-center py-2.5 border-t border-[#18263B] text-[13px] text-[#A7B4C7]">
                <span>Số lần vi phạm</span>
                <b className="text-[#E6ECF7]">0 lần</b>
              </div>
              <div className="flex justify-between items-center pt-2.5 border-t border-[#18263B] text-[13px] text-[#A7B4C7]">
                <span>Giao tiếp mic</span>
                <b className="text-pink-400">Văn minh</b>
              </div>
            </div>

            {/* 30-day Reputation Trend (Sample) */}
            <div className="bg-[#111C2E] border border-[#18263B] rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7B4C7]">
                  Uy tín 30 ngày
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-400">
                  Mẫu
                </span>
              </div>
              <svg viewBox="0 0 280 70" className="w-full h-[70px] mt-2.5" aria-hidden="true">
                <defs>
                  <linearGradient id="repTrendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M0 40 L40 34 L80 36 L120 22 L160 24 L200 14 L240 12 L280 10 V70 H0Z"
                  fill="url(#repTrendGrad)"
                />
                <path
                  d="M0 40 L40 34 L80 36 L120 22 L160 24 L200 14 L240 12 L280 10"
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="2"
                />
              </svg>
            </div>

            {/* 4-week Activity Heatmap (Sample) */}
            <div className="bg-[#111C2E] border border-[#18263B] rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-2.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A7B4C7]">
                  Hoạt động 4 tuần
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-400">
                  Mẫu
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {HEATMAP_PATTERN.map((level, idx) => (
                  <span
                    key={idx}
                    className={`h-[18px] rounded-[4px] ${
                      level === 2
                        ? 'bg-[#22D3EE]'
                        : level === 1
                        ? 'bg-[#164E63]'
                        : 'bg-[#18263B]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Friends & Clan Coming-Soon Slot */}
            <div
              style={SLOT_STYLE}
              className="flex-1 min-h-[90px] border border-dashed border-[#29384D] rounded-xl flex items-center justify-center px-4 text-[#A7B4C7]"
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-center">
                Bạn bè &amp; Clan · Sắp ra mắt
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
