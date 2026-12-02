'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  UserCheck,
  Mic,
  Sparkles,
  Check,
  Loader2,
  Gamepad2,
  Award,
  MapPin,
  Search,
  ChevronDown,
  Plus,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { squadService } from '../services/squad.service';
import type { PlayerProfile } from '../types/squad.types';

interface MySquadProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProfileSaved?: () => void;
}

const AVAILABLE_GAMES = [
  'Valorant',
  'League of Legends',
  'Liên Quân',
  'Free Fire',
];

const GAME_ROLES: Record<string, string[]> = {
  Valorant: ['Duelist', 'Controller', 'Initiator', 'Sentinel', 'IGL', 'Flex'],
  'League of Legends': ['Top', 'Jungle', 'Mid', 'ADC', 'Support', 'Flex'],
  'Liên Quân': ['Đường Rừng', 'Đường Giữa', 'Xạ Thủ', 'Trợ Thủ', 'Đường Tà Thần', 'Flex'],
  'Free Fire': ['Rusher', 'Sniper', 'Support', 'IGL', 'Flex'],
};

const GAME_RANKS: Record<string, string[]> = {
  Valorant: ['Chưa xếp hạng', 'Sắt', 'Đồng', 'Bạc', 'Vàng', 'Bạch Kim', 'Kim Cương', 'Siêu Việt', 'Bất Tử', 'Tỏa Sáng'],
  'League of Legends': ['Chưa xếp hạng', 'Sắt', 'Đồng', 'Bạc', 'Vàng', 'Bạch Kim', 'Lục Bảo', 'Kim Cương', 'Cao Thủ', 'Đại Cao Thủ', 'Thách Đấu'],
  'Liên Quân': ['Chưa xếp hạng', 'Đồng', 'Bạc', 'Vàng', 'Bạch Kim', 'Kim Cương', 'Tinh Anh', 'Cao Thủ', 'Đại Cao Thủ', 'Chiến Tướng', 'Chiến Thần', 'Thách Đấu'],
  'Free Fire': ['Chưa xếp hạng', 'Đồng', 'Bạc', 'Vàng', 'Bạch Kim', 'Kim Cương', 'Huyền Thoại', 'Huyền Thoại Tinh Anh', 'Cao Thủ', 'Thách Đấu'],
};

const VIETNAM_PROVINCES_AND_CITIES = [
  'TP. Hồ Chí Minh',
  'Hà Nội',
  'Đà Nẵng',
  'Hải Phòng',
  'Cần Thơ',
  'An Giang',
  'Bà Rịa - Vũng Tàu',
  'Bắc Giang',
  'Bắc Kạn',
  'Bạc Liêu',
  'Bắc Ninh',
  'Bến Tre',
  'Bình Định',
  'Bình Dương',
  'Bình Phước',
  'Bình Thuận',
  'Cà Mau',
  'Cao Bằng',
  'Đắk Lắk',
  'Đắk Nông',
  'Điện Biên',
  'Đồng Nai',
  'Đồng Tháp',
  'Gia Lai',
  'Hà Giang',
  'Hà Nam',
  'Hà Tĩnh',
  'Hải Dương',
  'Hậu Giang',
  'Hòa Bình',
  'Hưng Yên',
  'Khánh Hòa',
  'Kiên Giang',
  'Kon Tum',
  'Lai Châu',
  'Lâm Đồng',
  'Lạng Sơn',
  'Lào Cai',
  'Long An',
  'Nam Định',
  'Nghệ An',
  'Ninh Bình',
  'Ninh Thuận',
  'Phú Thọ',
  'Phú Yên',
  'Quảng Bình',
  'Quảng Nam',
  'Quảng Ngãi',
  'Quảng Ninh',
  'Quảng Trị',
  'Sóc Trăng',
  'Sơn La',
  'Tây Ninh',
  'Thái Bình',
  'Thái Nguyên',
  'Thanh Hóa',
  'Thừa Thiên Huế',
  'Tiền Giang',
  'Trà Vinh',
  'Tuyên Quang',
  'Vĩnh Long',
  'Vĩnh Phúc',
  'Yên Bái',
  'Khác (Việt Nam)',
];

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

interface SearchableComboboxProps {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  placeholder: string;
  searchPlaceholder: string;
  icon?: React.ReactNode;
}

const SearchableCombobox: React.FC<SearchableComboboxProps> = ({
  value,
  options,
  onChange,
  placeholder,
  searchPlaceholder,
  icon,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = normalizeSearchText(query);
    if (!q) return options;
    return options.filter((opt) => normalizeSearchText(opt).includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setQuery('');
          setOpen((prev) => !prev);
        }}
        className="w-full px-3.5 py-2.5 rounded-xl bg-[#111C2E] border border-white/10 hover:border-gt-cyan/60 focus:border-gt-cyan text-white text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 truncate">
          {icon}
          <span className="truncate">{value || placeholder}</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl border border-gt-cyan/40 bg-[#111C2E] shadow-2xl overflow-hidden">
          <div className="p-2 border-b border-gray-800 bg-[#0B1220]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filtered.length > 0) {
                    e.preventDefault();
                    onChange(filtered[0]);
                    setOpen(false);
                  }
                }}
                placeholder={searchPlaceholder}
                className="w-full bg-[#18263B] border border-gray-800 focus:border-gt-cyan rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-gray-500 outline-none"
              />
            </div>
          </div>

          <div className="max-h-52 overflow-y-auto p-1 custom-scrollbar">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-gray-500">
                Không tìm thấy kết quả phù hợp.
              </div>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.toLowerCase() === value.toLowerCase();
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      onChange(opt);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-gt-cyan/20 text-gt-cyan font-semibold'
                        : 'text-gray-200 hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="truncate">{opt}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const MySquadProfileModal: React.FC<MySquadProfileModalProps> = ({
  isOpen,
  onClose,
  onProfileSaved,
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [game, setGame] = useState('Valorant');
  const [secondaryGames, setSecondaryGames] = useState<string[]>([]);
  const [rank, setRank] = useState('Kim Cương');
  const [selectedRoles, setSelectedRoles] = useState<string[]>(['Duelist']);
  const [region, setRegion] = useState('TP. Hồ Chí Minh');
  const [micAvailable, setMicAvailable] = useState(true);
  const [bio, setBio] = useState('Tìm đồng đội tryhard leo rank, giao tiếp mic văn minh!');
  const [lookingForSquad, setLookingForSquad] = useState(true);

  useEffect(() => {
    if (!isOpen || !user) return;
    const timeout = window.setTimeout(() => {
      setLoading(true);
      setErrorMsg(null);
      setSuccessMsg(null);
      squadService.getMyProfile()
        .then((profile: PlayerProfile) => {
          if (profile) {
            const loadedGame = profile.game || 'Valorant';
            setGame(loadedGame);
            setSecondaryGames(
              Array.isArray(profile.secondaryGames)
                ? profile.secondaryGames.filter(
                    (g) => g.toLowerCase() !== loadedGame.toLowerCase()
                  )
                : []
            );
            if (profile.rank) setRank(profile.rank);
            if (profile.roles && profile.roles.length > 0) setSelectedRoles(profile.roles);
            if (profile.timezone) setRegion(profile.timezone);
            if (profile.micAvailable !== undefined) setMicAvailable(profile.micAvailable);
            if (profile.description) setBio(profile.description);
            if (profile.status) setLookingForSquad(profile.status === 'LFG');
          }
        })
        .catch(() => {
          // Default values are already set
        })
        .finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [isOpen, user]);

  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  const gameOptions = AVAILABLE_GAMES.some((g) => g.toLowerCase() === game.toLowerCase())
    ? AVAILABLE_GAMES
    : [game, ...AVAILABLE_GAMES];
  const secondaryGameChoices = AVAILABLE_GAMES.filter(
    (g) => g.toLowerCase() !== game.toLowerCase()
  );

  const currentRoleOptions = GAME_ROLES[game] || GAME_ROLES['Valorant'];
  const baseRankOptions = GAME_RANKS[game] || GAME_RANKS['Valorant'];
  const currentRankOptions = rank && !baseRankOptions.includes(rank)
    ? [rank, ...baseRankOptions]
    : baseRankOptions;
  const cityOptions = region && !VIETNAM_PROVINCES_AND_CITIES.includes(region)
    ? [region, ...VIETNAM_PROVINCES_AND_CITIES]
    : VIETNAM_PROVINCES_AND_CITIES;

  const handlePrimaryGameChange = (newGame: string) => {
    setGame(newGame);
    setSecondaryGames((prev) => prev.filter((g) => g.toLowerCase() !== newGame.toLowerCase()));
    const newRoles = GAME_ROLES[newGame] || ['Flex'];
    setSelectedRoles([newRoles[0]]);
    const newRanks = GAME_RANKS[newGame] || GAME_RANKS['Valorant'];
    if (!newRanks.includes(rank)) {
      setRank(newRanks.includes('Kim Cương') ? 'Kim Cương' : newRanks[0]);
    }
  };

  const toggleSecondaryGame = (g: string) => {
    setSecondaryGames((prev) =>
      prev.includes(g) ? prev.filter((item) => item !== g) : [...prev, g].slice(0, 6)
    );
  };

  const toggleRole = (r: string) => {
    if (selectedRoles.includes(r)) {
      if (selectedRoles.length > 1) {
        setSelectedRoles(selectedRoles.filter((item) => item !== r));
      }
    } else {
      setSelectedRoles([...selectedRoles, r]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg('Vui lòng đăng nhập để lưu hồ sơ.');
      return;
    }

    const trimmedBio = bio.trim();
    if (trimmedBio.length > 160) {
      setErrorMsg('Lời giới thiệu không được vượt quá 160 ký tự.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await squadService.updateMyProfile({
        game,
        secondaryGames,
        rank,
        roles: selectedRoles,
        region,
        micAvailable,
        bio: trimmedBio,
        lookingForSquad,
      });

      setSuccessMsg('Hồ sơ Squad đã được cập nhật thành công!');
      setTimeout(() => {
        if (onProfileSaved) onProfileSaved();
        onClose();
      }, 900);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi cập nhật hồ sơ';
      setErrorMsg(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-xl bg-gt-card border border-gt-cyan/40 rounded-2xl shadow-[0_0_50px_rgba(34,211,238,0.15)] overflow-hidden z-10 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="relative px-6 py-5 border-b border-gt-cyan/20 flex items-center justify-between bg-black/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gt-cyan/10 border border-gt-cyan/40 flex items-center justify-center text-gt-cyan shadow-[0_0_15px_rgba(34,211,238,0.2)]">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2 font-orbitron">
                HỒ SƠ SQUAD CỦA BẠN
                {user?.isPremium && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    VIP
                  </span>
                )}
              </h3>
              <p className="text-xs text-white/50">
                Hiển thị trên Tìm Đồng Đội để người chơi khác mời bạn vào phòng
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/50 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 custom-scrollbar">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-white/60">
              <Loader2 className="w-8 h-8 animate-spin text-gt-cyan" />
              <p className="text-sm">Đang tải thông tin hồ sơ...</p>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              {/* Primary Game (Extensible Searchable Selector) */}
              <div>
                <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <Gamepad2 className="w-4 h-4 text-gt-cyan" /> Tựa Game Chính (Chuyên Sâu)
                </label>
                <SearchableCombobox
                  value={game}
                  options={gameOptions}
                  onChange={handlePrimaryGameChange}
                  placeholder="Chọn tựa game chính..."
                  searchPlaceholder="Gõ tên tựa game..."
                  icon={<Gamepad2 className="w-4 h-4 text-gt-cyan shrink-0" />}
                />
              </div>

              {/* Secondary Games (Multi-select chips) */}
              <div>
                <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2">
                  Các Tựa Game Khác Chơi Tốt (Chọn nhiều)
                </label>
                <div className="flex flex-wrap gap-2">
                  {secondaryGameChoices.map((g) => {
                    const isSelected = secondaryGames.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleSecondaryGame(g)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-gt-cyan/20 border-gt-cyan text-gt-cyan font-bold'
                            : 'bg-black/30 border-white/10 text-white/60 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {isSelected ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3 opacity-60" />}
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rank & Searchable City Combobox */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Award className="w-4 h-4 text-amber-400" /> Bậc Xếp Hạng (Rank)
                  </label>
                  <select
                    value={rank}
                    onChange={(e) => setRank(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#111C2E] border border-white/10 text-white text-sm focus:outline-none focus:border-gt-cyan transition-colors cursor-pointer"
                  >
                    {currentRankOptions.map((r) => (
                      <option key={r} value={r} className="bg-[#111C2E] text-white">
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-gt-magenta" /> Tỉnh / Thành Phố
                  </label>
                  <SearchableCombobox
                    value={region}
                    options={cityOptions}
                    onChange={setRegion}
                    placeholder="Chọn tỉnh / thành phố..."
                    searchPlaceholder="Gõ tên tỉnh thành (VD: Ha Noi, Da Nang)..."
                    icon={<MapPin className="w-4 h-4 text-gt-magenta shrink-0" />}
                  />
                </div>
              </div>

              {/* Roles Chips */}
              <div>
                <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2">
                  Vai Trò Ưa Thích (Chọn 1 hoặc nhiều)
                </label>
                <div className="flex flex-wrap gap-2">
                  {currentRoleOptions.map((r) => {
                    const isSelected = selectedRoles.includes(r);
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => toggleRole(r)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-gt-magenta/20 border-gt-magenta text-gt-magenta font-bold shadow-[0_0_10px_rgba(255,0,128,0.2)]'
                            : 'bg-black/30 border-white/10 text-white/60 hover:border-white/20 hover:text-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                        {r}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Toggles: Mic & Looking for Squad */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex items-center gap-3 p-3 rounded-xl bg-black/30 border border-white/10 cursor-pointer hover:border-white/20 transition-colors">
                  <input
                    type="checkbox"
                    checked={micAvailable}
                    onChange={(e) => setMicAvailable(e.target.checked)}
                    className="rounded text-gt-cyan focus:ring-0 bg-black/40 border-white/20 w-4 h-4 cursor-pointer"
                  />
                  <div className="flex items-center gap-2">
                    <Mic className="w-4 h-4 text-emerald-400" />
                    <div>
                      <div className="text-xs font-bold text-white">Sẵn Sàng Dùng Mic</div>
                      <div className="text-[10px] text-white/50">Giao tiếp voice khi vào trận</div>
                    </div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl bg-black/30 border border-white/10 cursor-pointer hover:border-white/20 transition-colors">
                  <input
                    type="checkbox"
                    checked={lookingForSquad}
                    onChange={(e) => setLookingForSquad(e.target.checked)}
                    className="rounded text-gt-cyan focus:ring-0 bg-black/40 border-white/20 w-4 h-4 cursor-pointer"
                  />
                  <div>
                    <div className="text-xs font-bold text-white">Trạng Thái Tìm Đội (LFG)</div>
                    <div className="text-[10px] text-white/50">Bật để xuất hiện trên Tìm Đồng Đội</div>
                  </div>
                </label>
              </div>

              {/* Bio description */}
              <div>
                <label className="block text-xs font-bold text-white/70 uppercase tracking-wider mb-2">
                  Lời Giới Thiệu / Phong Cách Chơi
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  maxLength={160}
                  placeholder="Mô tả phong cách chơi, giờ giấc online..."
                  className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-white text-sm focus:outline-none focus:border-gt-cyan transition-colors resize-none"
                />
                <div className="text-right text-[10px] text-white/40 mt-1">{bio.length}/160 ký tự</div>
              </div>

              {/* Messages */}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium">
                  {errorMsg}
                </div>
              )}
              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium flex items-center gap-2">
                  <Check className="w-4 h-4" /> {successMsg}
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 rounded-xl border border-white/10 text-white/70 hover:text-white hover:bg-white/5 text-sm font-semibold transition-colors cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-[2] py-3 rounded-xl bg-gradient-to-r from-gt-cyan to-blue-600 hover:from-gt-cyan/90 hover:to-blue-500 text-black font-black text-sm uppercase tracking-wider shadow-[0_0_20px_rgba(34,211,238,0.3)] transition-all flex items-center justify-center gap-2 disabled:opacity-50 font-orbitron cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Đang Lưu...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-black" /> LƯU HỒ SƠ SQUAD
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
