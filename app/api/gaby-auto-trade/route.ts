import { NextRequest, NextResponse } from "next/server";

import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

import {
  getAutoTradeStructureZones,
} from "@/lib/gabyMarketIntelligence";

import {
  buildGabyAutoTradeDecision,
  validateGabyAutoTradeDecision,
  buildGabyAutoTradePosition,
  calculateGabyTrailingStopLoss,
  getGabyAutoTradeCloseReason,
  buildGabyAutoTradeClosedPosition,
  GABY_AUTO_TRADE_CONFIG,
  type GabyAutoTradePosition,
} from "@/app/simulator/autoTrade/gabyAutoTrader";

import {
  GABY_AUTO_TRADE_SYMBOLS,
  rankGabyAutoTradeSetups,
  type GabyAutoTradeScannerSymbol,
} from "@/app/simulator/autoTrade/gabyAutoTradeScanner";

import {
  isValidCoinbaseFuturesMarginRates,
  getCoinbaseFuturesLiveMarginDetails,
  getCoinbaseFuturesLiquidationPrice,
} from "@/app/simulator/data/coinbaseFutures";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const AUTO_TRADE_TIMEFRAME = "1D";

function getCompletedDailyCandleKey() {
  const nowSeconds =
    Math.floor(Date.now() / 1000);

  const currentCandleStart =
    Math.floor(nowSeconds / 86400) * 86400;

  return currentCandleStart - 86400;
}

const AUTO_TRADE_HIGHER_TIMEFRAMES = [
  "1W",
  "1MO",
] as const;

const coinbaseProductMap: Record<string, string> = {
  BTC: "BIP-20DEC30-CDE",
  ETH: "ETP-20DEC30-CDE",
  SOL: "SLP-20DEC30-CDE",
  XRP: "XPP-20DEC30-CDE",
  DOGE: "DOP-20DEC30-CDE",
  ADA: "ADP-20DEC30-CDE",
  BNB: "BNB-20DEC30-CDE",
  LINK: "LNP-20DEC30-CDE",
  AVAX: "AVP-20DEC30-CDE",
  SUI: "SUP-20DEC30-CDE",
  HBAR: "HEP-20DEC30-CDE",
  LTC: "LCP-20DEC30-CDE",
  BCH: "BCP-20DEC30-CDE",
  DOT: "POP-20DEC30-CDE",
  AAVE: "AVE-20DEC30-CDE",
  NEAR: "NER-20DEC30-CDE",
  SHIB: "SHP-20DEC30-CDE",
  PEPE: "PEP-20DEC30-CDE",
};

async function getCoinbaseFuturesQuote(
  symbol: string
) {
  const productId =
    coinbaseProductMap[symbol];

  if (!productId) {
    throw new Error(
      `Unsupported Auto Trade symbol: ${symbol}`
    );
  }

  const response = await fetch(
    "https://api.coinbase.com/api/v3/brokerage/market/products?product_type=FUTURE&get_all_products=true",
    {
      cache: "no-store",
      headers: {
        "Cache-Control": "no-cache",
        "User-Agent": "TradeNestX",
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      "Coinbase futures prices failed"
    );
  }

  const data = await response.json();

  const product = (data.products || []).find(
    (item: any) =>
      item.product_id === productId
  );

  const price = Number(product?.price);

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error(
      `No valid Coinbase futures price for ${symbol}`
    );
  }

  const details = product?.future_product_details;

  const marginRates = {
    INTRADAY: {
      LONG: Number(details?.intraday_margin_rate?.long_margin_rate),
      SHORT: Number(details?.intraday_margin_rate?.short_margin_rate),
    },
    OVERNIGHT: {
      LONG: Number(details?.overnight_margin_rate?.long_margin_rate),
      SHORT: Number(details?.overnight_margin_rate?.short_margin_rate),
    },
  };

  return {
    price,
    marginRates: isValidCoinbaseFuturesMarginRates(marginRates)
      ? marginRates
      : null,
  };
}

const granularityMap: Record<string, string> = {
  "1M": "ONE_MINUTE",
  "5M": "FIVE_MINUTE",
  "15M": "FIFTEEN_MINUTE",
  "1H": "ONE_HOUR",
  "4H": "FOUR_HOUR",
  "1D": "ONE_DAY",
  "1W": "ONE_WEEK",
  "1MO": "ONE_MONTH",
};

const timeframeSecondsMap: Record<string, number> = {
  "1M": 60,
  "5M": 300,
  "15M": 900,
  "1H": 3600,
  "4H": 14400,
  "1D": 86400,
  "1W": 604800,
  "1MO": 2678400,
};

async function getCoinbaseFuturesCandles(
  symbol: string,
  timeframe: string
) {
  const productId =
    timeframe === "1W" || timeframe === "1MO"
      ? `${symbol}-USD`
      : coinbaseProductMap[symbol];

  const granularity =
    granularityMap[timeframe];

  const timeframeSeconds =
    timeframeSecondsMap[timeframe];

  if (
    !productId ||
    !granularity ||
    !timeframeSeconds
  ) {
    throw new Error(
      `Unsupported Auto Trade market: ${symbol} ${timeframe}`
    );
  }

  const endTime =
    Math.floor(Date.now() / 1000);

  const subtractMonths = (
    timestamp: number,
    months: number
  ) => {
    const date = new Date(timestamp * 1000);

    return Math.floor(
      Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth() - months,
        1
      ) / 1000
    );
  };

  const recentStart =
    timeframe === "1MO"
      ? subtractMonths(endTime, 299)
      : endTime - timeframeSeconds * 299;

  const olderEnd =
    timeframe === "1MO"
      ? recentStart - 1
      : recentStart - timeframeSeconds;

  const olderStart =
    timeframe === "1MO"
      ? subtractMonths(recentStart, 300)
      : olderEnd - timeframeSeconds * 299;

  const fetchCandles = async (
    start: number,
    end: number
  ) => {
    const response = await fetch(
      `https://api.coinbase.com/api/v3/brokerage/market/products/${productId}/candles` +
        `?start=${start}&end=${end}&granularity=${granularity}&limit=300`,
      {
        cache: "no-store",
        headers: {
          "User-Agent": "TradeNestX",
        },
      }
    );

if (!response.ok) {
  const errorText =
    await response.text();

  throw new Error(
    `Coinbase candles failed: ${symbol} ${timeframe} ${response.status} ${errorText}`
  );
}

    const data = await response.json();

    return Array.isArray(data.candles)
      ? data.candles
      : [];
  };

  const [olderCandles, recentCandles] =
    timeframe === "1MO"
      ? [
          [],
          await fetchCandles(
            subtractMonths(endTime, 120),
            endTime
          ),
        ]
      : timeframe === "1W"
        ? [
            [],
            await fetchCandles(recentStart, endTime),
          ]
        : await Promise.all([
            fetchCandles(olderStart, olderEnd),
            fetchCandles(recentStart, endTime),
          ]);

  return [
    ...olderCandles,
    ...recentCandles,
  ]
    .map((item: any) => ({
      time: String(Number(item.start) * 1000),
      price: Number(item.close),
      low: Number(item.low),
      high: Number(item.high),
      open: Number(item.open),
      close: Number(item.close),
      volume: Number(item.volume),
    }))
    .sort(
      (a, b) =>
        Number(a.time) - Number(b.time)
    )
    .slice(-600);
}

function getCompletedAutoTradeCandles<
  T extends { time: string | number }
>(
  candles: T[],
  timeframe: string,
  cutoffTime: number
): T[] {
  return candles.filter((candle) => {
    const startTime = Number(candle.time);

    if (!Number.isFinite(startTime)) {
      return false;
    }

    if (timeframe === "1MO") {
      const date = new Date(startTime);

      const nextMonthStart = Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth() + 1,
        1
      );

      return nextMonthStart <= cutoffTime;
    }

    const timeframeSeconds =
      timeframeSecondsMap[timeframe];

    if (!timeframeSeconds) {
      return false;
    }

    return (
      startTime + timeframeSeconds * 1000 <=
      cutoffTime
    );
  });
}

async function getAutoTradeMarketAnalysis(
  symbol: string
) {
  const cutoffTime =
    (getCompletedDailyCandleKey() + 86400) * 1000;

  const [
    allDailyCandles,
    allWeeklyCandles,
    allMonthlyCandles,
  ] = await Promise.all([
    getCoinbaseFuturesCandles(
      symbol,
      AUTO_TRADE_TIMEFRAME
    ),
    getCoinbaseFuturesCandles(
      symbol,
      AUTO_TRADE_HIGHER_TIMEFRAMES[0]
    ),
    getCoinbaseFuturesCandles(
      symbol,
      AUTO_TRADE_HIGHER_TIMEFRAMES[1]
    ),
  ]);

  const dailyCandles =
    getCompletedAutoTradeCandles(
      allDailyCandles,
      "1D",
      cutoffTime
    );

  const weeklyCandles =
    getCompletedAutoTradeCandles(
      allWeeklyCandles,
      "1W",
      cutoffTime
    );

  const monthlyCandles =
    getCompletedAutoTradeCandles(
      allMonthlyCandles,
      "1MO",
      cutoffTime
    );

  const latestCompletedCandle =
    dailyCandles[dailyCandles.length - 1];

  if (
    !latestCompletedCandle ||
    Number(latestCompletedCandle.time) !==
      cutoffTime - 86400 * 1000
  ) {
    throw new Error(
      `Latest completed daily Futures candle unavailable: ${symbol}`
    );
  }

  const reactionStart =
    Number(latestCompletedCandle.time);

  const dailyStructure =
    getAutoTradeStructureZones(
      dailyCandles.slice(0, -1)
    );

  const weeklyStructure =
    getAutoTradeStructureZones(
      getCompletedAutoTradeCandles(
        weeklyCandles,
        "1W",
        reactionStart
      )
    );

  const monthlyStructure =
    getAutoTradeStructureZones(
      getCompletedAutoTradeCandles(
        monthlyCandles,
        "1MO",
        reactionStart
      )
    );

  const quote =
    await getCoinbaseFuturesQuote(symbol);

  const currentPrice = quote.price;



  return {
    currentPrice,
    marginRates: quote.marginRates,
    marginFetchedAt: Date.now(),
    daily: {
      candles: dailyCandles,
      supportLevels:
        dailyStructure.supportLevels,
      resistanceLevels:
        dailyStructure.resistanceLevels,
    },

    weekly: {
      candles: weeklyCandles,
      supportLevels:
        weeklyStructure.supportLevels,
      resistanceLevels:
        weeklyStructure.resistanceLevels,
    },

    monthly: {
      candles: monthlyCandles,
      supportLevels:
        monthlyStructure.supportLevels,
      resistanceLevels:
        monthlyStructure.resistanceLevels,
    },
  };
}

async function analyzeAutoTradeSymbol(
  symbol: GabyAutoTradeScannerSymbol
) {
  const marketAnalysis =
    await getAutoTradeMarketAnalysis(symbol);

  const decision =
    buildGabyAutoTradeDecision({
      mode: "COINBASE_FUTURES",
      symbol,
      price: marketAnalysis.currentPrice,


      daily: marketAnalysis.daily,
      weekly: marketAnalysis.weekly,
      monthly: marketAnalysis.monthly,
    });

  const validation =
    validateGabyAutoTradeDecision(
      decision,
      GABY_AUTO_TRADE_CONFIG.startingBalance,
      symbol,
      marketAnalysis.marginRates
    );

  return {
    symbol,
    marketAnalysis,
    decision,
    validation,
  };
}

async function scanAutoTradeMarkets() {
  const results = [];

for (const symbol of GABY_AUTO_TRADE_SYMBOLS) {
  try {
    const result =
      await analyzeAutoTradeSymbol(symbol);

    results.push(result);
  } catch (error) {
    console.error(
      `GABY AUTO TRADE SCAN FAILED: ${symbol}`,
      error
    );
  }

  await new Promise((resolve) =>
    setTimeout(resolve, 500)
  );
}

  if (results.length === 0) {
    throw new Error(
      "Auto Trade scan failed: no markets were successfully analyzed."
    );
  }

  const scanResults = results.map((result) => ({
    symbol: result.symbol,
    decision: result.decision,
    valid: result.validation.valid,

    alignment:
      result.decision.higherTimeframeAlignment === true
        ? "ALIGNED"
        : result.decision.higherTimeframeAlignment === false
          ? "CONFLICTING"
          : "NEUTRAL",

    netRiskRewardRatio:
      result.validation.economics?.netRiskRewardRatio ?? null,

    reason:
      result.validation.valid
        ? result.decision.reason
        : result.validation.reason ?? result.decision.reason,
  }));

  const rankedResults =
    rankGabyAutoTradeSetups(scanResults);

  console.log(
    "GABY AUTO TRADE V3 SCANNER RESULTS:",
    scanResults.map(({ decision, ...result }) => ({
      ...result,
      action: decision.action,
      gravity: decision.higherTimeframeTrend,
    }))
  );

  const bestResult =
    rankedResults[0] ?? null;

  if (!bestResult) {
    return null;
  }

  return (
    results.find(
      (result) =>
        result.symbol === bestResult.symbol
    ) ?? null
  );
}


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

  const openTradesSnapshot =
    await db
      .collection("gabyAutoTrades")
      .where("status", "==", "OPEN")
      .limit(1)
      .get();

  const openTrade =
    openTradesSnapshot.empty
      ? null
      : {
          id: openTradesSnapshot.docs[0].id,
          ...openTradesSnapshot.docs[0].data(),
        };

let currentPrice: number | null = null;
let closeReason = null;
let marketAnalysis = null;
let decision = null;
let validation = null;
let proposedPosition: GabyAutoTradePosition | null = null;

const stateRef =
  db
    .collection("gabyAutoTradeState")
    .doc("v1");

const stateSnapshot =
  await stateRef.get();

const lastScannedDailyCandle =
  stateSnapshot.exists
    ? stateSnapshot.data()?.lastScannedDailyCandle ?? null
    : null;

const completedDailyCandle =
  getCompletedDailyCandleKey();

const shouldRunScanner =
  !openTrade &&
  lastScannedDailyCandle !== completedDailyCandle;

if (shouldRunScanner) {
  const scannerResult =
    await scanAutoTradeMarkets();

  await stateRef.set(
    {
      lastScannedDailyCandle:
        completedDailyCandle,
    },
    { merge: true }
  );

  if (scannerResult) {
    marketAnalysis =
      scannerResult.marketAnalysis;

    currentPrice =
      marketAnalysis.currentPrice;

    decision =
      scannerResult.decision;

    validation = scannerResult.validation;

    if (Date.now() - marketAnalysis.marginFetchedAt > 60_000) {
      const quote = await getCoinbaseFuturesQuote(
        scannerResult.symbol
      );

      marketAnalysis.marginRates = quote.marginRates;
      marketAnalysis.marginFetchedAt = Date.now();

      validation = validateGabyAutoTradeDecision(
        decision,
        GABY_AUTO_TRADE_CONFIG.startingBalance,
        scannerResult.symbol,
        quote.marginRates
      );
    }

    console.log(
      "GABY SERVER AUTO TRADE SELECTED:",
      scannerResult.symbol,
      decision
    );

    if (
      validation.valid &&
      validation.economics
    ) {
      proposedPosition =
        buildGabyAutoTradePosition(
          decision,
          validation.economics,
          scannerResult.symbol
        );

      console.log(
        "GABY SERVER AUTO TRADE PROPOSED POSITION:",
        proposedPosition
      );
    }
  }

  if (proposedPosition) {
  const position = proposedPosition;

  const lockRef =
    db
      .collection("gabyAutoTradeState")
      .doc("v1");

  let openedTradeId: string | null = null;

  await db.runTransaction(
    async (transaction) => {
      const lockSnapshot =
        await transaction.get(lockRef);

      const activeTradeId =
        lockSnapshot.exists
          ? lockSnapshot.data()?.activeTradeId
          : null;

      if (activeTradeId) {
        return;
      }

      const tradeRef =
        db
          .collection("gabyAutoTrades")
          .doc();

      transaction.set(tradeRef, {
        strategyVersion: "v3",

        status: "OPEN",

        symbol: position.symbol,
        side: position.side,

        contracts: position.contracts,
        quantity: position.quantity,
        positionSize:
          position.positionSize,

        entryPrice:
          position.entryPrice,
        stopLoss:
          position.stopLoss,
        initialStopLoss:
          position.initialStopLoss,
        takeProfit:
          position.takeProfit,
        liquidationPrice:
          position.liquidationPrice,

        marginRequired:
          position.marginRequired,
        effectiveLeverage:
          position.effectiveLeverage,
        marginSession:
          position.marginSession,

        entryFee:
          position.entryFee,

        openedAt:
          position.openedAt,

        createdAt:
          FieldValue.serverTimestamp(),
      });

      transaction.set(
        lockRef,
        {
          activeTradeId: tradeRef.id,
          updatedAt:
            FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      openedTradeId = tradeRef.id;
    }
  );

  if (openedTradeId) {
    console.log(
      "GABY SERVER AUTO TRADE OPENED:",
      openedTradeId
    );
  } else {
    console.log(
      "GABY SERVER AUTO TRADE SKIPPED: active trade already exists."
    );
  }
}


}

if (openTrade) {
  const quote = await getCoinbaseFuturesQuote(
    String((openTrade as any).symbol)
  );

  currentPrice = quote.price;

  const position =
    openTrade as unknown as GabyAutoTradePosition;

  const marginDetails = getCoinbaseFuturesLiveMarginDetails(
    quote.marginRates,
    position.side,
    position.positionSize
  );

  const marginUpdate = marginDetails
    ? {
        marginRequired: marginDetails.marginRequired,
        effectiveLeverage: marginDetails.effectiveLeverage,
        marginSession: marginDetails.session,
        liquidationPrice: getCoinbaseFuturesLiquidationPrice(
          position.side,
          position.entryPrice,
          marginDetails.marginRate
        ),
      }
    : {};

  Object.assign(position, marginUpdate);

  await db
    .collection("gabyAutoTrades")
    .doc(openTrade.id)
    .update({
      lastScanPrice: currentPrice,
      lastPriceUpdate:
        FieldValue.serverTimestamp(),
      ...marginUpdate,
    });

  // Existing trades may not have initialStopLoss yet.
  const originalStop =
    Number.isFinite(position.initialStopLoss)
      ? position.initialStopLoss
      : position.stopLoss;

  const trailingPosition = {
    ...position,
    initialStopLoss: originalStop,
  };

  // Check the existing SL/TP before adjusting protection.
  const existingCloseReason =
    getGabyAutoTradeCloseReason(
      trailingPosition,
      currentPrice
    );

  if (!existingCloseReason) {
    const newStopLoss =
      calculateGabyTrailingStopLoss(
        trailingPosition,
        currentPrice
      );

    if (
      Number.isFinite(newStopLoss) &&
      newStopLoss !== position.stopLoss
    ) {
      await db
        .collection("gabyAutoTrades")
        .doc(openTrade.id)
        .update({
          stopLoss: newStopLoss,
          initialStopLoss: originalStop,
          updatedAt:
            FieldValue.serverTimestamp(),
        });

      position.stopLoss = newStopLoss;
      position.initialStopLoss = originalStop;
    }
  }

  closeReason =
    getGabyAutoTradeCloseReason(
      openTrade as unknown as GabyAutoTradePosition,
      currentPrice
    );

if (closeReason) {
  const closedPosition =
    buildGabyAutoTradeClosedPosition(
      openTrade as unknown as GabyAutoTradePosition,
      currentPrice,
      closeReason
    );

const tradeRef =
  db
    .collection("gabyAutoTrades")
    .doc(openTrade.id);

const lockRef =
  db
    .collection("gabyAutoTradeState")
    .doc("v1");

await db.runTransaction(
  async (transaction) => {
    transaction.update(tradeRef, {
      status: "CLOSED",

      exitPrice: closedPosition.exitPrice,
      exitFee: closedPosition.exitFee,

      grossPnl: closedPosition.grossPnl,
      netPnl: closedPosition.netPnl,

      closeReason: closedPosition.reason,
      closedAt: closedPosition.closedAt,

      updatedAt:
        FieldValue.serverTimestamp(),
    });

    transaction.set(
      lockRef,
      {
        activeTradeId: null,
        updatedAt:
          FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }
);

}

}

const lastDecision =
  openTrade
    ? "MONITORING_POSITION"
    : proposedPosition
      ? "TRADE_READY"
      : decision?.action ?? "NO_TRADE";

const lastReason =
  openTrade
    ? closeReason
      ? String(closeReason)
      : "Open position being monitored"
    : validation?.valid
      ? decision?.reason ?? "Setup passed validation"
      : validation?.reason ?? decision?.reason ?? "No valid trade setup";

await stateRef.set(
  {
    lastCheck:
      FieldValue.serverTimestamp(),
    lastDecision,
    lastReason,
  },
  { merge: true }
);

return NextResponse.json({
  success: true,
  openTrade,
  currentPrice,
  closeReason,
  marketAnalysis,
  decision,
  validation,
  proposedPosition,
});

} catch (error) {
  console.error(
    "Gaby Auto Trade server runner failed:",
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