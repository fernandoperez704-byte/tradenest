import { onIdTokenChanged } from "firebase/auth";
import { Timestamp } from "firebase/firestore";
import { firebaseAuth } from "@/app/firebase";
import type { CommunityEnvironment } from "./communityConfig";
import type { CommunityMessage } from "../types/communityMessage";
import {
  subscribeToCommunityMessages,
  type CommunityMessageCursor,
  type CommunityMessagePage,
} from "./communityMessages";

function timestamp(value: any): Timestamp {
  if (
    !Number.isSafeInteger(value?.seconds) ||
    !Number.isInteger(value?.nanoseconds) ||
    value.nanoseconds < 0 ||
    value.nanoseconds >= 1000000000
  ) {
    throw new Error("Invalid message timestamp");
  }

  return new Timestamp(value.seconds, value.nanoseconds);
}

function validId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 1500 &&
    !value.includes("/")
  );
}

function count(value: unknown): number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
    ? value
    : 0;
}

function validAuthor(value: any): boolean {
  return (
    typeof value?.authorId === "string" &&
    typeof value?.authorName === "string" &&
    typeof value?.text === "string" &&
    (value.authorRole === "founder" || value.authorRole === "member")
  );
}

function decodeMessage(raw: any): CommunityMessage {
  if (
    !validId(raw?.id) ||
    !validAuthor(raw) ||
    typeof raw.deleted !== "boolean" ||
    raw.replyTo !== null
  ) {
    throw new Error("Invalid community message");
  }

  let firstReply: CommunityMessage["firstReply"] = null;

  if (!raw.deleted && raw.firstReply !== null) {
    const preview = raw.firstReply;

    if (!validId(preview?.id) || !validAuthor(preview)) {
      throw new Error("Invalid reply preview");
    }

    firstReply = {
      id: preview.id,
      authorId: preview.authorId,
      authorName: preview.authorName,
      authorRole: preview.authorRole,
      authorImageUrl: typeof preview.authorImageUrl === "string" ? preview.authorImageUrl : null,
      text: preview.text,
      likeCount: count(preview.likeCount),
      createdAt: timestamp(preview.createdAt),
    };
  }

  return {
    id: raw.id,
    authorId: raw.authorId,
    authorName: raw.authorName,
    authorRole: raw.authorRole,
    authorImageUrl: typeof raw.authorImageUrl === "string" ? raw.authorImageUrl : null,
    text: raw.deleted ? "" : raw.text,
    deleted: raw.deleted,
    createdAt: timestamp(raw.createdAt),
    likeCount: count(raw.likeCount),
    replyCount:
      raw.replyCount === undefined
        ? undefined
        : count(raw.replyCount),
    replyVersion: count(raw.replyVersion),
    firstReply,
    replyTo: null,
  };
}

function decodePage(raw: any): CommunityMessagePage {
  if (
    raw?.type !== "MESSAGES" ||
    !Array.isArray(raw.messages) ||
    raw.messages.length > 20 ||
    typeof raw.hasMore !== "boolean"
  ) {
    throw new Error("Invalid community snapshot");
  }

  let cursor: CommunityMessageCursor | null = null;

  if (raw.cursor !== null) {
    if (!validId(raw.cursor?.id)) {
      throw new Error("Invalid community cursor");
    }

    cursor = {
      id: raw.cursor.id,
      createdAt: timestamp(raw.cursor.createdAt),
    };
  }

  if (raw.hasMore && !cursor) {
    throw new Error("Missing pagination cursor");
  }

  return {
    messages: raw.messages.map(decodeMessage),
    cursor,
    hasMore: raw.hasMore,
  };
}

export function subscribeToCommunityRealtime(
  environment: CommunityEnvironment,
  userId: string,
  sessionId: string,
  onMessages: (
    messages: CommunityMessage[],
    cursor: CommunityMessageCursor | null,
    hasMore: boolean
  ) => void,
  onError: (error: Error) => void
): () => void {
  const configuredUrl =
    environment === "development" &&
    ["localhost", "127.0.0.1"].includes(window.location.hostname)
      ? "ws://localhost:3001/community"
      : environment === "production" &&
        process.env.NEXT_PUBLIC_COMMUNITY_RELAY_ENABLED === "true"
        ? "wss://tradenest-production.up.railway.app/community"
        : null;

  if (!configuredUrl) {
    return subscribeToCommunityMessages(
      environment,
      onMessages,
      onError
    );
  }

  const url = configuredUrl;

  let stopped = false;
  let transportGeneration = 0;
  let authGeneration = 0;
  let socket: WebSocket | null = null;
  let stopFallback: (() => void) | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let currentToken: string | null = null;

  function stopTransport() {
    transportGeneration++;

    if (timeout) {
      clearTimeout(timeout);
      timeout = undefined;
    }

    if (stopFallback) {
      stopFallback();
      stopFallback = undefined;
    }

    if (socket) {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onclose = null;
      socket.onerror = null;
      socket.close();
      socket = null;
    }
  }

  function isCurrent(generation: number) {
    return !stopped && generation === transportGeneration;
  }

  function fallback(generation: number) {
    if (!isCurrent(generation)) return;

    stopTransport();

    const fallbackGeneration = transportGeneration;

    console.info("[Community Transport] Firestore fallback.");

    stopFallback = subscribeToCommunityMessages(
      environment,
      (messages, cursor, hasMore) => {
        if (isCurrent(fallbackGeneration)) {
          onMessages(messages, cursor, hasMore);
        }
      },
      (error) => {
        if (isCurrent(fallbackGeneration)) {
          onError(error);
        }
      }
    );
  }

  function connect(token: string) {
    stopTransport();

    const generation = transportGeneration;
    let authenticated = false;
    let received = false;

    try {
      const ws = new WebSocket(url);
      socket = ws;

      timeout = setTimeout(() => {
        fallback(generation);
      }, 15000);

      ws.onopen = () => {
        if (!isCurrent(generation)) return;

        ws.send(JSON.stringify({
          type: "AUTH",
          token,
        }));
      };

      ws.onmessage = (event) => {
        if (!isCurrent(generation)) return;

        try {
          const data = JSON.parse(event.data);

          if (data.type === "AUTH_OK") {
            authenticated = true;
            return;
          }

          if (!authenticated) {
            throw new Error("Unauthenticated snapshot");
          }

          const page = decodePage(data);

          if (!received) {
            received = true;
            if (timeout) clearTimeout(timeout);
            timeout = undefined;

            console.info("[Community Transport] Railway connected.");
          }

          onMessages(
            page.messages,
            page.cursor,
            page.hasMore
          );
        } catch {
          fallback(generation);
        }
      };

      ws.onclose = () => fallback(generation);
      ws.onerror = () => fallback(generation);
    } catch {
      fallback(generation);
    }
  }

  const stopAuth = onIdTokenChanged(
    firebaseAuth,
    async (user) => {
      const generation = ++authGeneration;

      try {
        if (!user || user.uid !== userId) {
          throw new Error("Community account changed");
        }

        const result = await user.getIdTokenResult();

        if (stopped || generation !== authGeneration) return;

        const claims = result.claims;
        const expiresAt = claims.communityExpiresAt;

        if (
          claims.communityAccess !== true ||
          claims.communityEnvironment !== environment ||
          claims.communitySessionId !== sessionId ||
          typeof expiresAt !== "number" ||
          !Number.isSafeInteger(expiresAt) ||
          expiresAt * 1000 <= Date.now()
        ) {
          throw new Error("Invalid community permission");
        }

        if (currentToken === result.token) return;

        currentToken = result.token;
        connect(result.token);
      } catch {
        if (stopped || generation !== authGeneration) return;

        stopTransport();
        currentToken = null;
        onError(new Error("Community authentication failed"));
      }
    }
  );

  return () => {
    stopped = true;
    authGeneration++;
    stopAuth();
    stopTransport();
    currentToken = null;
  };
}