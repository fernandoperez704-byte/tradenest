import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";
import { getCommunityCollections } from "@/lib/community/communityEnvironment";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let event;

  try {
    event = await verifyWebhook(request);
  } catch (error) {
    console.error("Community webhook verification failed:", error);

    return NextResponse.json(
      { error: "Invalid webhook" },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "session.ended":
      case "session.removed":
      case "session.revoked": {
        const sessionId = event.data.id;
        const collections = getCommunityCollections();

        await adminDb
          .collection(collections.revokedSessions)
          .doc(sessionId)
          .set(
            {
              revoked: true,
              revokedAt: FieldValue.serverTimestamp(),
            },
            { merge: true }
          );

        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Community webhook processing failed:", error);

    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}