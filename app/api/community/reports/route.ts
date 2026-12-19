import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";
import { getCommunityCollections } from "@/lib/community/communityEnvironment";

export const runtime = "nodejs";

const COMMUNITY_MIN_REPORT_INTERVAL_MS = 10000;

const COMMUNITY_MAX_REPORT_DETAILS_LENGTH = 300;

const COMMUNITY_REPORT_REASONS = [
  "spam",
  "harassment",
  "scam",
  "impersonation",
  "inappropriate",
  "other",
] as const;

export async function POST(request: NextRequest) {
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

    const reason = body?.reason;

    if (
      typeof reason !== "string" ||
      !COMMUNITY_REPORT_REASONS.some(
        (allowedReason) => allowedReason === reason
      )
    ) {
      return NextResponse.json(
        { error: "Select a valid reporting reason." },
        { status: 400 }
      );
    }

    const rawDetails = body?.details ?? "";

    if (typeof rawDetails !== "string") {
      return NextResponse.json(
        { error: "Invalid report explanation." },
        { status: 400 }
      );
    }

    const details = rawDetails.trim();

    if (
      details.length > COMMUNITY_MAX_REPORT_DETAILS_LENGTH
    ) {
      return NextResponse.json(
        { error: "Report explanation cannot exceed 300 characters." },
        { status: 400 }
      );
    }

    const collections = getCommunityCollections();

    const revokedSessionRef = adminDb
      .collection(collections.revokedSessions)
      .doc(sessionId);

    const messageRef = adminDb
      .collection(collections.messages)
      .doc(messageId);

    const reportRef = adminDb
      .collection(collections.reports)
      .doc(`${messageId}_${userId}`);

    const rateLimitRef = adminDb
      .collection(collections.rateLimits)
      .doc(`report_${userId}`);

    const result = await adminDb.runTransaction(
      async (transaction) => {
        const revokedSession = await transaction.get(
          revokedSessionRef
        );

        if (revokedSession.exists) {
          return "revoked";
        }

        const rateLimit = await transaction.get(
          rateLimitRef
        );

        const now = Date.now();

        const lastReportAt = Number(
          rateLimit.data()?.lastReportAt || 0
        );

        if (
          now - lastReportAt <
          COMMUNITY_MIN_REPORT_INTERVAL_MS
        ) {
          return "rate_limited";
        }

        const message = await transaction.get(messageRef);

        if (!message.exists) {
          return "not_found";
        }

        const data = message.data();

        if (!data || data.deleted === true) {
          return "not_found";
        }

        if (data.authorId === userId) {
          return "self_report";
        }

        if (data.replyTo) {
          const conversationId = data.replyTo.messageId;

          if (
            typeof conversationId !== "string" ||
            !/^[a-zA-Z0-9]{20}$/.test(conversationId)
          ) {
            return "not_found";
          }

          const originalMessage = await transaction.get(
            adminDb
              .collection(collections.messages)
              .doc(conversationId)
          );

          const originalData = originalMessage.data();

          if (
            !originalMessage.exists ||
            !originalData ||
            originalData.deleted === true ||
            originalData.replyTo
          ) {
            return "not_found";
          }
        }

        const existingReport = await transaction.get(
          reportRef
        );

        if (existingReport.exists) {
          return "duplicate";
        }

        transaction.set(reportRef, {
          messageId,
          reporterId: userId,
          reportedUserId: data.authorId,
          reportedUsername: data.authorName,
          reportedText: data.text,
          reason,
          details,
          status: "pending",
          createdAt: FieldValue.serverTimestamp(),
        });

        transaction.set(rateLimitRef, {
          lastReportAt: now,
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

    if (result === "not_found") {
      return NextResponse.json(
        { error: "This message is no longer available." },
        { status: 404 }
      );
    }

    if (result === "self_report") {
      return NextResponse.json(
        { error: "You cannot report your own messages." },
        { status: 403 }
      );
    }

    if (result === "duplicate") {
      return NextResponse.json(
        { error: "You have already reported this message." },
        { status: 409 }
      );
    }

    if (result === "rate_limited") {
      return NextResponse.json(
        { error: "Please wait before reporting another message." },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { success: true },
      { status: 201 }
    );
  } catch (error) {
    console.error("Community report error:", error);

    return NextResponse.json(
      { error: "Unable to report message." },
      { status: 500 }
    );
  }
}