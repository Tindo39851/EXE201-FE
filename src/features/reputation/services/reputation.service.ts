import { apiClient, getApiErrorMessage, getApiErrorStatus } from '@/services/api-client';
import type {
  PlatformMetrics,
  ReputationReport,
  ReputationReview,
  TopRepPlayer,
  MyReputationSummary,
  CreateReviewDto,
  CreateReportDto,
} from '../types/reputation.types';

const MOCK_METRICS: PlatformMetrics = {
  avgRepScore: 9.1,
  squadsFormed: 62100,
  activeNow: 1203,
  totalSessions: 284103,
  toxicityRate: 0.4,
  successRate: 97.8,
};

const MOCK_REPORTS: ReputationReport[] = [
  { id: '#RPT_1041', type: 'TOXICITY', user: 'AXIOM_V5', status: 'TEMP BANNED', badgeColor: 'red' },
  { id: '#RPT_1040', type: 'AFK', user: 'NULL_FEED', status: 'PENDING', badgeColor: 'yellow' },
  { id: '#RPT_1039', type: 'CHEATING', user: 'BOT_WAVE1', status: 'CONFIRMED', badgeColor: 'red' },
  { id: '#RPT_1038', type: 'SMURFING', user: 'SMURF_X18', status: 'MONITOR', badgeColor: 'cyan' },
];

const MOCK_REVIEWS: ReputationReview[] = [
  { id: 'rev_1', user: 'AXIOM_V', stars: 5, quote: "Best IGL I've squadded with on this platform. Clear, calm, wins.", author: 'NULLSHIFT', time: '1h ago', badge: 'Small Team', badgeColor: 'cyan' },
  { id: 'rev_2', user: 'CR4WLER', stars: 5, quote: 'Challenger jungler carrying comms constantly. Highly recommend duoing.', author: 'VECTOR_X', time: '3h ago', badge: 'Clutch Player', badgeColor: 'magenta' },
  { id: 'rev_3', user: 'SYNAPSE', stars: 4, quote: 'Great rotation awareness, a bit passive in lane but good overall.', author: 'GHOST_RIG', time: '5h ago', badge: 'Team Player', badgeColor: 'green' },
];

const MOCK_TOP_PLAYERS: TopRepPlayer[] = [
  { rank: 1, name: 'AXIOM_V', game: 'Valorant', tier: 'Radiant', rep: '9.9', color: 'text-gt-cyan' },
  { rank: 2, name: 'NULLSHIFT', game: 'Liên Quân', tier: 'Thách Đấu', rep: '9.8', color: 'text-gt-green' },
  { rank: 3, name: 'CR4WLER', game: 'League of Legends', tier: 'Challenger', rep: '9.7', color: 'text-gt-blue' },
  { rank: 4, name: 'VECTOR_X', game: 'Free Fire', tier: 'Grandmaster', rep: '9.6', color: 'text-gt-purple' },
];

export const reputationService = {
  async getMetrics(): Promise<PlatformMetrics> {
    try {
      const response = await apiClient.get<PlatformMetrics>('/reputation/metrics');
      return response.data;
    } catch {
      return MOCK_METRICS;
    }
  },

  async getReports(): Promise<ReputationReport[]> {
    try {
      const response = await apiClient.get<ReputationReport[]>('/reputation/reports');
      return response.data;
    } catch {
      return MOCK_REPORTS;
    }
  },

  async getReviews(): Promise<ReputationReview[]> {
    try {
      const response = await apiClient.get<ReputationReview[]>('/reputation/reviews');
      return response.data;
    } catch {
      return MOCK_REVIEWS;
    }
  },

  async getTopPlayers(): Promise<TopRepPlayer[]> {
    try {
      const response = await apiClient.get<TopRepPlayer[]>('/reputation/top-players');
      return response.data;
    } catch {
      return MOCK_TOP_PLAYERS;
    }
  },

  async getMyReputation(): Promise<MyReputationSummary | null> {
    try {
      const response = await apiClient.get<MyReputationSummary>('/reputation/me');
      return response.data;
    } catch {
      return null;
    }
  },

  async submitReview(dto: CreateReviewDto): Promise<ReputationReview> {
    try {
      const response = await apiClient.post<ReputationReview>('/reputation/reviews', dto);
      return response.data;
    } catch (err: unknown) {
      if (getApiErrorStatus(err) === 401) {
        throw new Error('Vui lòng đăng nhập để gửi đánh giá đồng đội');
      }
      throw new Error(getApiErrorMessage(err, 'Không thể gửi đánh giá'));
    }
  },

  async submitReport(dto: CreateReportDto): Promise<ReputationReport> {
    try {
      const response = await apiClient.post<ReputationReport>('/reputation/reports', dto);
      return response.data;
    } catch (err: unknown) {
      if (getApiErrorStatus(err) === 401) {
        throw new Error('Vui lòng đăng nhập để gửi báo cáo vi phạm');
      }
      throw new Error(getApiErrorMessage(err, 'Không thể gửi báo cáo vi phạm'));
    }
  },
};
