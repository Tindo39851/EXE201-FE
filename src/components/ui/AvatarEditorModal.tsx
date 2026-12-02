'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  AlertTriangle,
  Camera,
  Check,
  Frame,
  ImagePlus,
  Move,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { getApiErrorMessage } from '@/services/api-client';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import {
  AVATAR_DECORATIONS,
  AVATAR_PRESETS,
  type AvatarPresetOption,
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
  isPremium?: boolean;
  onClose: () => void;
  onSave: (payload: {
    avatarUrl?: string | null;
    avatarDecoration?: string | null;
    removeAvatar?: boolean;
  }) => Promise<void>;
}

const MAX_OUTPUT_BYTES = 150 * 1024;
const CROP_CANVAS_SIZE = 256;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}

function getPanMetrics(img: HTMLImageElement, zoom: number, size: number = CROP_CANVAS_SIZE) {
  const iw = img.naturalWidth || img.width || size;
  const ih = img.naturalHeight || img.height || size;
  const baseScale = Math.max(size / iw, size / ih);
  const drawWidth = iw * baseScale * zoom;
  const drawHeight = ih * baseScale * zoom;
  const maxShiftX = Math.max(0, (drawWidth - size) / 2);
  const maxShiftY = Math.max(0, (drawHeight - size) / 2);
  const panRangeX = Math.max(maxShiftX, size * 0.25);
  const panRangeY = Math.max(maxShiftY, size * 0.25);
  return { drawWidth, drawHeight, panRangeX, panRangeY };
}

function paintCropToCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  zoom: number,
  offsetX: number,
  offsetY: number
): boolean {
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const size = CROP_CANVAS_SIZE;
  if (canvas.width !== size) canvas.width = size;
  if (canvas.height !== size) canvas.height = size;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#0B1220';
  ctx.fillRect(0, 0, size, size);

  const { drawWidth, drawHeight, panRangeX, panRangeY } = getPanMetrics(img, zoom, size);
  const dx = (size - drawWidth) / 2 + (offsetX / 100) * panRangeX;
  const dy = (size - drawHeight) / 2 + (offsetY / 100) * panRangeY;
  ctx.drawImage(img, dx, dy, drawWidth, drawHeight);
  return true;
}

function exportCroppedAvatarDataUrl(
  img: HTMLImageElement,
  zoom: number,
  offsetX: number,
  offsetY: number,
  enforceSizeLimit: boolean = true
): string | null {
  const canvas = document.createElement('canvas');
  if (!paintCropToCanvas(canvas, img, zoom, offsetX, offsetY)) return null;

  if (!enforceSizeLimit) {
    return canvas.toDataURL('image/webp', 0.85);
  }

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

interface DragState {
  pointerId: number;
  clientX: number;
  clientY: number;
  startOffsetX: number;
  startOffsetY: number;
  rectWidth: number;
  panRangeX: number;
  panRangeY: number;
}

const AvatarEditorDialog: React.FC<AvatarEditorModalProps> = ({
  initialTab = 'avatar',
  username,
  currentAvatarUrl,
  currentDecoration,
  isPremium = false,
  onClose,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<'avatar' | 'decoration'>(initialTab);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [croppedPreviewUrl, setCroppedPreviewUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(currentAvatarUrl ?? null);
  const [selectedDecoration, setSelectedDecoration] = useState<string>(currentDecoration || 'none');
  const [recentAvatars, setRecentAvatars] = useState<string[]>(() => loadRecentAvatars(username));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draggingFile, setDraggingFile] = useState(false);
  const [isDraggingCrop, setIsDraggingCrop] = useState(false);
  const [pendingPresetConfirm, setPendingPresetConfirm] = useState<AvatarPresetOption | null>(null);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cropBoxRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<DragState | null>(null);

  const isDirty =
    Boolean(loadedImage) ||
    selectedAvatar !== (currentAvatarUrl ?? null) ||
    selectedDecoration !== (currentDecoration || 'none');

  const hasUploadedPhoto = Boolean(loadedImage || isAvatarImageUrl(selectedAvatar));
  const effectivePreviewAvatar = loadedImage ? croppedPreviewUrl || selectedAvatar : selectedAvatar;

  const handleRequestClose = useCallback(() => {
    if (saving) return;
    if (showDiscardConfirm) {
      setShowDiscardConfirm(false);
      return;
    }
    if (isDirty) {
      setShowDiscardConfirm(true);
      return;
    }
    onClose();
  }, [isDirty, onClose, saving, showDiscardConfirm]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleRequestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRequestClose]);

  useEffect(() => {
    if (!loadedImage || activeTab !== 'avatar' || !canvasRef.current) return;
    paintCropToCanvas(canvasRef.current, loadedImage, zoom, offsetX, offsetY);
  }, [loadedImage, activeTab, zoom, offsetX, offsetY]);

  useEffect(() => {
    const el = cropBoxRef.current;
    if (!el || !loadedImage || activeTab !== 'avatar') return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom((prev) => clamp(Math.round((prev + step) * 10) / 10, 1, 2.5));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [loadedImage, activeTab]);

  const handleSwitchTab = (nextTab: 'avatar' | 'decoration') => {
    if (nextTab === 'decoration' && loadedImage) {
      const preview = exportCroppedAvatarDataUrl(loadedImage, zoom, offsetX, offsetY, false);
      if (preview) setCroppedPreviewUrl(preview);
    }
    setPendingPresetConfirm(null);
    setActiveTab(nextTab);
  };

  const handleFileSelected = (file?: File | null) => {
    if (!file) return;
    setErrorMsg(null);
    setPendingPresetConfirm(null);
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
        const initialPreview = exportCroppedAvatarDataUrl(img, 1, 0, 0, false);
        setCroppedPreviewUrl(initialPreview);
      };
      img.onerror = () => {
        setErrorMsg('Không thể đọc dữ liệu ảnh. Vui lòng chọn ảnh khác.');
      };
      img.src = result;
    };
    reader.onerror = () => setErrorMsg('Không thể đọc tệp ảnh đã chọn.');
    reader.readAsDataURL(file);
  };

  const handleResetCrop = () => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  const handleCropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!loadedImage) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;

    const { panRangeX, panRangeY } = getPanMetrics(loadedImage, zoom, CROP_CANVAS_SIZE);
    dragStateRef.current = {
      pointerId: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
      startOffsetX: offsetX,
      startOffsetY: offsetY,
      rectWidth: rect.width,
      panRangeX,
      panRangeY,
    };
    setIsDraggingCrop(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer environments
    }
  };

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const canvasPerPixel = CROP_CANVAS_SIZE / Math.max(drag.rectWidth, 1);
    const deltaCanvasX = (e.clientX - drag.clientX) * canvasPerPixel;
    const deltaCanvasY = (e.clientY - drag.clientY) * canvasPerPixel;

    const nextX = drag.startOffsetX + (deltaCanvasX / Math.max(drag.panRangeX, 1)) * 100;
    const nextY = drag.startOffsetY + (deltaCanvasY / Math.max(drag.panRangeY, 1)) * 100;
    setOffsetX(clamp(Math.round(nextX * 10) / 10, -100, 100));
    setOffsetY(clamp(Math.round(nextY * 10) / 10, -100, 100));
  };

  const handleCropPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragStateRef.current = null;
    setIsDraggingCrop(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

  const handlePresetSwatchClick = (preset: AvatarPresetOption) => {
    if (hasUploadedPhoto) {
      setPendingPresetConfirm(preset);
      return;
    }
    setPendingPresetConfirm(null);
    setLoadedImage(null);
    setCroppedPreviewUrl(null);
    setSelectedAvatar(preset.className);
  };

  const confirmReplaceWithPreset = () => {
    if (!pendingPresetConfirm) return;
    setLoadedImage(null);
    setCroppedPreviewUrl(null);
    setSelectedAvatar(pendingPresetConfirm.className);
    setPendingPresetConfirm(null);
  };

  const handleApplyChanges = async () => {
    setErrorMsg(null);
    setShowDiscardConfirm(false);
    setSaving(true);
    try {
      let nextAvatarUrl = selectedAvatar;
      if (loadedImage) {
        const cropped = exportCroppedAvatarDataUrl(loadedImage, zoom, offsetX, offsetY, true);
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
    setPendingPresetConfirm(null);
    setSaving(true);
    try {
      await onSave({ removeAvatar: true });
      setLoadedImage(null);
      setCroppedPreviewUrl(null);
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
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-editor-title"
    >
      <div className="absolute inset-0" onClick={handleRequestClose} />

      <div className="relative z-10 w-full max-w-xl bg-[#111C2E] border border-[#29384D] rounded-xl shadow-[0_0_50px_rgba(0,0,0,0.75)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#18263B] shrink-0">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-gt-cyan">
              Tùy chỉnh hồ sơ
            </div>
            <h2
              id="avatar-editor-title"
              className="font-orbitron text-base sm:text-lg font-black text-white uppercase tracking-wide flex items-center gap-2"
            >
              <Camera size={18} className="text-gt-cyan shrink-0" />
              Ảnh đại diện &amp; Khung viền
            </h2>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={handleRequestClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#18263B] bg-[#111C2E] px-4 sm:px-6 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSwitchTab('avatar')}
            className={`px-3 sm:px-4 py-2.5 font-mono text-xs uppercase tracking-wider border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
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
            onClick={() => handleSwitchTab('decoration')}
            className={`px-3 sm:px-4 py-2.5 font-mono text-xs uppercase tracking-wider border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'decoration'
                ? 'border-gt-cyan text-gt-cyan font-bold'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Frame size={14} />
            Khung viền
          </button>
        </div>

        {/* Hidden File Input (always mounted for both empty upload & change photo button) */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={(e) => {
            handleFileSelected(e.target.files?.[0]);
            e.target.value = '';
          }}
          className="hidden"
        />

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 font-mono text-xs"
            >
              {errorMsg}
            </div>
          )}

          {activeTab === 'avatar' ? (
            <>
              {loadedImage ? (
                /* Large Discord-style Interactive Cropper */
                <div className="rounded-2xl bg-[#0B1220] border border-[#29384D] p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-gray-300">
                    <span className="flex items-center gap-1.5 text-gt-cyan font-semibold">
                      <Move size={13} />
                      Kéo ảnh để căn khung (256×256)
                    </span>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs text-gt-cyan hover:underline cursor-pointer"
                    >
                      Chọn ảnh khác
                    </button>
                  </div>

                  <div className="flex justify-center">
                    <div
                      ref={cropBoxRef}
                      onPointerDown={handleCropPointerDown}
                      onPointerMove={handleCropPointerMove}
                      onPointerUp={handleCropPointerEnd}
                      onPointerCancel={handleCropPointerEnd}
                      title="Kéo để di chuyển ảnh, cuộn chuột để phóng to/thu nhỏ"
                      className={`relative w-[220px] h-[220px] sm:w-[256px] sm:h-[256px] rounded-2xl overflow-hidden border-2 border-gt-cyan shadow-[0_0_24px_rgba(34,211,238,0.22)] bg-[#0B1220] touch-none select-none ${
                        isDraggingCrop ? 'cursor-grabbing' : 'cursor-grab'
                      }`}
                    >
                      <canvas ref={canvasRef} className="w-full h-full block pointer-events-none" />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/25"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between gap-3">
                      <label
                        htmlFor="avatar-zoom-range"
                        className="flex items-center gap-1.5 text-xs font-mono text-gray-300"
                      >
                        <ZoomIn size={13} className="text-gt-cyan" />
                        <span>Phóng to</span>
                      </label>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-gt-cyan font-semibold tabular-nums">
                          {zoom.toFixed(1)}×
                        </span>
                        <button
                          type="button"
                          onClick={handleResetCrop}
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-gray-400 hover:text-white cursor-pointer"
                        >
                          <RotateCcw size={12} />
                          Đặt lại
                        </button>
                      </div>
                    </div>

                    <input
                      id="avatar-zoom-range"
                      type="range"
                      min={1}
                      max={2.5}
                      step={0.05}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                </div>
              ) : (
                /* Preview + Drag & Drop Upload Box */
                <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 items-center">
                  <div className="shrink-0 flex flex-col items-center gap-2">
                    <UserAvatar
                      username={username}
                      avatarUrl={selectedAvatar}
                      avatarDecoration={selectedDecoration}
                      isPremium={isPremium}
                      size="xl"
                      shape="rounded"
                      className="w-[108px] h-[108px] text-4xl"
                    />
                    <span className="font-mono text-[10px] text-gray-400">Xem trước hiện tại</span>
                  </div>

                  <div className="flex-1 w-full">
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDraggingFile(true);
                      }}
                      onDragLeave={() => setDraggingFile(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDraggingFile(false);
                        handleFileSelected(e.dataTransfer.files?.[0]);
                      }}
                      className={`border-2 border-dashed rounded-xl p-4 sm:p-5 text-center transition-colors ${
                        draggingFile
                          ? 'border-gt-cyan bg-gt-cyan/10'
                          : 'border-[#29384D] bg-[#111C2E] hover:border-gt-cyan/60'
                      }`}
                    >
                      <Upload size={20} className="mx-auto text-gt-cyan mb-1.5" />
                      <p className="text-xs text-gray-200 mb-2.5">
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
                  </div>
                </div>
              )}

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
                          setPendingPresetConfirm(null);
                          setLoadedImage(null);
                          setCroppedPreviewUrl(null);
                          setSelectedAvatar(imgUrl);
                        }}
                        className={`relative w-12 h-12 rounded-xl overflow-hidden border transition cursor-pointer ${
                          !loadedImage && selectedAvatar === imgUrl
                            ? 'border-gt-cyan ring-2 ring-gt-cyan'
                            : 'border-[#29384D] hover:border-gt-cyan/60'
                        }`}
                      >
                        <Image
                          src={imgUrl}
                          alt={`Ảnh gần đây ${idx + 1}`}
                          fill
                          sizes="48px"
                          unoptimized
                          className="object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Color Presets */}
              <div className="space-y-2.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-gray-400">
                  Màu nền chữ cái mặc định
                </div>

                {pendingPresetConfirm && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl border border-amber-400/50 bg-amber-500/10 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start gap-2 text-amber-200">
                      <AlertTriangle size={15} className="text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        Bạn đang sử dụng ảnh đại diện. Xác nhận thay thế bằng chữ cái màu{' '}
                        <strong>{pendingPresetConfirm.label}</strong>?
                      </span>
                    </div>
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setPendingPresetConfirm(null)}
                        className="px-3 py-1.5 rounded-lg border border-[#29384D] text-gray-200 hover:text-white font-mono text-[11px] cursor-pointer"
                      >
                        Giữ lại ảnh
                      </button>
                      <button
                        type="button"
                        onClick={confirmReplaceWithPreset}
                        className="px-3 py-1.5 rounded-lg bg-amber-400 text-black font-mono text-[11px] font-bold hover:brightness-110 cursor-pointer"
                      >
                        Xác nhận thay thế
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2.5">
                  {AVATAR_PRESETS.map((preset) => {
                    const active = !loadedImage && selectedAvatar === preset.className;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.label}
                        onClick={() => handlePresetSwatchClick(preset)}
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
              <div className="flex items-center gap-4 p-4 rounded-xl bg-[#0B1220] border border-[#18263B]">
                <UserAvatar
                  username={username}
                  avatarUrl={effectivePreviewAvatar}
                  avatarDecoration={selectedDecoration}
                  isPremium={isPremium}
                  size="xl"
                  shape="rounded"
                />
                <div className="min-w-0">
                  <div className="font-orbitron font-bold text-base text-white uppercase truncate">
                    {username}
                  </div>
                  <div className="font-mono text-xs text-gt-cyan mt-1 flex items-center gap-1.5">
                    <Sparkles size={13} className="shrink-0" />
                    <span className="truncate">
                      {AVATAR_DECORATIONS.find((d) => d.id === selectedDecoration)?.label || 'Không khung'}
                    </span>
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
                          : 'bg-[#0B1220] border-[#18263B] hover:border-[#29384D]'
                      }`}
                    >
                      <UserAvatar
                        username={username}
                        avatarUrl={effectivePreviewAvatar}
                        avatarDecoration={deco.id}
                        isPremium={isPremium}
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
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-[#18263B] bg-[#111C2E] shrink-0">
          <div>
            {(isAvatarImageUrl(currentAvatarUrl) || hasUploadedPhoto) && (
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
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              disabled={saving}
              onClick={handleRequestClose}
              className="px-4 py-2 rounded-lg border border-[#29384D] text-gray-300 hover:text-white font-mono text-xs transition cursor-pointer"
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

        {/* Unsaved Changes Confirmation Dialog Overlay */}
        {showDiscardConfirm && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="discard-avatar-title"
            className="absolute inset-0 z-20 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="w-full max-w-sm rounded-2xl bg-[#111C2E] border border-[#384C68] p-5 space-y-4 shadow-2xl">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-400 shrink-0">
                  <AlertTriangle size={18} />
                </div>
                <div className="space-y-1">
                  <h3 id="discard-avatar-title" className="font-orbitron text-sm font-bold text-white uppercase">
                    Bạn có thay đổi chưa lưu
                  </h3>
                  <p className="text-xs text-gray-300 leading-relaxed">
                    Nếu thoát bây giờ, ảnh và khung viền bạn vừa chỉnh sẽ không được áp dụng.
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 font-mono text-xs cursor-pointer"
                >
                  Bỏ thay đổi
                </button>
                <button
                  type="button"
                  onClick={() => setShowDiscardConfirm(false)}
                  className="px-3.5 py-2 rounded-lg border border-[#29384D] text-gray-200 hover:text-white font-mono text-xs cursor-pointer"
                >
                  Tiếp tục chỉnh sửa
                </button>
                <button
                  type="button"
                  onClick={() => void handleApplyChanges()}
                  className="px-4 py-2 rounded-lg bg-gt-cyan text-black font-orbitron font-bold text-xs uppercase hover:brightness-110 cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
