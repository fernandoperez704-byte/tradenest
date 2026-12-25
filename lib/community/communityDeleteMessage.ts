import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebaseAdmin";
import { isCommunityFounder } from "./communityIdentity";
import { getCommunityCollections } from "./communityEnvironment";

type DeleteMessageOptions = {
  userId: string;
  sessionId: string;
  messageId: string;
  moderation?: boolean;
};

export async function deleteCommunityMessage({
  userId,
  sessionId,
  messageId,
  moderation = false,
}: DeleteMessageOptions) {
  if (
    !userId ||
    !sessionId ||
    !/^[a-zA-Z0-9]{20}$/.test(messageId)
  ) {
    return "forbidden";
  }

  if (moderation && !isCommunityFounder(userId)) {
    return "forbidden";
  }

  const collections = getCommunityCollections();

  const revokedSessionRef = adminDb
    .collection(collections.revokedSessions)
    .doc(sessionId);

  const messageRef = adminDb
    .collection(collections.messages)
    .doc(messageId);

  const result = await adminDb.runTransaction(
    async (transaction) => {
      const revokedSession = await transaction.get(
        revokedSessionRef
      );

      if (revokedSession.exists) {
        return "revoked";
      }

      const message = await transaction.get(messageRef);

      if (!message.exists) {
        return "not_found";
      }

      const data = message.data();

      if (data?.authorId !== userId && !moderation) {
        return "forbidden";
      }

      if (data?.deleted === true) {
        return data.replyTo
          ? "success"
          : "delete_conversation_replies";
      }

      if (!data?.replyTo) {
        transaction.update(messageRef, {
          text: "",
          replyCount: 0,
          replyVersion: FieldValue.increment(1),
          firstReply: null,
          deleted: true,
          deletedAt: FieldValue.serverTimestamp(),
        });

        return "delete_conversation_replies";
      }

      const originalMessageId = data?.replyTo?.messageId;

      if (
        typeof originalMessageId === "string" &&
        /^[a-zA-Z0-9]{20}$/.test(originalMessageId) &&
        originalMessageId !== messageId
      ) {
        const originalMessageRef = adminDb
          .collection(collections.messages)
          .doc(originalMessageId);

        const originalMessage = await transaction.get(
          originalMessageRef
        );

        const originalData = originalMessage.data();

        if (
          originalMessage.exists &&
          originalData &&
          originalData.deleted !== true &&
          !originalData.replyTo
        ) {
          const currentReplyCount = originalData.replyCount;

          if (
            typeof currentReplyCount === "number" &&
            Number.isSafeInteger(currentReplyCount) &&
            currentReplyCount > 0
          ) {
            const nextReplyCount = currentReplyCount - 1;

            if (nextReplyCount === 0) {
              transaction.update(originalMessageRef, {
                replyCount: 0,
                replyVersion: FieldValue.increment(1),
                firstReply: null,
              });
            } else if (
              originalData.firstReply?.id === messageId
            ) {
              const activeRepliesQuery = adminDb
                .collection(collections.messages)
                .where("replyTo.messageId", "==", originalMessageId)
                .where("deleted", "==", false)
                .orderBy("createdAt", "asc")
                .limit(2);

              const activeReplies = await transaction.get(
                activeRepliesQuery
              );

              const nextReply = activeReplies.docs.find(
                (reply) => reply.id !== messageId
              );

              const nextReplyData = nextReply?.data();

              transaction.update(originalMessageRef, {
                replyCount: nextReplyCount,
                replyVersion: FieldValue.increment(1),
                firstReply:
                  nextReply && nextReplyData
                    ? {
                        id: nextReply.id,
                        authorId: nextReplyData.authorId,
                        authorName: nextReplyData.authorName,
                        authorRole: nextReplyData.authorRole,
                        authorImageUrl: typeof nextReplyData.authorImageUrl === "string" ? nextReplyData.authorImageUrl : null,
                        text: nextReplyData.text,
                        likeCount: nextReplyData.likeCount ?? 0,
                        createdAt: nextReplyData.createdAt,
                      }
                    : null,
              });
            } else {
              transaction.update(originalMessageRef, {
                replyCount: nextReplyCount,
                replyVersion: FieldValue.increment(1),
              });
            }
          }
        }
      }

      transaction.update(messageRef, {
        text: "",
        deleted: true,
        deletedAt: FieldValue.serverTimestamp(),
      });

      return "success";
    }
  );

  if (result === "delete_conversation_replies") {
    const repliesQuery = adminDb
      .collection(collections.messages)
      .where("replyTo.messageId", "==", messageId)
      .where("deleted", "==", false)
      .orderBy("createdAt", "asc")
      .limit(400);

    while (true) {
      const replies = await repliesQuery.get();

      if (replies.empty) {
        break;
      }

      const batch = adminDb.batch();

      replies.docs.forEach((reply) => {
        batch.update(reply.ref, {
          text: "",
          deleted: true,
          deletedAt: FieldValue.serverTimestamp(),
        });
      });

      await batch.commit();

      if (replies.size < 400) {
        break;
      }
    }

    return "success";
  }

  return result;
}