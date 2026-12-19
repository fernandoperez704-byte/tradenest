import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebaseAdmin";
import { isCommunityFounder } from "@/lib/community/communityIdentity";
import { getCommunityCollections } from "@/lib/community/communityEnvironment";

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
    const restrictedUserId = body?.userId;

    if (
      typeof restrictedUserId !== "string" ||
      !/^user_[a-zA-Z0-9]+$/.test(restrictedUserId)
    ) {
      return NextResponse.json(
        { error: "Invalid user reference." },
        { status: 400 }
      );
    }

    const collections = getCommunityCollections();

    const result = await adminDb.runTransaction(
      async (transaction) => {
        const revokedSession = await transaction.get(
          adminDb
            .collection(collections.revokedSessions)
            .doc(sessionId)
        );

        if (revokedSession.exists) {
          return false;
        }

        transaction.delete(
          adminDb
            .collection(collections.moderation)
            .doc(restrictedUserId)
        );

        return true;
      }
    );

    if (!result) {
      return NextResponse.json(
        { error: "Session revoked." },
        { status: 401 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Community restore access error:", error);

    return NextResponse.json(
      { error: "Unable to restore access." },
      { status: 500 }
    );
  }
}