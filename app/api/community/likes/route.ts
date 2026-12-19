import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";
import { getCommunityCollections } from "@/lib/community/communityEnvironment";

export const runtime = "nodejs";

const COMMUNITY_LIKE_INTERVAL_MS = 1000;

export async function GET(request: NextRequest) {
  const headers = {
    "Cache-Control": "private, no-store",
  };

  try {
    const { userId, sessionId } = await auth();

    if (!userId || !sessionId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401, headers }
      );
    }

    const messageIds = [
      ...new Set(
        (request.nextUrl.searchParams.get("messageIds") ?? "")
          .split(",")
          .filter(Boolean)
      ),
    ];

    if (
      messageIds.length === 0 ||
      messageIds.length > 20 ||
      messageIds.some(
        (id) => !/^[a-zA-Z0-9]{20}$/.test(id)
      )
    ) {
      return NextResponse.json(
        { error: "Invalid message references." },
        { status: 400, headers }
      );
    }

    const collections = getCommunityCollections();

    const revokedSession = await adminDb
      .collection(collections.revokedSessions)
      .doc(sessionId)
      .get();

    if (revokedSession.exists) {
      return NextResponse.json(
        { error: "Session revoked." },
        { status: 401, headers }
      );
    }

    const likesRef = adminDb.collection(collections.likes);

    const likes = await adminDb.getAll(
      ...messageIds.map((messageId) =>
        likesRef.doc(`${messageId}_${userId}`)
      )
    );

    const likedMessageIds = messageIds.filter(
      (_, index) => likes[index].exists
    );

    return NextResponse.json(
      {
        success: true,
        likedMessageIds,
      },
      { headers }
    );
  } catch (error) {
    console.error("Community likes retrieval error:", error);

    return NextResponse.json(
      { error: "Unable to load likes." },
      { status: 500, headers }
    );
  }
}

export async function POST(request: NextRequest) {
  const headers = {
    "Cache-Control": "private, no-store",
  };

  try {
    const { userId, sessionId } = await auth();

    if (!userId || !sessionId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401, headers }
      );
    }

    const body = await request.json().catch(() => null);

    const messageId = body?.messageId;
    const liked = body?.liked;

    if (
      typeof messageId !== "string" ||
      !/^[a-zA-Z0-9]{20}$/.test(messageId) ||
      typeof liked !== "boolean"
    ) {
      return NextResponse.json(
        { error: "Invalid like request." },
        { status: 400, headers }
      );
    }

    const collections = getCommunityCollections();

    const messagesRef = adminDb.collection(
      collections.messages
    );

    const messageRef = messagesRef.doc(messageId);

    const likeRef = adminDb
      .collection(collections.likes)
      .doc(`${messageId}_${userId}`);

    const revokedSessionRef = adminDb
      .collection(collections.revokedSessions)
      .doc(sessionId);

    const rateLimitRef = adminDb
      .collection(collections.rateLimits)
      .doc(`like_${userId}`);

    const result = await adminDb.runTransaction(
      async (transaction) => {
        const revokedSession = await transaction.get(
          revokedSessionRef
        );

        if (revokedSession.exists) {
          return { status: "revoked" } as const;
        }

        const rateLimit = await transaction.get(rateLimitRef);
        const now = Date.now();

        const lastLikeAt =
          rateLimit.data()?.lastLikeAt ?? 0;

        if (now - lastLikeAt < COMMUNITY_LIKE_INTERVAL_MS) {
          return { status: "rate_limited" } as const;
        }

        const message = await transaction.get(messageRef);
        const data = message.data();

        if (
          !message.exists ||
          !data ||
          data.deleted === true
        ) {
          return { status: "not_found" } as const;
        }

        const originalMessageId =
          data.replyTo?.messageId ?? null;

        const originalMessageRef =
          originalMessageId !== null
            ? messagesRef.doc(originalMessageId)
            : null;

        const originalMessage = originalMessageRef
          ? await transaction.get(originalMessageRef)
          : null;

        const originalData = originalMessage?.data();

        if (
          originalMessageRef &&
          (
            !originalMessage?.exists ||
            !originalData ||
            originalData.deleted === true ||
            originalData.replyTo
          )
        ) {
          return { status: "not_found" } as const;
        }

        const existingLike = await transaction.get(likeRef);

        const currentLikeCount =
          typeof data.likeCount === "number" &&
          Number.isSafeInteger(data.likeCount) &&
          data.likeCount >= 0
            ? data.likeCount
            : 0;

        if (existingLike.exists === liked) {
          return {
            status: "success",
            liked,
            likeCount: currentLikeCount,
          } as const;
        }

        const nextLikeCount = liked
          ? currentLikeCount + 1
          : Math.max(0, currentLikeCount - 1);

        if (liked) {
          transaction.set(likeRef, {
            messageId,
            userId,
            createdAt: FieldValue.serverTimestamp(),
          });
        } else {
          transaction.delete(likeRef);
        }

        transaction.update(messageRef, {
          likeCount: nextLikeCount,
        });

        transaction.set(
          rateLimitRef,
          {
            lastLikeAt: now,
          },
          { merge: true }
        );

        if (
          originalMessageRef &&
          originalData?.firstReply?.id === messageId
        ) {
          transaction.update(originalMessageRef, {
            "firstReply.likeCount": nextLikeCount,
          });
        }

        return {
          status: "success",
          liked,
          likeCount: nextLikeCount,
        } as const;
      }
    );

    if (result.status === "revoked") {
      return NextResponse.json(
        { error: "Session revoked." },
        { status: 401, headers }
      );
    }

    if (result.status === "rate_limited") {
      return NextResponse.json(
        { error: "Please wait a moment before liking again." },
        { status: 429, headers }
      );
    }

    if (result.status === "not_found") {
      return NextResponse.json(
        { error: "Message no longer available." },
        { status: 404, headers }
      );
    }

    return NextResponse.json(
      {
        success: true,
        liked: result.liked,
        likeCount: result.likeCount,
      },
      { headers }
    );
  } catch (error) {
    console.error("Community like error:", error);

    return NextResponse.json(
      { error: "Unable to update like." },
      { status: 500, headers }
    );
  }
}