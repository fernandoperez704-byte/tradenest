import WebSocket, { WebSocketServer } from "ws";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { createCommunityMessageFeed } from "./communityMessageFeed.mjs";

const collections = {
  development: {
    messages: "communityMessagesDev",
    revokedSessions: "communityRevokedSessionsDev",
  },
  production: {
    messages: "communityMessages",
    revokedSessions: "communityRevokedSessions",
  },
};

export function createCommunityRelay() {
  const environment = process.env.COMMUNITY_RELAY_ENV;

  if (environment !== "production" && environment !== "development") {
    return null;
  }

  const allowedOrigins = new Set(
    (process.env.COMMUNITY_RELAY_ORIGINS || "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  );

  if (allowedOrigins.size === 0) {
    console.warn("[Community Relay] No permitted origins configured.");
    return null;
  }

  let adminAuth;
  let adminDb;

  try {
    const app = getApps()[0] || initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      }),
    });

    adminAuth = getAuth(app);
    adminDb = getFirestore(app);
  } catch {
    console.error("[Community Relay] Firebase initialization failed.");
    return null;
  }

  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 16384,
    perMessageDeflate: false,
  });

  const feed = createCommunityMessageFeed(
    adminDb,
    collections[environment].messages
  );

  wss.on("connection", (client) => {
    let started = false;
    let authorized = false;
    let closed = false;
    let expiryTimer;
    let stopRevocation;

    const authTimer = setTimeout(() => {
      reject(1008, "Authentication timeout");
    }, 10000);

    function cleanup() {
      if (closed) return;

      closed = true;
      authorized = false;
      feed.remove(client);

      clearTimeout(authTimer);
      clearTimeout(expiryTimer);

      if (stopRevocation) stopRevocation();
    }

    function reject(code, reason) {
      cleanup();

      if (client.readyState === WebSocket.OPEN) {
        client.close(code, reason);
      }
    }

    client.on("close", cleanup);

    client.on("error", () => {
      cleanup();
      client.terminate();
    });

    client.on("message", async (raw) => {
      if (closed) return;

      if (started) {
        reject(1008, "Unexpected message");
        return;
      }

      started = true;

      try {
        const request = JSON.parse(raw.toString());

        if (
          request.type !== "AUTH" ||
          typeof request.token !== "string" ||
          !request.token
        ) {
          reject(1008, "Authentication required");
          return;
        }

        const claims = await adminAuth.verifyIdToken(
          request.token,
          true
        );

        if (closed) return;

        const now = Math.floor(Date.now() / 1000);
        const sessionId = claims.communitySessionId;

        if (
          claims.communityAccess !== true ||
          claims.communityEnvironment !== environment ||
          !Number.isSafeInteger(claims.communityExpiresAt) ||
          claims.communityExpiresAt <= now ||
          typeof sessionId !== "string" ||
          !/^[A-Za-z0-9_-]{1,256}$/.test(sessionId)
        ) {
          reject(1008, "Access denied");
          return;
        }

        const expiresAt = Math.min(
          claims.exp,
          claims.communityExpiresAt
        );

        if (expiresAt * 1000 <= Date.now()) {
          reject(1008, "Access expired");
          return;
        }

        expiryTimer = setTimeout(() => {
          reject(1008, "Access expired");
        }, expiresAt * 1000 - Date.now());

        stopRevocation = adminDb
          .collection(collections[environment].revokedSessions)
          .doc(sessionId)
          .onSnapshot(
            (snapshot) => {
              if (closed) return;

              if (snapshot.exists) {
                reject(1008, "Session revoked");
                return;
              }

              if (expiresAt * 1000 <= Date.now()) {
                reject(1008, "Access expired");
                return;
              }

              if (authorized) return;

              if (client.readyState !== WebSocket.OPEN) {
                cleanup();
                return;
              }

              authorized = true;
              clearTimeout(authTimer);

              client.send(JSON.stringify({
                type: "AUTH_OK",
                expiresAt,
              }));

              console.log("[Community Relay] Session authenticated.");
              feed.add(client, expiresAt, reject);
            },
            () => {
              reject(1011, "Session verification unavailable");
            }
          );

      } catch {
        reject(1008, "Authentication failed");
      }
    });
  });

  console.log(`[Community Relay] Enabled for ${environment}.`);

  return {
    upgrade(req, socket, head) {
      if (!allowedOrigins.has(req.headers.origin)) {
        socket.end(
          "HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n"
        );
        return;
      }

      wss.handleUpgrade(req, socket, head, (client) => {
        wss.emit("connection", client, req);
      });
    },

    close() {
      for (const client of wss.clients) {
        client.terminate();
      }

      wss.close();
    },
  };
}