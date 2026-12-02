export interface AvatarPresetOption {
  id: string;
  label: string;
  className: string;
  swatchStyle: {
    backgroundColor: string;
    borderColor: string;
    color: string;
  };
}

export const AVATAR_PRESETS: AvatarPresetOption[] = [
  {
    id: 'cyan',
    label: 'Xanh Cyan',
    className: 'bg-gt-cyan/20 border-gt-cyan text-gt-cyan',
    swatchStyle: {
      backgroundColor: '#0c2a33',
      borderColor: '#22d3ee',
      color: '#22d3ee',
    },
  },
  {
    id: 'magenta',
    label: 'Hồng Neon',
    className: 'bg-gt-magenta/20 border-gt-magenta text-gt-magenta',
    swatchStyle: {
      backgroundColor: '#2a0f1c',
      borderColor: '#f472b6',
      color: '#f472b6',
    },
  },
  {
    id: 'yellow',
    label: 'Vàng Gold',
    className: 'bg-gt-yellow/20 border-gt-yellow text-gt-yellow',
    swatchStyle: {
      backgroundColor: '#3a2f0a',
      borderColor: '#fbbf24',
      color: '#fbbf24',
    },
  },
  {
    id: 'green',
    label: 'Xanh Lá',
    className: 'bg-gt-green/20 border-gt-green text-gt-green',
    swatchStyle: {
      backgroundColor: '#0f2a1a',
      borderColor: '#4ade80',
      color: '#4ade80',
    },
  },
  {
    id: 'purple',
    label: 'Tím Tối Thượng',
    className: 'bg-gt-purple/20 border-gt-purple text-gt-purple',
    swatchStyle: {
      backgroundColor: '#1d1038',
      borderColor: '#a78bfa',
      color: '#a78bfa',
    },
  },
];

export const AVATAR_PRESET_CLASSES = AVATAR_PRESETS.map((p) => p.className);

export interface AvatarDecorationOption {
  id: string;
  label: string;
  description: string;
  ringClass: string;
  previewBorder: string;
}

export const AVATAR_DECORATIONS: AvatarDecorationOption[] = [
  {
    id: 'none',
    label: 'Không khung',
    description: 'Mặc định gọn gàng',
    ringClass: '',
    previewBorder: 'border-[#29384D]',
  },
  {
    id: 'cyan-glow',
    label: 'Hào quang Cyan',
    description: 'Viền neon xanh công nghệ',
    ringClass: 'ring-2 ring-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.45)]',
    previewBorder: 'border-cyan-400',
  },
  {
    id: 'gold-crown',
    label: 'Vương miện Gold',
    description: 'Ánh vàng nổi bật chuẩn VIP',
    ringClass: 'ring-2 ring-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.5)]',
    previewBorder: 'border-amber-400',
  },
  {
    id: 'magenta-pulse',
    label: 'Nhịp đập Neon',
    description: 'Sắc hồng điện tử nổi bật',
    ringClass: 'ring-2 ring-pink-400 shadow-[0_0_16px_rgba(244,114,182,0.45)]',
    previewBorder: 'border-pink-400',
  },
  {
    id: 'emerald-shield',
    label: 'Khiên Lục Bảo',
    description: 'Biểu tượng đồng đội tin cậy',
    ringClass: 'ring-2 ring-emerald-400 shadow-[0_0_16px_rgba(74,222,128,0.45)]',
    previewBorder: 'border-emerald-400',
  },
  {
    id: 'violet-prism',
    label: 'Lăng kính Tím',
    description: 'Ánh tím huyền bí esports',
    ringClass: 'ring-2 ring-violet-400 shadow-[0_0_16px_rgba(167,139,250,0.45)]',
    previewBorder: 'border-violet-400',
  },
  {
    id: 'crimson-blade',
    label: 'Huyết Kiếm Đỏ',
    description: 'Phong cách chiến đấu quyết liệt',
    ringClass: 'ring-2 ring-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.48)]',
    previewBorder: 'border-rose-500',
  },
];

const AVATAR_IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\r\n]+$/i;

export function isAvatarImageUrl(url?: string | null): boolean {
  if (!url) return false;
  return AVATAR_IMAGE_DATA_URL_RE.test(url.trim());
}

export function isAvatarPresetClass(url?: string | null): boolean {
  if (!url) return false;
  return AVATAR_PRESET_CLASSES.includes(url.trim());
}

export function getDecorationRingClass(decoration?: string | null): string {
  if (!decoration || decoration === 'none') return '';
  return AVATAR_DECORATIONS.find((d) => d.id === decoration)?.ringClass ?? '';
}

function recentAvatarsKey(username: string): string {
  return `gametrust_recent_avatars_${username.toLowerCase()}`;
}

export function loadRecentAvatars(username?: string | null): string[] {
  if (!username || typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(recentAvatarsKey(username));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && isAvatarImageUrl(item)).slice(0, 6);
  } catch {
    return [];
  }
}

export function saveRecentAvatar(username: string, dataUrl: string): string[] {
  if (!username || !isAvatarImageUrl(dataUrl) || typeof window === 'undefined') {
    return loadRecentAvatars(username);
  }
  const existing = loadRecentAvatars(username);
  const next = [dataUrl, ...existing.filter((item) => item !== dataUrl)].slice(0, 6);
  try {
    window.localStorage.setItem(recentAvatarsKey(username), JSON.stringify(next));
  } catch {
    // ignore storage quota exceeded errors
  }
  return next;
}
