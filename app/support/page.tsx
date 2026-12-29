"use client";

import { readGabyAccountSnapshot } from "@/lib/gaby/core/gabyAccountContext";

import { useEffect, useRef, useState } from "react";
import { useGabyActionFeedback } from "@/lib/gaby/core/useGabyActionFeedback";
import { useUser } from "@clerk/nextjs";

import Navbar from "../components/Navbar";
type ConversationMessage = {
  role: "user" | "assistant";
  content: string;
};
const sections = [
  {
    title: "Account & Access",
    description:
      "Help with signing in, accessing TradeNestX, account issues, lesson progress, and profile questions.",
    items: [
      [
        "How do I sign in?",
        "Use the Sign In button in the navigation bar. TradeNestX uses Clerk to securely manage your account.",
      ],
      [
        "Are the lessons free?",
        "Yes. Beginner and Advanced Academy lessons are free to access after signing in.",
      ],
      [
        "Why is my lesson progress missing?",
        "Make sure you are signed into the same TradeNestX account you previously used. Lesson progress is connected to your account.",
      ],
    ],
  },
  {
    title: "Billing & Pro",
    description:
      "Learn what Pro includes, how billing works, how to manage your subscription, and what happens after cancellation.",
    items: [
      [
        "What is included with Pro?",
        "TradeNestX Pro includes unlimited Gaby access, saved simulator data, saved trade history and reviews.",
      ],
      [
        "How much is TradeNestX Pro?",
        "TradeNestX Pro is $24.99 per month.",
      ],
      [
        "How do I cancel Pro?",
        "Open your profile menu and select Manage Subscription. Stripe will open your secure billing portal where you can cancel.",
      ],
      [
        "Will I lose Pro immediately if I cancel?",
        "No. Your Pro access continues until the end of the billing period you already paid for.",
      ],
    ],
  },
  {
    title: "Simulator",
    description:
      "Get help with the $10,000 practice account, Spot and Futures trading, saved data, resets, positions, orders, and trade history.",
    items: [
      [
        "Why didn't my simulator data save?",
        "Free users can practice normally, but simulator data does not persist after leaving or refreshing. Pro users receive persistent simulator storage.",
      ],
      [
        "How much practice money do I start with?",
        "Every TradeNestX practice account starts with $10,000 in simulated funds.",
      ],
      [
        "Does the simulator use real money?",
        "No. TradeNestX is a paper-trading simulator. Practice balances, trades, profits, and losses are simulated.",
      ],
      [
        "How do I reset my practice account?",
        "Use Reset Practice Account inside the simulator to return your practice account to its starting state.",
      ],
    ],
  },
  {
    title: "Gaby",
    description:
      "Learn how your TradeNestX trading coach works, what Gaby can explain, free usage limits, and what she will not provide.",
    items: [
      [
        "How does free Gaby access work?",
        "Free accounts include a one-time Gaby usage allowance shared across the Simulator, Academy, and Support. The number of questions depends on their complexity. The allowance does not renew automatically. TradeNestX Pro includes unlimited Gaby access.",
      ],
      [
        "Can Gaby tell me what to buy or sell?",
        "No. Gaby is an educational trading coach. She explains market facts, risk, technical concepts, your practice trades, and TradeNestX features without providing buy or sell signals.",
      ],
      [
        "Can Gaby review my practice trades?",
        "Yes. Gaby can use TradeNestX trade-review facts to explain your entries, exits, risk management, and trading development.",
      ],
      [
        "Does Gaby understand Spanish?",
        "Yes. Gaby can help with trading and TradeNestX questions in English or Spanish.",
      ],
    ],
  },
  {
    title: "Learn Academy",
    description:
      "Questions about Beginner Academy, Advanced Academy, lesson access, progression, and learning through TradeNestX.",
    items: [
      [
        "Do I need Pro to use the Academy?",
        "No. TradeNestX lessons are free after signing in.",
      ],
      [
        "What does the Academy teach?",
        "The Academy covers market basics, orders, risk management, candlesticks, timeframes, volume, support and resistance, market structure, momentum, leverage, and more.",
      ],
      [
        "How do I access Advanced Academy?",
        "Advanced Academy is part of the TradeNestX learning path and becomes available after the required Beginner Academy progression.",
      ],
    ],
  },
  {
    title: "Community",
    description:
      "Learn how to access the TradeNestX Community, participate in discussions, and interact with other members.",
    items: [
      [
        "How do I access the TradeNestX Community?",
        "Sign in to your TradeNestX account and select Community in the navigation bar.",
      ],
      [
        "Is Community access free?",
        "Yes. Community access is free for all registered TradeNestX users. No Pro subscription is required.",
      ],
      [
        "Why can't I send a message?",
        "You must set a username in your account settings before participating in Community discussions.",
      ],
      [
        "How do I report an inappropriate message?",
        "Use the report button on the message and select the reason. Gaby assists with report reviews, and the TradeNestX founder makes the final moderation decision.",
      ],
    ],
  },
];

export default function SupportPage() {
  const { user } = useUser();

  return <SupportPageContent key={user?.id ?? "guest"} />;
}

function SupportPageContent() {
  const [open, setOpen] = useState<string | null>(null);
const [question, setQuestion] = useState("");
const [answer, setAnswer] = useState("");
const [loading, setLoading] = useState(false);
const [conversationHistory, setConversationHistory] = useState<
  ConversationMessage[]
>([]);

const { user } = useUser();
const [isPaid, setIsPaid] = useState(false);
const [subscriptionLoaded, setSubscriptionLoaded] = useState(false);
const [memoryLoaded, setMemoryLoaded] = useState(false);

const { getPreviousFeedback, rememberFeedback } =
  useGabyActionFeedback(user?.id, "SUPPORT");

const isMountedRef = useRef(false);

useEffect(() => {
  isMountedRef.current = true;

  return () => {
    isMountedRef.current = false;
  };
}, []);

useEffect(() => {
  if (!user?.id) {
    setIsPaid(false);
    setSubscriptionLoaded(true);
    return;
  }

  fetch("/api/subscription/status")
    .then((res) => res.json())
    .then((data) => setIsPaid(Boolean(data.isPaid)))
    .catch(() => setIsPaid(false))
    .finally(() => setSubscriptionLoaded(true));
}, [user?.id]);

useEffect(() => {
  if (!subscriptionLoaded) return;

  if (!user?.id || !isPaid) {
    setConversationHistory([]);
    setMemoryLoaded(true);
    return;
  }

  setMemoryLoaded(false);
  setConversationHistory([]);

  fetch("/api/gaby-memory", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "GET_MEMORY",
      expectedUserId: user.id,
    }),
  })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error("Failed to load Support Gaby memory");
      }

      const { memory } = await response.json();

      if (!isMountedRef.current) return;

      const storedHistory =
        memory?.supportConversationHistory ??
        memory?.conversationHistory;

      const history: ConversationMessage[] = Array.isArray(storedHistory)
        ? storedHistory
            .filter(
              (item: any) =>
                item &&
                (item.role === "user" ||
                  item.role === "assistant") &&
                typeof item.content === "string"
            )
            .slice(-12)
        : [];

      setConversationHistory(history);
      setMemoryLoaded(true);
    })
    .catch((error) => {
      console.error("Failed to load Support Gaby memory:", error);
      setMemoryLoaded(false);
    });
}, [user?.id, isPaid, subscriptionLoaded]);

useEffect(() => {
  if (
    !user?.id ||
    !isPaid ||
    !memoryLoaded ||
    conversationHistory.length === 0
  ) {
    return;
  }
  fetch("/api/gaby-memory", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "SAVE_SUPPORT_HISTORY",
      expectedUserId: user.id,
      conversationHistory: conversationHistory.slice(-12),
    }),
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error("Failed to save Support Gaby memory");
      }
    })
    .catch((error) => {
      console.error("Failed to save Support Gaby memory:", error);
    });

}, [user?.id, isPaid, memoryLoaded, conversationHistory]);

  async function askGaby(customQuestion?: string) {
    const finalQuestion = (customQuestion || question).trim();
    if (!finalQuestion || loading) return;

    setLoading(true);
    setQuestion("");

    try {
      const res = await fetch("/api/gaby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
body: JSON.stringify({
  expectedUserId: user?.id ?? null,
  websiteAccountSnapshot: isPaid
    ? readGabyAccountSnapshot(user?.id)
    : undefined,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  previousActionFeedback: getPreviousFeedback(
    isPaid && conversationHistory.length > 0
  ),
  message: finalQuestion,
  lesson: "TradeNestX Support",
  context: "SUPPORT",
 conversationHistory: isPaid
  ? conversationHistory.slice(-8)
  : [],
}),
      });

const data = await res.json();

if (!isMountedRef.current) return;

rememberFeedback(res.ok ? data.actionFeedback : []);

const gabyAnswer =
  data.answer || "Gaby is having trouble responding right now.";

setAnswer(gabyAnswer);


if (isPaid) {
  setConversationHistory((prev) => {
    const updated: ConversationMessage[] = [
      ...prev,
      { role: "user", content: finalQuestion },
      { role: "assistant", content: gabyAnswer },
    ];

    return updated.slice(-12);
  });
}

} catch {
  setAnswer("Gaby is having trouble responding right now.");
} finally {
  setLoading(false);
}
}      

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-black px-4 py-10 pb-28 text-white md:pb-10">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h1 className="text-4xl font-black md:text-5xl">
              TradeNest<span className="text-cyan-400">X</span> Support
            </h1>

            <p className="mx-auto mt-4 max-w-2xl leading-7 text-zinc-400">
              Get instant answers about your account, TradeNestX Pro,
              billing, Gaby, the simulator, lessons, and Community access.
            </p>
          </div>

          <div className="md:mt-10 md:border-t md:border-white/10 md:px-2 md:py-8">
            <div className="hidden md:block">
              <p className="text-xl font-black text-cyan-300">
                Ask Gaby
              </p>

              <p className="mt-1 text-sm text-zinc-400">
                Can’t find your answer below? Ask Gaby about any TradeNestX
                feature, account question, billing question, or platform issue.
              </p>

{subscriptionLoaded && !isPaid && (
  <p className="mt-2 text-xs text-zinc-500">
    Gaby Support uses your shared free Gaby allowance.
    Include the relevant details in each question.
    Pro includes unlimited Gaby access and conversation memory.
    You can also contact support@tradenestxacademy.com.
  </p>
)}

            </div>

            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-800 bg-black px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:static md:z-auto md:border-0 md:bg-transparent md:p-0">

              {(answer || loading) && (
                <div className="mb-3 rounded-xl border border-zinc-600 bg-black p-3 md:mb-0 md:mt-5 md:rounded-none md:border-0 md:border-t md:border-white/10 md:px-0 md:py-4">

                  <div className="mb-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setAnswer("")}
                      disabled={loading}
                      className="text-xs font-medium text-zinc-400 transition hover:text-white disabled:opacity-50"
                    >
                      Close
                    </button>
                  </div>

                  <div
                    aria-live="polite"
                    className="max-h-[35dvh] overflow-y-auto whitespace-pre-line text-sm leading-6 text-zinc-200 education-scrollbar md:max-h-none"
                  >
                    {loading
                      ? "Gaby is helping..."
                      : answer.replace(/\n{2,}/g, "\n")}
                  </div>

                </div>
              )}

              <div className="flex items-center gap-2 md:mt-4">
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") askGaby();
                  }}
                  placeholder="Ask Gaby a support question..."
                  className="h-10 min-w-0 flex-1 rounded-lg border border-cyan-500/30 bg-black px-3 text-base text-white outline-none placeholder:text-zinc-500 shadow-[0_0_8px_rgba(34,211,238,0.12)] transition-all duration-200 hover:border-cyan-500/60 focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(34,211,238,0.25)] sm:h-12 sm:text-sm"
                />

                <button
                  onClick={() => askGaby()}
                  disabled={loading}
                  className="h-10 shrink-0 whitespace-nowrap rounded-lg bg-cyan-400 px-4 text-sm font-bold text-black transition hover:bg-cyan-300 disabled:opacity-50 sm:h-12"
                >
                  {loading ? "Wait..." : "Ask"}
                </button>
              </div>

            </div>
          </div>

          <div className="mt-4 grid gap-8 md:grid-cols-2 md:gap-x-12">
            {sections.map((section) => (
              <div
                key={section.title}
                className="border-t border-white/10 px-1 py-8 md:px-2"
              >
                <h2 className="text-xl font-black text-white">
                  {section.title}
                </h2>

                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  {section.description}
                </p>

                <div className="mt-4 space-y-2">
                  {section.items.map(([question, answer]) => {
                    const key = `${section.title}-${question}`;

                    return (
                      <div key={key}>
                        <button
                          onClick={() =>
                            setOpen(open === key ? null : key)
                          }
                          className="flex w-full items-center justify-between gap-4 border-b border-white/10 py-4 text-left text-sm font-bold transition hover:text-cyan-300"
                        >
                          <span>{question}</span>
                          <span>{open === key ? "−" : "+"}</span>
                        </button>

                        {open === key && (
                          <p className="py-3 text-sm leading-7 text-zinc-400">
                            {answer}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 border-t border-white/10 px-1 py-8 text-center md:px-2">
            <h2 className="text-xl font-black">
              Still need help?
            </h2>

            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-zinc-400">
              If Gaby or the help center can’t resolve your issue, contact
              TradeNestX Support and include a short description of what
              happened.
            </p>

            <a
              href="mailto:support@tradenestxacademy.com?subject=TradeNestX Support Request"
              className="mt-4 inline-block font-black text-cyan-400 hover:text-cyan-300"
            >
              support@tradenestxacademy.com
            </a>

            <p className="mt-2 text-xs text-zinc-500">
              Typical response time: 24–48 hours.
            </p>
          </div>
        </div>
      </main>
    </>
  );
}