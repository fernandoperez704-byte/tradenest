import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import {
  FieldValue,
  FieldPath,
  Timestamp,
} from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";
import {
  COMMUNITY_PAGE_SIZE,
  COMMUNITY_MAX_MESSAGE_LENGTH,
  COMMUNITY_MIN_MESSAGE_INTERVAL_MS,
} from "@/app/community/lib/communityConfig";
import {
  isCommunityFounder,
  canUseCommunityUsername,
} from "@/lib/community/communityIdentity";
import { getCommunityCollections } from "@/lib/community/communityEnvironment";
import { deleteCommunityMessage } from "@/lib/community/communityDeleteMessage";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { userId, sessionId } = await auth();

    const headers = {
      "Cache-Control": "private, no-store",
    };

    if (!userId || !sessionId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401, headers }
      );
    }

    const conversationId =
      request.nextUrl.searchParams.get("conversationId");

    const cursorId =
      request.nextUrl.searchParams.get("cursorId");

    const metadataOnly =
      request.nextUrl.searchParams.get("metadataOnly") === "true";

    if (
      !conversationId ||
      !/^[a-zA-Z0-9]{20}$/.test(conversationId) ||
      (
        cursorId !== null &&
        !/^[a-zA-Z0-9]{20}$/.test(cursorId)
      )
    ) {
      return NextResponse.json(
        { error: "Invalid conversation reference." },
        { status: 400, headers }
      );
    }

    const collections = getCommunityCollections();

    const messagesRef = adminDb.collection(
      collections.messages
    );

    const revokedSessionRef = adminDb
      .collection(collections.revokedSessions)
      .doc(sessionId);

    const result = await adminDb.runTransaction(
      async (transaction) => {
        const revokedSession = await transaction.get(
          revokedSessionRef
        );

        if (revokedSession.exists) {
          return { status: "revoked" } as const;
        }

        const originalMessage = await transaction.get(
          messagesRef.doc(conversationId)
        );

        const originalData = originalMessage.data();

        if (
          !originalMessage.exists ||
          !originalData ||
          originalData.deleted === true ||
          originalData.replyTo
        ) {
          return { status: "not_found" } as const;
        }

        let repliesQuery = messagesRef
          .where("replyTo.messageId", "==", conversationId)
          .where("deleted", "==", false)
          .orderBy("createdAt", "asc")
          .orderBy(FieldPath.documentId(), "asc")
          .limit(COMMUNITY_PAGE_SIZE);

        if (cursorId !== null) {
          const cursorDocument = await transaction.get(
            messagesRef.doc(cursorId)
          );

          const cursorData = cursorDocument.data();

          if (
            !cursorDocument.exists ||
            !cursorData ||
            cursorData.replyTo?.messageId !== conversationId ||
            !(cursorData.createdAt instanceof Timestamp)
          ) {
            return { status: "invalid_cursor" } as const;
          }

          repliesQuery = repliesQuery.startAfter(
            cursorData.createdAt,
            cursorDocument.id
          );
        }

        const snapshot = metadataOnly
          ? null
          : await transaction.get(repliesQuery);

        const replies = (snapshot?.docs ?? []).map((document) => {
          const data = document.data();

          return {
            id: document.id,
            authorId: data.authorId,
            authorName: data.authorName,
            authorRole: data.authorRole,
            authorImageUrl: typeof data.authorImageUrl === "string" ? data.authorImageUrl : null,
            text: data.text,
            likeCount: data.likeCount ?? 0,
            createdAt: {
              seconds: data.createdAt.seconds,
              nanoseconds: data.createdAt.nanoseconds,
            },
            replyTo: {
              messageId: conversationId,
            },
            replyCount: 0,
            firstReply: null,
            deleted: false,
          };
        });

        return {
          status: "success",
          conversation: {
            id: originalMessage.id,
            replyCount: originalData.replyCount ?? 0,
            replyVersion: originalData.replyVersion ?? 0,
            firstReply: originalData.firstReply
              ? {
                  id: originalData.firstReply.id,
                  authorId: originalData.firstReply.authorId,
                  authorName: originalData.firstReply.authorName,
                  authorRole: originalData.firstReply.authorRole,
                  authorImageUrl: typeof originalData.firstReply.authorImageUrl === "string" ? originalData.firstReply.authorImageUrl : null,
                  text: originalData.firstReply.text,
                  likeCount: originalData.firstReply.likeCount ?? 0,
                  createdAt: {
                    seconds:
                      originalData.firstReply.createdAt.seconds,
                    nanoseconds:
                      originalData.firstReply.createdAt.nanoseconds,
                  },
                }
              : null,
          },
          replies,
          cursorId:
            snapshot?.docs[snapshot.docs.length - 1]?.id ??
            null,
          hasMore:
            snapshot?.size === COMMUNITY_PAGE_SIZE,
        } as const;
      },
      { readOnly: true }
    );

    if (result.status === "revoked") {
      return NextResponse.json(
        { error: "Session revoked." },
        { status: 401, headers }
      );
    }

    if (result.status === "not_found") {
      return NextResponse.json(
        { error: "Conversation no longer available." },
        { status: 404, headers }
      );
    }

    if (result.status === "invalid_cursor") {
      return NextResponse.json(
        { error: "Invalid reply cursor." },
        { status: 400, headers }
      );
    }

    return NextResponse.json(
      {
        success: true,
        conversation: result.conversation,
        replies: result.replies,
        cursorId: result.cursorId,
        hasMore: result.hasMore,
      },
      { headers }
    );
  } catch (error) {
    console.error("Community reply retrieval error:", error);

    return NextResponse.json(
      { error: "Unable to load replies." },
      {
        status: 500,
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, sessionId, sessionClaims } = await auth();

    if (!userId || !sessionId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const username = sessionClaims?.username;
    const avatarClaim = sessionClaims?.avatarUrl;

    let authorImageUrl: string | null = null;

    if (
      sessionClaims?.hasAvatar === true &&
      typeof avatarClaim === "string" &&
      avatarClaim.length <= 2048
    ) {
      try {
        const url = new URL(avatarClaim);

        if (
          url.protocol === "https:" &&
          !url.username &&
          !url.password &&
          !url.port &&
          (
            url.hostname === "img.clerk.com" ||
            url.hostname === "images.clerk.dev"
          )
        ) {
          authorImageUrl = url.href;
        }
      } catch {
        // Missing or invalid avatar: use the default avatar.
      }
    }

    if (
      typeof username !== "string" ||
      !username.trim()
    ) {
      return NextResponse.json(
        { error: "Set a username before posting." },
        { status: 403 }
      );
    }

    if (!canUseCommunityUsername(userId, username)) {
      return NextResponse.json(
        { error: "This username is reserved." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);

    const text =
      typeof body?.text === "string"
        ? body.text.trim()
        : "";

    if (
      !text ||
      text.length > COMMUNITY_MAX_MESSAGE_LENGTH
    ) {
      return NextResponse.json(
        { error: "Invalid message length." },
        { status: 400 }
      );
    }

    const replyToMessageId = body?.replyToMessageId ?? null;

    if (
      replyToMessageId !== null &&
      (
        typeof replyToMessageId !== "string" ||
        !/^[a-zA-Z0-9]{20}$/.test(replyToMessageId)
      )
    ) {
      return NextResponse.json(
        { error: "Invalid reply reference." },
        { status: 400 }
      );
    }

    const collections = getCommunityCollections();

    const revokedSessionRef = adminDb
      .collection(collections.revokedSessions)
      .doc(sessionId);

    const rateLimitRef = adminDb
      .collection(collections.rateLimits)
      .doc(userId);

    const messageRef = adminDb
      .collection(collections.messages)
      .doc();

    const result = await adminDb.runTransaction(
      async (transaction) => {
        const revokedSession = await transaction.get(
          revokedSessionRef
        );

        if (revokedSession.exists) {
          return "revoked";
        }

        const moderation = await transaction.get(
          adminDb
            .collection(collections.moderation)
            .doc(userId)
        );

        if (moderation.data()?.restricted === true) {
          return "restricted";
        }

        const rateLimit = await transaction.get(
          rateLimitRef
        );

        const now = Date.now();

        const lastMessageAt = Number(
          rateLimit.data()?.lastMessageAt || 0
        );

        if (
          now - lastMessageAt <
          COMMUNITY_MIN_MESSAGE_INTERVAL_MS
        ) {
          return "rate_limited";
        }

        const authorRole = isCommunityFounder(userId)
          ? "founder"
          : "member";

        let conversationMessageId: string | null = null;

        if (replyToMessageId !== null) {
          const targetMessageRef = adminDb
            .collection(collections.messages)
            .doc(replyToMessageId);

          const targetMessage = await transaction.get(
            targetMessageRef
          );

          const targetData = targetMessage.data();

          if (
            !targetMessage.exists ||
            !targetData ||
            targetData.deleted === true
          ) {
            return "invalid_reply";
          }

          conversationMessageId =
            targetData.replyTo?.messageId ?? replyToMessageId;

          const originalMessageRef = adminDb
            .collection(collections.messages)
            .doc(conversationMessageId!);

          const originalMessage =
            conversationMessageId === replyToMessageId
              ? targetMessage
              : await transaction.get(originalMessageRef);

          const originalData = originalMessage.data();

          if (
            !originalMessage.exists ||
            !originalData ||
            originalData.deleted === true ||
            originalData.replyTo
          ) {
            return "invalid_reply";
          }

          if (
            originalData.replyCount === 0 &&
            !originalData.firstReply
          ) {
            transaction.update(originalMessageRef, {
              replyCount: FieldValue.increment(1),
              replyVersion: FieldValue.increment(1),
              firstReply: {
                id: messageRef.id,
                authorId: userId,
                authorName: username,
                authorRole,
                authorImageUrl,
                text,
                likeCount: 0,
                createdAt: FieldValue.serverTimestamp(),
              },
            });
          } else {
            transaction.update(originalMessageRef, {
              replyCount: FieldValue.increment(1),
              replyVersion: FieldValue.increment(1),
            });
          }
        }

        transaction.set(messageRef, {
          authorId: userId,
          authorName: username,
          authorRole,
          authorImageUrl,
          text,
          likeCount: 0,
          createdAt: FieldValue.serverTimestamp(),
          replyTo:
            conversationMessageId !== null
              ? { messageId: conversationMessageId }
              : null,
          replyCount: 0,
          replyVersion: 0,
          firstReply: null,
          deleted: false,
        });

        transaction.set(rateLimitRef, {
          lastMessageAt: now,
        });

        return "success";
      }
    );

    if (result === "revoked") {
      return NextResponse.json(
        { error: "Session revoked." },
        { status: 401 }
      );
    }

    if (result === "restricted") {
      return NextResponse.json(
        { error: "Your community posting access is restricted." },
        { status: 403 }
      );
    }

    if (result === "invalid_reply") {
      return NextResponse.json(
        { error: "The original message is no longer available." },
        { status: 404 }
      );
    }

    if (result === "rate_limited") {
      return NextResponse.json(
        { error: "Please wait before sending another message." },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        messageId: messageRef.id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Community message error:", error);

    return NextResponse.json(
      { error: "Unable to send message." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId, sessionId } = await auth();

    if (!userId || !sessionId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const messageId = body?.messageId;

    if (
      typeof messageId !== "string" ||
      !/^[a-zA-Z0-9]{20}$/.test(messageId)
    ) {
      return NextResponse.json(
        { error: "Invalid message reference." },
        { status: 400 }
      );
    }

    const result = await deleteCommunityMessage({
      userId,
      sessionId,
      messageId,
    });

    if (result === "revoked") {
      return NextResponse.json(
        { error: "Session revoked." },
        { status: 401 }
      );
    }

    if (result === "not_found") {
      return NextResponse.json(
        { error: "Message not found." },
        { status: 404 }
      );
    }

    if (result === "forbidden") {
      return NextResponse.json(
        { error: "You can only delete your own messages." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("Community message deletion error:", error);

    return NextResponse.json(
      { error: "Unable to delete message." },
      { status: 500 }
    );
  }
}