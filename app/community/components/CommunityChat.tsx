"use client";

import { CommunityEmojiPicker, CommunityEmojiText, CommunityEmojiDraft } from "./CommunityEmojis";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useAuth, useUser, useClerk } from "@clerk/nextjs";
import type { CommunityMessageCursor } from "../lib/communityMessages";
import CommunityAvatar from "./CommunityAvatar";
import { subscribeToCommunityRealtime } from "../lib/communityRealtime";
import {
  authenticateCommunity,
  disconnectCommunityAuth,
  isCommunityEnvironment,
} from "../lib/communityAuth";
import {
  sendCommunityMessage,
  deleteCommunityMessage,
  reportCommunityMessage,

  loadOlderCommunityMessages,
  loadCommunityReplies,
  loadCommunityLikes,
  updateCommunityLike,
} from "../lib/communityMessages";
import type { CommunityMessage } from "../types/communityMessage";
import {
  COMMUNITY_MAX_MESSAGE_LENGTH,
  type CommunityEnvironment,
} from "../lib/communityConfig";

const COMMUNITY_REPORT_OPTIONS = [
  { value: "spam", label: "Spam or advertising" },
  { value: "harassment", label: "Harassment or abusive behavior" },
  { value: "scam", label: "Scam or fraudulent activity" },
  { value: "impersonation", label: "Impersonation" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "other", label: "Other" },
] as const;

const COMMUNITY_MAX_REPORT_DETAILS_LENGTH = 300;

type CommunityConversationState = {
  expanded: boolean;
  replies: CommunityMessage[];
  cursorId: string | null;
  hasMore: boolean;
  loading: boolean;
  error: string;
};

export default function CommunityChat() {
  const { isLoaded, userId, sessionId } = useAuth();
  const { user, isLoaded: isUserLoaded } = useUser();
  const { openUserProfile } = useClerk();

  const needsUsername =
    isUserLoaded && Boolean(user) && !user?.username?.trim();
  const [authStatus, setAuthStatus] = useState("Connecting...");
  const [communityEnvironment, setCommunityEnvironment] =
    useState<CommunityEnvironment | null>(null);
  const authQueue = useRef<Promise<void>>(Promise.resolve());
  const [message, setMessage] = useState("");
  const [draftEmojis, setDraftEmojis] = useState<string[]>([]);
  const [replyToMessageId, setReplyToMessageId] =
    useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [deletingMessageId, setDeletingMessageId] =
    useState<string | null>(null);
  const deletingRef = useRef(false);
  const [messageToDelete, setMessageToDelete] =
    useState<CommunityMessage | null>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const [messageToReport, setMessageToReport] =
    useState<CommunityMessage | null>(null);
  const reportDialogRef = useRef<HTMLDialogElement>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reporting, setReporting] = useState(false);
  const reportingRef = useRef(false);
  const [reportedMessageIds, setReportedMessageIds] =
    useState<Set<string>>(new Set());
  const [reportSuccess, setReportSuccess] = useState("");
  const [messageError, setMessageError] = useState("");
  const sendingRef = useRef(false);
  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [messageLikes, setMessageLikes] = useState<
    Record<string, boolean>
  >({});
  const [updatingLike, setUpdatingLike] =
    useState<string | null>(null);
  const updatingLikeRef = useRef(false);
  const [conversations, setConversations] = useState<
    Record<string, CommunityConversationState>
  >({});
  const conversationRequestsRef = useRef<
    Map<string, AbortController>
  >(new Map());
  const conversationVersionsRef = useRef<
    Map<string, string>
  >(new Map());
  const liveConversationIdsRef = useRef<Set<string>>(
    new Set()
  );
  const expandedConversationIdsRef = useRef<Set<string>>(
    new Set()
  );
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [listenerError, setListenerError] = useState("");
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const shouldScrollRef = useRef(true);
  const paginationCursorRef =
    useRef<CommunityMessageCursor | null>(null);
  const paginationInitializedRef = useRef(false);
  const loadingOlderRef = useRef(false);
  const paginationGenerationRef = useRef(0);
  const scrollRestoreRef = useRef<{
    scrollHeight: number;
    scrollTop: number;
  } | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [paginationError, setPaginationError] = useState("");


  const messagingEnabled = true;

  const orderedMessages: CommunityMessage[] = [];

  messages
    .filter((item) => !item.replyTo && !item.deleted)
    .forEach((item) => {
      orderedMessages.push(item);

      const conversation = conversations[item.id];

      if (
        conversation?.expanded &&
        conversation.replies.length > 0
      ) {
        conversation.replies
          .filter((reply) => !reply.deleted)
          .forEach((reply) => {
            orderedMessages.push(reply);
          });

        return;
      }

      if (
        item.firstReply &&
        (item.replyCount ?? 0) > 0
      ) {
        orderedMessages.push({
          ...item.firstReply,
          replyTo: {
            messageId: item.id,
          },
          replyCount: 0,
          firstReply: null,
          deleted: false,
        });
      }
    });

  const latestAvatarByAuthor = new Map<
    string,
    {
      imageUrl: string | null;
      createdAt: number;
    }
  >();

  function considerAvatar(item: CommunityMessage) {
    if (item.deleted) return;

    const createdAt = item.createdAt.toMillis();
    const previous = latestAvatarByAuthor.get(item.authorId);

    if (!previous || createdAt > previous.createdAt) {
      latestAvatarByAuthor.set(item.authorId, {
        imageUrl: item.authorImageUrl ?? null,
        createdAt,
      });
    }
  }

  orderedMessages.forEach(considerAvatar);

  Object.values(conversations).forEach((conversation) => {
    conversation.replies.forEach(considerAvatar);
  });

  function getMessageAvatar(item: CommunityMessage) {
    if (user?.id === item.authorId) {
      return user.hasImage ? user.imageUrl : null;
    }

    const latest = latestAvatarByAuthor.get(item.authorId);

    return latest
      ? latest.imageUrl
      : item.authorImageUrl ?? null;
  }

  const messagesById = new Map(
    orderedMessages.map((item) => [item.id, item])
  );

  const pendingLikeIds = orderedMessages
    .filter(
      (item) =>
        !item.deleted &&
        item.likeCount !== 0 &&
        messageLikes[item.id] === undefined
    )
    .map((item) => item.id)
    .join(",");

  const replyingTo = replyToMessageId
    ? messagesById.get(replyToMessageId)
    : undefined;

  const composedMessage = [
    message.trim(),
    draftEmojis.join(" "),
  ].filter(Boolean).join(" ");

  const canSend =
    messagingEnabled &&
    isUserLoaded &&
    !needsUsername &&
    authStatus === "Connected" &&
    communityEnvironment !== null &&
    Boolean(userId && sessionId) &&
    !sending &&
    !deletingMessageId &&
    (!replyToMessageId || Boolean(replyingTo && !replyingTo.deleted)) &&
    composedMessage.length > 0 &&
    composedMessage.length <= COMMUNITY_MAX_MESSAGE_LENGTH;


  useEffect(() => {
    if (!isLoaded) return;

    let active = true;
    let renewalTimer: ReturnType<typeof setTimeout> | undefined;

    setCommunityEnvironment(null);
    setAuthStatus("Connecting...");
    setReplyToMessageId(null);
    setMessageToDelete(null);
    setMessageToReport(null);
    setReportedMessageIds(new Set());
    setMessageLikes({});
    setReportSuccess("");

    function connect() {
      authQueue.current = authQueue.current
        .catch(() => {})
        .then(async () => {
          if (!active) return;

          try {
            if (!userId || !sessionId) {
              await disconnectCommunityAuth();

              if (active) {
                setAuthStatus("Disconnected");
              }

              return;
            }

            const firebaseUser = await authenticateCommunity(
              userId,
              sessionId
            );

            if (!active) return;

            const tokenResult = await firebaseUser.getIdTokenResult();

            if (!active) return;

            const expiresAt = Number(
              tokenResult.claims.communityExpiresAt || 0
            );

            const environment =
              tokenResult.claims.communityEnvironment;

            if (
              tokenResult.claims.communityAccess !== true ||
              tokenResult.claims.communitySessionId !== sessionId ||
              !isCommunityEnvironment(environment) ||
              expiresAt <= Math.floor(Date.now() / 1000)
            ) {
              throw new Error("Invalid community permission");
            }

            setCommunityEnvironment(environment);
            setAuthStatus("Connected");

            const renewalDelay = Math.max(
              1000,
              expiresAt * 1000 - Date.now() - 60000
            );

            renewalTimer = setTimeout(connect, renewalDelay);
          } catch (error) {
            await disconnectCommunityAuth().catch(() => {});

            if (active) {
              console.error("Community authentication:", error);
              setCommunityEnvironment(null);
              setAuthStatus("Connection failed");
            }
          }
        });
    }

    connect();

    return () => {
      active = false;

      if (renewalTimer) {
        clearTimeout(renewalTimer);
      }

      authQueue.current = authQueue.current
        .catch(() => {})
        .then(() => disconnectCommunityAuth())
        .catch(console.error);
    };
  }, [isLoaded, userId, sessionId]);

  useEffect(() => {
    if (
      !messagingEnabled ||
      authStatus !== "Connected" ||
      !communityEnvironment ||
      !userId ||
      !sessionId
    ) {
      setMessages([]);
      setMessagesLoading(true);
      setListenerError("");
      paginationCursorRef.current = null;
      paginationInitializedRef.current = false;
      loadingOlderRef.current = false;
      setLoadingOlder(false);
      setHasMoreMessages(false);
      setPaginationError("");
      return;
    }

    setMessages([]);
    setMessagesLoading(true);
    setListenerError("");
    shouldScrollRef.current = true;
    paginationCursorRef.current = null;
    paginationInitializedRef.current = false;
    loadingOlderRef.current = false;
    setLoadingOlder(false);
    setHasMoreMessages(false);
    setPaginationError("");

    const generation = ++paginationGenerationRef.current;
    scrollRestoreRef.current = null;

    const unsubscribe = subscribeToCommunityRealtime(
      communityEnvironment,
      userId,
      sessionId,
      (nextMessages, cursor, hasMore) => {
        if (generation !== paginationGenerationRef.current) {
          return;
        }

        liveConversationIdsRef.current = new Set(
          nextMessages.map((item) => item.id)
        );

        if (!paginationInitializedRef.current || !hasMore) {
          paginationCursorRef.current = hasMore ? cursor : null;
          paginationInitializedRef.current = true;
          setHasMoreMessages(hasMore);

          if (!hasMore) {
            setPaginationError("");
          }
        }

        setMessages((previousMessages) => {
          const mergedMessages = new Map<string, CommunityMessage>();

          if (hasMore && cursor) {
            previousMessages.forEach((item) => {
              const comparison =
                item.createdAt.seconds - cursor.createdAt.seconds ||
                item.createdAt.nanoseconds - cursor.createdAt.nanoseconds ||
                (item.id > cursor.id ? 1 : item.id < cursor.id ? -1 : 0);

              if (comparison < 0 && !item.deleted) {
                mergedMessages.set(item.id, item);
              }
            });
          }

          nextMessages.forEach((item) => {
            mergedMessages.set(item.id, item);
          });

          return Array.from(mergedMessages.values()).sort(
            (a, b) =>
              b.createdAt.seconds - a.createdAt.seconds ||
              b.createdAt.nanoseconds - a.createdAt.nanoseconds ||
              (a.id > b.id ? -1 : a.id < b.id ? 1 : 0)
          );
        });

        setMessagesLoading(false);
      },
      (error) => {
        if (generation !== paginationGenerationRef.current) {
          return;
        }

        paginationGenerationRef.current++;
        paginationCursorRef.current = null;
        loadingOlderRef.current = false;
        scrollRestoreRef.current = null;

        console.error("Community message listener:", error);
        setMessages([]);
        setLoadingOlder(false);
        setHasMoreMessages(false);
        setPaginationError("");
        setListenerError("Unable to load messages.");
        setMessagesLoading(false);
      }
    );

    return () => {
      paginationGenerationRef.current++;
      scrollRestoreRef.current = null;
      liveConversationIdsRef.current.clear();
      unsubscribe();
    };
  }, [
    messagingEnabled,
    authStatus,
    communityEnvironment,
    userId,
    sessionId,
  ]);

  useEffect(() => {
    const requests = conversationRequestsRef.current;
    const versions = conversationVersionsRef.current;

    versions.clear();
    expandedConversationIdsRef.current.clear();
    setConversations({});

    return () => {
      requests.forEach((controller) => {
        controller.abort();
      });

      requests.clear();
      versions.clear();
      expandedConversationIdsRef.current.clear();
    };
  }, [
    authStatus,
    communityEnvironment,
    userId,
    sessionId,
    listenerError,
  ]);

  useEffect(() => {
    if (
      authStatus !== "Connected" ||
      !communityEnvironment ||
      listenerError
    ) {
      return;
    }

    const versions = conversationVersionsRef.current;

    messages.forEach((item) => {
      if (item.replyTo) return;

      const version = [
        item.deleted === true,
        item.replyVersion ?? 0,
        item.replyCount ?? 0,
        item.firstReply?.id ?? "",
      ].join(":");

      const previousVersion = versions.get(item.id);

      versions.set(item.id, version);

      if (
        previousVersion === undefined ||
        previousVersion === version
      ) {
        return;
      }

      if (item.deleted || !item.replyCount) {
        expandedConversationIdsRef.current.delete(item.id);

        conversationRequestsRef.current
          .get(item.id)
          ?.abort();

        conversationRequestsRef.current.delete(item.id);

        setConversations((previous) => {
          if (!previous[item.id]) return previous;

          const next = { ...previous };
          delete next[item.id];
          return next;
        });

        return;
      }

      if (expandedConversationIdsRef.current.has(item.id)) {
        conversationRequestsRef.current
          .get(item.id)
          ?.abort();

        conversationRequestsRef.current.delete(item.id);

        void handleLoadConversationReplies(item.id);
      }
    });
  }, [
    messages,
    conversations,
    authStatus,
    communityEnvironment,
    listenerError,
  ]);

  useEffect(() => {
    if (
      authStatus !== "Connected" ||
      !userId ||
      !sessionId ||
      !pendingLikeIds
    ) {
      return;
    }

    const controller = new AbortController();
    const ids = pendingLikeIds.split(",");

    loadCommunityLikes(ids, controller.signal)
      .then((likedIds) => {
        if (controller.signal.aborted) return;

        const likedSet = new Set(likedIds);

        setMessageLikes((previous) => {
          const next = { ...previous };

          ids.forEach((id) => {
            if (next[id] === undefined) {
              next[id] = likedSet.has(id);
            }
          });

          return next;
        });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.error("Community likes:", error);
          setMessageError("Unable to load likes. Refresh to retry.");
        }
      });

    return () => controller.abort();
  }, [authStatus, userId, sessionId, pendingLikeIds]);

  useLayoutEffect(() => {
    const container = messagesContainerRef.current;

    if (!container) return;

    const restore = scrollRestoreRef.current;

    if (restore) {
      container.scrollTop = restore.scrollTop;

      scrollRestoreRef.current = null;
      return;
    }

    if (shouldScrollRef.current) {
      container.scrollTop = 0;
    }
  }, [messages]);

  function handleToggleConversation(
    item: CommunityMessage
  ) {
    if (
      authStatus !== "Connected" ||
      !communityEnvironment ||
      !userId ||
      !sessionId ||
      listenerError ||
      item.deleted ||
      item.replyTo ||
      !item.replyCount
    ) {
      return;
    }

    if (
      expandedConversationIdsRef.current.has(item.id) ||
      conversationRequestsRef.current.has(item.id)
    ) {
      expandedConversationIdsRef.current.delete(item.id);

      conversationRequestsRef.current
        .get(item.id)
        ?.abort();

      conversationRequestsRef.current.delete(item.id);

      setConversations((previous) => {
        const next = { ...previous };
        delete next[item.id];
        return next;
      });

      return;
    }

    expandedConversationIdsRef.current.add(item.id);

    void handleLoadConversationReplies(item.id);
  }

  async function handleLoadConversationReplies(
    conversationId: string,
    cursorId: string | null = null
  ) {
    if (
      authStatus !== "Connected" ||
      !communityEnvironment ||
      !userId ||
      !sessionId ||
      listenerError ||
      !expandedConversationIdsRef.current.has(conversationId) ||
      conversationRequestsRef.current.has(conversationId)
    ) {
      return;
    }

    const generation = paginationGenerationRef.current;
    const controller = new AbortController();

    conversationRequestsRef.current.set(
      conversationId,
      controller
    );

    setConversations((previous) => ({
      ...previous,
      [conversationId]: {
        expanded: true,
        replies:
          cursorId !== null
            ? previous[conversationId]?.replies ?? []
            : [],
        cursorId,
        hasMore:
          previous[conversationId]?.hasMore ?? false,
        loading: true,
        error: "",
      },
    }));

    try {
      const page = await loadCommunityReplies(
        conversationId,
        cursorId,
        controller.signal
      );

      if (
        controller.signal.aborted ||
        generation !== paginationGenerationRef.current ||
        conversationRequestsRef.current.get(conversationId) !==
          controller
      ) {
        return;
      }

      if (
        !liveConversationIdsRef.current.has(conversationId)
      ) {
        const metadata = page.conversation;

        conversationVersionsRef.current.set(
          conversationId,
          [
            false,
            metadata.replyVersion,
            metadata.replyCount,
            metadata.firstReply?.id ?? "",
          ].join(":")
        );

        setMessages((previousMessages) =>
          previousMessages.map((item) => {
            if (
              item.id !== conversationId ||
              item.deleted ||
              (item.replyVersion ?? 0) >
                metadata.replyVersion
            ) {
              return item;
            }

            return {
              ...item,
              replyCount: metadata.replyCount,
              replyVersion: metadata.replyVersion,
              firstReply: metadata.firstReply,
            };
          })
        );
      }

      setConversations((previous) => {
        const current = previous[conversationId];

        if (!current?.expanded) {
          return previous;
        }

        const mergedReplies = new Map<
          string,
          CommunityMessage
        >();

        if (cursorId !== null) {
          current.replies.forEach((reply) => {
            mergedReplies.set(reply.id, reply);
          });
        }

        page.replies.forEach((reply) => {
          mergedReplies.set(reply.id, reply);
        });

        return {
          ...previous,
          [conversationId]: {
            expanded: true,
            replies: Array.from(mergedReplies.values()).sort(
              (a, b) =>
                a.createdAt.seconds - b.createdAt.seconds ||
                a.createdAt.nanoseconds -
                  b.createdAt.nanoseconds ||
                (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
            ),
            cursorId: page.cursorId,
            hasMore: page.hasMore,
            loading: false,
            error: "",
          },
        };
      });
    } catch (error) {
      if (
        controller.signal.aborted ||
        generation !== paginationGenerationRef.current ||
        conversationRequestsRef.current.get(conversationId) !==
          controller
      ) {
        return;
      }

      setConversations((previous) => {
        const current = previous[conversationId];

        if (!current?.expanded) {
          return previous;
        }

        return {
          ...previous,
          [conversationId]: {
            ...current,
            loading: false,
            error:
              error instanceof Error
                ? error.message
                : "Unable to load replies.",
          },
        };
      });
    } finally {
      if (
        conversationRequestsRef.current.get(conversationId) ===
        controller
      ) {
        conversationRequestsRef.current.delete(
          conversationId
        );
      }
    }
  }

  async function refreshOlderConversation(
    conversationId: string
  ) {
    if (liveConversationIdsRef.current.has(conversationId)) {
      return;
    }

    const generation = paginationGenerationRef.current;

    try {
      const page = await loadCommunityReplies(
        conversationId,
        null,
        undefined,
        true
      );

      if (
        generation !== paginationGenerationRef.current ||
        liveConversationIdsRef.current.has(conversationId)
      ) {
        return;
      }

      const metadata = page.conversation;

      setMessages((previousMessages) =>
        previousMessages.map((item) => {
          if (
            item.id !== conversationId ||
            item.deleted ||
            (item.replyVersion ?? 0) > metadata.replyVersion
          ) {
            return item;
          }

          return {
            ...item,
            replyCount: metadata.replyCount,
            replyVersion: metadata.replyVersion,
            firstReply: metadata.firstReply,
          };
        })
      );
    } catch (error) {
      console.error("Community metadata refresh:", error);
    }
  }

  async function handleLoadOlderMessages() {
    const cursor = paginationCursorRef.current;

    if (
      !messagingEnabled ||
      authStatus !== "Connected" ||
      !communityEnvironment ||
      !userId ||
      !sessionId ||
      listenerError ||
      !hasMoreMessages ||
      !cursor ||
      loadingOlderRef.current
    ) {
      return;
    }

    const generation = paginationGenerationRef.current;

    loadingOlderRef.current = true;
    setLoadingOlder(true);
    setPaginationError("");

    try {
      const page = await loadOlderCommunityMessages(
        communityEnvironment,
        cursor
      );

      if (
        generation !== paginationGenerationRef.current ||
        paginationCursorRef.current !== cursor
      ) {
        return;
      }

      paginationCursorRef.current = page.cursor;
      setHasMoreMessages(page.hasMore);

      if (page.messages.length > 0) {
        const container = messagesContainerRef.current;

        if (container) {
          scrollRestoreRef.current = {
            scrollHeight: container.scrollHeight,
            scrollTop: container.scrollTop,
          };
        }

        shouldScrollRef.current = false;

        setMessages((previousMessages) => {
          const mergedMessages = new Map<string, CommunityMessage>();

          page.messages.forEach((item) => {
            mergedMessages.set(item.id, item);
          });

          previousMessages.forEach((item) => {
            mergedMessages.set(item.id, item);
          });

          return Array.from(mergedMessages.values()).sort(
            (a, b) =>
              b.createdAt.seconds - a.createdAt.seconds ||
              b.createdAt.nanoseconds - a.createdAt.nanoseconds ||
              (a.id > b.id ? -1 : a.id < b.id ? 1 : 0)
          );
        });
      }
    } catch (error) {
      if (
        generation !== paginationGenerationRef.current ||
        paginationCursorRef.current !== cursor
      ) {
        return;
      }

      console.error("Community pagination:", error);
      setPaginationError("Unable to load older messages.");
    } finally {
      if (generation === paginationGenerationRef.current) {
        loadingOlderRef.current = false;
        setLoadingOlder(false);
      }
    }
  }

  useEffect(() => {
    const dialog = deleteDialogRef.current;

    if (!dialog) return;

    if (messageToDelete && !dialog.open) {
      dialog.showModal();
    } else if (!messageToDelete && dialog.open) {
      dialog.close();
    }
  }, [messageToDelete]);

  useEffect(() => {
    const dialog = reportDialogRef.current;

    if (!dialog) return;

    if (messageToReport && !dialog.open) {
      dialog.showModal();
    } else if (!messageToReport) {
      if (dialog.open) {
        dialog.close();
      }

      setReportReason("");
      setReportDetails("");
    }
  }, [messageToReport]);

  useEffect(() => {
    if (!reportSuccess) return;

    const timer = setTimeout(() => {
      setReportSuccess("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [reportSuccess]);

  async function handleLikeMessage(item: CommunityMessage) {
    if (
      authStatus !== "Connected" ||
      !communityEnvironment ||
      !userId ||
      !sessionId ||
      item.deleted ||
      (messageLikes[item.id] === undefined && item.likeCount !== 0) ||
      updatingLikeRef.current
    ) {
      return;
    }

    const generation = paginationGenerationRef.current;

    updatingLikeRef.current = true;
    setUpdatingLike(item.id);
    setMessageError("");

    try {
      const result = await updateCommunityLike(
        item.id,
        !messageLikes[item.id]
      );

      if (generation !== paginationGenerationRef.current) {
        return;
      }

      setMessageLikes((previous) => ({
        ...previous,
        [item.id]: result.liked,
      }));

      shouldScrollRef.current = false;

      setMessages((previous) =>
        previous.map((entry) => {
          if (entry.id === item.id) {
            return {
              ...entry,
              likeCount: result.likeCount,
            };
          }

          if (entry.firstReply?.id === item.id) {
            return {
              ...entry,
              firstReply: {
                ...entry.firstReply,
                likeCount: result.likeCount,
              },
            };
          }

          return entry;
        })
      );

      if (item.replyTo) {
        const conversationId = item.replyTo.messageId;

        setConversations((previous) => {
          const conversation = previous[conversationId];

          if (!conversation) return previous;

          return {
            ...previous,
            [conversationId]: {
              ...conversation,
              replies: conversation.replies.map((reply) =>
                reply.id === item.id
                  ? {
                      ...reply,
                      likeCount: result.likeCount,
                    }
                  : reply
              ),
            },
          };
        });
      }
    } catch (error) {
      if (generation === paginationGenerationRef.current) {
        setMessageError(
          error instanceof Error
            ? error.message
            : "Unable to update like."
        );
      }
    } finally {
      updatingLikeRef.current = false;
      setUpdatingLike(null);
    }
  }

  async function handleReportMessage(item: CommunityMessage) {
    if (
      authStatus !== "Connected" ||
      !communityEnvironment ||
      !userId ||
      !sessionId ||
      item.authorId === userId ||
      item.deleted ||
      !COMMUNITY_REPORT_OPTIONS.some(
        (option) => option.value === reportReason
      ) ||
      reportDetails.length > COMMUNITY_MAX_REPORT_DETAILS_LENGTH ||
      reportedMessageIds.has(item.id) ||
      reportingRef.current
    ) {
      return;
    }

    const generation = paginationGenerationRef.current;

    reportingRef.current = true;
    setReporting(true);
    setMessageToReport(null);
    setMessageError("");
    setReportSuccess("");

    try {
      await reportCommunityMessage(
        item.id,
        reportReason,
        reportDetails.trim()
      );

      if (generation !== paginationGenerationRef.current) {
        return;
      }

      setReportedMessageIds((previousIds) => {
        const nextIds = new Set(previousIds);
        nextIds.add(item.id);
        return nextIds;
      });

      setReportSuccess("Message reported successfully.");
    } catch (error) {
      if (generation === paginationGenerationRef.current) {
        setMessageError(
          error instanceof Error
            ? error.message
            : "Unable to report message."
        );
      }
    } finally {
      reportingRef.current = false;
      setReporting(false);
    }
  }

  async function handleDeleteMessage(item: CommunityMessage) {
    if (
      authStatus !== "Connected" ||
      !communityEnvironment ||
      !userId ||
      !sessionId ||
      item.authorId !== userId ||
      item.deleted ||
      sendingRef.current ||
      deletingRef.current
    ) {
      return;
    }

    setMessageToDelete(null);

    const generation = paginationGenerationRef.current;

    deletingRef.current = true;
    setDeletingMessageId(item.id);
    setMessageError("");

    try {
      await deleteCommunityMessage(item.id);

      if (generation !== paginationGenerationRef.current) {
        return;
      }

      const conversationId =
        item.replyTo?.messageId ?? item.id;

      const deletingConversation = !item.replyTo;

      if (deletingConversation) {
        expandedConversationIdsRef.current.delete(conversationId);
      }

      if (
        deletingConversation ||
        !liveConversationIdsRef.current.has(conversationId)
      ) {
        conversationRequestsRef.current
          .get(conversationId)
          ?.abort();

        conversationRequestsRef.current.delete(
          conversationId
        );
      }

      setMessages((previousMessages) =>
        previousMessages.map((message) => {
          if (
            message.id === item.id ||
            (
              deletingConversation &&
              message.replyTo?.messageId === conversationId
            )
          ) {
            return {
              ...message,
              text: "",
              replyCount: 0,
              firstReply: null,
              deleted: true,
            };
          }

          if (
            !deletingConversation &&
            message.id === conversationId &&
            message.firstReply?.id === item.id
          ) {
            return {
              ...message,
              firstReply: null,
            };
          }

          return message;
        })
      );

      setConversations((previous) => {
        const next = { ...previous };

        if (deletingConversation) {
          delete next[conversationId];
        } else if (next[conversationId]) {
          next[conversationId] = {
            ...next[conversationId],
            replies: next[conversationId].replies.filter(
              (reply) => reply.id !== item.id
            ),
            loading:
              conversationRequestsRef.current.has(conversationId),
          };
        }

        return next;
      });

      setReplyToMessageId((previousId) => {
        if (previousId === item.id) {
          return null;
        }

        if (
          deletingConversation &&
          previousId &&
          messagesById.get(previousId)?.replyTo?.messageId ===
            conversationId
        ) {
          return null;
        }

        return previousId;
      });

      if (
        !deletingConversation &&
        !liveConversationIdsRef.current.has(conversationId)
      ) {
        shouldScrollRef.current = false;

        if (
          expandedConversationIdsRef.current.has(conversationId)
        ) {
          void handleLoadConversationReplies(
            conversationId
          );
        } else {
          void refreshOlderConversation(conversationId);
        }
      }
    } catch (error) {
      if (generation === paginationGenerationRef.current) {
        setMessageError(
          error instanceof Error
            ? error.message
            : "Unable to delete message."
        );
      }
    } finally {
      deletingRef.current = false;
      setDeletingMessageId(null);
    }
  }

  function insertCommunityEmoji(code: string) {
    const next = [...draftEmojis, code];

    const nextMessage = [
      message.trim(),
      next.join(" "),
    ].filter(Boolean).join(" ");

    if (nextMessage.length > COMMUNITY_MAX_MESSAGE_LENGTH) {
      setMessageError("Message is too long for another emoji.");
      return false;
    }

    setDraftEmojis(next);
    setMessageError("");

    return true;
  }

  async function handleSendMessage() {
    if (!canSend || sendingRef.current) return;

    const text = composedMessage;

    if (
      !text ||
      text.length > COMMUNITY_MAX_MESSAGE_LENGTH
    ) {
      return;
    }

    sendingRef.current = true;
    setSending(true);
    setMessageError("");

    try {
      const conversationId = replyingTo
        ? replyingTo.replyTo?.messageId ?? replyingTo.id
        : null;

      const generation = paginationGenerationRef.current;

      await sendCommunityMessage(text, replyToMessageId);

      if (generation !== paginationGenerationRef.current) {
        return;
      }

      if (conversationId) {
        shouldScrollRef.current = false;

        if (
          !liveConversationIdsRef.current.has(conversationId) &&
          expandedConversationIdsRef.current.has(conversationId)
        ) {
          conversationRequestsRef.current
            .get(conversationId)
            ?.abort();

          conversationRequestsRef.current.delete(
            conversationId
          );

          void handleLoadConversationReplies(
            conversationId
          );
        } else if (
          !liveConversationIdsRef.current.has(conversationId)
        ) {
          void refreshOlderConversation(conversationId);
        }
      } else {
        shouldScrollRef.current = true;

        if (messagesContainerRef.current) {
          messagesContainerRef.current.scrollTop = 0;
        }
      }

      setMessage("");
      setDraftEmojis([]);
      setReplyToMessageId(null);
    } catch (error) {
      setMessageError(
        error instanceof Error
          ? error.message
          : "Unable to send message."
      );
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  return (
    <section className="flex h-[calc(100dvh-198px)] min-h-[320px] flex-col overflow-hidden sm:h-[calc(100dvh-208px)] xl:mt-3 xl:h-[calc(100dvh-220px)] xl:rounded-lg xl:border xl:border-zinc-800">
      <div className="flex shrink-0 items-center gap-2 px-3 py-1.5 xl:px-4">
        <span
          className={`h-2 w-2 rounded-full ${
            authStatus === "Connected"
              ? "bg-green-500"
              : authStatus === "Connection failed"
                ? "bg-red-500"
                : "bg-zinc-500"
          }`}
        />

        <span className="text-[10px] text-zinc-400">
          {authStatus}
        </span>
      </div>

      <div
        ref={messagesContainerRef}
        onScroll={(event) => {
          const container = event.currentTarget;

          shouldScrollRef.current =
            container.scrollTop < 80;

          if (
            container.scrollHeight -
              container.scrollTop -
              container.clientHeight <=
              80 &&
            !shouldScrollRef.current &&
            !paginationError
          ) {
            void handleLoadOlderMessages();
          }
        }}
        className="flex-1 overflow-y-auto p-3 education-scrollbar xl:p-4"
      >
        {!messagingEnabled ? (
          <p className="text-center text-sm text-zinc-500">
            Community messaging is not available yet.
          </p>
        ) : listenerError ? (
          <p className="text-center text-sm text-red-400">
            {listenerError}
          </p>
        ) : messagesLoading ? (
          <p className="text-center text-sm text-zinc-500">
            Loading messages...
          </p>
        ) : !messages.some((item) => !item.deleted) && !hasMoreMessages ? (
          <p className="text-center text-sm text-zinc-500">
            No messages yet. Start the conversation.
          </p>
        ) : (
          <div className="space-y-4">


            {orderedMessages.filter((item) => !item.deleted).map((item) => (
              <div
                key={item.id}
                className={`flex min-w-0 items-start gap-2 ${
                  item.replyTo
                    ? "ml-6 border-l-2 border-cyan-400/40 pl-3"
                    : ""
                }`}
              >
                <CommunityAvatar
                  name={item.authorName}
                  imageUrl={getMessageAvatar(item)}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 sm:gap-2">

                  <span className="break-all text-sm font-semibold text-white">
                    {item.authorName}
                  </span>

                  {item.authorRole === "founder" && (
                    <span className="rounded border border-cyan-400/30 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-cyan-400">
                      Founder
                    </span>
                  )}

                  <div className="basis-full sm:hidden" />

                  <span className="text-xs text-zinc-500">
                    {item.createdAt.toDate().toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>

                  <button
                    type="button"
                    hidden={item.deleted === true}
                    disabled={
                      authStatus !== "Connected" ||
                      sending ||
                      Boolean(deletingMessageId) ||
                      item.deleted === true
                    }
                    onClick={() => {
                      setReplyToMessageId(item.id);
                      setMessageError("");
                    }}
                    title="Reply"
                    aria-label="Reply to message"
                    className="inline-flex items-center justify-center p-1 text-cyan-400 transition-colors hover:text-cyan-200 disabled:opacity-50"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                      <path d="M9 10h7" />
                      <path d="M9 14h5" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    disabled={
                      authStatus !== "Connected" ||
                      (messageLikes[item.id] === undefined && item.likeCount !== 0) ||
                      updatingLike === item.id ||
                      item.deleted === true
                    }
                    onClick={() => {
                      void handleLikeMessage(item);
                    }}
                    title={
                      messageLikes[item.id] ? "Unlike" : "Like"
                    }
                    aria-label={
                      messageLikes[item.id]
                        ? "Unlike message"
                        : "Like message"
                    }
                    aria-pressed={messageLikes[item.id] === true}
                    className={`inline-flex items-center gap-1 p-1 text-xs transition-colors hover:text-red-400 ${
                      messageLikes[item.id]
                        ? "text-red-400"
                        : "text-zinc-500"
                    }`}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill={
                        messageLikes[item.id]
                          ? "currentColor"
                          : "none"
                      }
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>

                    {(item.likeCount ?? 0) > 0 && (
                      <span>{item.likeCount}</span>
                    )}
                  </button>

                  {userId &&
                    item.authorId !== userId &&
                    !item.deleted &&
                    !reportedMessageIds.has(item.id) && (
                    <button
                      type="button"
                      disabled={
                        authStatus !== "Connected" ||
                        reporting ||
                        sending ||
                        Boolean(deletingMessageId)
                      }
                      onClick={() => {
                        setMessageToReport(item);
                      }}
                      title="Report message"
                      aria-label="Report message"
                      className="inline-flex items-center justify-center p-1 text-zinc-500 transition-colors hover:text-red-400 disabled:opacity-50"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M4 22V3" />
                        <path d="M4 4c4-4 8 4 12 0l4-1v12l-4 1c-4 4-8-4-12 0" />
                      </svg>
                    </button>
                  )}

                  {item.authorId === userId && !item.deleted && (
                    <button
                      type="button"
                      disabled={
                        authStatus !== "Connected" ||
                        sending ||
                        Boolean(deletingMessageId)
                      }
                      onClick={() => {
                        setMessageToDelete(item);
                      }}
                      title="Delete message"
                      aria-label="Delete message"
                      className="inline-flex items-center justify-center p-1 text-zinc-500 transition-colors hover:text-red-400 disabled:opacity-50"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 6h18" />
                        <path d="M19 6l-1 14H6L5 6" />
                        <path d="M9 6V3h6v3" />
                        <path d="M10 10v6" />
                        <path d="M14 10v6" />
                      </svg>
                    </button>
                  )}
                </div>

                {!item.replyTo && (item.replyCount ?? 0) > 0 ? (
                  <>
                    <button
                      type="button"
                      aria-expanded={
                        conversations[item.id]?.expanded === true
                      }
                      onClick={() => {
                        handleToggleConversation(item);
                      }}
                      className="mt-1 block w-full whitespace-pre-wrap break-words text-left text-base leading-7 text-zinc-300 transition-colors hover:text-white"
                    >
                      <CommunityEmojiText text={item.text} />
                    </button>

                    <button
                      type="button"
                      aria-expanded={
                        conversations[item.id]?.expanded === true
                      }
                      onClick={() => {
                        handleToggleConversation(item);
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 transition-colors hover:text-cyan-200"
                    >
                      {item.replyCount}{" "}
                      {item.replyCount === 1 ? "reply" : "replies"}

                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className={`transition-transform duration-200 ${
                          conversations[item.id]?.expanded
                            ? "rotate-180"
                            : ""
                        }`}
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                  </>
                ) : (
                  <p className="mt-1 whitespace-pre-wrap break-words text-base leading-7 text-zinc-300">
                    <CommunityEmojiText text={item.text} />
                  </p>
                )}
                {(() => {
                  const conversationId =
                    item.replyTo?.messageId ?? item.id;

                  const conversation =
                    conversations[conversationId];

                  if (!conversation?.expanded) {
                    return null;
                  }

                  const lastReply =
                    conversation.replies[
                      conversation.replies.length - 1
                    ];

                  const originalMessage =
                    messagesById.get(conversationId);

                  const lastVisibleId =
                    lastReply?.id ??
                    originalMessage?.firstReply?.id ??
                    conversationId;

                  if (item.id !== lastVisibleId) {
                    return null;
                  }

                  return (
                    <div className="mt-3">
                      {conversation.loading ? (
                        <p
                          role="status"
                          className="text-xs text-zinc-500"
                        >
                          Loading replies...
                        </p>
                      ) : conversation.error ? (
                        <button
                          type="button"
                          onClick={() => {
                            void handleLoadConversationReplies(
                              conversationId,
                              conversation.cursorId
                            );
                          }}
                          className="text-left text-xs text-red-400 transition-colors hover:text-red-300"
                        >
                          {conversation.error} Tap to retry.
                        </button>
                      ) : conversation.hasMore &&
                        conversation.cursorId ? (
                        <button
                          type="button"
                          onClick={() => {
                            void handleLoadConversationReplies(
                              conversationId,
                              conversation.cursorId
                            );
                          }}
                          className="text-xs font-medium text-cyan-400 transition-colors hover:text-cyan-200"
                        >
                          Load more replies
                        </button>
                      ) : null}
                    </div>
                  );
                })()}
                </div>
              </div>
            ))}

            {loadingOlder ? (
              <p className="py-2 text-center text-xs text-zinc-500">
                Loading older messages...
              </p>
            ) : paginationError ? (
              <button
                type="button"
                onClick={() => {
                  void handleLoadOlderMessages();
                }}
                className="w-full py-2 text-center text-xs text-red-400 hover:text-red-300"
              >
                {paginationError} Tap to retry.
              </button>
            ) : hasMoreMessages ? (
              <button
                type="button"
                onClick={() => {
                  void handleLoadOlderMessages();
                }}
                className="w-full py-2 text-center text-xs text-cyan-400 hover:text-cyan-300"
              >
                Load older messages
              </button>
            ) : null}
          </div>
        )}
      </div>

      <div className="relative border-t border-zinc-800 p-3">
        {replyToMessageId && (
          <div className="mb-3 flex items-center justify-between gap-3 border-l-2 border-cyan-400 bg-zinc-900/50 px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-cyan-400">
                Replying to {replyingTo?.authorName || "message"}
              </p>

              <p className="mt-1 truncate text-xs text-zinc-400">
                <CommunityEmojiText text={replyingTo?.text || "Original message unavailable"} compact />
              </p>
            </div>

            <button
              type="button"
              disabled={sending}
              onClick={() => {
                setReplyToMessageId(null);
                setMessageError("");
              }}
              className="shrink-0 text-xs text-zinc-400 hover:text-white disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        )}

        {reportSuccess && (
          <p
            role="status"
            className="mb-2 text-xs text-green-400"
          >
            {reportSuccess}
          </p>
        )}

        {messageError && (
          <p className="mb-2 text-xs text-red-400">
            {messageError}
          </p>
        )}

        {needsUsername && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-zinc-400">
              Set your username and optional profile picture to join the conversation.
            </p>

            <button
              type="button"
              onClick={() => openUserProfile()}
              className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-400 transition-colors hover:border-cyan-400/60"
            >
              Set Profile
            </button>
          </div>
        )}

        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSendMessage();
          }}
        >
          <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-cyan-500/30 bg-black px-3 shadow-[0_0_8px_rgba(34,211,238,0.12)] transition-all hover:border-cyan-500/60 focus-within:border-cyan-400 focus-within:shadow-[0_0_15px_rgba(34,211,238,0.25)] sm:h-12">
            <input
              type="text"
              placeholder={
                needsUsername
                  ? "Set your username to post..."
                  : draftEmojis.length
                    ? ""
                    : "Write a message..."
              }
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
                setMessageError("");
              }}
              maxLength={Math.max(
                0,
                COMMUNITY_MAX_MESSAGE_LENGTH -
                  draftEmojis.join(" ").length -
                  (draftEmojis.length ? 1 : 0)
              )}
              disabled={
                !messagingEnabled ||
                !isUserLoaded ||
                needsUsername ||
                authStatus !== "Connected" ||
                !communityEnvironment ||
                sending
              }
              className="min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-zinc-500 sm:text-sm"
              aria-label="Write a community message"
            />

            <CommunityEmojiDraft
              codes={draftEmojis}
              disabled={sending}
              onRemove={(index) => {
                setDraftEmojis((previous) =>
                  previous.filter((_, itemIndex) =>
                    itemIndex !== index
                  )
                );
                setMessageError("");
              }}
            />
          </div>

          <CommunityEmojiPicker
            disabled={
              !messagingEnabled ||
              !isUserLoaded ||
              needsUsername ||
              authStatus !== "Connected" ||
              !communityEnvironment ||
              sending
            }
            onSelect={insertCommunityEmoji}
          />

          <button
            type="submit"
            disabled={!canSend}
            className="h-10 shrink-0 whitespace-nowrap rounded-lg bg-cyan-500 px-4 text-sm font-bold text-black transition hover:bg-cyan-400 disabled:opacity-50 sm:h-12"
          >
            {sending ? "Sending..." : "Send"}
          </button>
        </form>
      </div>

      <dialog
        ref={deleteDialogRef}
        aria-labelledby="community-delete-title"
        aria-describedby="community-delete-description"
        onCancel={(event) => {
          event.preventDefault();
          setMessageToDelete(null);
        }}
        className="fixed inset-0 m-auto w-[calc(100%-32px)] max-w-[300px] rounded-lg border border-zinc-800 bg-black p-4 text-white shadow-[0_0_30px_rgba(0,0,0,0.8)] backdrop:bg-black/70"
      >
        <div className="flex items-center gap-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0 text-red-400"
            aria-hidden="true"
          >
            <path d="M3 6h18" />
            <path d="M19 6l-1 14H6L5 6" />
            <path d="M9 6V3h6v3" />
            <path d="M10 10v6" />
            <path d="M14 10v6" />
          </svg>

          <h3
            id="community-delete-title"
            className="text-base font-semibold text-white"
          >
            {messageToDelete && !messageToDelete.replyTo
              ? "Delete conversation?"
              : "Delete message?"}
          </h3>
        </div>

        <p
          id="community-delete-description"
          className="mt-2 text-xs leading-relaxed text-zinc-400"
        >
          {messageToDelete?.replyTo
            ? "Delete this reply permanently?"
            : "Delete this message and all its replies?"}
        </p>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => {
              setMessageToDelete(null);
            }}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:border-cyan-400 hover:text-white"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={
              !messageToDelete ||
              authStatus !== "Connected" ||
              Boolean(deletingMessageId)
            }
            onClick={() => {
              if (messageToDelete) {
                void handleDeleteMessage(messageToDelete);
              }
            }}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-50"
          >
            Delete
          </button>
        </div>
      </dialog>

      <dialog
        ref={reportDialogRef}
        aria-labelledby="community-report-title"
        aria-describedby="community-report-description"
        onCancel={(event) => {
          event.preventDefault();
          setMessageToReport(null);
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_32px)] max-w-[340px] overflow-y-auto rounded-lg border border-zinc-800 bg-black p-4 text-white shadow-[0_0_30px_rgba(0,0,0,0.8)] backdrop:bg-black/70 education-scrollbar"
      >
        <div className="flex items-center gap-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0 text-red-400"
            aria-hidden="true"
          >
            <path d="M4 22V3" />
            <path d="M4 4c4-4 8 4 12 0l4-1v12l-4 1c-4 4-8-4-12 0" />
          </svg>

          <h3
            id="community-report-title"
            className="text-base font-semibold text-white"
          >
            Report message?
          </h3>
        </div>

        <p
          id="community-report-description"
          className="mt-2 text-xs leading-relaxed text-zinc-400"
        >
          Why are you reporting this message?
        </p>

        <fieldset className="mt-3 space-y-2">
          <legend className="sr-only">
            Reporting reason
          </legend>

          {COMMUNITY_REPORT_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-800 px-3 py-2 text-xs text-zinc-300 transition hover:border-cyan-400/50"
            >
              <input
                type="radio"
                name="community-report-reason"
                value={option.value}
                checked={reportReason === option.value}
                onChange={() => {
                  setReportReason(option.value);
                }}
                className="h-3.5 w-3.5 shrink-0 accent-cyan-400"
              />

              <span>{option.label}</span>
            </label>
          ))}
        </fieldset>

        <div className="mt-3">
          <label
            htmlFor="community-report-details"
            className="text-xs font-medium text-zinc-400"
          >
            Additional details (optional)
          </label>

          <textarea
            id="community-report-details"
            value={reportDetails}
            onChange={(event) => {
              setReportDetails(event.target.value);
            }}
            maxLength={COMMUNITY_MAX_REPORT_DETAILS_LENGTH}
            rows={3}
            placeholder="Explain why you are reporting..."
            className="mt-1.5 w-full resize-none rounded-md border border-zinc-800 bg-black px-3 py-2 text-base text-white outline-none placeholder:text-zinc-600 focus:border-cyan-400 sm:text-xs"
          />

          <p className="mt-1 text-right text-[10px] text-zinc-500">
            {reportDetails.length}/{COMMUNITY_MAX_REPORT_DETAILS_LENGTH}
          </p>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => {
              setMessageToReport(null);
            }}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:border-cyan-400 hover:text-white"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={
              !messageToReport ||
              !reportReason ||
              authStatus !== "Connected" ||
              reporting
            }
            onClick={() => {
              if (messageToReport) {
                void handleReportMessage(messageToReport);
              }
            }}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-50"
          >
            Report
          </button>
        </div>
      </dialog>
    </section>
  );
}