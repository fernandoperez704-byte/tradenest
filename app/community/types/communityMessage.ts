import type { Timestamp } from "firebase/firestore";

export type CommunityReply = {
  messageId: string;
};

export type CommunityReplyPreview = {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: "founder" | "member";
  authorImageUrl?: string | null;
  text: string;
  createdAt: Timestamp;
  likeCount?: number;
};

export type CommunityMessage = {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: "founder" | "member";
  authorImageUrl?: string | null;
  text: string;
  createdAt: Timestamp;
  replyTo: CommunityReply | null;
  likeCount?: number;
  replyCount?: number;
  replyVersion?: number;
  firstReply?: CommunityReplyPreview | null;
  deleted?: boolean;
};