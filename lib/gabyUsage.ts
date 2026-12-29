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
