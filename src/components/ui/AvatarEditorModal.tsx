'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Camera, Check, Frame, ImagePlus, Sparkles, Trash2, Upload, X, ZoomIn } from 'lucide-react';
import { getApiErrorMessage } from '@/services/api-client';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import {
  AVATAR_DECORATIONS,
  AVATAR_PRESETS,
  isAvatarImageUrl,
  loadRecentAvatars,
  saveRecentAvatar,
} from '@/lib/avatar';
import { UserAvatar } from './UserAvatar';

interface AvatarEditorModalProps {
  isOpen: boolean;
  initialTab?: 'avatar' | 'decoration';
  username: string;
  currentAvatarUrl?: string | null;
  currentDecoration?: string | null;
  onClose: () => void;
  onSave: (payload: {
    avatarUrl?: string | null;
    avatarDecoration?: string | null;
    removeAvatar?: boolean;
  }) => Promise<void>;
}

const MAX_OUTPUT_BYTES = 150 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}

export const AvatarEditorModal: React.FC<AvatarEditorModalProps> = (props) => {
  useBodyScrollLock(props.isOpen);

  if (!props.isOpen) return null;

  return (
    <AvatarEditorDialog
      key={`${props.initialTab || 'avatar'}:${props.currentAvatarUrl ?? ''}:${props.currentDecoration ?? ''}`}
      {...props}
    />
  );
};

const AvatarEditorDialog: React.FC<AvatarEditorModalProps> = ({
  initialTab = 'avatar',
  username,
  currentAvatarUrl,
  currentDecoration,
  onClose,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<'avatar' | 'decoration'>(initialTab);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(currentAvatarUrl ?? null);
  const [selectedDecoration, setSelectedDecoration] = useState<string>(currentDecoration || 'none');
  const [recentAvatars, setRecentAvatars] = useState<string[]>(() => loadRecentAvatars(username));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);

  const drawCanvasCrop = useCallback((): string | null => {
    const canvas = canvasRef.current;
    if (!canvas || !loadedImage) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const size = 256;
    canvas.width = size;
    canvas.height = size;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#080D15';
    ctx.fillRect(0, 0, size, size);

    const iw = loadedImage.naturalWidth || loadedImage.width;
    const ih = loadedImage.naturalHeight || loadedImage.height;
    const baseScale = Math.max(size / iw, size / ih);
    const drawWidth = iw * baseScale * zoom;
    const drawHeight = ih * baseScale * zoom;

    const maxShiftX = Math.max(0, (drawWidth - size) / 2);
    const maxShiftY = Math.max(0, (drawHeight - size) / 2);
    const dx = (size - drawWidth) / 2 + (offsetX / 100) * Math.max(maxShiftX, size * 0.25);
    const dy = (size - drawHeight) / 2 + (offsetY / 100) * Math.max(maxShiftY, size * 0.25);

    ctx.drawImage(loadedImage, dx, dy, drawWidth, drawHeight);

    const qualities = [0.88, 0.75, 0.62, 0.5];
    for (const mime of ['image/webp', 'image/jpeg'] as const) {
      for (const quality of qualities) {
        const out = canvas.toDataURL(mime, quality);
        if (out.startsWith(`data:${mime}`) && estimateBase64Bytes(out) <= MAX_OUTPUT_BYTES) {
          return out;
        }
      }
    }
    return null;
  }, [loadedImage, zoom, offsetX, offsetY]);

  useEffect(() => {
    if (!loadedImage) return;
    drawCanvasCrop();
  }, [loadedImage, zoom, offsetX, offsetY, drawCanvasCrop]);

  const handleFileSelected = (file?: File | null) => {
    if (!file) return;
    setErrorMsg(null);
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setErrorMsg('Chỉ hỗ trợ ảnh PNG, JPG, WEBP hoặc GIF.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ảnh gốc quá lớn (vui lòng chọn ảnh dưới 5MB).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const img = new window.Image();
      img.onload = () => {
        setLoadedImage(img);
        setZoom(1);
        setOffsetX(0);
        setOffsetY(0);
      };
      img.onerror = () => {
        setErrorMsg('Không thể đọc dữ liệu ảnh. Vui lòng chọn ảnh khác.');
      };
      img.src = result;
    };
    reader.onerror = () => setErrorMsg('Không thể đọc tệp ảnh đã chọn.');
    reader.readAsDataURL(file);
  };

  const handleApplyChanges = async () => {
    setErrorMsg(null);
    setSaving(true);
    try {
      let nextAvatarUrl = selectedAvatar;
      if (loadedImage) {
        const cropped = drawCanvasCrop();
        if (!cropped) {
          setErrorMsg('Không thể nén ảnh xuống dưới 150KB. Vui lòng chọn ảnh đơn giản hơn.');
          setSaving(false);
          return;
        }
        nextAvatarUrl = cropped;
        const updatedRecent = saveRecentAvatar(username, cropped);
        setRecentAvatars(updatedRecent);
      }

      const avatarChanged = nextAvatarUrl !== (currentAvatarUrl ?? null);
      const decorationChanged = selectedDecoration !== (currentDecoration || 'none');
      if (avatarChanged || decorationChanged) {
        await onSave({
          ...(avatarChanged ? { avatarUrl: nextAvatarUrl } : {}),
          ...(decorationChanged ? { avatarDecoration: selectedDecoration } : {}),
        });
      }
      onClose();
    } catch (err: unknown) {
      setErrorMsg(getApiErrorMessage(err, 'Không thể lưu ảnh đại diện. Vui lòng thử lại.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setErrorMsg(null);
    setSaving(true);
    try {
      await onSave({ removeAvatar: true });
      setLoadedImage(null);
      setSelectedAvatar(null);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(getApiErrorMessage(err, 'Không thể xóa ảnh đại diện.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-editor-title"
    >
      <div className="absolute inset-0" onClick={() => !saving && onClose()} />

      <div className="relative z-10 w-full max-w-xl bg-[#0D1322] border border-[#243049] rounded-xl shadow-[0_0_50px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1C263B]">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-gt-cyan">
              Tùy chỉnh hồ sơ
            </div>
            <h2 id="avatar-editor-title" className="font-orbitron text-lg font-black text-white uppercase tracking-wide flex items-center gap-2">
              <Camera size={18} className="text-gt-cyan" />
              Ảnh đại diện &amp; Khung viền
            </h2>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#1C263B] bg-[#0A0F1C] px-6 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('avatar')}
            className={`px-4 py-2.5 font-mono text-xs uppercase tracking-wider border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'avatar'
                ? 'border-gt-cyan text-gt-cyan font-bold'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <ImagePlus size={14} />
            Ảnh đại diện
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('decoration')}
            className={`px-4 py-2.5 font-mono text-xs uppercase tracking-wider border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'decoration'
                ? 'border-gt-cyan text-gt-cyan font-bold'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Frame size={14} />
            Khung viền
          </button>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-5">
          {errorMsg && (
            <div role="alert" className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 font-mono text-xs">
              {errorMsg}
            </div>
          )}

          {activeTab === 'avatar' ? (
            <>
              {/* Upload / Crop Area */}
              <div className="flex flex-col sm:flex-row gap-5 items-center">
                <div className="shrink-0 flex flex-col items-center gap-2">
                  {loadedImage ? (
                    <div className="relative w-[108px] h-[108px] rounded-2xl overflow-hidden border border-gt-cyan/60 bg-[#080D15]">
                      <canvas ref={canvasRef} className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <UserAvatar
                      username={username}
                      avatarUrl={selectedAvatar}
                      avatarDecoration={selectedDecoration}
                      size="xl"
                      shape="rounded"
                      className="w-[108px] h-[108px] text-4xl"
                    />
                  )}
                  <span className="font-mono text-[10px] text-gray-400">Xem trước 256×256</span>
                </div>

                <div className="flex-1 w-full space-y-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={(e) => handleFileSelected(e.target.files?.[0])}
                    className="hidden"
                  />
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      handleFileSelected(e.dataTransfer.files?.[0]);
                    }}
                    className={`border-2 border-dashed rounded-xl p-4 text-center transition-colors ${
                      dragging
                        ? 'border-gt-cyan bg-gt-cyan/10'
                        : 'border-[#2A3652] bg-[#0A0F1C] hover:border-gt-cyan/60'
                    }`}
                  >
                    <Upload size={20} className="mx-auto text-gt-cyan mb-1.5" />
                    <p className="text-xs text-gray-200 mb-2">
                      Kéo thả ảnh vào đây hoặc chọn từ máy (PNG, JPG, WEBP, GIF)
                    </p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-1.5 rounded-lg bg-gt-cyan text-black font-orbitron font-bold text-[11px] uppercase hover:brightness-110 transition cursor-pointer"
                    >
                      Chọn tệp ảnh
                    </button>
                  </div>

                  {loadedImage && (
                    <div className="space-y-2 rounded-lg bg-[#0A0F1C] border border-[#1C263B] p-3">
                      <label className="flex items-center justify-between text-[11px] font-mono text-gray-300">
                        <span className="flex items-center gap-1"><ZoomIn size={12} className="text-gt-cyan" /> Phóng to</span>
                        <span>{zoom.toFixed(1)}×</span>
                      </label>
                      <input
                        type="range"
                        min={1}
                        max={2.5}
                        step={0.1}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="w-full accent-cyan-400"
                      />
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div>
                          <label className="block text-[10px] font-mono text-gray-400 mb-1">Dịch ngang</label>
                          <input
                            type="range"
                            min={-100}
                            max={100}
                            step={5}
                            value={offsetX}
                            onChange={(e) => setOffsetX(Number(e.target.value))}
                            className="w-full accent-cyan-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono text-gray-400 mb-1">Dịch dọc</label>
                          <input
                            type="range"
                            min={-100}
                            max={100}
                            step={5}
                            value={offsetY}
                            onChange={(e) => setOffsetY(Number(e.target.value))}
                            className="w-full accent-cyan-400"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Avatars */}
              {recentAvatars.length > 0 && (
                <div className="space-y-2">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-gray-400">
                    Ảnh đã dùng gần đây
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {recentAvatars.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setLoadedImage(null);
                          setSelectedAvatar(imgUrl);
                        }}
                        className={`relative w-12 h-12 rounded-xl overflow-hidden border transition cursor-pointer ${
                          !loadedImage && selectedAvatar === imgUrl
                            ? 'border-gt-cyan ring-2 ring-gt-cyan'
                            : 'border-[#243049] hover:border-gt-cyan/60'
                        }`}
                      >
                        <Image src={imgUrl} alt={`Ảnh gần đây ${idx + 1}`} fill sizes="48px" unoptimized className="object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Color Presets */}
              <div className="space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-gray-400">
                  Màu nền chữ cái mặc định
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {AVATAR_PRESETS.map((preset) => {
                    const active = !loadedImage && selectedAvatar === preset.className;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.label}
                        onClick={() => {
                          setLoadedImage(null);
                          setSelectedAvatar(preset.className);
                        }}
                        style={preset.swatchStyle}
                        className={`w-10 h-10 rounded-lg border font-orbitron font-bold text-sm flex items-center justify-center transition cursor-pointer ${
                          active ? 'ring-2 ring-white scale-105' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {username.charAt(0).toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* Decoration Tab */
            <div className="space-y-5">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-[#0A0F1C] border border-[#1C263B]">
                <UserAvatar
                  username={username}
                  avatarUrl={selectedAvatar}
                  avatarDecoration={selectedDecoration}
                  size="xl"
                  shape="rounded"
                />
                <div>
                  <div className="font-orbitron font-bold text-base text-white uppercase">{username}</div>
                  <div className="font-mono text-xs text-gt-cyan mt-1 flex items-center gap-1.5">
                    <Sparkles size={13} />
                    {AVATAR_DECORATIONS.find((d) => d.id === selectedDecoration)?.label || 'Không khung'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {AVATAR_DECORATIONS.map((deco) => {
                  const active = selectedDecoration === deco.id;
                  return (
                    <button
                      key={deco.id}
                      type="button"
                      onClick={() => setSelectedDecoration(deco.id)}
                      className={`flex items-center gap-3 p-3 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-gt-cyan/10 border-gt-cyan'
                          : 'bg-[#0A0F1C] border-[#1C263B] hover:border-[#2A3652]'
                      }`}
                    >
                      <UserAvatar
                        username={username}
                        avatarUrl={selectedAvatar}
                        avatarDecoration={deco.id}
                        size="md"
                        shape="rounded"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span className="truncate">{deco.label}</span>
                          {active && <Check size={13} className="text-gt-cyan shrink-0" />}
                        </div>
                        <div className="text-[11px] text-gray-400 truncate">{deco.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-[#1C263B] bg-[#0A0F1C]">
          <div>
            {(isAvatarImageUrl(currentAvatarUrl) || isAvatarImageUrl(selectedAvatar)) && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleRemoveAvatar()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 font-mono text-xs transition cursor-pointer disabled:opacity-50"
              >
                <Trash2 size={13} />
                Xóa ảnh đại diện
              </button>
            )}
          </div>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#243049] text-gray-300 hover:text-white font-mono text-xs transition cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleApplyChanges()}
              className="px-5 py-2 rounded-lg bg-gt-cyan text-black font-orbitron font-bold text-xs uppercase hover:brightness-110 transition cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
