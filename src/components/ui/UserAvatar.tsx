'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { getDecorationRingClass, isAvatarImageUrl, isAvatarPresetClass } from '@/lib/avatar';

export interface UserAvatarProps {
  username?: string | null;
  avatarUrl?: string | null;
  avatarDecoration?: string | null;
  fallbackClassName?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'rounded' | 'square' | 'cyber';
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

export const UserAvatar: React.FC<UserAvatarProps> = ({
  username,
  avatarUrl,
  avatarDecoration,
  fallbackClassName = 'bg-gt-cyan/20 border-gt-cyan text-gt-cyan',
  size = 'md',
  shape = 'rounded',
  className = '',
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const cleanUrl = avatarUrl?.trim() || null;
  const showImage = Boolean(cleanUrl && isAvatarImageUrl(cleanUrl) && failedUrl !== cleanUrl);
  const initial = (username?.trim().charAt(0) || '?').toUpperCase();
  const presetClass = isAvatarPresetClass(cleanUrl) ? cleanUrl! : fallbackClassName;
  const decorationClass = getDecorationRingClass(avatarDecoration);

  return (
    <div
      className={`relative shrink-0 overflow-hidden border flex items-center justify-center font-orbitron font-extrabold select-none ${
        SIZE_CLASSES[size]
      } ${SHAPE_CLASSES[shape]} ${
        showImage ? 'border-white/20 bg-[#0B1220]' : presetClass
      } ${decorationClass} ${className}`}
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
  );
};
