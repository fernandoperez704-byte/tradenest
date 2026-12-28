import { POST as centralGabyPOST } from "../gaby-simulator/route";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const payload = {
      expectedUserId: body?.expectedUserId,
      websiteAccountSnapshot: body?.websiteAccountSnapshot,
      timeZone: body?.timeZone,
      previousActionFeedback: body?.previousActionFeedback,
      message: body?.message,
      lesson: body?.lesson,
      conversationHistory: body?.conversationHistory,
      context: body?.context === "SUPPORT" ? "SUPPORT" : "LEARN",
    };

    const response = await centralGabyPOST(
      new Request(req.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })
    );

    if (!response.ok) {
      const data = await response.clone().json().catch(() => null);

      console.warn("[Gaby Website Request Rejected]", {
        status: response.status,
        error: data?.error ?? null,
        context: payload.context,
        messageType: typeof payload.message,
        historyCount: Array.isArray(payload.conversationHistory)
          ? payload.conversationHistory.length
          : 0,
      });
    }

    return response;
  } catch (error) {
    console.error("GABY API ERROR:", error);

    return Response.json({
      answer: "Gaby is having trouble responding right now.",
    });
  }
}
