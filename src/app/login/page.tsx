'use client';

import { Suspense, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { BrainCircuit, CheckCircle2, Headphones, ShieldCheck, Swords, Users } from 'lucide-react';
import { AuthModal } from '@/components/ui/AuthModal';

const isSafeInternalPath = (value: string | null): value is string =>
  Boolean(value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/login'));

const advantages = [
  { icon: Users, text: 'Tìm đồng đội theo game, rank và vai trò' },
  { icon: Headphones, text: 'Phòng voice realtime với LiveKit' },
  { icon: BrainCircuit, text: 'AI Coach và gợi ý phòng cho Premium' },
  { icon: Swords, text: 'Giải đấu, clan và hệ thống uy tín' },
];

function LoginScreen() {
  const searchParams = useSearchParams();
  const defaultMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const redirectTo = useMemo(() => {
    const requestedPath = searchParams.get('next');
    return isSafeInternalPath(requestedPath) ? requestedPath : '/';
  }, [searchParams]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#05070B] text-white selection:bg-gt-cyan selection:text-black lg:grid lg:grid-cols-[1.08fr_0.92fr]">
      <section className="relative isolate flex min-h-[320px] flex-col justify-between overflow-hidden border-b border-gt-border px-6 py-8 sm:px-10 lg:min-h-screen lg:border-b-0 lg:border-r lg:px-14 lg:py-12 xl:px-20">
        <div className="absolute inset-0 -z-30 bg-[radial-gradient(circle_at_20%_18%,rgba(0,240,255,0.18),transparent_28%),radial-gradient(circle_at_78%_80%,rgba(255,0,127,0.14),transparent_34%),linear-gradient(135deg,#07111A_0%,#05070B_58%,#0E0710_100%)]" />
        <div className="absolute inset-0 -z-20 bg-grid opacity-70" />
        <div className="absolute -left-24 top-1/3 -z-10 h-72 w-72 rounded-full border border-gt-cyan/20 shadow-[0_0_90px_rgba(0,240,255,0.12)]" />
        <div className="absolute -bottom-36 right-0 -z-10 h-96 w-96 rounded-full border border-gt-magenta/20 shadow-[0_0_120px_rgba(255,0,127,0.12)]" />

        <div className="flex items-center gap-3">
          <div className="cyber-cut-sm flex h-12 w-12 items-center justify-center border border-gt-cyan bg-gradient-to-br from-gt-cyan/20 to-gt-magenta/20 shadow-[0_0_24px_rgba(0,240,255,0.25)]">
            <span className="font-orbitron text-lg font-black text-white">GT</span>
          </div>
          <div>
            <p className="font-orbitron text-xl font-black tracking-[0.14em] text-white">GAMETRUST</p>
            <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-gt-cyan">Esports matchmaking platform</p>
          </div>
        </div>

        <div className="mx-auto w-full max-w-2xl py-10 lg:mx-0 lg:py-16">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-gt-cyan/25 bg-gt-cyan/5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-gt-cyan">
            <ShieldCheck className="h-3.5 w-3.5" />
            Kết nối an toàn • Chơi game tin cậy
          </div>
          <h1 className="max-w-xl font-orbitron text-4xl font-black leading-[1.08] text-white sm:text-5xl lg:text-6xl">
            VÀO TRậN CÙNG
            <span className="mt-2 block bg-gradient-to-r from-gt-cyan via-white to-gt-magenta bg-clip-text text-transparent">
              ĐỒNG ĐỘI PHÙ HỢP
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
            Đăng nhập để truy cập phòng voice, tìm squad, tham gia giải đấu và sử dụng AI Coach trong một hệ sinh thái dành riêng cho game thủ.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {advantages.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-start gap-3 rounded-xl border border-white/8 bg-white/[0.035] p-3.5 backdrop-blur-sm">
                <div className="mt-0.5 rounded-lg border border-gt-cyan/25 bg-gt-cyan/10 p-2 text-gt-cyan">
                  <Icon className="h-4 w-4" />
                </div>
                <p className="text-xs leading-5 text-slate-300">{text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
          <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-gt-green" /> MongoDB Atlas</span>
          <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-gt-green" /> LiveKit Voice</span>
          <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-gt-green" /> AI Powered</span>
        </div>
      </section>

      <section className="relative flex min-h-screen items-center justify-center px-4 py-8 sm:px-8 lg:px-10 xl:px-16">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(0,240,255,0.06),transparent_35%)]" />
        <div className="relative w-full max-w-md">
          <div className="mb-5 text-center lg:text-left">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gt-cyan">Cổng truy cập GameTrust</p>
            <p className="mt-1 text-sm text-slate-400">Xác thực tài khoản để tiếp tục.</p>
          </div>
          <AuthModal
            key={defaultMode}
            isOpen
            onClose={() => undefined}
            defaultMode={defaultMode}
            variant="embedded"
            redirectTo={redirectTo}
          />
          <p className="mt-5 text-center font-mono text-[10px] leading-5 text-slate-600">
            Bằng việc tiếp tục, bạn xác nhận tuân thủ quy tắc an toàn cộng đồng GameTrust.
          </p>
        </div>
      </section>
    </main>
  );
}
export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#05070B]" />}>
      <LoginScreen />
    </Suspense>
  );
}

