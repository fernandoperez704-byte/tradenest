import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { FieldValue } from "firebase-admin/firestore";
import { isCommunityFounder } from "@/lib/community/communityIdentity";
import { getCommunityCollections } from "@/lib/community/communityEnvironment";
import { reviewCommunityReport } from "@/lib/gaby/core/gabyCommunityModeration";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { userId, sessionId } = await auth();

    if (
      !userId ||
      !sessionId ||
      !isCommunityFounder(userId)
    ) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const reportId = body?.reportId;

    if (
      typeof reportId !== "string" ||
      !/^[a-zA-Z0-9_-]{1,200}$/.test(reportId)
    ) {
      return NextResponse.json(
        { error: "Invalid report reference." },
        { status: 400 }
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
        { status: 401 }
      );
    }

    const report = await adminDb
      .collection(collections.reports)
      .doc(reportId)
      .get();

    const data = report.data();

    if (
      !report.exists ||
      !data ||
      data.status !== "pending"
    ) {
      return NextResponse.json(
        { error: "Report is no longer available." },
        { status: 404 }
      );
    }

    const savedReview = data.gabyReview;

    if (
      savedReview &&
      ["DISMISS", "REMOVE_MESSAGE", "RESTRICT_USER"].includes(
        savedReview.action
      ) &&
      typeof savedReview.reason === "string" &&
      savedReview.reason.trim()
    ) {
      return NextResponse.json(
        {
          success: true,
          review: {
            action: savedReview.action,
            reason: savedReview.reason,
          },
        },
        {
          headers: {
            "Cache-Control": "private, no-store",
          },
        }
      );
    }

    const review = await reviewCommunityReport({
      reportedText: data.reportedText ?? "",
      reason: data.reason ?? "",
      details: data.details ?? "",
    });

    const finalReview = await adminDb.runTransaction(
      async (transaction) => {
        const currentSession = await transaction.get(
          revokedSession.ref
        );

        if (currentSession.exists) {
          throw new Error("Session revoked.");
        }

        const currentReport = await transaction.get(report.ref);
        const currentData = currentReport.data();

        if (
          !currentReport.exists ||
          !currentData ||
          currentData.status !== "pending"
        ) {
          throw new Error("Report is no longer pending.");
        }

        const existingReview = currentData.gabyReview;

        if (
          existingReview &&
          ["DISMISS", "REMOVE_MESSAGE", "RESTRICT_USER"].includes(
            existingReview.action
          ) &&
          typeof existingReview.reason === "string" &&
          existingReview.reason.trim()
        ) {
          return {
            action: existingReview.action,
            reason: existingReview.reason,
          };
        }

        transaction.update(report.ref, {
          gabyReview: {
            action: review.action,
            reason: review.reason,
            reviewedAt: FieldValue.serverTimestamp(),
            reviewedBy: userId,
          },
        });

        return review;
      }
    );

    return NextResponse.json(
      {
        success: true,
        review: finalReview,
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (error) {
    console.error("Gaby community review error:", error);

    return NextResponse.json(
      { error: "Gaby could not review this report." },
      { status: 500 }
    );
  }
}