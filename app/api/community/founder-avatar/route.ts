import { auth } from "@clerk/nextjs/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { isCommunityFounder } from "@/lib/community/communityIdentity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

export async function GET() {
  try {
    const { userId, sessionId } = await auth();

    if (
      !userId ||
      !sessionId ||
      !isCommunityFounder(userId)
    ) {
      return new Response(null, {
        status: 404,
        headers,
      });
    }

    const image = await readFile(
      join(
        process.cwd(),
        "server",
        "communityAssets",
        "founder-avatar.png"
      )
    );

    return new Response(new Uint8Array(image), {
      headers: {
        ...headers,
        "Content-Type": "image/png",
      },
    });
  } catch {
    return new Response(null, {
      status: 500,
      headers,
    });
  }
}