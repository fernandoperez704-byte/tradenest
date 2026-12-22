import { NextRequest, NextResponse } from "next/server";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

import { getDailyLookBack } from "@/lib/news/getDailyLookBack";
import { generateDailyMarketBrief } from "@/lib/news/generateDailyMarketBrief";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getFirebaseAdmin() {
  if (!getApps().length) {
    const projectId =
      process.env.FIREBASE_PROJECT_ID;

    const clientEmail =
      process.env.FIREBASE_CLIENT_EMAIL;

    const privateKey =
      process.env.FIREBASE_PRIVATE_KEY?.replace(
        /\\n/g,
        "\n"
      );

    if (
      !projectId ||
      !clientEmail ||
      !privateKey
    ) {
      throw new Error(
        "Firebase Admin environment variables are missing."
      );
    }

    initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }

  return getFirestore();
}

function isAuthorized(
  request: NextRequest
) {
  const cronSecret =
    process.env.CRON_SECRET;

  /*
    Local development remains usable when
    CRON_SECRET has not been configured yet.
  */
  if (!cronSecret) {
    return (
      process.env.NODE_ENV !==
      "production"
    );
  }

  const authorization =
    request.headers.get(
      "authorization"
    );

  return (
    authorization ===
    `Bearer ${cronSecret}`
  );
}

export async function GET(
  request: NextRequest
) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      {
        success: false,
        error: "Unauthorized",
      },
      {
        status: 401,
      }
    );
  }

  try {
    const db = getFirebaseAdmin();

    const now = new Date();

    const dateKey = now
      .toISOString()
      .slice(0, 10);

    const displayDate =
      now.toLocaleDateString(
        "en-US",
        {
          timeZone:
            "America/New_York",
          year: "numeric",
          month: "long",
          day: "numeric",
        }
      );

    const briefRef = db
      .collection(
        "dailyMarketBriefs"
      )
      .doc(dateKey);

    const existingSnapshot =
      await briefRef.get();

    if (existingSnapshot.exists) {
      const existingBrief =
        existingSnapshot.data();

      const hasCompleteHeadlines =
        Array.isArray(existingBrief?.headlines) &&
        existingBrief.headlines.length > 0 &&
        existingBrief.headlines.every(
          (headline: any) =>
            typeof headline?.title === "string" &&
            typeof headline?.gabyInsight === "string" &&
            headline.gabyInsight.trim().length > 0
        );

      const hasLookBack =
        existingBrief?.lookBack != null;

      if (
        hasCompleteHeadlines &&
        typeof existingBrief?.breakdown === "string" &&
        hasLookBack
      ) {
        return NextResponse.json({
          success: true,
          created: false,
          message:
            "Today's market brief already exists.",
          date: dateKey,
        });
      }
    }

    const requestRef = db
      .collection("dailyMarketBriefRequests")
      .doc(dateKey);

    const requestReserved = await db.runTransaction(
      async (transaction) => {
        const requestSnapshot =
          await transaction.get(requestRef);

        if (requestSnapshot.exists) {
          return false;
        }

        transaction.set(requestRef, {
          date: dateKey,
          requestedAt: FieldValue.serverTimestamp(),
        });

        return true;
      }
    );

    if (!requestReserved) {
      return NextResponse.json({
        success: true,
        created: false,
        message:
          "Today's market brief request has already been reserved.",
        date: dateKey,
      });
    }

    const {
      marketBrief: generatedBrief,
      bitcoinAnalysis,
      newsValidationErrors,
    } = await generateDailyMarketBrief(now).catch(
      async (error) => {
        await requestRef.update({
          status: "failed",
          failedAt: FieldValue.serverTimestamp(),
        });

        throw error;
      }
    );

    const latestSnapshot = await db
      .collection("dailyMarketBriefs")
      .orderBy("date", "desc")
      .limit(1)
      .get();

    const previousBrief =
      latestSnapshot.docs[0];

    if (!generatedBrief?.dailyTopic) {
      if (bitcoinAnalysis && previousBrief) {
        await previousBrief.ref.update({
          bitcoinAnalysis,
        });

        return NextResponse.json({
          success: true,
          created: false,
          bitcoinAnalysisUpdated: true,
          newsValidationErrors,
          date: dateKey,
        });
      }

      throw new Error(
        `Daily market brief unavailable: ${newsValidationErrors.join("; ")}`
      );
    }

    const availableBitcoinAnalysis =
      bitcoinAnalysis ??
      previousBrief?.data()?.bitcoinAnalysis;

    const lookBack =
      await getDailyLookBack(now);

    await briefRef.set({
      date: dateKey,
      displayDate,

      headlines:
        generatedBrief.headlines,

      breakdown:
        generatedBrief.breakdown,

      dailyTopic:
        generatedBrief.dailyTopic,

      ...(availableBitcoinAnalysis
        ? {
            bitcoinAnalysis:
              availableBitcoinAnalysis,
          }
        : {}),

      concepts:
        generatedBrief.concepts,

      categories:
        generatedBrief.categories,

      lookBack,

      source: {
        name: "OpenAI Web Search",
        model: "gpt-6-luna",
      },

      createdAt:
        FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      created: true,
      date: dateKey,
      headlineCount:
        generatedBrief.headlines.length,
    });
  } catch (error) {
    console.error(
      "Daily market brief cron failed:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Unknown error",
      },
      {
        status: 500,
      }
    );
  }
}