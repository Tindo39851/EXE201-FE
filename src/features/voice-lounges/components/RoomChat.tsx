'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Send, Smile, ChevronRight, Hash, ImagePlus, X, Pencil, Trash2, Check } from 'lucide-react';
import { getApiErrorMessage } from '@/services/api-client';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import type { ChatMessage } from '../types/voice.types';

const QUICK_EMOJIS = [
  '😂', '🔥', '👍', '❤️', '😭', '💀',
  '🎯', '⚔️', '👑', '🎮', '🏆', '😎',
  '🤝', '👀', '💯', '🎉', '😤', '🤯',
  '🙏', '✨', '🚀', '🛡️', '⚡', '👋',
];

const MAX_DIMENSION = 800;
const MAX_IMAGE_BYTES = 295_000;
const QUALITY_STEPS = [0.82, 0.7, 0.55, 0.4];

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.ceil((base64.length * 3) / 4);
}

async function compressImageToDataUrl(
  file: File
): Promise<{ dataUrl: string; sizeKb: number }> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    throw new Error('Chỉ hỗ trợ ảnh PNG, JPG, WEBP hoặc GIF.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc tệp ảnh đã chọn.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width || 1, img.height || 1));
    const targetWidth = Math.max(1, Math.round((img.width || 1) * scale));
    const targetHeight = Math.max(1, Math.round((img.height || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
    }

    ctx.fillStyle = '#111C2E';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    for (const quality of QUALITY_STEPS) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      const bytes = estimateDataUrlBytes(dataUrl);
      if (bytes <= MAX_IMAGE_BYTES) {
        return { dataUrl, sizeKb: Math.max(1, Math.round(bytes / 1024)) };
      }
    }

    throw new Error('Ảnh sau khi nén vẫn vượt quá giới hạn 300KB. Hãy chọn ảnh nhỏ hơn.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

interface RoomChatProps {
  messages: ChatMessage[];
  currentUserId?: string;
  canModerateMessages?: boolean;
  onSendMessage: (content: string, imageUrl?: string) => Promise<void>;
  onEditMessage?: (messageId: string, content: string) => Promise<void>;
  onDeleteMessage?: (messageId: string) => Promise<void>;
  onCollapse?: () => void;
}

export const RoomChat: React.FC<RoomChatProps> = ({
  messages,
  currentUserId,
  canModerateMessages = false,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onCollapse,
}) => {
  const [inputText, setInputText] = useState('');
  const [pendingImage, setPendingImage] = useState<{ dataUrl: string; sizeKb: number } | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emojiContainerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const previousLastMessageIdRef = useRef<string | undefined>(undefined);

  useBodyScrollLock(Boolean(lightboxImage));

  useEffect(() => {
    if (!showEmojiPicker) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (emojiContainerRef.current && !emojiContainerRef.current.contains(event.target as Node)) {
        setShowEmojiPicker(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showEmojiPicker]);

  useEffect(() => {
    if (!lightboxImage) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxImage(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [lightboxImage]);

  useEffect(() => {
    const lastMessageId = messages.at(-1)?.id;
    if (lastMessageId === previousLastMessageIdRef.current) return;

    const scrollArea = scrollAreaRef.current;
    if (scrollArea && shouldAutoScrollRef.current) {
      scrollArea.scrollTo({
        top: scrollArea.scrollHeight,
        behavior: previousLastMessageIdRef.current ? 'smooth' : 'auto',
      });
    }
    previousLastMessageIdRef.current = lastMessageId;
  }, [messages]);

  const handleChatScroll = () => {
    const scrollArea = scrollAreaRef.current;
    if (!scrollArea) return;
    const distanceFromBottom = scrollArea.scrollHeight - scrollArea.scrollTop - scrollArea.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 48;
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setSendError(null);
    setIsCompressing(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setPendingImage(compressed);
      inputRef.current?.focus();
    } catch (error) {
      setSendError(
        error instanceof Error ? error.message : 'Không thể xử lý ảnh vừa chọn.'
      );
    } finally {
      setIsCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if ((!trimmed && !pendingImage) || isSending || isCompressing) return;
    setIsSending(true);
    setSendError(null);
    try {
      await onSendMessage(trimmed, pendingImage?.dataUrl);
      setInputText('');
      setPendingImage(null);
      setShowEmojiPicker(false);
    } catch (error) {
      setSendError(getApiErrorMessage(error, 'Không thể gửi tin nhắn. Vui lòng thử lại.'));
    } finally {
      setIsSending(false);
    }
  };

  const handleSelectEmoji = (emoji: string) => {
    setInputText(prev => prev + emoji);
    inputRef.current?.focus();
  };

  const handleSaveEdit = async (e: React.FormEvent, messageId: string) => {
    e.preventDefault();
    const trimmed = editDraft.trim();
    if (!trimmed || !onEditMessage || isSavingEdit) return;
    setIsSavingEdit(true);
    setSendError(null);
    try {
      await onEditMessage(messageId, trimmed);
      setEditingId(null);
      setEditDraft('');
    } catch (error) {
      setSendError(getApiErrorMessage(error, 'Không thể sửa tin nhắn.'));
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDelete = async (messageId: string) => {
    if (!onDeleteMessage || isDeletingId) return;
    setIsDeletingId(messageId);
    setSendError(null);
    try {
      await onDeleteMessage(messageId);
      setConfirmDeleteId(null);
    } catch (error) {
      setSendError(getApiErrorMessage(error, 'Không thể xóa tin nhắn.'));
    } finally {
      setIsDeletingId(null);
    }
  };

  const canSend = (Boolean(inputText.trim()) || Boolean(pendingImage)) && !isSending && !isCompressing;

  return (
    <>
      <div className="w-full md:w-80 lg:w-96 bg-[#111C2E]/95 border-t md:border-t-0 md:border-l border-gray-800/80 flex flex-col h-full">
        {/* Chat Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800/80 bg-[#111C2E]">
          <div className="flex items-center gap-2 text-gray-200">
            <Hash className="w-4 h-4 text-gray-500" />
            <span className="font-mono text-xs uppercase tracking-wider font-semibold">
              Chat phòng
            </span>
          </div>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              title="Thu gọn khung chat"
              aria-label="Thu gọn khung chat"
              className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-gray-800/70 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Messages Scroll Area */}
        <div
          ref={scrollAreaRef}
          onScroll={handleChatScroll}
          className="flex-1 p-4 overflow-y-auto space-y-4 scrollbar-thin scrollbar-thumb-gray-800"
        >
          {messages.map(msg => {
            if (msg.isSystem) {
              return (
                <div
                  key={msg.id}
                  className="text-center text-[11px] font-mono text-gray-500 py-1 italic"
                >
                  {msg.content}
                </div>
              );
            }

            const hasValidImage = Boolean(msg.imageUrl?.startsWith('data:image/'));
            const isAuthor = Boolean(currentUserId && msg.authorId && currentUserId === msg.authorId);
            const canEdit = Boolean(isAuthor && onEditMessage && msg.content);
            const canDelete = Boolean((isAuthor || canModerateMessages) && onDeleteMessage);
            const isEditing = editingId === msg.id;

            return (
              <div key={msg.id} className="flex items-start gap-2.5 group relative">
                {/* Avatar circle */}
                <div className="w-7 h-7 rounded-full bg-cyan-950/60 border border-gt-cyan/40 text-gt-cyan flex items-center justify-center text-xs font-orbitron font-bold shrink-0 mt-0.5">
                  {msg.authorAvatarLetter || (msg.authorUsername || 'U')[0].toUpperCase()}
                </div>

                {/* Message details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <div className="flex items-baseline gap-1.5 min-w-0 flex-wrap">
                      <span className="font-orbitron font-bold text-xs text-gt-cyan tracking-wider">
                        {msg.authorUsername}
                      </span>
                      <span className="text-[10px] font-mono text-gray-500">
                        {msg.createdAt}
                      </span>
                      {msg.editedAt && (
                        <span className="text-[10px] font-mono text-gray-500 italic">
                          (đã sửa)
                        </span>
                      )}
                    </div>

                    {(canEdit || canDelete) && !isEditing && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                        {confirmDeleteId === msg.id ? (
                          <div className="flex items-center gap-1 bg-[#18263B] border border-rose-500/40 rounded px-1.5 py-0.5 font-mono text-[10px]">
                            <button
                              type="button"
                              disabled={isDeletingId === msg.id}
                              onClick={() => void handleConfirmDelete(msg.id)}
                              className="text-rose-400 hover:text-rose-300 font-bold cursor-pointer"
                            >
                              {isDeletingId === msg.id ? '...' : 'Xóa?'}
                            </button>
                            <span className="text-gray-600">·</span>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-gray-400 hover:text-white cursor-pointer"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteId(null);
                                  setEditingId(msg.id);
                                  setEditDraft(msg.content);
                                }}
                                aria-label="Sửa tin nhắn"
                                title="Sửa tin nhắn"
                                className="p-1 rounded text-gray-500 hover:text-gt-cyan hover:bg-gray-800/70 transition cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(null);
                                  setConfirmDeleteId(msg.id);
                                }}
                                aria-label="Xóa tin nhắn"
                                title="Xóa tin nhắn"
                                className="p-1 rounded text-gray-500 hover:text-rose-400 hover:bg-gray-800/70 transition cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <form onSubmit={(e) => void handleSaveEdit(e, msg.id)} className="mt-1 flex items-center gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        maxLength={1000}
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setEditingId(null);
                            setEditDraft('');
                          }
                        }}
                        className="flex-1 min-w-0 bg-[#18263B] border border-gt-cyan/60 rounded-lg px-2.5 py-1 text-xs text-white outline-none"
                      />
                      <button
                        type="submit"
                        disabled={isSavingEdit || !editDraft.trim()}
                        aria-label="Lưu tin nhắn"
                        className="p-1 rounded bg-gt-cyan/20 text-gt-cyan hover:bg-gt-cyan hover:text-black transition cursor-pointer disabled:opacity-40"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft('');
                        }}
                        aria-label="Hủy sửa"
                        className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    msg.content && (
                      <p className="text-xs text-gray-300 font-rajdhani font-medium leading-relaxed break-words">
                        {msg.content}
                      </p>
                    )
                  )}
                  {hasValidImage && msg.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setLightboxImage(msg.imageUrl!)}
                      className="mt-1.5 block rounded-lg overflow-hidden border border-gray-700/80 hover:border-gt-cyan/60 transition-colors cursor-zoom-in"
                      title="Bấm để phóng to ảnh"
                    >
                      <Image
                        src={msg.imageUrl}
                        alt="Ảnh trong khung chat"
                        width={260}
                        height={180}
                        unoptimized
                        className="max-h-48 w-auto object-contain bg-black/40"
                      />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Input Form */}
        <div ref={emojiContainerRef} className="relative p-3 border-t border-gray-800/80 bg-[#111C2E]">
          {showEmojiPicker && (
            <div
              role="dialog"
              aria-label="Chọn biểu tượng cảm xúc"
              className="absolute bottom-16 right-3 z-40 w-64 rounded-xl border border-gt-cyan/40 bg-[#111C2E] p-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.85)]"
            >
              <div className="text-[11px] font-mono text-gray-400 px-1 pb-2 mb-1.5 border-b border-gray-800">
                Chọn emoji
              </div>
              <div className="grid grid-cols-6 gap-1">
                {QUICK_EMOJIS.map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleSelectEmoji(emoji)}
                    className="h-9 rounded-lg flex items-center justify-center text-lg hover:bg-gray-800/80 active:scale-95 transition-all cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}

          {pendingImage && (
            <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-gt-cyan/30 bg-[#18263B] p-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Image
                  src={pendingImage.dataUrl}
                  alt="Ảnh xem trước"
                  width={44}
                  height={44}
                  unoptimized
                  className="w-11 h-11 rounded-lg object-cover border border-gray-700 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-white truncate">Ảnh đính kèm</div>
                  <div className="text-[11px] font-mono text-gray-400">{pendingImage.sizeKb} KB</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingImage(null)}
                aria-label="Xóa ảnh đính kèm"
                className="p-1 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-gray-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {sendError && <p role="alert" className="mb-2 text-[11px] text-rose-400">{sendError}</p>}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileChange}
            className="hidden"
          />

          <form onSubmit={handleSubmit} className="relative flex items-center">
            <input
              ref={inputRef}
              type="text"
              placeholder={isCompressing ? 'Đang nén ảnh...' : 'Nhập tin nhắn...'}
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              className="w-full bg-[#18263B] border border-gray-800 focus:border-gt-cyan/60 rounded-xl pl-4 pr-28 py-2.5 text-xs text-white placeholder-gray-500 font-rajdhani outline-none transition-colors"
            />
            <div className="absolute right-2 flex items-center gap-1">
              <button
                type="button"
                disabled={isCompressing}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Gửi ảnh"
                title="Gửi ảnh"
                className="p-1.5 rounded-lg text-gray-400 hover:text-gt-cyan hover:bg-gray-800/60 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowEmojiPicker(prev => !prev)}
                aria-expanded={showEmojiPicker}
                aria-label="Chọn emoji"
                title="Chọn emoji"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  showEmojiPicker
                    ? 'bg-gt-cyan/20 text-gt-cyan'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
                }`}
              >
                <Smile className="w-4 h-4" />
              </button>
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Gửi tin nhắn"
                title="Gửi tin nhắn"
                className="text-gt-cyan hover:text-[#22D3EE] p-1.5 rounded-lg hover:bg-cyan-950/40 transition-colors disabled:opacity-30 disabled:hover:text-gt-cyan cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Fullscreen Image Lightbox */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh phóng to"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Đóng ảnh"
            className="absolute top-5 right-5 p-2 rounded-full bg-gray-900/80 border border-gray-700 text-gray-300 hover:text-white hover:border-gt-cyan cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div onClick={e => e.stopPropagation()}>
            <Image
              src={lightboxImage}
              alt="Xem ảnh phóng to"
              width={1200}
              height={900}
              unoptimized
              className="max-h-[88vh] max-w-[92vw] w-auto h-auto rounded-xl object-contain border border-gray-700 shadow-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
};
