'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  LogOut,
  Wallet,
  Crown,
  Settings,
  Sun,
  Moon,
  Users,
  FileText,
  SlidersHorizontal,
  Menu,
  X,
  ReceiptText,
  ShieldAlert,
} from 'lucide-react';
import { AuthModal } from '@/components/ui/AuthModal';
import { InboxModal } from '@/components/ui/InboxModal';
import { PremiumModal } from '@/components/ui/PremiumModal';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { walletService } from '@/features/wallet/services/wallet.service';
import { squadService } from '@/features/squads/services/squad.service';
import type { SquadInvite } from '@/features/squads/types/squad.types';
import { connectionService } from '@/features/connections/services/connection.service';
import type { FriendRequestItem } from '@/features/connections/types/connection.types';

const inviteReadKey = (invite: SquadInvite) => `${invite.id}:${invite.status}`;
const friendReadKey = (request: FriendRequestItem) => `friend:${request.requestId}:${request.relationship}`;

export default function Navbar() {
  const pathname = usePathname();
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [inboxOpen, setInboxOpen] = useState(false);
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [invites, setInvites] = useState<SquadInvite[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequestItem[]>([]);
  const [readNotifKeys, setReadNotifKeys] = useState<string[]>([]);
  const [quickSettingsOpen, setQuickSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const quickSettingsRef = useRef<HTMLDivElement>(null);
  const { user, logout } = useAuth();
  const { preferences, setTheme, setFontSize, setReducedMotion } = usePreferences();

  useEffect(() => {
    const closeTimer = window.setTimeout(() => setMobileMenuOpen(false), 0);
    return () => window.clearTimeout(closeTimer);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!quickSettingsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (quickSettingsRef.current && !quickSettingsRef.current.contains(e.target as Node)) {
        setQuickSettingsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuickSettingsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [quickSettingsOpen]);

  useEffect(() => {
    if (!user) return;
    const timeout = window.setTimeout(() => {
      void walletService.getBalance().then((bal) => setWalletBalance(bal)).catch(() => {});
    }, 0);

    const handleBalanceUpdate = (event: Event) => {
      const balance = (event as CustomEvent<unknown>).detail;
      if (typeof balance === 'number') {
        setWalletBalance(balance);
      } else {
        void walletService.getBalance().then((bal) => setWalletBalance(bal)).catch(() => {});
      }
    };
    window.addEventListener('wallet:balance-updated', handleBalanceUpdate);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('wallet:balance-updated', handleBalanceUpdate);
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const storageKey = `gametrust_read_notifs_${user.id}`;

    const hydrateAndPoll = async () => {
      try {
        const stored = window.localStorage.getItem(storageKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setReadNotifKeys(parsed.filter((item): item is string => typeof item === 'string'));
          }
        } else {
          setReadNotifKeys([]);
        }
      } catch {
        setReadNotifKeys([]);
      }

      try {
        const [list, relationships] = await Promise.all([
          squadService.getMyInvites(),
          connectionService.getFriendRequests(),
        ]);
        setInvites(list);
        setFriendRequests(relationships);
      } catch {
        // ignore background poll errors
      }
    };

    const initialTimer = window.setTimeout(() => void hydrateAndPoll(), 0);
    const interval = window.setInterval(async () => {
      try {
        const [list, relationships] = await Promise.all([
          squadService.getMyInvites(),
          connectionService.getFriendRequests(),
        ]);
        setInvites(list);
        setFriendRequests(relationships);
      } catch {
        // ignore background poll errors
      }
    }, 20000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [user]);

  const markInvitesAsRead = useCallback(
    (list: SquadInvite[]) => {
      if (!user || list.length === 0) return;
      const storageKey = `gametrust_read_notifs_${user.id}`;
      setReadNotifKeys(prev => {
        const nextSet = new Set(prev);
        for (const inv of list) {
          nextSet.add(inviteReadKey(inv));
        }
        const nextArray = Array.from(nextSet);
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(nextArray));
        } catch {
          // ignore localStorage errors
        }
        return nextArray;
      });
    },
    [user]
  );

  const unreadCount = useMemo(() => {
    if (!user) return 0;
    const readSet = new Set(readNotifKeys);
    const unreadSquadInvites = invites.filter(inv => {
      const isSender = inv.invitedBy?.toLowerCase() === user.username.toLowerCase();
      if (isSender && inv.status === 'PENDING') return false;
      return !readSet.has(inviteReadKey(inv));
    }).length;
    const unreadFriendRequests = friendRequests.filter(request =>
      request.direction === 'INCOMING' &&
      request.relationship === 'PENDING' &&
      !readSet.has(friendReadKey(request))
    ).length;
    return unreadSquadInvites + unreadFriendRequests;
  }, [friendRequests, invites, readNotifKeys, user]);

  const handleOpenInbox = () => {
    markInvitesAsRead(invites);
    if (user) {
      const storageKey = `gametrust_read_notifs_${user.id}`;
      setReadNotifKeys(previous => {
        const next = new Set(previous);
        friendRequests.forEach(request => next.add(friendReadKey(request)));
        const values = Array.from(next);
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(values));
        } catch {
          // ignore localStorage errors
        }
        return values;
      });
    }
    setInboxOpen(true);
  };

  const handleInboxLoaded = useCallback(
    (loadedInvites: SquadInvite[]) => {
      setInvites(loadedInvites);
      markInvitesAsRead(loadedInvites);
    },
    [markInvitesAsRead]
  );

  const visibleWalletBalance = user ? walletBalance : null;

  const navLinks = [
    { name: 'Tìm đội', href: '/squad-finder' },
    { name: 'Phòng Voice', href: '/voice-lounges' },
    { name: 'Bảng tin', href: '/social-feed' },
    { name: 'Giải đấu', href: '/tournament' },
    { name: 'Uy tín', href: '/reputation' },
    { name: 'AI Coach', href: '/ai-chat' },
    ...(user?.role === 'ADMIN' ? [{ name: 'Quản trị', href: '/admin' }] : []),
  ];

  const formattedShortWallet = useMemo(() => {
    const bal = visibleWalletBalance !== null ? visibleWalletBalance : user?.walletBalance;
    if (bal === undefined || bal === null) return '...';
    return `${bal >= 1000 ? Math.round(bal / 1000) : bal}K đ`;
  }, [user?.walletBalance, visibleWalletBalance]);

  const handleOpenAuth = (mode: 'login' | 'register') => {
    setMobileMenuOpen(false);
    setAuthMode(mode);
    setAuthOpen(true);
  };

  return (
    <>
      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        defaultMode={authMode}
      />

      <PremiumModal
        isOpen={premiumOpen}
        onClose={() => setPremiumOpen(false)}
      />

      <nav className="fixed top-0 left-0 w-full z-50 bg-[#111C2E]/95 backdrop-blur-xl border-b border-[#29384D] transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          {/* Left: Brand Logo */}
          <Link href="/" className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0 group">
            <Image
              src="/logo-mark.png"
              alt="GameTrust Logo"
              width={616}
              height={368}
              priority
              className="h-7 sm:h-9 w-auto object-contain"
            />

            <div className="flex flex-col min-w-0">
              <span className="font-heading font-semibold text-sm sm:text-base text-white tracking-wide whitespace-nowrap group-hover:text-gt-cyan transition-colors">
                GameTrust
              </span>
              <span className="hidden lg:block font-sans text-[11px] text-gt-text-dim -mt-0.5 whitespace-nowrap">
                Kết nối đồng đội Esports
              </span>
            </div>
          </Link>

          {/* Center: Navigation Links (Desktop) */}
          <div className="hidden md:flex items-center gap-1 2xl:gap-2">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative px-2.5 2xl:px-3.5 py-2 font-sans text-xs 2xl:text-[13px] font-medium transition-colors duration-150 rounded-lg whitespace-nowrap ${
                    isActive
                      ? 'text-gt-cyan bg-gt-cyan/10'
                      : 'text-gt-text-dim hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span>{link.name}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-2.5 right-2.5 h-[2px] rounded-full bg-gt-cyan"></span>
                  )}
                </Link>
              );
            })}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <div className="hidden 2xl:flex items-center gap-2 px-2.5 py-1 bg-gt-bg-card border border-gt-border rounded-lg font-mono text-[11px] text-gt-text-dim">
              <span className="w-1.5 h-1.5 rounded-full bg-gt-green"></span>
              <span>Trực tuyến</span>
            </div>

            <button
              type="button"
              aria-label="Thông báo & Lời mời"
              title="Thông báo & Lời mời đội"
              onClick={handleOpenInbox}
              className="relative hidden md:inline-flex p-2 text-gt-text-dim hover:text-gt-cyan hover:bg-white/[0.04] border border-transparent hover:border-[#29384D] rounded-lg transition-colors duration-150 cursor-pointer"
            >
              <Bell size={18} strokeWidth={1.6} />
              {user && unreadCount > 0 && (
                <span
                  aria-label={`${unreadCount} thông báo chưa đọc`}
                  className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-[#111C2E]"
                />
              )}
            </button>

            <div className="relative" ref={quickSettingsRef}>
              <button
                type="button"
                aria-label="Cài đặt nhanh"
                aria-expanded={quickSettingsOpen}
                title="Cài đặt nhanh & Giao diện"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setQuickSettingsOpen((prev) => !prev);
                }}
                className={`p-1.5 sm:p-2 border rounded-lg transition-colors duration-150 cursor-pointer ${
                  quickSettingsOpen
                    ? 'text-gt-cyan bg-gt-cyan/10 border-gt-cyan/40'
                    : 'text-gt-text-dim hover:text-gt-cyan hover:bg-white/[0.04] border-transparent hover:border-[#29384D]'
                }`}
              >
                <Settings size={18} strokeWidth={1.6} />
              </button>

              {quickSettingsOpen && (
                <div
                  role="dialog"
                  aria-label="Cài đặt nhanh"
                  className="fixed right-3 top-[68px] sm:absolute sm:right-0 sm:top-12 z-50 w-[min(19rem,calc(100vw-1.5rem))] sm:w-80 rounded-xl bg-[#111C2E] border border-[#29384D] shadow-2xl p-4 space-y-3.5 text-xs"
                >
                  <div className="flex items-center justify-between pb-2.5 border-b border-gt-border/70">
                    <span className="font-heading font-semibold text-white text-xs flex items-center gap-1.5">
                      <SlidersHorizontal size={14} className="text-gt-cyan" />
                      Cài đặt nhanh
                    </span>
                    <Link
                      href="/settings"
                      onClick={() => setQuickSettingsOpen(false)}
                      className="text-xs text-gt-cyan hover:underline font-medium"
                    >
                      Mở đầy đủ →
                    </Link>
                  </div>

                  {user && (
                    <div className="p-3 rounded-xl bg-[#0B1220] border border-[#29384D] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] text-gt-text-dim flex items-center gap-1.5">
                          <Wallet size={13} className="text-amber-400 shrink-0" />
                          <span>Số dư ví GameTrust</span>
                        </div>
                        <div className="font-mono text-sm font-semibold text-amber-400 tabular-nums mt-0.5 truncate">
                          {visibleWalletBalance !== null
                            ? `${visibleWalletBalance.toLocaleString('vi-VN')} đ`
                            : user.walletBalance !== undefined
                            ? `${user.walletBalance.toLocaleString('vi-VN')} đ`
                            : '...'}
                        </div>
                      </div>
                      <Link
                        href="/wallet"
                        onClick={() => setQuickSettingsOpen(false)}
                        className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400 text-amber-300 hover:text-black border border-amber-400/40 font-sans text-xs font-semibold transition-colors"
                      >
                        Nạp tiền →
                      </Link>
                    </div>
                  )}

                  {/* Theme */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-gt-text-dim">Giao diện</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTheme('dark')}
                        className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                          preferences.theme === 'dark'
                            ? 'bg-gt-cyan/15 border-gt-cyan text-gt-cyan font-semibold'
                            : 'border-gt-border text-gt-text-dim hover:text-white'
                        }`}
                      >
                        <Moon size={13} />
                        Tối
                      </button>
                      <button
                        type="button"
                        onClick={() => setTheme('light')}
                        className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                          preferences.theme === 'light'
                            ? 'bg-gt-cyan/15 border-gt-cyan text-gt-cyan font-semibold'
                            : 'border-gt-border text-gt-text-dim hover:text-white'
                        }`}
                      >
                        <Sun size={13} />
                        Sáng
                      </button>
                    </div>
                  </div>

                  {/* Font Scale */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-gt-text-dim">Cỡ chữ</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([
                        { id: 'sm', label: 'Nhỏ' },
                        { id: 'md', label: 'Vừa' },
                        { id: 'lg', label: 'Lớn' },
                      ] as const).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFontSize(opt.id)}
                          className={`py-1.5 rounded-lg border transition-colors cursor-pointer ${
                            preferences.fontSize === opt.id
                              ? 'bg-gt-cyan/15 border-gt-cyan text-gt-cyan font-semibold'
                              : 'border-gt-border text-gt-text-dim hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Reduced Motion */}
                  <label className="flex items-center justify-between gap-2 py-2 px-2.5 rounded-lg bg-[#0B1220] border border-gt-border cursor-pointer">
                    <span className="text-xs text-gt-text">Giảm hiệu ứng động</span>
                    <input
                      type="checkbox"
                      checked={preferences.reducedMotion}
                      onChange={(e) => setReducedMotion(e.target.checked)}
                      className="accent-gt-cyan"
                    />
                  </label>

                  {/* Quick Routes */}
                  <div className="pt-2 border-t border-gt-border/70 flex flex-col gap-1">
                    <Link
                      href="/settings"
                      onClick={() => setQuickSettingsOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-gt-text hover:bg-gt-cyan/10 hover:text-gt-cyan transition-colors"
                    >
                      <Settings size={13} />
                      Cài đặt tài khoản &amp; bảo mật
                    </Link>
                    <Link
                      href="/settings?tab=transactions"
                      onClick={() => setQuickSettingsOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-gt-text hover:bg-gt-cyan/10 hover:text-gt-cyan transition-colors"
                    >
                      <ReceiptText size={13} />
                      Lịch sử giao dịch
                    </Link>
                    <Link
                      href="/invites"
                      onClick={() => setQuickSettingsOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-gt-text hover:bg-gt-cyan/10 hover:text-gt-cyan transition-colors"
                    >
                      <Users size={13} />
                      Quản lý lời mời đội
                    </Link>
                    <Link
                      href="/terms"
                      onClick={() => setQuickSettingsOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-gt-text hover:bg-gt-cyan/10 hover:text-gt-cyan transition-colors"
                    >
                      <FileText size={13} />
                      Điều khoản &amp; Chính sách
                    </Link>
                  </div>

                  {user && (
                    <div className="pt-2 border-t border-gt-border/70">
                      <button
                        type="button"
                        onClick={() => {
                          setQuickSettingsOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-gt-red/40 bg-gt-red/10 hover:bg-gt-red/20 hover:border-gt-red text-gt-red font-medium text-xs transition-colors cursor-pointer"
                      >
                        <LogOut size={13} />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {user ? (
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                <Link
                  href="/profile"
                  title={
                    user.isPremium
                      ? `Hồ sơ cá nhân • Premium${user.premiumExpiresAt ? ` (đến ${new Date(user.premiumExpiresAt).toLocaleDateString('vi-VN')})` : ''}`
                      : 'Xem hồ sơ cá nhân'
                  }
                  className="flex items-center gap-2 px-2 sm:px-3 py-1.5 bg-[#0B1220] border border-[#29384D] hover:border-gt-cyan/60 rounded-lg transition-colors cursor-pointer"
                >
                  <UserAvatar
                    username={user.username}
                    avatarUrl={user.avatarUrl}
                    avatarDecoration={user.avatarDecoration}
                    isPremium={Boolean(user.isPremium)}
                    size="xs"
                    shape="square"
                  />
                  <div className="hidden sm:flex flex-col">
                    <span className="font-heading font-semibold text-xs text-white leading-tight flex items-center gap-1">
                      <span>{user.username}</span>
                      {user.isPremium && <Crown size={12} className="text-amber-400 shrink-0" />}
                    </span>
                    <span className="font-mono text-[10px] text-gt-text-dim leading-tight tabular-nums">
                      {user.role === 'ADMIN' ? 'Quản trị' : 'Thành viên'} • Uy tín {user.reputationScore ?? 99}
                    </span>
                  </div>
                </Link>

                {!user.isPremium && (
                  <button
                    type="button"
                    onClick={() => setPremiumOpen(true)}
                    title="Nâng cấp tài khoản GameTrust Premium (49.000 đ/tháng)"
                    className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-500/10 hover:bg-amber-400 text-amber-300 hover:text-black border border-amber-400/50 rounded-lg transition-colors cursor-pointer font-sans text-xs font-semibold whitespace-nowrap"
                  >
                    <Crown size={13} />
                    <span>Nâng cấp VIP</span>
                  </button>
                )}

                {user.role === 'ADMIN' && (
                  <Link
                    href="/admin"
                    title="Mở bảng điều khiển quản trị"
                    className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#0B1220] hover:bg-amber-400/15 text-amber-300 border border-amber-400/40 font-sans text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ShieldAlert size={13} />
                    <span className="hidden xl:inline">Quản trị</span>
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenAuth('login')}
                  className="inline-flex items-center justify-center px-2.5 sm:px-3.5 py-1.5 border border-[#29384D] text-[#F1F5F9] hover:text-gt-cyan hover:border-gt-cyan/50 font-sans text-xs font-medium transition-colors duration-150 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  Đăng nhập
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenAuth('register')}
                  className="hidden sm:inline-flex px-4 py-1.5 bg-gt-primary hover:bg-blue-500 text-white font-sans text-xs font-semibold transition-colors duration-150 rounded-lg items-center gap-1.5 active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  <span>Tạo tài khoản</span>
                </button>
              </div>
            )}

            {/* Mobile Hamburger Menu Button */}
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
              aria-expanded={mobileMenuOpen}
              onClick={() => {
                setQuickSettingsOpen(false);
                setMobileMenuOpen((prev) => !prev);
              }}
              className="relative md:hidden inline-flex items-center justify-center p-2 border border-gt-border text-gt-text-dim hover:text-gt-cyan hover:border-gt-cyan/50 rounded-lg transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              {!mobileMenuOpen && user && unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-[#0B1220]"
                />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 top-16 z-30 bg-black/60 backdrop-blur-sm md:hidden"
          />
          <div
            role="dialog"
            aria-label="Menu điều hướng"
            className="fixed inset-x-0 top-16 z-40 md:hidden max-h-[calc(100vh-4rem)] overflow-y-auto bg-[#111C2E] border-b border-[#29384D] shadow-2xl px-4 py-4 space-y-4"
          >
            {user && (
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0B1220] border border-[#29384D]">
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 min-w-0 flex-1"
                >
                  <UserAvatar
                    username={user.username}
                    avatarUrl={user.avatarUrl}
                    avatarDecoration={user.avatarDecoration}
                    isPremium={Boolean(user.isPremium)}
                    size="md"
                    shape="rounded"
                  />
                  <div className="min-w-0">
                    <div className="font-orbitron font-bold text-sm text-white truncate">
                      {user.username}
                    </div>
                    <div className="font-mono text-[11px] text-gt-text-dim">
                      {user.isPremium
                        ? `Hội viên VIP${user.premiumExpiresAt ? ` • đến ${new Date(user.premiumExpiresAt).toLocaleDateString('vi-VN')}` : ''}`
                        : `Uy tín ${user.reputationScore ?? 99}`}
                    </div>
                  </div>
                </Link>

                <Link
                  href="/wallet"
                  onClick={() => setMobileMenuOpen(false)}
                  className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#18263B] border border-yellow-500/40 text-yellow-400 font-orbitron text-xs font-bold"
                >
                  <Wallet size={13} />
                  <span>{formattedShortWallet}</span>
                </Link>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3 py-2.5 rounded-lg border font-mono text-xs uppercase tracking-wider font-semibold transition-colors ${
                      isActive
                        ? 'bg-gt-cyan/15 border-gt-cyan text-gt-cyan'
                        : 'bg-[#0B1220] border-[#29384D] text-gt-text-dim hover:text-white'
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#29384D] space-y-2">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleOpenInbox();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#0B1220] border border-[#29384D] text-xs font-mono text-gray-200 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Bell size={15} className="text-gt-cyan" />
                      Thông báo &amp; Lời mời
                    </span>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[11px] font-bold">
                        {unreadCount} mới
                      </span>
                    )}
                  </button>

                  {!user.isPremium && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setPremiumOpen(true);
                      }}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-gradient-to-r from-yellow-500/20 to-amber-400/20 border border-yellow-400/70 text-yellow-300 font-orbitron text-xs font-bold uppercase cursor-pointer"
                    >
                      <Crown size={14} />
                      <span>Nâng cấp VIP (49.000 đ/tháng)</span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/settings?tab=transactions"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#0B1220] border border-[#29384D] text-xs font-mono text-gray-200"
                    >
                      <ReceiptText size={14} className="text-gt-cyan" />
                      <span>Lịch sử GD</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        logout();
                      }}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-rose-500/10 border border-rose-500/40 text-rose-300 font-mono text-xs cursor-pointer"
                    >
                      <LogOut size={14} />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenAuth('login')}
                    className="py-2.5 rounded-lg border border-[#29384D] text-white font-heading text-xs font-semibold uppercase cursor-pointer"
                  >
                    Đăng nhập
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenAuth('register')}
                    className="py-2.5 rounded-lg bg-gt-primary text-white font-heading text-xs font-bold uppercase cursor-pointer"
                  >
                    Tạo tài khoản
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <InboxModal
        isOpen={inboxOpen}
        onClose={() => setInboxOpen(false)}
        onInvitesLoaded={handleInboxLoaded}
      />
    </>
  );
}
