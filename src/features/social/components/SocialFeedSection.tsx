'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Heart, MessageSquare, Share2, Radio, TrendingUp, Send, Trash2, Check } from 'lucide-react';
import { useSocialFeed } from '../hooks/useSocialFeed';
import { socialService } from '../services/social.service';
import type { SocialComment } from '../types/social.types';
import { useAuth } from '@/contexts/AuthContext';
import { useAppState } from '@/contexts/AppStateContext';
import { UserAvatar } from '@/components/ui/UserAvatar';

const TABS = ['ALL', 'LFG', 'TOURNAMENT', 'RECRUIT', 'ACHIEVEMENT'];
const POST_TAGS = ['LFG', 'TOURNAMENT', 'RECRUIT', 'ACHIEVEMENT'] as const;

const TAB_LABELS: Record<string, string> = {
  ALL: 'Tất cả',
  LFG: 'Tìm đội',
  TOURNAMENT: 'Giải đấu',
  RECRUIT: 'Tuyển quân',
  ACHIEVEMENT: 'Thành tích',
};

const GAME_DISPLAY_NAMES: Record<string, string> = {
  valorant: 'Valorant',
  'league-of-legends': 'Liên Minh Huyền Thoại',
  'lien-quan': 'Liên Quân Mobile',
  'free-fire': 'Free Fire',
};

function matchesGameFilter(postGame?: string, filter?: string): boolean {
  if (!filter || filter === 'all') return true;
  const g = (postGame || '').toLowerCase();
  if (!g) return false;
  switch (filter) {
    case 'valorant':
      return g.includes('valorant') || /\bval\b/.test(g);
    case 'league-of-legends':
      return g.includes('league') || g.includes('lmht') || /\blol\b/.test(g) || g.includes('liên minh');
    case 'lien-quan':
      return g.includes('liên quân') || g.includes('lien quan') || g.includes('lien-quan') || /\baov\b/.test(g);
    case 'free-fire':
      return g.includes('free fire') || g.includes('free-fire') || /\bff\b/.test(g);
    default:
      return g.includes(filter.toLowerCase());
  }
}

function formatRelativeTimestamp(isoString?: string): string {
  if (!isoString) return '';
  const parsed = Date.parse(isoString);
  if (Number.isNaN(parsed)) return '';
  const diffSec = Math.floor((Date.now() - parsed) / 1000);
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} ngày trước`;
  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth} tháng trước`;
  const diffYear = Math.floor(diffDay / 365);
  return `${diffYear} năm trước`;
}

function resolveDisplayTime(serverTime?: string, createdAt?: string): string {
  const cleanServerTime = serverTime?.trim();
  if (cleanServerTime) return cleanServerTime;
  return formatRelativeTimestamp(createdAt);
}

interface SocialFeedSectionProps {
  selectedGameFilter?: string;
  embedded?: boolean;
}

export const SocialFeedSection: React.FC<SocialFeedSectionProps> = ({
  selectedGameFilter = 'all',
  embedded = false,
}) => {
  const {
    posts,
    onlinePlayers,
    trendingTags,
    activeTab,
    setActiveTab,
    toggleLike,
    createBroadcast,
    isPosting,
    isLoading,
    feedError,
    deletePost,
    refetch,
    pendingLikeIds,
  } = useSocialFeed();
  const { user } = useAuth();

  const {
    socialBroadcastText: broadcastText,
    setSocialBroadcastText: setBroadcastText,
  } = useAppState();
  const [openComments, setOpenComments] = useState<string | number | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, SocialComment[]>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [loadingComments, setLoadingComments] = useState<string | number | null>(null);
  const [postingComment, setPostingComment] = useState<string | number | null>(null);
  const [broadcastTag, setBroadcastTag] = useState<string>('LFG');
  const [broadcastGame, setBroadcastGame] = useState<string>('');
  const [copiedPostId, setCopiedPostId] = useState<string | number | null>(null);
  const [shareFallback, setShareFallback] = useState<{ postId: string | number; url: string } | null>(null);

  const visiblePosts = useMemo(
    () => posts.filter(p => matchesGameFilter(p.game, selectedGameFilter)),
    [posts, selectedGameFilter]
  );

  useEffect(() => {
    if (openComments === null) return;
    let cancelled = false;
    const refreshComments = async () => {
      try {
        const comments = await socialService.getComments(openComments);
        if (!cancelled) {
          setCommentsByPost(prev => ({ ...prev, [String(openComments)]: comments }));
        }
      } catch {
        // Keep the last successfully loaded comments if polling briefly fails.
      }
    };
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refreshComments();
    }, 30000);
    const onSocialUpdate = (event: Event) => {
      const detail = (event as CustomEvent<{ postId?: string }>).detail;
      if (!detail?.postId || detail.postId === String(openComments)) void refreshComments();
    };
    window.addEventListener('social:updated', onSocialUpdate);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('social:updated', onSocialUpdate);
    };
  }, [openComments]);

  const handleBroadcastSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastText.trim()) return;
    const effectiveGame =
      broadcastGame.trim() ||
      (selectedGameFilter !== 'all' ? GAME_DISPLAY_NAMES[selectedGameFilter] || '' : '');
    const ok = await createBroadcast(broadcastText, broadcastTag, effectiveGame);
    if (ok) {
      setBroadcastText('');
      setBroadcastGame('');
    }
  };

  const handleSharePost = async (postId: string | number) => {
    const shareUrl = `${window.location.origin}/social-feed?post=${encodeURIComponent(String(postId))}`;
    setShareFallback(null);
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopiedPostId(postId);
      window.setTimeout(() => {
        setCopiedPostId(prev => (prev === postId ? null : prev));
      }, 2000);
    } catch {
      setShareFallback({ postId, url: shareUrl });
    }
  };

  const handleToggleComments = async (postId: string | number) => {
    if (openComments === postId) {
      setOpenComments(null);
      return;
    }
    setOpenComments(postId);
    setLoadingComments(postId);
    try {
      const comments = await socialService.getComments(postId);
      setCommentsByPost(prev => ({ ...prev, [String(postId)]: comments }));
    } catch {
      alert('Không thể tải bình luận. Vui lòng thử lại.');
    } finally {
      setLoadingComments(null);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent, postId: string | number) => {
    e.preventDefault();
    const content = commentDrafts[String(postId)]?.trim();
    if (!content) return;
    setPostingComment(postId);
    try {
      const comment = await socialService.createComment(postId, content);
      setCommentsByPost(prev => ({
        ...prev,
        [String(postId)]: [...(prev[String(postId)] ?? []), comment],
      }));
      setCommentDrafts(prev => ({ ...prev, [String(postId)]: '' }));
      await refetch();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Không thể gửi bình luận.');
    } finally {
      setPostingComment(null);
    }
  };

  const composerForm = (
    <form onSubmit={e => void handleBroadcastSubmit(e)} className="bg-[#111C2E] border border-gt-border rounded-xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-xs font-bold text-amber-300 flex items-center gap-2 uppercase tracking-wider">
          <Radio size={14} className="text-amber-300" />
          Đăng tin tìm đồng đội / Chia sẻ
        </h3>
        {selectedGameFilter !== 'all' && (
          <span className="text-[11px] text-gt-cyan font-medium">
            {GAME_DISPLAY_NAMES[selectedGameFilter] || selectedGameFilter}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {POST_TAGS.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => setBroadcastTag(tag)}
            className={`text-[11px] px-2.5 py-1 border rounded-lg transition-all cursor-pointer ${
              broadcastTag === tag
                ? 'bg-gt-cyan text-black border-gt-cyan font-bold'
                : 'bg-[#0B1220] border-gt-border text-gt-text-dim hover:text-white'
            }`}
          >
            {TAB_LABELS[tag] || tag}
          </button>
        ))}
      </div>

      <input
        type="text"
        value={broadcastGame}
        onChange={(e) => setBroadcastGame(e.target.value)}
        maxLength={40}
        placeholder={
          selectedGameFilter !== 'all'
            ? `Mặc định: ${GAME_DISPLAY_NAMES[selectedGameFilter]}`
            : 'Tựa game (tùy chọn, vd: Valorant, Liên Quân...)'
        }
        className="w-full bg-[#0B1220] border border-gt-border px-3 py-2 text-xs text-white placeholder-gt-text-dim focus:border-gt-cyan focus:outline-none mb-2.5 rounded-lg transition-colors"
      />

      <textarea
        value={broadcastText}
        onChange={(e) => setBroadcastText(e.target.value)}
        className="w-full h-20 bg-[#0B1220] border border-gt-border p-3 text-sm text-white placeholder-gt-text-dim focus:border-gt-cyan focus:outline-none resize-none mb-3 rounded-lg transition-colors"
        placeholder={user ? 'Bạn đang tìm đồng đội, leo rank hay muốn chia sẻ gì hôm nay?' : 'Đăng nhập để đăng bài lên bảng tin...'}
      />

      <button
        type="submit"
        disabled={isPosting || !user}
        title={!user ? 'Vui lòng đăng nhập để đăng bài' : undefined}
        className="w-full bg-gt-cyan hover:bg-cyan-300 text-black text-xs uppercase py-2.5 rounded-xl font-bold tracking-wider transition-colors flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
      >
        <Send size={13} />
        <span>{isPosting ? 'Đang đăng bài...' : user ? 'Đăng bài viết' : 'Đăng nhập để đăng bài'}</span>
      </button>
    </form>
  );

  return (
    <div className="w-full text-gt-text">
      {/* Header & Filter Tabs */}
      <div className="mb-5 pb-3 border-b border-gt-border/70 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        {!embedded && (
          <div>
            <span className="text-gt-green text-xs font-semibold uppercase tracking-wider mb-1 block">
              Cộng đồng GameTrust
            </span>
            <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
              Bảng tin cộng đồng
              <Radio size={18} className="text-gt-magenta animate-pulse" />
            </h2>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`text-xs px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                activeTab === tab
                  ? 'bg-gt-cyan text-black border-gt-cyan font-bold'
                  : 'bg-[#111C2E] border-gt-border text-gt-text-dim hover:border-gt-cyan/50 hover:text-white'
              }`}
            >
              {TAB_LABELS[tab] || tab}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main Feed Column */}
        <div className={embedded ? 'w-full flex flex-col gap-4' : 'w-full lg:w-[68%] flex flex-col gap-4'}>
          {embedded && composerForm}

          {feedError && (
            <div role="alert" className="border border-rose-500/50 bg-rose-950/20 rounded-xl p-4 text-sm text-rose-300">
              <p>{feedError}</p>
              <button onClick={() => void refetch()} className="mt-2 underline cursor-pointer">
                Thử lại
              </button>
            </div>
          )}

          {isLoading && !feedError && (
            <div role="status" className="border border-gt-border bg-[#111C2E] rounded-xl p-6 text-center text-sm text-gt-text-dim">
              Đang tải bảng tin cộng đồng...
            </div>
          )}

          {!isLoading && !feedError && visiblePosts.length === 0 && (
            <div className="border border-gt-border bg-[#111C2E] rounded-xl p-8 text-center text-sm text-gt-text-dim">
              {selectedGameFilter !== 'all'
                ? `Chưa có bài viết nào cho ${GAME_DISPLAY_NAMES[selectedGameFilter] || selectedGameFilter}. Hãy là người đầu tiên đăng tin!`
                : 'Chưa có bài viết nào. Hãy là người đầu tiên chia sẻ với cộng đồng.'}
            </div>
          )}

          {visiblePosts.map((post) => (
            <div
              key={post.id}
              className="relative bg-[#111C2E] border border-gt-border/90 hover:border-gt-cyan/40 rounded-xl overflow-hidden p-5 transition-all duration-300 group"
            >
              <div className={`absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r ${post.bottomGradient} opacity-75`} />

              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start gap-3">
                  <UserAvatar
                    username={post.username}
                    avatarUrl={post.avatarUrl}
                    avatarDecoration={post.avatarDecoration}
                    fallbackClassName={post.avatarColor}
                    size="md"
                    shape="rounded"
                  />

                  <div className="flex flex-col">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white text-sm group-hover:text-gt-cyan transition-colors">
                        {post.username}
                      </span>
                      {post.timezone && post.timezone !== 'NOW' && (
                        <span className="text-xs text-gt-text-dim">[{post.timezone}]</span>
                      )}
                      <span className={`text-[10px] font-bold px-2 py-0.5 border rounded-md uppercase ${post.tagColor}`}>
                        {TAB_LABELS[post.tag] || post.tag}
                      </span>
                    </div>

                    {post.game && post.game !== 'Active' && (
                      <span className="text-xs text-gt-cyan/90 mt-0.5 font-medium">
                        {post.game}
                      </span>
                    )}
                  </div>
                </div>

                <span className="text-xs text-gt-text-dim whitespace-nowrap">
                  {resolveDisplayTime(post.time, post.createdAt)}
                </span>
              </div>

              <p className="text-sm text-gt-text mb-4 leading-relaxed pl-13">
                {post.content}
              </p>

              <div className="flex items-center gap-6 text-xs text-gt-text-dim pl-13 pt-2.5 border-t border-gt-border/40">
                <button
                  onClick={() => toggleLike(post.id)}
                  disabled={!user || pendingLikeIds.has(post.id)}
                  title={!user ? 'Đăng nhập để thích bài viết' : undefined}
                  className={`flex items-center gap-1.5 transition-colors cursor-pointer ${
                    post.liked ? 'text-gt-magenta' : 'hover:text-gt-magenta'
                  }`}
                >
                  <Heart size={14} className={post.liked ? 'fill-current' : ''} />
                  <span>{post.likes}</span>
                </button>

                <button onClick={() => void handleToggleComments(post.id)} className="flex items-center gap-1.5 hover:text-gt-cyan transition-colors cursor-pointer">
                  <MessageSquare size={14} />
                  <span>{post.comments} bình luận</span>
                </button>

                {user && (post.authorId === user.id || user.role === 'ADMIN') && (
                  <button
                    onClick={() => {
                      if (window.confirm('Bạn có chắc muốn xóa bài viết này?')) void deletePost(post.id);
                    }}
                    aria-label="Xóa bài viết"
                    title="Xóa bài viết"
                    className="flex items-center gap-1.5 hover:text-gt-red transition-colors cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleSharePost(post.id)}
                  className="flex items-center gap-1.5 hover:text-gt-green transition-colors ml-auto cursor-pointer"
                >
                  {copiedPostId === post.id ? (
                    <>
                      <Check size={14} className="text-gt-green" />
                      <span className="text-gt-green">Đã sao chép link</span>
                    </>
                  ) : (
                    <>
                      <Share2 size={14} />
                      <span>Chia sẻ</span>
                    </>
                  )}
                </button>
              </div>

              {shareFallback?.postId === post.id && (
                <div role="status" className="mt-3 pl-13">
                  <div className="bg-[#0B1220] border border-gt-yellow/50 rounded-lg p-2.5 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-gt-yellow">
                        Trình duyệt chặn tự động sao chép. Bạn hãy copy link bên dưới:
                      </span>
                      <button
                        type="button"
                        onClick={() => setShareFallback(null)}
                        className="text-xs text-gt-text-dim hover:text-white cursor-pointer"
                      >
                        Đóng
                      </button>
                    </div>
                    <input
                      type="text"
                      readOnly
                      value={shareFallback.url}
                      onFocus={(e) => e.currentTarget.select()}
                      className="w-full bg-[#111C2E] border border-gt-border px-2.5 py-1.5 text-xs text-gt-cyan rounded focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {openComments === post.id && (
                <div className="mt-4 border-t border-gt-border/50 pt-4 pl-13">
                  {loadingComments === post.id ? (
                    <p className="text-xs text-gt-text-dim">Đang tải bình luận...</p>
                  ) : (commentsByPost[String(post.id)] ?? []).length === 0 ? (
                    <p className="text-xs text-gt-text-dim">Chưa có bình luận nào.</p>
                  ) : (
                    <div className="mb-3 flex flex-col gap-2">
                      {(commentsByPost[String(post.id)] ?? []).map(comment => {
                        const commentTime = resolveDisplayTime(comment.time, comment.createdAt);
                        return (
                          <div key={comment.id} className="border-l-2 border-gt-cyan/50 pl-3 flex items-start gap-2.5">
                            <UserAvatar
                              username={comment.username}
                              avatarUrl={comment.avatarUrl}
                              avatarDecoration={comment.avatarDecoration}
                              size="xs"
                              shape="rounded"
                              className="mt-0.5"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-gt-cyan">{comment.username}</span>
                                {commentTime && (
                                  <span className="text-[11px] text-gt-text-dim">
                                    {commentTime}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-sm text-gt-text">{comment.content}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {user ? (
                    <form onSubmit={e => void handleCommentSubmit(e, post.id)} className="mt-3 flex gap-2">
                      <input
                        value={commentDrafts[String(post.id)] ?? ''}
                        onChange={e => setCommentDrafts(prev => ({ ...prev, [String(post.id)]: e.target.value }))}
                        maxLength={1000}
                        placeholder="Viết bình luận..."
                        className="min-w-0 flex-1 bg-[#0B1220] border border-gt-border rounded-lg px-3 py-2 text-xs text-white focus:border-gt-cyan focus:outline-none"
                      />
                      <button type="submit" disabled={postingComment === post.id} aria-label="Gửi bình luận" className="text-gt-cyan disabled:opacity-50 cursor-pointer">
                        <Send size={16} />
                      </button>
                    </form>
                  ) : (
                    <p className="mt-3 text-xs text-gt-text-dim">Đăng nhập để tham gia bình luận.</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Right Sidebar (Only on full /social-feed page) */}
        {!embedded && (
          <div className="w-full lg:w-[32%] flex flex-col gap-5">
            {composerForm}

            {/* COMMUNITY PLAYERS */}
            <div className="bg-[#111C2E] border border-gt-border rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-gt-border/70">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-gt-green animate-pulse shadow-[0_0_8px_#22C55E]" />
                  <span className="text-xs text-gt-text-dim uppercase tracking-wider font-semibold">
                    Thành viên hoạt động
                  </span>
                </div>
                <span className="text-gt-cyan font-bold text-xs">{onlinePlayers.length} người</span>
              </div>

              <div className="flex flex-col divide-y divide-gt-border/30">
                {onlinePlayers.map((player, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2 group hover:bg-[#18263B] px-1 rounded transition-colors">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-5 h-5 rounded border ${player.color} bg-gt-bg flex items-center justify-center font-bold text-[10px]`}>
                        {player.initial}
                      </div>
                      <span className="text-xs text-white group-hover:text-gt-cyan transition-colors">{player.username}</span>
                      <span className="text-[10px] text-gt-text-dim px-1.5 border border-gt-border rounded">{player.tag}</span>
                    </div>
                    <div className="w-1.5 h-1.5 rounded-full bg-gt-green" />
                  </div>
                ))}
                {onlinePlayers.length === 0 && (
                  <p className="py-3 text-xs text-gt-text-dim">Chưa có thành viên online.</p>
                )}
              </div>
            </div>

            {/* TRENDING */}
            <div className="bg-[#111C2E] border border-gt-border rounded-xl p-4 sm:p-5">
              <h3 className="text-xs font-bold text-gt-magenta mb-3.5 flex items-center gap-1.5 uppercase tracking-wider">
                <TrendingUp size={14} /> Xu hướng nổi bật
              </h3>
              <div className="flex flex-col gap-2.5 text-xs">
                {trendingTags.map((tag, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const hash = tag.tag.startsWith('#') ? tag.tag : `#${tag.tag}`;
                      if (!broadcastText.includes(hash)) {
                        setBroadcastText(broadcastText ? `${broadcastText} ${hash}` : `${hash} `);
                      }
                    }}
                    className="flex items-center justify-between w-full text-left group cursor-pointer hover:translate-x-1 transition-transform"
                  >
                    <span className={`${tag.color} transition-colors font-semibold`}>{tag.tag}</span>
                    <span className="text-gt-text-dim text-[11px]">#{idx + 1} ({tag.count})</span>
                  </button>
                ))}
                {trendingTags.length === 0 && (
                  <p className="text-xs text-gt-text-dim">Thẻ xu hướng sẽ xuất hiện khi có bài viết mới.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
