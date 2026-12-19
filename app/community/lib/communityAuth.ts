import {
  inMemoryPersistence,
  setPersistence,
  signInWithCustomToken,
  signOut,
} from "firebase/auth";
import { firebaseAuth } from "@/app/firebase";
import type { CommunityEnvironment } from "./communityConfig";

export function isCommunityEnvironment(
  value: unknown
): value is CommunityEnvironment {
  return value === "development" || value === "production";
}

export async function authenticateCommunity(
  userId: string,
  sessionId: string
) {
  await setPersistence(firebaseAuth, inMemoryPersistence);

  const currentUser = firebaseAuth.currentUser;

  if (currentUser?.uid === userId) {
    const tokenResult = await currentUser.getIdTokenResult();

    const expiresAt = Number(
      tokenResult.claims.communityExpiresAt || 0
    );

    const now = Math.floor(Date.now() / 1000);
    if (
      tokenResult.claims.communityAccess === true &&
      tokenResult.claims.communitySessionId === sessionId &&
      isCommunityEnvironment(
        tokenResult.claims.communityEnvironment
      ) &&
      expiresAt > now + 60
    ) {
      return currentUser;
    }

  }

  if (currentUser && currentUser.uid !== userId) {
    await signOut(firebaseAuth);
  }

  const response = await fetch("/api/community/auth", {
    method: "POST",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Community authentication failed");
  }

  const { token } = await response.json();

  const credential = await signInWithCustomToken(
    firebaseAuth,
    token
  );

  const tokenResult = await credential.user.getIdTokenResult();

  const expiresAt = Number(
    tokenResult.claims.communityExpiresAt || 0
  );

  if (
    credential.user.uid !== userId ||
    tokenResult.claims.communityAccess !== true ||
    tokenResult.claims.communitySessionId !== sessionId ||
    !isCommunityEnvironment(
      tokenResult.claims.communityEnvironment
    ) ||
    expiresAt <= Math.floor(Date.now() / 1000)
  ) {
    await signOut(firebaseAuth);
    throw new Error("Community identity mismatch");
  }

  return credential.user;
}

export async function disconnectCommunityAuth() {
  await signOut(firebaseAuth);
}