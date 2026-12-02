export interface PlatformMetrics {
  avgRepScore: number;
  squadsFormed: number;
  activeNow: number;
  totalSessions: number;
  toxicityRate: number;
  successRate: number;
  totalReviews?: number;
  totalReports?: number;
  starCounts?: Record<string, number>;
  ringScores?: {
    repRatio: number;
    cleanRate: number;
    positiveReviewRate: number;
    resolvedReportRate: number;
  };
}

export interface MetricRing {
  label: string;
  value: number;
  color: string;
  stroke: string;
  shadow: string;
}

export interface ReputationReport {
  id: string;
  type: string;
  targetType?: string;
  source?: string;
  user: string;
  reason?: string;
  reporter?: string;
  status: string;
  badgeColor: 'red' | 'yellow' | 'cyan';
  timestamp?: string;
}

export interface ReputationReview {
  id: string;
  user: string;
  stars: number;
  quote: string;
  author: string;
  time: string;
  badge: string;
  badgeColor: 'cyan' | 'magenta' | 'green';
}

export interface TopRepPlayer {
  rank: number;
  name: string;
  game: string;
  tier: string;
  rep: string;
  color: string;
}

export interface MyReputationSummary {
  username: string;
  reputationScore: number;
  tier: string;
  reviewsReceivedCount: number;
  averageRating: number;
  reportsSubmittedCount: number;
  reportsAgainstCount: number;
  pendingViolationsCount: number;
  recentReviews: ReputationReview[];
}

export interface CreateReviewDto {
  user: string;
  stars: number;
  quote: string;
  badge?: string;
}

export type ReportTargetType = 'PLAYER' | 'VOICE_ROOM' | 'CLAN' | 'POST';

export interface CreateReportDto {
  user: string;
  type: string;
  reason?: string;
  targetType?: ReportTargetType;
}
