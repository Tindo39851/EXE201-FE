'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

const PUBLIC_ROUTES = new Set(['/login', '/terms']);

const isSafeInternalPath = (value: string | null): value is string =>
  Boolean(value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/login'));

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-[#05070B] text-white flex items-center justify-center px-6">
      <div className="flex flex-col items-center gap-4" role="status" aria-live="polite">
        <div className="relative flex h-20 w-24 items-center justify-center rounded-2xl border border-gt-cyan/40 bg-gt-cyan/5 shadow-[0_0_35px_rgba(0,239,254,0.2)]">
          <div className="absolute inset-0 rounded-2xl border border-gt-cyan/25 animate-ping" />
          <Image
            src="/logo-mark.png"
            alt="GameTrust Logo"
            width={616}
            height={368}
            priority
            className="h-10 w-auto object-contain drop-shadow-[0_0_14px_rgba(0,239,254,0.55)]"
          />
        </div>
        <div className="text-center">
          <p className="font-orbitron text-sm font-bold tracking-[0.24em] text-white">GAMETRUST</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-gt-text-dim">
            Đang xác thực phiên truy cập...
          </p>
        </div>
      </div>
    </div>
  );
}
export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();
  const isPublicRoute = PUBLIC_ROUTES.has(pathname);

  useEffect(() => {
    if (loading) return;

    if (!user && !isPublicRoute) {
      const intendedPath = `${pathname}${window.location.search}`;
      router.replace(`/login?next=${encodeURIComponent(intendedPath)}`);
      return;
    }

    if (user && pathname === '/login') {
      const requestedPath = new URLSearchParams(window.location.search).get('next');
      router.replace(isSafeInternalPath(requestedPath) ? requestedPath : '/');
    }
  }, [isPublicRoute, loading, pathname, router, user]);

  if (loading || (!user && !isPublicRoute) || (Boolean(user) && pathname === '/login')) {
    return <LoadingScreen />;
  }

  return children;
}

