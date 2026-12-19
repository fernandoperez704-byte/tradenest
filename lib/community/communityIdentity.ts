import "server-only";

const RESERVED_USERNAME_TERMS = [
  "tradenest",
  "gaby",
  "founder",
  "admin",
  "moderator",
  "official",
  "support",
];

export function isCommunityFounder(userId: string): boolean {
  const founderId = process.env.COMMUNITY_FOUNDER_USER_ID;

  return Boolean(founderId && userId === founderId);
}

export function isReservedCommunityUsername(
  username: string
): boolean {
  const normalized = username
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  return RESERVED_USERNAME_TERMS.some((term) =>
    normalized.includes(term)
  );
}

export function canUseCommunityUsername(
  userId: string,
  username: string
): boolean {
  if (!username.trim()) {
    return false;
  }

  if (isCommunityFounder(userId)) {
    return true;
  }

  return !isReservedCommunityUsername(username);
}