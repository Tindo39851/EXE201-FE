'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Sparkles, LogOut, Wallet, Crown } from 'lucide-react';
import { AuthModal } from '@/components/ui/AuthModal';
import { InboxModal } from '@/components/ui/InboxModal';
import { PremiumModal } from '@/components/ui/PremiumModal';
import { useAuth } from '@/contexts/AuthContext';
import { walletService } from '@/features/wallet/services/wallet.service';
import { squadService } from '@/features/squads/services/squad.service';
import type { SquadInvite } from '@/features/squads/types/squad.types';

const inviteReadKey = (invite: SquadInvite) => `${invite.id}:${invite.status}`;

export default function Navbar() {
  const pathname = usePathname();
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [inboxOpen, setInboxOpen] = useState(false);
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [invites, setInvites] = useState<SquadInvite[]>([]);
  const [readNotifKeys, setReadNotifKeys] = useState<string[]>([]);
  const { user, logout } = useAuth();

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
        const list = await squadService.getMyInvites();
        setInvites(list);
      } catch {
        // ignore background poll errors
      }
    };

    const initialTimer = window.setTimeout(() => void hydrateAndPoll(), 0);
    const interval = window.setInterval(async () => {
      try {
        const list = await squadService.getMyInvites();
        setInvites(list);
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
    return invites.filter(inv => {
      const isSender = inv.invitedBy?.toLowerCase() === user.username.toLowerCase();
      if (isSender && inv.status === 'PENDING') return false;
      return !readSet.has(inviteReadKey(inv));
    }).length;
  }, [invites, readNotifKeys, user]);

  const handleOpenInbox = () => {
    markInvitesAsRead(invites);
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
    { name: 'AI Coach', href: '/ai-chat' },
    { name: 'Giải đấu', href: '/tournament' },
    { name: 'Clan', href: '/clan' },
    { name: 'Uy tín', href: '/reputation' },
    { name: 'Bảng tin', href: '/social-feed' },
    ...(user?.role === 'ADMIN' ? [{ name: '⚡ Quản trị', href: '/admin' }] : []),
  ];

  const handleOpenAuth = (mode: 'login' | 'register') => {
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

      <nav className="fixed top-0 left-0 w-full z-50 bg-gt-bg/85 backdrop-blur-xl border-b border-gt-border/80 transition-all duration-300">
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-gt-cyan to-gt-magenta opacity-80"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Left: Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative w-9 h-9 flex items-center justify-center bg-gradient-to-br from-gt-cyan/30 to-gt-magenta/30 border border-gt-cyan/60 cyber-cut-sm shadow-[0_0_15px_rgba(0,240,255,0.4)] group-hover:shadow-[0_0_25px_rgba(0,240,255,0.8)] group-hover:scale-105 transition-all duration-300">
              <span className="font-orbitron font-black text-xs tracking-wider text-gt-cyan group-hover:text-white transition-colors">
                GT
              </span>
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-gt-magenta rounded-full animate-ping"></div>
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-gt-magenta rounded-full"></div>
            </div>
            
            <div className="flex flex-col">
              <span className="font-orbitron font-extrabold text-lg text-white tracking-widest flex items-center gap-1 group-hover:text-gt-cyan transition-colors">
                GAMETRUST
                <span className="w-1.5 h-1.5 rounded-full bg-gt-cyan animate-pulse"></span>
              </span>
              <span className="font-mono text-[10px] tracking-[0.2em] text-gt-text-dim uppercase -mt-1">
                Kết nối đồng đội Esports
              </span>
            </div>
          </Link>

          {/* Center: Navigation Links */}
          <div className="hidden md:flex items-center gap-0.5 2xl:gap-2">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative px-2 2xl:px-4 py-2 font-mono text-[10px] 2xl:text-xs uppercase tracking-wide 2xl:tracking-widest font-semibold transition-all duration-300 group ${
                    isActive
                      ? 'text-gt-cyan text-glow-cyan'
                      : 'text-gt-text-dim hover:text-white'
                  }`}
                >
                  <span className="relative z-10 flex items-center gap-1.5">
                    {link.name}
                  </span>
                  
                  {isActive && (
                    <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-gradient-to-r from-gt-cyan to-gt-magenta shadow-[0_0_8px_#00F0FF]"></span>
                  )}
                  
                  <span className="absolute inset-0 bg-gt-cyan/0 group-hover:bg-gt-cyan/5 rounded-sm transition-all duration-300"></span>
                </Link>
              );
            })}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1 sm:gap-4 shrink-0">
            <div className="hidden 2xl:flex items-center gap-2 px-2.5 py-1 bg-gt-bg-card border border-gt-border rounded-sm font-mono text-[11px] text-gt-cyan">
              <span className="w-2 h-2 rounded-full bg-gt-green animate-pulse"></span>
              <span className="tracking-wider">Đang trực tuyến</span>
            </div>

            <button 
              aria-label="Thông báo & Lời mời"
              title="Thông báo & Lời mời đội"
              onClick={handleOpenInbox}
              className="relative hidden sm:inline-flex p-2 text-gt-text-dim hover:text-gt-cyan hover:bg-gt-cyan/10 border border-transparent hover:border-gt-cyan/30 rounded-sm transition-all duration-300 cursor-pointer"
            >
              <Bell size={18} />
              {user && unreadCount > 0 && (
                <span
                  aria-label={`${unreadCount} thông báo chưa đọc`}
                  className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full shadow-[0_0_8px_#f43f5e] ring-2 ring-[#07090E]"
                />
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-1 sm:gap-3">
                <Link
                  href="/profile"
                  title="Xem hồ sơ cá nhân"
                  className="flex items-center gap-2 px-1.5 sm:px-3 py-1 bg-gt-bg-card border border-gt-cyan/50 hover:border-gt-cyan rounded-sm cyber-cut-sm shadow-[0_0_10px_rgba(0,240,255,0.2)] hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all cursor-pointer"
                >
                  <div className="w-6 h-6 rounded-sm bg-gt-cyan/20 border border-gt-cyan flex items-center justify-center font-orbitron font-bold text-xs text-gt-cyan">
                    {user.username?.charAt(0).toUpperCase()}
                  </div>
                  <div className="hidden sm:flex flex-col">
                    <span className="font-orbitron font-bold text-xs text-white uppercase tracking-wider">
                      {user.username}
                    </span>
                    <span className="font-mono text-[9px] text-gt-text-dim leading-none">
                      {user.role === 'ADMIN' ? 'Quản trị' : 'Thành viên'} • Uy tín {user.reputationScore ?? 99}
                    </span>
                  </div>
                </Link>

                <Link
                  href="/wallet"
                  title={`Ví GameTrust: ${visibleWalletBalance !== null ? visibleWalletBalance.toLocaleString('vi-VN') : '...'} VNĐ`}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-gt-bg-card border border-yellow-500/40 hover:border-yellow-400 text-yellow-400 rounded-sm cyber-cut-sm shadow-[0_0_10px_rgba(234,179,8,0.2)] hover:shadow-[0_0_15px_rgba(234,179,8,0.4)] transition-all cursor-pointer font-orbitron text-xs font-bold"
                >
                  <Wallet size={14} className="text-yellow-400" />
                  <span className="hidden sm:inline">
                    {visibleWalletBalance !== null
                      ? `${visibleWalletBalance >= 1000 ? Math.round(visibleWalletBalance / 1000) : visibleWalletBalance}K đ`
                      : user.walletBalance !== undefined
                      ? `${Math.round(user.walletBalance / 1000)}K đ`
                      : '...'}
                  </span>
                </Link>

                {user.isPremium ? (
                  <div
                    title={`Hội viên GameTrust Premium (Hạn dùng: ${user.premiumExpiresAt ? new Date(user.premiumExpiresAt).toLocaleDateString('vi-VN') : '30 ngày'})`}
                    className="flex items-center gap-1 px-2.5 py-1 bg-yellow-400/15 border border-yellow-400/80 text-yellow-300 rounded-sm cyber-cut-sm shadow-[0_0_12px_rgba(250,204,21,0.4)] font-orbitron text-xs font-black cursor-default select-none"
                  >
                    <Crown size={13} className="text-yellow-400" />
                    <span>PREMIUM</span>
                  </div>
                ) : (
                  <button
                    onClick={() => setPremiumOpen(true)}
                    title="Nâng cấp tài khoản GameTrust Premium (49.000 đ/tháng)"
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-gradient-to-r from-yellow-500/20 to-amber-400/20 hover:from-yellow-500 hover:to-amber-400 text-yellow-400 hover:text-black border border-yellow-400/80 rounded-sm cyber-cut-sm shadow-[0_0_12px_rgba(250,204,21,0.25)] hover:shadow-[0_0_20px_rgba(250,204,21,0.6)] transition-all cursor-pointer font-orbitron text-xs font-extrabold"
                  >
                    <Crown size={13} />
                    <span className="hidden sm:inline">NÂNG CẤP VIP</span>
                  </button>
                )}

                {user.role === 'ADMIN' && (
                  <Link
                    href="/admin"
                    title="Mở bảng điều khiển quản trị"
                    className="flex items-center gap-1.5 px-2 sm:px-3 py-1 bg-gt-yellow/20 hover:bg-gt-yellow text-gt-yellow hover:text-black border border-gt-yellow font-orbitron text-[11px] font-bold uppercase rounded-sm cyber-cut-sm shadow-[0_0_10px_rgba(255,215,0,0.3)] hover:shadow-[0_0_15px_rgba(255,215,0,0.6)] transition-all cursor-pointer"
                  >
                    <span>⚡</span>
                    <span className="hidden xl:inline">QUẢN TRỊ</span>
                  </Link>
                )}

                <button
                  onClick={logout}
                  title="Đăng xuất"
                  aria-label="Đăng xuất"
                  className="p-2 border border-gt-border hover:border-gt-red hover:bg-gt-red/10 text-gt-text-dim hover:text-gt-red rounded-sm transition-all duration-200 cursor-pointer"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={() => handleOpenAuth('login')}
                  className="hidden sm:inline-flex items-center justify-center px-4 py-1.5 border border-gt-border-bright text-gt-text hover:text-gt-cyan hover:border-gt-cyan font-orbitron text-xs font-semibold uppercase tracking-wider transition-all duration-300 hover:shadow-[0_0_12px_rgba(0,240,255,0.25)] cyber-cut-sm cursor-pointer"
                >
                  Đăng nhập
                </button>

                <button
                  onClick={() => handleOpenAuth('register')}
                  className="relative px-4 sm:px-5 py-2 bg-gradient-to-r from-gt-magenta to-pink-600 hover:from-gt-magenta hover:to-gt-purple text-white font-orbitron text-xs font-bold uppercase tracking-wider transition-all duration-300 glow-magenta cyber-cut shimmer-effect flex items-center gap-1.5 active:scale-95 cursor-pointer"
                >
                  <Sparkles size={13} className="text-white animate-spin" style={{ animationDuration: '6s' }} />
                  <span>Tạo tài khoản</span>
                </button>
              </>
            )}
          </div>

        </div>
      </nav>

      <InboxModal
        isOpen={inboxOpen}
        onClose={() => setInboxOpen(false)}
        onInvitesLoaded={handleInboxLoaded}
      />
    </>
  );
}
