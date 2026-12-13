import { randomUUID } from "node:crypto";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(
        /\\n/g,
        "\n"
      ),
    }),
  });
}

const db = getFirestore();

const requestRef = db
  .collection("dailyMarketBriefRequests")
  .doc(`TEST-${randomUUID()}`);

async function reserveRequest() {
  return db.runTransaction(async (transaction) => {
    const requestSnapshot =
      await transaction.get(requestRef);

    if (requestSnapshot.exists) {
      return false;
    }

    transaction.set(requestRef, {
      test: true,
      requestedAt: FieldValue.serverTimestamp(),
    });

    return true;
  });
}

try {
  console.log("\nSIMULTANEOUS REQUEST TEST:\n");

  const results = await Promise.all(
    Array.from({ length: 5 }, () => reserveRequest())
  );

  const allowed = results.filter(Boolean).length;
  const blocked = results.length - allowed;

  console.log("TOTAL REQUESTS:", results.length);
  console.log("ALLOWED REQUESTS:", allowed);
  console.log("BLOCKED REQUESTS:", blocked);
  console.log("CONCURRENCY TEST PASSED:", allowed === 1);

  const repeatedRequest = await reserveRequest();

  console.log("\nREPEATED REQUEST:", repeatedRequest);
  console.log("REPEAT TEST PASSED:", repeatedRequest === false);
} catch (error) {
  console.error(error);
} finally {
  await requestRef.delete();
  console.log("\nTEST DOCUMENT REMOVED");
}