import "server-only";

import {
  COMMUNITY_COLLECTIONS,
  type CommunityEnvironment,
} from "@/app/community/lib/communityConfig";

export function getCommunityEnvironment(): CommunityEnvironment {
  return process.env.VERCEL_ENV === "production"
    ? "production"
    : "development";
}

export function getCommunityCollections() {
  return COMMUNITY_COLLECTIONS[getCommunityEnvironment()];
}