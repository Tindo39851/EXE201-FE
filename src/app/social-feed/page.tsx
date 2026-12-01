'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { SocialFeedSection } from '@/features/social';

export default function SocialFeedPage() {
  return (
    <div className="min-h-screen bg-[#07090E] text-gt-text flex flex-col font-sans selection:bg-gt-cyan selection:text-black">
      <Navbar />

      <main className="pt-24 pb-20 px-4 md:px-8 max-w-7xl mx-auto w-full flex-1">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gt-cyan hover:text-white transition-colors group"
          >
            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
            <span>Quay lại trang chủ</span>
          </Link>
        </div>

        <SocialFeedSection />
      </main>

      <Footer />
    </div>
  );
}
