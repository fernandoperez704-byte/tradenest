import WebSocket from "ws";
import { FieldPath, Timestamp } from "firebase-admin/firestore";

const PAGE_SIZE = 20;

function timestamp(value) {
  if (!(value instanceof Timestamp)) return null;

  return {
    seconds: value.seconds,
    nanoseconds: value.nanoseconds,
  };
}

function count(value) {
  return Number.isSafeInteger(value) && value >= 0
    ? value
    : 0;
}

function validAuthor(data) {
  return (
    typeof data.authorId === "string" &&
    typeof data.authorName === "string" &&
    (data.authorRole === "founder" || data.authorRole === "member") &&
    typeof data.text === "string"
  );
}

function serializePreview(data) {
  if (
    !data ||
    !validAuthor(data) ||
    typeof data.id !== "string" ||
    !/^[a-zA-Z0-9]{20}$/.test(data.id)
  ) {
    return null;
  }

  const createdAt = timestamp(data.createdAt);
  if (!createdAt) return null;

  return {
    id: data.id,
    authorId: data.authorId,
    authorName: data.authorName,
    authorRole: data.authorRole,
    authorImageUrl: typeof data.authorImageUrl === "string" ? data.authorImageUrl : null,
    text: data.text,
    likeCount: count(data.likeCount),
    createdAt,
  };
}

function serializeMessage(document) {
  const data = document.data();
  const createdAt = timestamp(data.createdAt);

  if (
    !validAuthor(data) ||
    !createdAt ||
    data.replyTo !== null
  ) {
    return null;
  }

  const deleted = data.deleted === true;

  return {
    id: document.id,
    authorId: data.authorId,
    authorName: data.authorName,
    authorRole: data.authorRole,
    authorImageUrl: typeof data.authorImageUrl === "string" ? data.authorImageUrl : null,
    text: deleted ? "" : data.text,
    deleted,
    createdAt,
    likeCount: count(data.likeCount),
    replyCount:
      Number.isSafeInteger(data.replyCount) && data.replyCount >= 0
        ? data.replyCount
        : undefined,
    replyVersion: count(data.replyVersion),
    firstReply: deleted ? null : serializePreview(data.firstReply),
    replyTo: null,
  };
}

export function createCommunityMessageFeed(db, collectionName) {
  const clients = new Map();

  let unsubscribe = null;
  let latest = null;
  let generation = 0;

  function remove(client) {
    if (!clients.delete(client)) return;
    if (clients.size !== 0) return;

    generation++;

    if (unsubscribe) {
      unsubscribe();
      unsubscribe = null;
      console.log("[Community Feed] Shared listener stopped.");
    }

    latest = null;
  }

  function send(client, entry, payload) {
    if (
      client.readyState !== WebSocket.OPEN ||
      entry.expiresAt * 1000 <= Date.now()
    ) {
      entry.reject(1008, "Access expired");
      return;
    }

    if (client.bufferedAmount > 262144) {
      entry.reject(1011, "Connection overloaded");
      return;
    }

    client.send(payload, (error) => {
      if (error) {
        entry.reject(1011, "Delivery failed");
      }
    });
  }

  function fail() {
    console.error("[Community Feed] Listener unavailable.");

    for (const entry of Array.from(clients.values())) {
      entry.reject(1011, "Message feed unavailable");
    }
  }

  function start() {
    if (unsubscribe || clients.size === 0) return;

    const currentGeneration = ++generation;

    unsubscribe = db
      .collection(collectionName)
      .where("replyTo", "==", null)
      .where("deleted", "==", false)
      .orderBy("createdAt", "desc")
      .orderBy(FieldPath.documentId(), "desc")
      .limit(PAGE_SIZE + 1)
      .onSnapshot(
        (snapshot) => {
          if (generation !== currentGeneration) return;

          try {
            const messages = snapshot.docs.slice(0, PAGE_SIZE)
              .map(serializeMessage)
              .filter(Boolean)
              .reverse();

            const last = snapshot.docs[Math.min(snapshot.docs.length, PAGE_SIZE) - 1];

            const createdAt = last
              ? timestamp(last.data().createdAt)
              : null;

            const cursor = last && createdAt
              ? { id: last.id, createdAt }
              : null;

            latest = JSON.stringify({
              type: "MESSAGES",
              messages,
              cursor,
              hasMore: cursor !== null && snapshot.size > PAGE_SIZE,
            });

            console.log("[Community Feed] Snapshot", {
              clients: clients.size,
              documents: snapshot.size,
              changes: snapshot.docChanges().length,
            });

            for (const [client, entry] of clients) {
              send(client, entry, latest);
            }
          } catch {
            fail();
          }
        },
        () => {
          if (generation === currentGeneration) fail();
        }
      );

    console.log("[Community Feed] Shared listener started.");
  }

  return {
    add(client, expiresAt, reject) {
      const entry = { expiresAt, reject };
      clients.set(client, entry);

      if (latest !== null) {
        send(client, entry, latest);
      }

      try {
        start();
      } catch {
        fail();
      }
    },

    remove,
  };
}