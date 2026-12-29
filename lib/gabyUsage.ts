import { randomUUID } from "node:crypto";
import { adminDb } from "@/lib/firebaseAdmin";
import { isPaidUser } from "@/lib/subscription";
import { GABY_FREE_ALLOWANCE } from "@/lib/gaby/core/gabyUsageCost";

const FREE_GABY_LIMIT = 5;

export async function checkGabyUsage(userId: string) {
  if (await isPaidUser(userId)) {
    return { allowed: true, isPaid: true, used: 0, remaining: null };
  }

  const ref = adminDb.collection("gabyUsage").doc(userId);
  const snap = await ref.get();
  const used = snap.data()?.questionsUsed ?? 0;

  return {
    allowed: used < FREE_GABY_LIMIT,
    isPaid: false,
    used,
    remaining: Math.max(0, FREE_GABY_LIMIT - used),
  };
}

export async function useGabyQuestion(userId: string) {
  if (await isPaidUser(userId)) {
    return;
  }

  const ref = adminDb.collection("gabyUsage").doc(userId);

  await adminDb.runTransaction(async (transaction) => {
    const snap = await transaction.get(ref);
    const used = snap.data()?.questionsUsed ?? 0;

    transaction.set(
      ref,
      {
        questionsUsed: used + 1,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  });
}

export async function reserveGabyQuestion(userId: string) {
  if (await isPaidUser(userId)) {
    return {
      allowed: true,
      isPaid: true,
      used: 0,
      remaining: null,
    };
  }

  const ref = adminDb.collection("gabyUsage").doc(userId);

  return adminDb.runTransaction(async (transaction) => {
    const snap = await transaction.get(ref);
    const used = snap.data()?.questionsUsed ?? 0;

    if (used >= FREE_GABY_LIMIT) {
      return {
        allowed: false,
        isPaid: false,
        used,
        remaining: 0,
      };
    }

    const nextUsed = used + 1;

    transaction.set(
      ref,
      {
        questionsUsed: nextUsed,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    return {
      allowed: true,
      isPaid: false,
      used: nextUsed,
      remaining: Math.max(0, FREE_GABY_LIMIT - nextUsed),
    };
  });
}

export async function refundGabyQuestion(userId: string) {
  const ref = adminDb.collection("gabyUsage").doc(userId);

  await adminDb.runTransaction(async (transaction) => {
    const snap = await transaction.get(ref);
    const used = snap.data()?.questionsUsed ?? 0;

    if (used <= 0) return;

    transaction.set(
      ref,
      {
        questionsUsed: used - 1,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  });
}

function readGabyCostUsed(
  data: Record<string, unknown> | undefined
): number {
  const recordedCost = data?.costUsedNanoUsd;

  if (recordedCost !== undefined) {
    if (
      typeof recordedCost !== "number" ||
      !Number.isSafeInteger(recordedCost) ||
      recordedCost < 0
    ) {
      throw new Error("Invalid stored Gaby allowance balance.");
    }

    return recordedCost;
  }

  // Preserve previously consumed free allowance proportionally.
  const previousQuestions = data?.questionsUsed ?? 0;

  if (
    typeof previousQuestions !== "number" ||
    !Number.isSafeInteger(previousQuestions) ||
    previousQuestions < 0
  ) {
    throw new Error("Invalid legacy Gaby usage.");
  }

  return (
    Math.min(previousQuestions, FREE_GABY_LIMIT) *
    (GABY_FREE_ALLOWANCE / FREE_GABY_LIMIT)
  );
}

export async function checkGabyCostAllowance(
  userId: string
) {
  if (await isPaidUser(userId)) {
    return {
      allowed: true,
      isPaid: true,
      used: 0,
      remaining: null,
    };
  }

  const ref = adminDb.collection("gabyUsage").doc(userId);
  const snap = await ref.get();

  const used = readGabyCostUsed(snap.data());

  return {
    allowed: used < GABY_FREE_ALLOWANCE,
    isPaid: false,
    used,
    remaining: Math.max(0, GABY_FREE_ALLOWANCE - used),
  };
}

export async function reserveGabyCost(
  userId: string,
  maximumCost: number
) {
  if (
    !Number.isSafeInteger(maximumCost) ||
    maximumCost <= 0 ||
    maximumCost > GABY_FREE_ALLOWANCE
  ) {
    throw new Error("Invalid Gaby cost reservation.");
  }

  const ref = adminDb.collection("gabyUsage").doc(userId);
  const reservation = ref.collection("costReservations").doc();

  return adminDb.runTransaction(async (transaction) => {
    const snap = await transaction.get(ref);
    const used = readGabyCostUsed(snap.data());
    const remaining = Math.max(0, GABY_FREE_ALLOWANCE - used);

    if (maximumCost > remaining) {
      return null;
    }

    transaction.set(
      ref,
      {
        costUsedNanoUsd: used + maximumCost,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    transaction.set(reservation, {
      maximumCost,
      status: "RESERVED",
      createdAt: new Date().toISOString(),
    });

    return reservation.id;
  });
}

export async function settleGabyCost(
  userId: string,
  reservationId: string,
  actualCost: number
) {
  if (
    !Number.isSafeInteger(actualCost) ||
    actualCost < 0
  ) {
    throw new Error("Invalid Gaby settlement cost.");
  }

  const ref = adminDb.collection("gabyUsage").doc(userId);

  const reservation = ref
    .collection("costReservations")
    .doc(reservationId);

  await adminDb.runTransaction(async (transaction) => {
    const balanceSnapshot = await transaction.get(ref);
    const reservationSnapshot = await transaction.get(reservation);

    const data = reservationSnapshot.data();

    if (!data) {
      throw new Error("Gaby cost reservation not found.");
    }

    if (data.status === "SETTLED") return;

    if (data.status !== "RESERVED") {
      throw new Error("Invalid Gaby reservation status.");
    }

    const maximumCost = data.maximumCost;
    const used = readGabyCostUsed(balanceSnapshot.data());

    if (
      !Number.isSafeInteger(maximumCost) ||
      maximumCost <= 0 ||
      used < maximumCost ||
      !Number.isSafeInteger(
        used - maximumCost + actualCost
      )
    ) {
      throw new Error("Invalid Gaby cost settlement.");
    }

    transaction.set(
      ref,
      {
        costUsedNanoUsd: used - maximumCost + actualCost,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    transaction.update(reservation, {
      status: "SETTLED",
      actualCost,
      exceededReservation: actualCost > maximumCost,
      settledAt: new Date().toISOString(),
    });
  });

  console.log("[Gaby Allowance Settlement]", {
    actualCost,
    reservationId,
  });
}

const GABY_REQUEST_WINDOW_MS = 60_000;
const GABY_MAX_REQUESTS_PER_WINDOW = 10;
const GABY_REQUEST_LEASE_MS = 300_000;

type GabyRequestGate =
  | {
      allowed: true;
      leaseId: string;
    }
  | {
      allowed: false;
      reason: "ACTIVE" | "RATE_LIMIT";
      retryAfterSeconds: number;
    };

function getGabyRequestControl(userId: string) {
  return adminDb
    .collection("gabyUsage")
    .doc(userId)
    .collection("requestControl")
    .doc("state");
}

export async function acquireGabyRequest(
  userId: string
): Promise<GabyRequestGate> {
  const ref = getGabyRequestControl(userId);
  const leaseId = randomUUID();

  return adminDb.runTransaction<GabyRequestGate>(
    async (transaction) => {
      const snap = await transaction.get(ref);
      const data = snap.data();
      const now = Date.now();

      const activeUntil = data?.activeUntil ?? 0;
      const starts = data?.starts ?? [];

      if (
        typeof activeUntil !== "number" ||
        !Number.isSafeInteger(activeUntil) ||
        activeUntil < 0 ||
        !Array.isArray(starts) ||
        starts.some(
          (value: unknown) =>
            typeof value !== "number" ||
            !Number.isSafeInteger(value) ||
            value < 0
        )
      ) {
        throw new Error("Invalid Gaby request control state.");
      }

      if (activeUntil > now) {
        return {
          allowed: false,
          reason: "ACTIVE",
          retryAfterSeconds: 3,
        };
      }

      const recentStarts = starts.filter(
        (time: number) =>
          time > now - GABY_REQUEST_WINDOW_MS
      );

      if (
        recentStarts.length >=
        GABY_MAX_REQUESTS_PER_WINDOW
      ) {
        return {
          allowed: false,
          reason: "RATE_LIMIT",
          retryAfterSeconds: Math.max(
            1,
            Math.ceil(
              (
                Math.min(...recentStarts) +
                GABY_REQUEST_WINDOW_MS -
                now
              ) / 1000
            )
          ),
        };
      }

      transaction.set(
        ref,
        {
          activeLeaseId: leaseId,
          activeUntil: now + GABY_REQUEST_LEASE_MS,
          starts: [...recentStarts, now],
        },
        { merge: true }
      );

      return {
        allowed: true,
        leaseId,
      };
    }
  );
}

export async function releaseGabyRequest(
  userId: string,
  leaseId: string
) {
  const ref = getGabyRequestControl(userId);

  await adminDb.runTransaction(async (transaction) => {
    const snap = await transaction.get(ref);

    if (snap.data()?.activeLeaseId !== leaseId) {
      return;
    }

    transaction.update(ref, {
      activeLeaseId: null,
      activeUntil: 0,
    });
  });
}
