import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { Filter } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";
import { isCommunityFounder } from "@/lib/community/communityIdentity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STRATEGY_VERSION = "v3";

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

function numberOrNull(value: unknown) {
  return typeof value === "number" &&
    Number.isFinite(value)
    ? value
    : null;
}

function stringOrNull(value: unknown) {
  return typeof value === "string"
    ? value
    : null;
}

function dateToIso(value: unknown): string | null {
  let date: Date | null = null;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "string") {
    date = new Date(value);
  } else if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    date = value.toDate();
  }

  return date instanceof Date &&
    Number.isFinite(date.getTime())
    ? date.toISOString()
    : null;
}

export async function GET() {
  try {
    const { userId, sessionId } = await auth();

    if (!userId || !sessionId) {
      return json({ error: "Authentication required." }, 401);
    }

    if (!isCommunityFounder(userId)) {
      return json({ error: "Access denied." }, 403);
    }

    const [tradesSnapshot, stateSnapshot] =
      await Promise.all([
        adminDb
          .collection("gabyAutoTrades")
          .where(
            Filter.or(
              Filter.where(
                "strategyVersion",
                "==",
                STRATEGY_VERSION
              ),
              Filter.where("status", "==", "OPEN")
            )
          )
          .select(
            "strategyVersion",
            "status",
            "side",
            "symbol",
            "entryPrice",
            "stopLoss",
            "takeProfit",
            "lastScanPrice",
            "lastPriceUpdate",
            "netPnl",
            "openedAt",
            "closedAt"
          )
          .get(),

        adminDb
          .collection("gabyAutoTradeState")
          .doc("v1")
          .get(),
      ]);

    const trades = tradesSnapshot.docs.map((doc) => {
      const data = doc.data();

      return {
        id: doc.id,
        strategyVersion: stringOrNull(data.strategyVersion),
        status: stringOrNull(data.status),
        side:
          data.side === "LONG" || data.side === "SHORT"
            ? data.side
            : null,
        symbol: stringOrNull(data.symbol),
        entryPrice: numberOrNull(data.entryPrice),
        stopLoss: numberOrNull(data.stopLoss),
        takeProfit: numberOrNull(data.takeProfit),
        lastScanPrice: numberOrNull(data.lastScanPrice),
        lastPriceUpdate: dateToIso(data.lastPriceUpdate),
        netPnl: numberOrNull(data.netPnl),
        openedAt: stringOrNull(data.openedAt),
        closedAt: stringOrNull(data.closedAt),
      };
    });

    const state = stateSnapshot.data();

    return json({
      trades,
      autoTradeStatus: {
        lastCheck: dateToIso(state?.lastCheck),
        lastDecision: stringOrNull(state?.lastDecision),
        lastReason: stringOrNull(state?.lastReason),
      },
    });
  } catch (error) {
    console.error("[AutoTrade Benchmark]", error);

    return json(
      { error: "Unable to load benchmark data." },
      500
    );
  }
}
