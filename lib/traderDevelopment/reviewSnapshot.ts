import { adminDb } from "@/lib/firebaseAdmin";
import {
  FieldValue,
  type WriteBatch,
} from "firebase-admin/firestore";

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_USERS = 16;
const MAX_CACHED_REVIEWS = 2000;

function readAllTradeReviews(userId: string) {
  return adminDb
    .collection("tradeReviews")
    .where("userId", "==", userId)
    .get();
}

type ReviewSnapshot =
  Awaited<ReturnType<typeof readAllTradeReviews>>;

type CacheEntry = {
  revision: number;
  expiresAt: number;
  pending: Promise<ReviewSnapshot>;
};

const reviewCache = new Map<string, CacheEntry>();

function revisionRef(userId: string) {
  return adminDb
    .collection("tradeReviewRevisions")
    .doc(userId);
}

export function advanceTradeReviewRevision(
  batch: WriteBatch,
  userId: string
) {
  batch.set(
    revisionRef(userId),
    {
      revision: FieldValue.increment(1),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

export async function loadTraderReviewSnapshot(
  userId: string,
  source: "SIMULATOR" | "GABY_OR_REPORT" = "GABY_OR_REPORT"
): Promise<ReviewSnapshot> {
  const now = Date.now();

  for (const [key, entry] of reviewCache) {
    if (entry.expiresAt <= now) {
      reviewCache.delete(key);
    }
  }

  const revisionDocument = await revisionRef(userId).get();

  const revision = revisionDocument.exists
    ? revisionDocument.data()?.revision
    : 0;

  if (
    typeof revision !== "number" ||
    !Number.isSafeInteger(revision) ||
    revision < 0
  ) {
    const snapshot = await readAllTradeReviews(userId);

    console.log("[Trade Review Cache]", {
      source,
      status: "BYPASS",
      documents: snapshot.size,
    });

    return snapshot;
  }

  const cached = reviewCache.get(userId);

  if (
    cached &&
    cached.revision === revision &&
    cached.expiresAt > Date.now()
  ) {
    reviewCache.delete(userId);
    reviewCache.set(userId, cached);

    const snapshot = await cached.pending;

    console.log("[Trade Review Cache]", {
      source,
      status: "HIT",
      revision,
      documents: snapshot.size,
      historyDocumentsFetched: 0,
    });

    return snapshot;
  }

  reviewCache.delete(userId);

  while (reviewCache.size >= MAX_CACHE_USERS) {
    const oldest = reviewCache.keys().next().value;

    if (oldest === undefined) break;

    reviewCache.delete(oldest);
  }

  const entry: CacheEntry = {
    revision,
    expiresAt: Date.now() + CACHE_TTL_MS,
    pending: readAllTradeReviews(userId),
  };

  reviewCache.set(userId, entry);

  try {
    const snapshot = await entry.pending;

    if (
      snapshot.size > MAX_CACHED_REVIEWS &&
      reviewCache.get(userId) === entry
    ) {
      reviewCache.delete(userId);
    }

    console.log("[Trade Review Cache]", {
      source,
      status: "MISS",
      revision,
      documents: snapshot.size,
      historyDocumentsFetched: snapshot.size,
    });

    return snapshot;
  } catch (error) {
    if (reviewCache.get(userId) === entry) {
      reviewCache.delete(userId);
    }

    throw error;
  }
}