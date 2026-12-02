'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bot,
  Crown,
  Loader2,
  LockKeyhole,
  MessageSquarePlus,
  PanelLeft,
  PanelRight,
  Radio,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import { PremiumModal } from '@/components/ui/PremiumModal';
import { useAuth } from '@/contexts/AuthContext';
import { getApiErrorMessage } from '@/services/api-client';
import { aiChatService } from '@/features/ai-chat/services/ai-chat.service';
import { SafeMarkdown } from '@/features/ai-chat/components/SafeMarkdown';
import type {
  AiChatMessage,
  AiStatusResponse,
  AiRoomRecommendation,
} from '@/features/ai-chat/types/ai-chat.types';

interface AiChatSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: AiChatMessage[];
}

const WELCOME_MESSAGE: AiChatMessage = {
  role: 'assistant',
  content:
    'Chào bạn! Mình là trợ lý huấn luyện GameTrust. Bạn có thể hỏi về chiến thuật leo rank, chọn tướng/vũ khí, xử lý kèo đấu, luyện phản xạ hoặc tìm phòng Voice phù hợp.',
};

const SUGGESTIONS = [
  'Lập kế hoạch luyện Valorant 7 ngày cho người mới',
  'Làm sao giữ tâm lý ổn định khi đồng đội mất bình tĩnh?',
  'Gợi ý cách chia vai trò cho đội 5 người đánh giải',
  'So sánh kèo đấu đường trên trong LMHT và cách đi đường an toàn',
];

const COACH_GAMES = [
  'Valorant',
  'Liên Minh Huyền Thoại',
  'Liên Quân Mobile',
  'Free Fire',
];

const COACH_RANKS = [
  'Tất cả rank',
  'Sắt / Đồng',
  'Bạc / Vàng',
  'Bạch Kim / Lục Bảo',
  'Kim Cương',
  'Cao Thủ / Bất Tử',
  'Thách Đấu / Tỏa Sáng',
];

function createNewSession(): AiChatSession {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? `session_${crypto.randomUUID().slice(0, 8)}`
      : `session_${Date.now()}`;
  return {
    id,
    title: 'Cuộc trò chuyện mới',
    updatedAt: new Date().toISOString(),
    messages: [WELCOME_MESSAGE],
  };
}

function buildSessionTitle(messages: AiChatMessage[]): string {
  const firstUser = messages.find(m => m.role === 'user' && m.content.trim().length > 0);
  if (!firstUser) return 'Cuộc trò chuyện mới';
  const clean = firstUser.content.trim();
  return clean.length > 36 ? `${clean.slice(0, 36)}...` : clean;
}

function detectMentionedGame(text: string): string | null {
  const normalized = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();

  const matches: string[] = [];
  if (/\b(valorant|valo)\b/.test(normalized)) {
    matches.push('Valorant');
  }
  if (/\b(lmht|lol|league of legends|lien minh(?: huyen thoai)?)\b/.test(normalized)) {
    matches.push('Liên Minh Huyền Thoại');
  }
  if (/\b(lien quan(?: mobile)?|aov|arena of valor|lqm)\b/.test(normalized)) {
    matches.push('Liên Quân Mobile');
  }
  if (/\b(free\s*fire|freefire)\b/.test(normalized)) {
    matches.push('Free Fire');
  }
  return matches.length === 1 ? matches[0] : null;
}

export default function AiChatPage() {
  const { user, loading: authLoading } = useAuth();
  const [sessions, setSessions] = useState<AiChatSession[]>(() => [createNewSession()]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [sessionSearch, setSessionSearch] = useState('');
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [status, setStatus] = useState<AiStatusResponse | null>(null);
  const [premiumOpen, setPremiumOpen] = useState(false);

  // Right panel coaching context
  const [coachGame, setCoachGame] = useState('Valorant');
  const [coachRank, setCoachRank] = useState('Kim Cương');
  const [coachRole, setCoachRole] = useState('Flex');
  const [attachContext, setAttachContext] = useState(true);

  const messagePanelRef = useRef<HTMLDivElement>(null);
  const hasAiAccess = Boolean(user?.isPremium || user?.role === 'ADMIN');

  // Hydrate multi-session chat history from localStorage cleanly
  useEffect(() => {
    const storageKey = user ? `gametrust_ai_sessions_${user.id}` : 'gametrust_ai_sessions_guest';
    const timeout = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSessions(parsed);
            setActiveSessionId(parsed[0].id);
            return;
          }
        }
      } catch {
        // fallback to default session
      }
      const fresh = createNewSession();
      setSessions([fresh]);
      setActiveSessionId(fresh.id);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [user]);

  const persistSessions = useCallback(
    (nextSessions: AiChatSession[]) => {
      const storageKey = user ? `gametrust_ai_sessions_${user.id}` : 'gametrust_ai_sessions_guest';
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(nextSessions));
      } catch {
        // ignore storage quota issues
      }
    },
    [user]
  );

  useEffect(() => {
    if (!hasAiAccess) return;
    const timeout = window.setTimeout(() => {
      void aiChatService
        .getStatus()
        .then(setStatus)
        .catch(() => setStatus(null));
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [hasAiAccess]);

  const activeSession = useMemo(() => {
    return sessions.find(s => s.id === activeSessionId) ?? sessions[0];
  }, [sessions, activeSessionId]);

  const filteredSessions = useMemo(() => {
    const q = sessionSearch.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(s => s.title.toLowerCase().includes(q));
  }, [sessions, sessionSearch]);

  const latestRecommendations = useMemo<AiRoomRecommendation[]>(() => {
    if (!activeSession) return [];
    for (let i = activeSession.messages.length - 1; i >= 0; i--) {
      const recs = activeSession.messages[i].recommendations;
      if (recs && recs.length > 0) return recs;
    }
    return [];
  }, [activeSession]);

  useEffect(() => {
    const panel = messagePanelRef.current;
    if (panel) panel.scrollTop = panel.scrollHeight;
  }, [activeSession?.messages.length, sending]);

  const visibleStatus = hasAiAccess ? status : null;

  const handleCreateNewSession = () => {
    const fresh = createNewSession();
    const next = [fresh, ...sessions];
    setSessions(next);
    setActiveSessionId(fresh.id);
    setChatError(null);
    persistSessions(next);
  };

  const handleDeleteSession = (id: string) => {
    const remaining = sessions.filter(s => s.id !== id);
    if (remaining.length === 0) {
      const fresh = createNewSession();
      setSessions([fresh]);
      setActiveSessionId(fresh.id);
      persistSessions([fresh]);
      return;
    }
    setSessions(remaining);
    if (activeSession?.id === id) {
      setActiveSessionId(remaining[0].id);
    }
    persistSessions(remaining);
  };

  const handleResetActiveSession = () => {
    if (!activeSession) return;
    const updated = sessions.map(s =>
      s.id === activeSession.id
        ? {
            ...s,
            title: 'Cuộc trò chuyện mới',
            updatedAt: new Date().toISOString(),
            messages: [WELCOME_MESSAGE],
          }
        : s
    );
    setSessions(updated);
    setChatError(null);
    persistSessions(updated);
  };

  const sendMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    const rawContent = input.trim();
    if (!rawContent || sending || !hasAiAccess || !activeSession) return;

    const userDisplayMessage: AiChatMessage = { role: 'user', content: rawContent };
    const updatedMessages = [...activeSession.messages, userDisplayMessage].slice(-20);
    const updatedSession: AiChatSession = {
      ...activeSession,
      title: buildSessionTitle(updatedMessages),
      updatedAt: new Date().toISOString(),
      messages: updatedMessages,
    };

    const nextSessions = sessions.map(s => (s.id === activeSession.id ? updatedSession : s));
    setSessions(nextSessions);
    persistSessions(nextSessions);
    setInput('');
    setChatError(null);
    setSending(true);

    try {
      const apiMessages = updatedMessages.map((msg, idx) => {
        if (attachContext && idx === updatedMessages.length - 1 && msg.role === 'user') {
          const mentionedGame = detectMentionedGame(msg.content);
          if (mentionedGame === null || mentionedGame === coachGame) {
            return {
              ...msg,
              content: `[Hồ sơ tham khảo (chỉ áp dụng nếu liên quan trực tiếp đến câu hỏi): Game ${coachGame}, Rank ${coachRank}, Vai trò ${coachRole.trim() || 'Flex'}]\n${msg.content}`,
            };
          }
        }
        return msg;
      });

      const response = await aiChatService.chat(apiMessages);
      const replyMessage: AiChatMessage = {
        role: 'assistant',
        content: response.reply,
        recommendations: response.recommendations ?? [],
      };

      setSessions(current => {
        const finalSessions = current.map(s =>
          s.id === activeSession.id
            ? {
                ...s,
                updatedAt: new Date().toISOString(),
                messages: [...s.messages, replyMessage].slice(-20),
              }
            : s
        );
        persistSessions(finalSessions);
        return finalSessions;
      });
      setStatus(prev => ({
        configured: true,
        model: response.model,
        webSearchEnabled: prev?.webSearchEnabled,
        dailyLimit: response.dailyLimit ?? prev?.dailyLimit,
        remainingToday: response.remainingToday ?? prev?.remainingToday,
        usedToday:
          response.dailyLimit !== undefined && response.remainingToday !== undefined
            ? response.dailyLimit - response.remainingToday
            : prev?.usedToday,
      }));
    } catch (requestError) {
      setChatError(
        getApiErrorMessage(requestError, 'Không thể kết nối AI Coach. Vui lòng kiểm tra lại cấu hình.')
      );
    } finally {
      setSending(false);
    }
  };

  const dynamicTemplates = [
    `Lộ trình leo rank 7 ngày cho vị trí ${coachRole || 'Flex'} trong ${coachGame} (${coachRank})`,
    `Những lỗi hay gặp nhất của rank ${coachRank} khi chơi ${coachGame} và cách sửa`,
    `Cách phối hợp giao tiếp team 5 người hiệu quả trong ${coachGame}`,
  ];

  return (
    <div className="h-screen bg-[#0B1220] text-gt-text flex flex-col font-sans overflow-hidden selection:bg-gt-cyan selection:text-black">
      <Navbar />
      <PremiumModal isOpen={premiumOpen} onClose={() => setPremiumOpen(false)} />

      {/* Full-Viewport 3-Column Workspace */}
      <div className="flex-1 pt-16 flex min-h-0 overflow-hidden">
        {/* LEFT SIDEBAR: Chat History Sessions */}
        {showLeftSidebar && (
          <aside className="w-64 lg:w-72 shrink-0 border-r border-gray-800 bg-[#0B1220] flex flex-col min-h-0">
            <div className="p-3 border-b border-gray-800 space-y-2.5">
              <button
                type="button"
                onClick={handleCreateNewSession}
                className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-gt-primary text-white hover:bg-blue-500 text-xs font-semibold transition-colors cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>Cuộc trò chuyện mới</span>
              </button>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={sessionSearch}
                  onChange={e => setSessionSearch(e.target.value)}
                  placeholder="Tìm lịch sử chat..."
                  aria-label="Tìm lịch sử chat"
                  className="w-full bg-[#111C2E] border border-gray-800 focus:border-gt-cyan rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                Lịch sử trò chuyện ({filteredSessions.length})
              </div>
              {filteredSessions.map(session => {
                const isActive = activeSession?.id === session.id;
                return (
                  <div
                    key={session.id}
                    className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-colors ${
                      isActive
                        ? 'bg-gt-cyan/10 border-gt-cyan/40 text-white'
                        : 'bg-transparent border-transparent text-gray-400 hover:bg-white/[0.03] hover:text-gray-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSessionId(session.id);
                        setChatError(null);
                      }}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <div className="text-xs font-semibold truncate">{session.title}</div>
                      <div className="text-[10px] text-gray-500 mt-0.5 tabular-nums">
                        {session.messages.length} tin nhắn
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSession(session.id)}
                      aria-label="Xóa cuộc trò chuyện"
                      title="Xóa cuộc trò chuyện"
                      className="opacity-0 group-hover:opacity-100 p-1 rounded text-gray-500 hover:text-rose-400 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* CENTER COLUMN: Main Chat Area + Composer Suggestions */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#0B1220]">
          {/* Compact Top Toolbar */}
          <header className="h-12 shrink-0 px-4 border-b border-gray-800 bg-[#0B1220] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setShowLeftSidebar(prev => !prev)}
                title={showLeftSidebar ? 'Ẩn lịch sử chat' : 'Hiện lịch sử chat'}
                aria-label="Bật tắt lịch sử chat"
                className="p-1.5 rounded-lg border border-gray-800 text-gray-400 hover:text-white hover:border-gray-600 cursor-pointer"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
              <div className="w-7 h-7 rounded-lg border border-gt-cyan/50 bg-gt-cyan/10 flex items-center justify-center text-gt-cyan shrink-0">
                <Bot size={16} />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">
                  {activeSession?.title || 'AI Coach'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {visibleStatus?.remainingToday !== undefined &&
                visibleStatus?.dailyLimit !== undefined && (
                  <div
                    className={`hidden md:flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] tabular-nums ${
                      visibleStatus.remainingToday <= 10
                        ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                        : 'border-gray-800 bg-[#111C2E] text-gray-300'
                    }`}
                    title="Số lượt hỏi AI Coach còn lại hôm nay"
                  >
                    <span>
                      Còn {visibleStatus.remainingToday}/{visibleStatus.dailyLimit} lượt
                    </span>
                  </div>
                )}

              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-gray-800 bg-[#111C2E] text-[11px] text-gray-300">
                <span
                  className={`w-2 h-2 rounded-full ${
                    visibleStatus?.configured ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                <span>
                  {visibleStatus
                    ? visibleStatus.configured
                      ? `Trực tuyến · ${visibleStatus.model}`
                      : 'Chưa cấu hình API key'
                    : 'AI Coach'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleResetActiveSession}
                title="Làm mới đoạn chat hiện tại"
                aria-label="Làm mới đoạn chat hiện tại"
                className="p-1.5 rounded-lg border border-gray-800 text-gray-400 hover:text-rose-400 hover:border-rose-500/40 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowRightPanel(prev => !prev)}
                title={showRightPanel ? 'Ẩn bảng dữ liệu hỗ trợ' : 'Hiện bảng dữ liệu hỗ trợ'}
                aria-label="Bật tắt bảng dữ liệu hỗ trợ"
                className="p-1.5 rounded-lg border border-gray-800 text-gray-400 hover:text-white hover:border-gray-600 cursor-pointer"
              >
                <PanelRight className="w-4 h-4" />
              </button>
            </div>
          </header>

          {!authLoading && !user ? (
            <div className="flex-1 flex items-center justify-center p-8 text-center">
              <div className="max-w-md space-y-3">
                <ShieldCheck size={44} className="mx-auto text-gt-cyan" />
                <h2 className="text-xl font-bold text-white">Đăng nhập để sử dụng AI Coach</h2>
                <p className="text-gray-400 text-sm">
                  Hãy đăng nhập bằng tài khoản GameTrust ở thanh điều hướng phía trên để bắt đầu trò chuyện cùng AI Coach.
                </p>
              </div>
            </div>
          ) : !authLoading && user && !hasAiAccess ? (
            <div className="flex-1 flex items-center justify-center p-8 text-center">
              <div className="max-w-lg rounded-2xl border border-yellow-400/50 bg-yellow-400/5 p-8 shadow-xl">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-yellow-400/70 bg-yellow-400/10 text-yellow-400">
                  <LockKeyhole size={28} />
                </div>
                <div className="mb-2 flex items-center justify-center gap-2 text-yellow-300">
                  <Crown size={18} />
                  <span className="text-xs font-bold uppercase tracking-widest">Đặc quyền Premium</span>
                </div>
                <h2 className="text-xl font-bold text-white mb-3">AI Coach chỉ dành cho hội viên Premium</h2>
                <p className="mb-6 text-sm leading-relaxed text-gray-300">
                  Nâng cấp gói GameTrust Premium để mở khóa trợ lý chiến thuật, gợi ý phòng theo mô tả và AI Coach với hạn mức 100 lượt hỏi/ngày (tối đa 6 lượt/phút, tự làm mới mỗi ngày).
                </p>
                <button
                  type="button"
                  onClick={() => setPremiumOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 text-xs font-bold text-black hover:bg-yellow-300 transition-colors cursor-pointer"
                >
                  <Crown size={16} /> Nâng cấp Premium ngay
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Scrollable Messages */}
              <div ref={messagePanelRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
                {(activeSession?.messages ?? [WELCOME_MESSAGE]).map((message, index) => (
                  <div key={`${message.role}-${index}`} className="space-y-3">
                    <div
                      className={`flex gap-3 ${
                        message.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {message.role === 'assistant' && (
                        <div className="shrink-0 w-8 h-8 rounded-lg border border-gt-cyan/50 bg-gt-cyan/10 flex items-center justify-center text-gt-cyan">
                          <Bot size={16} />
                        </div>
                      )}
                      <div
                        className={`max-w-[82%] px-4 py-3 rounded-2xl leading-relaxed text-sm ${
                          message.role === 'user'
                            ? 'bg-gt-cyan text-black font-semibold whitespace-pre-wrap'
                            : 'bg-[#111C2E] border border-gray-800 text-gray-100'
                        }`}
                      >
                        {message.role === 'assistant' ? (
                          <SafeMarkdown content={message.content} />
                        ) : (
                          message.content
                        )}
                      </div>
                      {message.role === 'user' && (
                        <div className="shrink-0 w-8 h-8 rounded-lg border border-gt-magenta/50 bg-gt-magenta/10 flex items-center justify-center text-gt-magenta">
                          <User size={16} />
                        </div>
                      )}
                    </div>

                    {message.recommendations && message.recommendations.length > 0 && (
                      <div className="ml-11 grid gap-3 sm:grid-cols-2 max-w-2xl">
                        {message.recommendations.map(room => (
                          <article key={room.id} className="rounded-xl border border-gt-cyan/30 bg-[#0B121D] p-3.5 text-sm">
                            <div className="font-bold text-white">{room.roomName}</div>
                            <div className="mt-1 text-xs text-gray-400">
                              {room.gameName} · {room.rankRequirement} · {room.playMode}
                            </div>
                            <div className="mt-1 text-xs text-emerald-400 font-medium tabular-nums">
                              {room.onlineCount}/{room.capacity} người · còn {room.availableSlots} chỗ
                            </div>
                            <Link
                              href={room.joinUrl}
                              className="mt-2.5 inline-flex rounded-lg bg-gt-cyan px-3 py-1.5 text-xs font-bold text-black hover:bg-cyan-300"
                            >
                              Vào phòng
                            </Link>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {sending && (
                  <div className="flex items-center gap-3 text-gray-400">
                    <div className="w-8 h-8 rounded-lg border border-gt-cyan/50 bg-gt-cyan/10 flex items-center justify-center text-gt-cyan">
                      <Loader2 size={16} className="animate-spin" />
                    </div>
                    <span className="text-xs">AI Coach đang phân tích và trả lời...</span>
                  </div>
                )}
              </div>

              {/* Bottom Composer + Integrated Suggestions */}
              <div className="shrink-0 border-t border-gray-800 bg-[#0B1220] px-4 py-3 space-y-2.5">
                {chatError && (
                  <div role="alert" className="px-3.5 py-2 border border-rose-500/40 bg-rose-950/30 text-rose-300 text-xs rounded-xl">
                    {chatError}
                  </div>
                )}

                {/* Suggestion Chips right above composer */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  {SUGGESTIONS.map(suggestion => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setInput(suggestion)}
                      disabled={!hasAiAccess || sending}
                      className="shrink-0 px-3 py-1 rounded-full border border-gray-800 hover:border-gt-cyan/60 bg-[#111C2E] hover:bg-gt-cyan/10 text-[11px] text-gray-300 hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>

                <form onSubmit={sendMessage} className="flex gap-2.5 items-end">
                  <textarea
                    value={input}
                    onChange={(event) => setInput(event.target.value.slice(0, 4000))}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        event.currentTarget.form?.requestSubmit();
                      }
                    }}
                    placeholder="Hỏi AI Coach về chiến thuật, vai trò, combo hoặc tìm phòng Voice..."
                    rows={2}
                    disabled={!hasAiAccess || sending}
                    className="flex-1 resize-none bg-[#111C2E] border border-gray-800 focus:border-gt-cyan outline-none rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-gray-500 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!hasAiAccess || sending || !input.trim()}
                    className="h-11 px-4 bg-gt-primary text-white flex items-center justify-center gap-1.5 rounded-xl hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-semibold text-xs cursor-pointer"
                    title="Gửi tin nhắn"
                  >
                    {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                    <span className="hidden sm:inline">Gửi</span>
                  </button>
                </form>
              </div>
            </>
          )}
        </main>

        {/* RIGHT SIDEBAR: Dedicated Helpful Coaching Context & Data Panel */}
        {showRightPanel && (
          <aside className="hidden md:flex w-72 xl:w-80 shrink-0 border-l border-gray-800 bg-[#0B1220] flex-col min-h-0 overflow-y-auto p-4 space-y-5">
            {/* Training Context */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gt-cyan">
                <SlidersHorizontal className="w-4 h-4" />
                <span>Ngữ cảnh huấn luyện</span>
              </div>

              <div className="space-y-2.5 bg-[#111C2E] border border-gray-800 rounded-xl p-3.5 text-xs">
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">Tựa game</label>
                  <select
                    value={coachGame}
                    onChange={e => setCoachGame(e.target.value)}
                    className="w-full bg-[#0B1220] border border-gray-800 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-gt-cyan"
                  >
                    {COACH_GAMES.map(g => (
                      <option key={g} value={g} className="bg-[#111C2E]">
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">Bậc Rank hiện tại</label>
                  <select
                    value={coachRank}
                    onChange={e => setCoachRank(e.target.value)}
                    className="w-full bg-[#0B1220] border border-gray-800 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-gt-cyan"
                  >
                    {COACH_RANKS.map(r => (
                      <option key={r} value={r} className="bg-[#111C2E]">
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">Vai trò / Vị trí</label>
                  <input
                    type="text"
                    value={coachRole}
                    onChange={e => setCoachRole(e.target.value)}
                    maxLength={40}
                    placeholder="VD: Rừng, Mid, Duelist..."
                    className="w-full bg-[#0B1220] border border-gray-800 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-gt-cyan"
                  />
                </div>

                <label className="flex items-center gap-2 pt-1 cursor-pointer text-gray-300">
                  <input
                    type="checkbox"
                    checked={attachContext}
                    onChange={e => setAttachContext(e.target.checked)}
                    className="rounded accent-gt-cyan cursor-pointer"
                  />
                  <span>Tự đính kèm vào câu hỏi</span>
                </label>
              </div>
            </div>

            {/* Quick Role Templates */}
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-gray-300">
                Mẫu phân tích nhanh
              </div>
              <div className="space-y-2">
                {dynamicTemplates.map(prompt => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={!hasAiAccess || sending}
                    onClick={() => setInput(prompt)}
                    className="w-full text-left p-2.5 rounded-xl border border-gray-800 hover:border-gt-cyan/60 bg-[#111C2E] hover:bg-gt-cyan/5 text-xs text-gray-300 hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {/* Suggested Rooms from Latest AI Reply */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-300">
                <Radio className="w-3.5 h-3.5 text-emerald-400" />
                <span>Phòng Voice gợi ý</span>
              </div>

              {latestRecommendations.length === 0 ? (
                <div className="p-3.5 rounded-xl border border-dashed border-gray-800 bg-[#111C2E]/50 text-xs text-gray-500">
                  Thử hỏi AI Coach: &ldquo;Tìm giúp tôi phòng {coachGame} {coachRank}&rdquo; để xem phòng đang mở phù hợp.
                </div>
              ) : (
                <div className="space-y-2">
                  {latestRecommendations.map(room => (
                    <Link
                      key={room.id}
                      href={room.joinUrl}
                      className="block p-3 rounded-xl border border-gt-cyan/30 bg-[#111C2E] hover:border-gt-cyan transition-colors"
                    >
                      <div className="text-xs font-bold text-white truncate">{room.roomName}</div>
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        {room.gameName} · {room.rankRequirement}
                      </div>
                      <div className="text-[11px] text-emerald-400 mt-1 font-medium tabular-nums">
                        {room.onlineCount}/{room.capacity} người · Vào phòng →
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
