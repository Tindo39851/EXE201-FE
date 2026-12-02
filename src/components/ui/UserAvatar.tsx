'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Crown } from 'lucide-react';
import { getDecorationRingClass, isAvatarImageUrl, isAvatarPresetClass } from '@/lib/avatar';

export interface UserAvatarProps {
  username?: string | null;
  avatarUrl?: string | null;
  avatarDecoration?: string | null;
  fallbackClassName?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'rounded' | 'square' | 'cyber';
  isPremium?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-7 h-7 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-11 h-11 text-base',
  xl: 'w-[84px] h-[84px] text-4xl',
};

const SIZE_ATTRS: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: '24px',
  sm: '28px',
  md: '40px',
  lg: '44px',
  xl: '84px',
};

const SHAPE_CLASSES: Record<NonNullable<UserAvatarProps['shape']>, string> = {
  rounded: 'rounded-xl',
  square: 'rounded-sm',
  cyber: 'rounded-sm cyber-cut-sm',
};

const CROWN_BADGE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, { badge: string; icon: number }> = {
  xs: { badge: '-top-1.5 -right-1.5 w-3.5 h-3.5', icon: 8 },
  sm: { badge: '-top-1.5 -right-1.5 w-3.5 h-3.5', icon: 9 },
  md: { badge: '-top-2 -right-2 w-5 h-5', icon: 11 },
  lg: { badge: '-top-2 -right-2 w-5 h-5', icon: 11 },
  xl: { badge: '-top-2 -right-2 w-6 h-6', icon: 14 },
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  username,
  avatarUrl,
  avatarDecoration,
  fallbackClassName = 'bg-gt-cyan/20 border-gt-cyan text-gt-cyan',
  size = 'md',
  shape = 'rounded',
  isPremium = false,
  className = '',
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const cleanUrl = avatarUrl?.trim() || null;
  const showImage = Boolean(cleanUrl && isAvatarImageUrl(cleanUrl) && failedUrl !== cleanUrl);
  const initial = (username?.trim().charAt(0) || '?').toUpperCase();
  const presetClass = isAvatarPresetClass(cleanUrl) ? cleanUrl! : fallbackClassName;
  const decorationClass = getDecorationRingClass(avatarDecoration);
  const hasCustomDecoration = Boolean(avatarDecoration && avatarDecoration !== 'none');
  const vipRingClass =
    isPremium && !hasCustomDecoration
      ? 'ring-2 ring-yellow-400/90 border-yellow-400/80 shadow-[0_0_12px_rgba(250,204,21,0.45)]'
      : '';
  const crownSpec = CROWN_BADGE_CLASSES[size];

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`relative shrink-0 overflow-hidden border flex items-center justify-center font-orbitron font-extrabold select-none ${
          SIZE_CLASSES[size]
        } ${SHAPE_CLASSES[shape]} ${
          showImage ? 'border-white/20 bg-[#0B1220]' : presetClass
        } ${decorationClass} ${vipRingClass} ${className}`}
      >
        {showImage && cleanUrl ? (
          <Image
            src={cleanUrl}
            alt={username ? `Ảnh đại diện ${username}` : 'Ảnh đại diện'}
            fill
            sizes={SIZE_ATTRS[size]}
            unoptimized
            onError={() => setFailedUrl(cleanUrl)}
            className="object-cover"
          />
        ) : (
          <span>{initial}</span>
        )}
      </div>

      {isPremium && (
        <span
          aria-hidden="true"
          data-keep-dark="true"
          className={`absolute ${crownSpec.badge} rounded-full bg-[#0B1220] border border-yellow-400 text-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.6)] flex items-center justify-center pointer-events-none z-10`}
        >
          <Crown size={crownSpec.icon} strokeWidth={2.4} />
        </span>
      )}
    </div>
  );
};
