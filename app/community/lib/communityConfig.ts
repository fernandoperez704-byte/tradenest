export const COMMUNITY_PAGE_SIZE = 20;

export const COMMUNITY_MAX_MESSAGE_LENGTH = 1000;

export const COMMUNITY_MIN_MESSAGE_INTERVAL_MS = 3000;

export const COMMUNITY_COLLECTIONS = {
  development: {
    messages: "communityMessagesDev",
    rateLimits: "communityRateLimitsDev",
    revokedSessions: "communityRevokedSessionsDev",
    reports: "communityReportsDev",
    moderation: "communityModerationDev",
    likes: "communityLikesDev",
  },
  production: {
    messages: "communityMessages",
    rateLimits: "communityRateLimits",
    revokedSessions: "communityRevokedSessions",
    reports: "communityReports",
    moderation: "communityModeration",
    likes: "communityLikes",
  },
} as const;

export type CommunityEnvironment =
  keyof typeof COMMUNITY_COLLECTIONS;