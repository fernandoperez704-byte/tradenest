import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import {
  getCommunityEnvironment,
  getCommunityCollections,
} from "@/lib/community/communityEnvironment";

export const runtime = "nodejs";

export async function POST() {
  try {
    const { userId, sessionId } = await auth();

    if (!userId || !sessionId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const communityEnvironment = getCommunityEnvironment();
    const collections = getCommunityCollections();

    const revokedSession = await adminDb
      .collection(collections.revokedSessions)
      .doc(sessionId)
      .get();

    if (revokedSession.exists) {
      return NextResponse.json(
        { error: "Session revoked" },
        { status: 401 }
      );
    }

    const communityExpiresAt = Math.floor(Date.now() / 1000) + 30 * 60;

    const token = await adminAuth.createCustomToken(userId, {
      communityAccess: true,
      communityExpiresAt,
      communitySessionId: sessionId,
      communityEnvironment,
    });

    return NextResponse.json(
      { token },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Community authentication error:", error);

    return NextResponse.json(
      { error: "Community authentication failed" },
      { status: 500 }
    );
  }
}