import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";
import { isCommunityFounder } from "@/lib/community/communityIdentity";
import { getCommunityCollections } from "@/lib/community/communityEnvironment";
import { deleteCommunityMessage } from "@/lib/community/communityDeleteMessage";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { userId, sessionId } = await auth();

    if (!userId || !sessionId || !isCommunityFounder(userId)) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const reportId = body?.reportId;
    const decision = body?.decision;
    const manualAction = body?.manualAction;

    if (
      typeof reportId !== "string" ||
      !/^[a-zA-Z0-9_-]{1,200}$/.test(reportId) ||
      !["APPROVE", "REJECT", "MANUAL", "RETRY"].includes(decision) ||
      (
        decision === "MANUAL" &&
        !["DISMISS", "REMOVE_MESSAGE", "RESTRICT_USER"].includes(
          manualAction
        )
      )
    ) {
      return NextResponse.json(
        { error: "Invalid moderation request." },
        { status: 400 }
      );
    }

    const collections = getCommunityCollections();

    const revokedSessionRef = adminDb
      .collection(collections.revokedSessions)
      .doc(sessionId);

    const reportRef = adminDb
      .collection(collections.reports)
      .doc(reportId);

    const result = await adminDb.runTransaction(
      async (transaction) => {
        const revokedSession = await transaction.get(
          revokedSessionRef
        );

        if (revokedSession.exists) {
          return { status: "revoked" } as const;
        }

        const report = await transaction.get(reportRef);
        const data = report.data();

        if (!report.exists || !data) {
          return { status: "not_found" } as const;
        }

        if (decision === "RETRY") {
          if (
            data.status !== "processing" ||
            !["APPROVED", "MANUAL"].includes(
              data.founderDecision
            ) ||
            typeof data.messageId !== "string" ||
            !/^[a-zA-Z0-9]{20}$/.test(data.messageId)
          ) {
            return { status: "invalid_review" } as const;
          }

          return {
            status: "remove_message",
            messageId: data.messageId,
          } as const;
        }

        if (data.status !== "pending") {
          return { status: "not_found" } as const;
        }

        const action =
          decision === "MANUAL"
            ? manualAction
            : data.gabyReview?.action;

        if (
          !["DISMISS", "REMOVE_MESSAGE", "RESTRICT_USER"].includes(
            action
          )
        ) {
          return { status: "invalid_review" } as const;
        }

        if (decision === "REJECT") {
          transaction.update(reportRef, {
            founderDecision: "REJECTED",
            decidedBy: userId,
            decidedAt: FieldValue.serverTimestamp(),
          });

          return { status: "rejected" } as const;
        }

        if (
          decision === "MANUAL"
            ? data.founderDecision !== "REJECTED"
            : data.founderDecision === "REJECTED"
        ) {
          return { status: "invalid_review" } as const;
        }

        const founderDecision =
          decision === "MANUAL" ? "MANUAL" : "APPROVED";

        if (action === "REMOVE_MESSAGE") {
          if (
            typeof data.messageId !== "string" ||
            !/^[a-zA-Z0-9]{20}$/.test(data.messageId)
          ) {
            return { status: "invalid_review" } as const;
          }

          transaction.update(reportRef, {
            status: "processing",
            founderDecision,
            decidedBy: userId,
            decidedAt: FieldValue.serverTimestamp(),
          });

          return {
            status: "remove_message",
            messageId: data.messageId,
          } as const;
        }

        if (action === "RESTRICT_USER") {
          const reportedUserId = data.reportedUserId;

          if (
            typeof reportedUserId !== "string" ||
            !/^user_[a-zA-Z0-9]+$/.test(reportedUserId) ||
            isCommunityFounder(reportedUserId)
          ) {
            return { status: "invalid_review" } as const;
          }

          const moderationRef = adminDb
            .collection(collections.moderation)
            .doc(reportedUserId);

          transaction.set(
            moderationRef,
            {
              restricted: true,
              username: data.reportedUsername || reportedUserId,
              reportId,
              reason:
                decision === "MANUAL"
                  ? "Founder moderation decision."
                  : data.gabyReview.reason,
              restrictedBy: userId,
              restrictedAt: FieldValue.serverTimestamp(),
            },
            { merge: true }
          );
        }

        transaction.update(reportRef, {
          status: "resolved",
          founderDecision,
          resolvedAction: action,
          resolvedBy: userId,
          resolvedAt: FieldValue.serverTimestamp(),
        });

        return { status: "resolved" } as const;
      }
    );

    if (result.status === "revoked") {
      return NextResponse.json(
        { error: "Session revoked." },
        { status: 401 }
      );
    }

    if (result.status === "not_found") {
      return NextResponse.json(
        { error: "Report is no longer pending." },
        { status: 404 }
      );
    }

    if (result.status === "invalid_review") {
      return NextResponse.json(
        { error: "Invalid moderation recommendation." },
        { status: 400 }
      );
    }

    if (result.status === "remove_message") {
      try {
        const deletion = await deleteCommunityMessage({
          userId,
          sessionId,
          messageId: result.messageId,
          moderation: true,
        });

        if (
          deletion !== "success" &&
          deletion !== "not_found"
        ) {
          throw new Error("Message removal failed.");
        }

        await reportRef.update({
          status: "resolved",
          resolvedAction: "REMOVE_MESSAGE",
          resolvedBy: userId,
          resolvedAt: FieldValue.serverTimestamp(),
        });
      } catch (error) {
        console.error("Community message removal interrupted:", error);
        throw error;
      }
    }

    return NextResponse.json(
      {
        success: true,
        status:
          result.status === "rejected"
            ? "rejected"
            : "resolved",
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (error) {
    console.error("Community moderation error:", error);

    return NextResponse.json(
      { error: "Unable to resolve report." },
      { status: 500 }
    );
  }
}