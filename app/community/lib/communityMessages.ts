import {
  collection,
  query,
  where,
  orderBy,
  documentId,
  limit,
  startAfter,
  getDocsFromServer,
  onSnapshot,
  Timestamp,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "@/app/firebase";
import {
  COMMUNITY_PAGE_SIZE,
  COMMUNITY_COLLECTIONS,
  type CommunityEnvironment,
} from "./communityConfig";
import type { CommunityMessage } from "../types/communityMessage";

function normalizeLikeCount(value: unknown): number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
    ? value
    : 0;
}

export async function sendCommunityMessage(
  text: string,
  replyToMessageId: string | null = null
): Promise<string> {
  const response = await fetch("/api/community/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      replyToMessageId,
    }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || "Unable to send message."
    );
  }

  if (typeof data?.messageId !== "string") {
    throw new Error("Invalid message response.");
  }

  return data.messageId;
}

export async function deleteCommunityMessage(
  messageId: string
): Promise<void> {
  const response = await fetch("/api/community/messages", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messageId,
    }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || "Unable to delete message."
    );
  }

  if (data?.success !== true) {
    throw new Error("Invalid deletion response.");
  }
}

export async function reportCommunityMessage(
  messageId: string,
  reason: string,
  details: string = ""
): Promise<void> {
  const response = await fetch("/api/community/reports", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messageId,
      reason,
      details,
    }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || "Unable to report message."
    );
  }

  if (data?.success !== true) {
    throw new Error("Invalid report response.");
  }
}

export async function loadCommunityLikes(
  messageIds: string[],
  signal?: AbortSignal
): Promise<string[]> {
  const ids = [...new Set(messageIds)];

  if (ids.length === 0) {
    return [];
  }

  const likedMessageIds: string[] = [];

  for (let index = 0; index < ids.length; index += 20) {
    const batch = ids.slice(index, index + 20);

    const params = new URLSearchParams({
      messageIds: batch.join(","),
    });

    const response = await fetch(
      `/api/community/likes?${params.toString()}`,
      {
        method: "GET",
        cache: "no-store",
        signal,
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.error || "Unable to load likes."
      );
    }

    if (
      data?.success !== true ||
      !Array.isArray(data.likedMessageIds) ||
      data.likedMessageIds.some(
        (id: unknown) =>
          typeof id !== "string" || !batch.includes(id)
      )
    ) {
      throw new Error("Invalid likes response.");
    }

    likedMessageIds.push(...data.likedMessageIds);
  }

  return likedMessageIds;
}

export async function updateCommunityLike(
  messageId: string,
  liked: boolean
): Promise<{
  liked: boolean;
  likeCount: number;
}> {
  const response = await fetch("/api/community/likes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messageId,
      liked,
    }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || "Unable to update like."
    );
  }

  if (
    data?.success !== true ||
    data.liked !== liked ||
    !Number.isSafeInteger(data.likeCount) ||
    data.likeCount < 0
  ) {
    throw new Error("Invalid like response.");
  }

  return {
    liked: data.liked,
    likeCount: data.likeCount,
  };
}

export type CommunityConversationMetadata = {
  id: string;
  replyCount: number;
  replyVersion: number;
  firstReply: NonNullable<CommunityMessage["firstReply"]> | null;
};

export type CommunityReplyPage = {
  conversation: CommunityConversationMetadata;
  replies: CommunityMessage[];
  cursorId: string | null;
  hasMore: boolean;
};

export async function loadCommunityReplies(
  conversationId: string,
  cursorId: string | null = null,
  signal?: AbortSignal,
  metadataOnly: boolean = false
): Promise<CommunityReplyPage> {
  const params = new URLSearchParams({
    conversationId,
  });

  if (metadataOnly) {
    params.set("metadataOnly", "true");
  }

  if (cursorId !== null) {
    params.set("cursorId", cursorId);
  }

  const response = await fetch(
    `/api/community/messages?${params.toString()}`,
    {
      method: "GET",
      cache: "no-store",
      signal,
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error || "Unable to load replies."
    );
  }

  if (
    data?.success !== true ||
    !Array.isArray(data.replies) ||
    data.replies.length > COMMUNITY_PAGE_SIZE ||
    typeof data.hasMore !== "boolean" ||
    (
      data.cursorId !== null &&
      (
        typeof data.cursorId !== "string" ||
        !/^[a-zA-Z0-9]{20}$/.test(data.cursorId)
      )
    )
  ) {
    throw new Error("Invalid reply response.");
  }

  const conversation = data.conversation;

  if (
    !conversation ||
    conversation.id !== conversationId ||
    !Number.isSafeInteger(conversation.replyCount) ||
    conversation.replyCount < 0 ||
    !Number.isSafeInteger(conversation.replyVersion) ||
    conversation.replyVersion < 0
  ) {
    throw new Error("Invalid conversation data.");
  }

  const preview = conversation.firstReply;

  let firstReply: CommunityConversationMetadata["firstReply"] =
    null;

  if (preview !== null) {
    if (
      !preview ||
      typeof preview.id !== "string" ||
      !/^[a-zA-Z0-9]{20}$/.test(preview.id) ||
      typeof preview.authorId !== "string" ||
      typeof preview.authorName !== "string" ||
      typeof preview.text !== "string" ||
      (
        preview.authorRole !== "founder" &&
        preview.authorRole !== "member"
      ) ||
      !Number.isSafeInteger(preview.createdAt?.seconds) ||
      !Number.isInteger(preview.createdAt?.nanoseconds) ||
      preview.createdAt.nanoseconds < 0 ||
      preview.createdAt.nanoseconds >= 1000000000
    ) {
      throw new Error("Invalid conversation preview.");
    }

    firstReply = {
      id: preview.id,
      authorId: preview.authorId,
      authorName: preview.authorName,
      authorRole: preview.authorRole,
      authorImageUrl: typeof preview.authorImageUrl === "string" ? preview.authorImageUrl : null,
      text: preview.text,
      likeCount: normalizeLikeCount(preview.likeCount),
      createdAt: new Timestamp(
        preview.createdAt.seconds,
        preview.createdAt.nanoseconds
      ),
    };
  }

  const replies: CommunityMessage[] = [];

  for (const reply of data.replies) {
    if (
      !reply ||
      typeof reply.id !== "string" ||
      !/^[a-zA-Z0-9]{20}$/.test(reply.id) ||
      typeof reply.authorId !== "string" ||
      typeof reply.authorName !== "string" ||
      typeof reply.text !== "string" ||
      (
        reply.authorRole !== "founder" &&
        reply.authorRole !== "member"
      ) ||
      reply.replyTo?.messageId !== conversationId ||
      reply.deleted !== false ||
      !Number.isSafeInteger(reply.createdAt?.seconds) ||
      !Number.isInteger(reply.createdAt?.nanoseconds) ||
      reply.createdAt.nanoseconds < 0 ||
      reply.createdAt.nanoseconds >= 1000000000
    ) {
      throw new Error("Invalid reply data.");
    }

    replies.push({
      id: reply.id,
      authorId: reply.authorId,
      authorName: reply.authorName,
      authorRole: reply.authorRole,
      authorImageUrl: typeof reply.authorImageUrl === "string" ? reply.authorImageUrl : null,
      text: reply.text,
      likeCount: normalizeLikeCount(reply.likeCount),
      createdAt: new Timestamp(
        reply.createdAt.seconds,
        reply.createdAt.nanoseconds
      ),
      replyTo: {
        messageId: conversationId,
      },
      replyCount: 0,
      replyVersion: 0,
      firstReply: null,
      deleted: false,
    });
  }

  return {
    conversation: {
      id: conversation.id,
      replyCount: conversation.replyCount,
      replyVersion: conversation.replyVersion,
      firstReply,
    },
    replies,
    cursorId: data.cursorId,
    hasMore: data.hasMore,
  };
}

function parseCommunityMessage(
  document: QueryDocumentSnapshot
): CommunityMessage | null {
  const data = document.data();

  if (
    typeof data.authorId !== "string" ||
    typeof data.authorName !== "string" ||
    typeof data.text !== "string" ||
    !(data.createdAt instanceof Timestamp) ||
    (
      data.authorRole !== "founder" &&
      data.authorRole !== "member"
    )
  ) {
    return null;
  }

  return {
    id: document.id,
    authorId: data.authorId,
    authorName: data.authorName,
    authorRole: data.authorRole,
    authorImageUrl: typeof data.authorImageUrl === "string" ? data.authorImageUrl : null,
    text: data.deleted === true ? "" : data.text,
    deleted: data.deleted === true,
    createdAt: data.createdAt,
    likeCount: normalizeLikeCount(data.likeCount),
    replyCount:
      typeof data.replyCount === "number" &&
      Number.isSafeInteger(data.replyCount) &&
      data.replyCount >= 0
        ? data.replyCount
        : undefined,
    replyVersion:
      typeof data.replyVersion === "number" &&
      Number.isSafeInteger(data.replyVersion) &&
      data.replyVersion >= 0
        ? data.replyVersion
        : 0,
    firstReply:
      data.deleted !== true &&
      data.firstReply &&
      typeof data.firstReply.id === "string" &&
      /^[a-zA-Z0-9]{20}$/.test(data.firstReply.id) &&
      typeof data.firstReply.authorId === "string" &&
      typeof data.firstReply.authorName === "string" &&
      typeof data.firstReply.text === "string" &&
      data.firstReply.createdAt instanceof Timestamp &&
      (
        data.firstReply.authorRole === "founder" ||
        data.firstReply.authorRole === "member"
      )
        ? {
            id: data.firstReply.id,
            authorId: data.firstReply.authorId,
            authorName: data.firstReply.authorName,
            authorRole: data.firstReply.authorRole,
            authorImageUrl: typeof data.firstReply.authorImageUrl === "string" ? data.firstReply.authorImageUrl : null,
            text: data.firstReply.text,
            likeCount: normalizeLikeCount(data.firstReply.likeCount),
            createdAt: data.firstReply.createdAt,
          }
        : null,
    replyTo:
      typeof data.replyTo?.messageId === "string" &&
      /^[a-zA-Z0-9]{20}$/.test(data.replyTo.messageId)
        ? { messageId: data.replyTo.messageId }
        : null,
  };
}

export type CommunityMessageCursor = {
  id: string;
  createdAt: Timestamp;
};

function getMessageCursor(
  document: QueryDocumentSnapshot | undefined
): CommunityMessageCursor | null {
  if (!document) return null;

  const createdAt = document.data().createdAt;

  if (!(createdAt instanceof Timestamp)) return null;

  return {
    id: document.id,
    createdAt,
  };
}

export type CommunityMessagePage = {
  messages: CommunityMessage[];
  cursor: CommunityMessageCursor | null;
  hasMore: boolean;
};

export async function loadOlderCommunityMessages(
  environment: CommunityEnvironment,
  cursor: CommunityMessageCursor
): Promise<CommunityMessagePage> {
  const messagesQuery = query(
    collection(db, COMMUNITY_COLLECTIONS[environment].messages),
    where("replyTo", "==", null),
    where("deleted", "==", false),
    orderBy("createdAt", "desc"),
    orderBy(documentId(), "desc"),
    startAfter(cursor.createdAt, cursor.id),
    limit(COMMUNITY_PAGE_SIZE + 1)
  );

  const snapshot = await getDocsFromServer(messagesQuery);

  const messages: CommunityMessage[] = [];

  snapshot.docs.slice(0, COMMUNITY_PAGE_SIZE).forEach((document) => {
    const message = parseCommunityMessage(document);

    if (message) {
      messages.push(message);
    }
  });

  const nextCursor = getMessageCursor(
    snapshot.docs[Math.min(snapshot.docs.length, COMMUNITY_PAGE_SIZE) - 1]
  );

  return {
    messages: messages.reverse(),
    cursor: nextCursor,
    hasMore: nextCursor !== null && snapshot.size > COMMUNITY_PAGE_SIZE,
  };
}

export function subscribeToCommunityMessages(
  environment: CommunityEnvironment,
  onMessages: (
    messages: CommunityMessage[],
    cursor: CommunityMessageCursor | null,
    hasMore: boolean
  ) => void,
  onError: (error: Error) => void
): () => void {
  const messagesQuery = query(
    collection(db, COMMUNITY_COLLECTIONS[environment].messages),
    where("replyTo", "==", null),
    where("deleted", "==", false),
    orderBy("createdAt", "desc"),
    orderBy(documentId(), "desc"),
    limit(COMMUNITY_PAGE_SIZE + 1)
  );

  return onSnapshot(
    messagesQuery,
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.metadata.fromCache) {
        return;
      }

      const messages: CommunityMessage[] = [];

      snapshot.docs.slice(0, COMMUNITY_PAGE_SIZE).forEach((document) => {
        const message = parseCommunityMessage(document);

        if (message) {
          messages.push(message);
        }
      });

      const cursor = getMessageCursor(
        snapshot.docs[Math.min(snapshot.docs.length, COMMUNITY_PAGE_SIZE) - 1]
      );

      onMessages(
        messages.reverse(),
        cursor,
        cursor !== null && snapshot.size > COMMUNITY_PAGE_SIZE
      );
    },
    (error) => {
      onError(error);
    }
  );
}