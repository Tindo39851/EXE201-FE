'use client';

import React, { useState } from 'react';
import { X, Mic, Users, Shield, Lock, Eye, EyeOff } from 'lucide-react';
import type {
  CreateRoomDto,
  RoomPersonalityTag,
  RoomVisibility,
  VoiceRoom,
} from '../types/voice.types';
import { getApiErrorMessage } from '@/services/api-client';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';

interface CreateRoomModalProps {
  isOpen: boolean;
  defaultGameId?: string;
  onClose: () => void;
  onSubmit: (dto: CreateRoomDto) => Promise<VoiceRoom>;
}

export const AVAILABLE_GAMES = [
  { id: 'league-of-legends', name: 'Liên Minh Huyền Thoại (LoL)' },
  { id: 'valorant', name: 'VALORANT' },
  { id: 'lien-quan', name: 'Liên Quân Mobile' },
  { id: 'free-fire', name: 'Free Fire' },
];

export const GAME_RANK_DATA: Record<string, { ranks: string[]; playstyles: string[] }> = {
  'league-of-legends': {
    ranks: [
      'Iron', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Emerald', 'Diamond', 'Master', 'Grandmaster', 'Challenger'
    ],
    playstyles: ['Casual', 'Leo Rank (Climbing)', 'Rank Tryhard', 'Clan Internal'],
  },
  'valorant': {
    ranks: [
      'Iron', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Ascendant', 'Immortal', 'Radiant'
    ],
    playstyles: ['Casual', 'Leo Rank (Climbing)', 'Rank Tryhard', 'Clan Internal'],
  },
  'lien-quan': {
    ranks: [
      'Đồng', 'Bạc', 'Vàng', 'Bạch Kim', 'Kim Cương', 'Tinh Anh', 'Cao Thủ', 'Đại Cao Thủ', 'Chiến Tướng', 'Chiến Thần', 'Thách Đấu'
    ],
    playstyles: ['Đấu thường', 'Leo Rank', 'Rank Tryhard', 'Clan Internal'],
  },
  'free-fire': {
    ranks: [
      'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Heroic', 'Elite Heroic', 'Master', 'Elite Master', 'Grandmaster'
    ],
    playstyles: ['Đấu thường', 'Tử Chiến (CS)', 'Sinh Tồn (BR)', 'Booyah Tryhard', 'Clan Internal'],
  },
};

export const ROOM_PERSONALITY_TAGS: RoomPersonalityTag[] = [
  'Vui vẻ',
  'Chill',
  'Nói nhiều',
  'Có mic',
  'Tryhard',
  'Căng thẳng',
  'Chửi tục nhiều',
  'Không toxic',
  'Ít nói',
];

export const CreateRoomModal: React.FC<CreateRoomModalProps> = ({
  isOpen,
  defaultGameId,
  onClose,
  onSubmit,
}) => {
  const initialGameId =
    defaultGameId && GAME_RANK_DATA[defaultGameId] ? defaultGameId : 'valorant';
  const initialGameData = GAME_RANK_DATA[initialGameId];

  const [name, setName] = useState('');
  const [gameId, setGameId] = useState(initialGameId);
  const [rank, setRank] = useState(
    initialGameId === 'valorant' ? 'Diamond' : initialGameData.ranks[0]
  );
  const [playstyle, setPlaystyle] = useState(
    initialGameData.playstyles[1] ?? initialGameData.playstyles[0]
  );
  const [capacity, setCapacity] = useState(5);
  const [visibility, setVisibility] = useState<RoomVisibility>('Public');
  const [personalityTags, setPersonalityTags] = useState<RoomPersonalityTag[]>([]);
  const [description, setDescription] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  const currentRankData = GAME_RANK_DATA[gameId] || GAME_RANK_DATA['valorant'];

  const handleGameChange = (newGameId: string) => {
    setGameId(newGameId);
    const targetData = GAME_RANK_DATA[newGameId] || GAME_RANK_DATA['valorant'];
    // Default to a popular mid-high rank for that game
    setRank(targetData.ranks[5] || targetData.ranks[0]);
    setPlaystyle(targetData.playstyles[1] || targetData.playstyles[0]);
  };

  const togglePersonalityTag = (tag: RoomPersonalityTag) => {
    setPersonalityTags(current => {
      if (current.includes(tag)) return current.filter(item => item !== tag);
      if (current.length >= 5) return current;
      return [...current, tag];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit({
        name: name.trim(),
        gameId,
        tag: rank,
        rankRequirement: rank,
        playMode: playstyle,
        capacity,
        visibility,
        personalityTags,
        description: description.trim() || undefined,
        password: password.trim() || undefined,
      });
      setName('');
      setPersonalityTags([]);
      setDescription('');
      setPassword('');
      setShowPassword(false);
      onClose();
    } catch (error: unknown) {
      setSubmitError(getApiErrorMessage(error, 'Không thể tạo voice room. Vui lòng thử lại.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg max-h-[92vh] bg-[#111C2E] border border-gt-cyan/40 rounded-2xl shadow-[0_0_50px_rgba(34,211,238,0.15)] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-gt-cyan/10 border border-gt-cyan/30 text-gt-cyan">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-orbitron font-bold text-lg text-white tracking-wide">
                TẠO PHÒNG VOICE MỚI
              </h2>
              <p className="text-xs font-mono text-gray-400">
                Thiết lập phòng và mời đồng đội (Hỗ trợ 4 tựa game chính)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-800/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Room Name */}
          <div>
            <label className="block text-xs font-mono text-gray-300 uppercase tracking-wider mb-2">
              Tên phòng
            </label>
            <input
              type="text"
              required
              maxLength={50}
              placeholder="VD: Leo rank tryhard, có mic vui vẻ..."
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-[#18263B] border border-gray-800 focus:border-gt-cyan rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 font-rajdhani font-semibold outline-none transition-colors"
            />
          </div>

          {/* Room Personality */}
          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <label className="block text-xs font-mono text-gray-300 uppercase tracking-wider">
                Tính cách phòng
              </label>
              <span className="text-[10px] font-mono text-gray-500">
                Chọn tối đa 5 ({personalityTags.length}/5)
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {ROOM_PERSONALITY_TAGS.map(tag => {
                const selected = personalityTags.includes(tag);
                const disabled = !selected && personalityTags.length >= 5;
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={selected}
                    disabled={disabled}
                    onClick={() => togglePersonalityTag(tag)}
                    className={`px-3 py-1.5 rounded-full border text-[11px] font-mono transition-all ${
                      selected
                        ? 'border-gt-magenta bg-gt-magenta/15 text-pink-300 shadow-[0_0_10px_rgba(255,0,128,0.18)]'
                        : 'border-gray-800 bg-[#18263B] text-gray-400 hover:border-gt-cyan/50 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Description */}
          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <label htmlFor="room-description" className="block text-xs font-mono text-gray-300 uppercase tracking-wider">
                Mô tả phòng <span className="normal-case text-gray-500">(không bắt buộc)</span>
              </label>
              <span className="text-[10px] font-mono text-gray-500">{description.length}/300</span>
            </div>
            <textarea
              id="room-description"
              rows={3}
              maxLength={300}
              placeholder="Ví dụ: Team vui vẻ, ưu tiên người có mic, chơi nghiêm túc nhưng không toxic..."
              value={description}
              onChange={event => setDescription(event.target.value)}
              className="w-full resize-none bg-[#18263B] border border-gray-800 focus:border-gt-cyan rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 font-rajdhani font-medium outline-none transition-colors"
            />
          </div>

          {/* Game Selection */}
          <div>
            <label className="block text-xs font-mono text-gray-300 uppercase tracking-wider mb-2">
              Tựa game
            </label>
            <select
              value={gameId}
              onChange={e => handleGameChange(e.target.value)}
              className="w-full bg-[#18263B] border border-gray-800 focus:border-gt-cyan rounded-lg px-3 py-2.5 text-xs text-white font-mono outline-none"
            >
              {AVAILABLE_GAMES.map(g => (
                <option key={g.id} value={g.id} className="bg-[#111C2E]">
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {/* 2 Separate Fields: Bậc Rank & Chế độ / Mục tiêu */}
          <div className="grid grid-cols-2 gap-4">
            {/* Field 1: Bậc Rank */}
            <div>
              <label className="block text-xs font-mono text-gray-300 uppercase tracking-wider mb-2">
                Bậc Rank
              </label>
              <select
                value={rank}
                onChange={e => setRank(e.target.value)}
                className="w-full bg-[#18263B] border border-gray-800 focus:border-gt-cyan rounded-lg px-3 py-2.5 text-xs text-white font-mono outline-none"
              >
                <option value="Tất cả rank" className="bg-[#111C2E]">
                  Tất cả rank
                </option>
                {currentRankData.ranks.map(r => (
                  <option key={r} value={r} className="bg-[#111C2E]">
                    {r}
                  </option>
                ))}
              </select>
            </div>

            {/* Field 2: Chế độ & Mục tiêu */}
            <div>
              <label className="block text-xs font-mono text-gray-300 uppercase tracking-wider mb-2">
                Chế độ & Mục tiêu
              </label>
              <select
                value={playstyle}
                onChange={e => setPlaystyle(e.target.value)}
                className="w-full bg-[#18263B] border border-gray-800 focus:border-gt-cyan rounded-lg px-3 py-2.5 text-xs text-white font-mono outline-none"
              >
                {currentRankData.playstyles.map(p => (
                  <option key={p} value={p} className="bg-[#111C2E]">
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Capacity Slider */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-mono text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-gt-cyan" />
                <span>Sức chứa tối đa: {capacity} người</span>
              </label>
            </div>
            <input
              type="range"
              min={2}
              max={12}
              value={capacity}
              onChange={e => setCapacity(Number(e.target.value))}
              className="w-full accent-gt-cyan cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-gray-500 mt-1">
              <span>Đôi (2)</span>
              <span>Đội 5 (5)</span>
              <span>Nhóm lớn (12)</span>
            </div>
          </div>

          {/* Visibility */}
          <div>
            <label className="block text-xs font-mono text-gray-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              <span>Quyền truy cập</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Public', 'Clan Only', 'Rank Tryhard'] as RoomVisibility[]).map(v => {
                const label =
                  v === 'Public' ? 'Công khai' : v === 'Clan Only' ? 'Chỉ Clan' : 'Tryhard';
                return (
                  <button
                    type="button"
                    key={v}
                    onClick={() => setVisibility(v)}
                    className={`px-3 py-2 rounded-lg text-xs font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                      visibility === v
                        ? 'bg-gt-cyan/15 border-gt-cyan text-gt-cyan font-bold'
                        : 'bg-[#18263B] border-gray-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Room Password */}
          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <label htmlFor="room-password" className="text-xs font-mono text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>Mật khẩu phòng <span className="normal-case text-gray-500">(tùy chọn)</span></span>
              </label>
              {password.trim() && (
                <span className="text-[10px] font-mono text-amber-300">Yêu cầu mật khẩu khi vào</span>
              )}
            </div>
            <div className="relative">
              <input
                id="room-password"
                type={showPassword ? 'text' : 'password'}
                maxLength={64}
                autoComplete="new-password"
                placeholder="Để trống nếu muốn mở phòng công khai"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-[#18263B] border border-gray-800 focus:border-gt-cyan rounded-lg pl-4 pr-10 py-2.5 text-sm text-white placeholder-gray-500 font-rajdhani font-medium outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(prev => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Actions */}
          {submitError && (
            <div role="alert" className="p-3 border border-rose-500/50 bg-rose-500/10 text-rose-300 text-xs font-mono rounded-lg">
              {submitError}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-lg font-mono text-xs text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-gt-cyan text-gt-bg hover:bg-[#22D3EE] px-6 py-2.5 rounded-lg font-orbitron font-bold text-xs uppercase tracking-wider transition-all duration-200 shadow-[0_0_20px_rgba(34,211,238,0.3)] hover:shadow-[0_0_30px_rgba(34,211,238,0.5)] disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Đang tạo...' : 'Tạo phòng'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
