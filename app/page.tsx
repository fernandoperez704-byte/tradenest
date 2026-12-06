"use client";

import Link from "next/link";
import { useState } from "react";
import Navbar from "./components/Navbar";

function TradeNestXName({
  pro = false,
  className = "",
}: {
  pro?: boolean;
  className?: string;
}) {
  return (
    <span className={className}>
      <span className="text-white">TradeNest</span>
      <span className="text-cyan-400">X</span>
      {pro && <span className="text-white"> Pro</span>}
    </span>
  );
}

export default function HomePage() {
  const [showAlreadyPro, setShowAlreadyPro] = useState(false);

  return (
    <>
      <Navbar />

      <main className="bg-black text-white">

{/* HERO */}
<section className="relative min-h-[calc(100vh-56px)] overflow-hidden">
  {/* Mobile Hero Image */}
  <img
    src="/learn/hero/mobile-tradenestx-hero.png"
    alt="TradeNestX - Trade Smarter, Stay Ahead"
    className="absolute inset-0 h-full w-full object-cover md:hidden"
  />

  {/* Desktop Hero Image */}
  <img
    src="/learn/hero/tradenestx-hero-banner-4k.png"
    alt="TradeNestX - Trade Smarter, Stay Ahead"
    className="absolute inset-0 hidden h-full w-full object-cover md:block"
  />

  {/* Fade */}
  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />

  {/* HERO CONTENT */}
  <div className="relative z-10 min-h-[calc(100vh-56px)]">
    {/* TITLE */}
    <div className="absolute left-1/2 top-[35%] w-full -translate-x-1/2 -translate-y-1/2 px-5 text-center md:left-1/2 md:top-[40%] md:w-auto md:-translate-x-1/2 md:text-CENTER">
      <h1 className="whitespace-nowrap text-[44px] font-black tracking-tight text-white sm:text-5xl md:text-6xl xl:text-7xl">
        TRADE SMARTER
      </h1>

      <p className="mt-2 text-center text-xl font-bold tracking-[0.35em] text-white sm:text-xl md:text-2xl">
        STAY AHEAD
      </p>

      {/* Mobile Education Text */}
      <div className="mt-5 space-y-1 text-center text-sm font-semibold text-cyan-300 md:hidden">
        <p>Trading Education • Risk-Free Practice</p>
        <p>AI-Powered Learning</p>
      </div>

{/* Desktop Education Text */}
<p className="mt-4 hidden text-center text-sm font-semibold tracking-wide text-cyan-300/90 md:block md:text-base">
  Trading Education • Risk-Free Practice • AI-Powered Learning
</p>
    </div>

    {/* BUTTONS */}
    <div
      id="homepage-hero-buttons"
      className="absolute bottom-[22%] left-1/2 flex w-auto -translate-x-1/2 justify-center gap-3 md:bottom-40 md:left-1/2 md:top-auto md:-translate-x-1/2"
    >
      <Link
        href="/learn"
        className="flex h-12 min-w-[135px] items-center justify-center whitespace-nowrap rounded-xl border border-cyan-400 bg-black/40 px-5 text-sm font-black text-cyan-300 backdrop-blur-md transition-colors duration-300 hover:bg-cyan-400 hover:text-black md:px-7"
      >
        Start Now
      </Link>

      <a
        href="#pro"
        className="flex h-12 min-w-[135px] items-center justify-center whitespace-nowrap rounded-xl border border-cyan-400 bg-black/40 px-5 text-sm font-black text-cyan-300 backdrop-blur-md transition-colors duration-300 hover:bg-cyan-400 hover:text-black md:px-7"
      >
        Explore Pro
      </a>
    </div>

    {/* MOBILE SCROLL INDICATOR */}
    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 text-zinc-400 md:hidden">
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  </div>
</section>



{/* WHY TRADENESTX */}
<section className="bg-black px-5 py-12 md:px-10 md:py-16">
  <div className="mx-auto max-w-[1200px]">

    <p className="text-xs font-black uppercase tracking-[0.24em] text-cyan-400">
      Why TradeNestX
    </p>

    <div className="mt-5 grid gap-8 md:grid-cols-[0.95fr_1.05fr] md:items-start">

      {/* LEFT */}
      <div>
        <h2 className="text-3xl font-black leading-tight text-white md:text-4xl">
          Most platforms give traders more tools.
        </h2>

        <p className="mt-4 text-2xl font-black leading-tight text-white md:text-3xl">
          <TradeNestXName /> focuses on the trader using them.
        </p>
      </div>

      {/* RIGHT */}
      <div className="space-y-5 text-sm leading-7 text-zinc-400 md:text-base">
        <p>
          Having access to professional trading tools does not necessarily
          make someone a better trader. Understanding when, why and how
          to use them is what matters.
        </p>

        <p>
          TradeNestX was created to help traders develop their own judgment,
          understand the consequences of their decisions and recognize the
          difference between a well-planned trade and a fortunate outcome.
        </p>

        <p>
          The objective is not to predict every market movement or chase
          quick profits, but to develop the knowledge, discipline and
          confidence to make informed decisions independently.
        </p>

        <p className="font-bold text-white">
          Built to develop independent traders, not followers of trading
          signals.
        </p>
      </div>

    </div>



  </div>
</section>

{/* TRADING ACADEMY */}
<section className="bg-black px-5 py-12 md:px-10 md:py-16">
  <div className="mx-auto max-w-[1200px] border-t border-white/10 pt-12">

    <p className="text-xs font-black uppercase tracking-[0.24em] text-cyan-400">
      Trading Academy
    </p>

    <h2 className="mt-4 text-3xl font-black leading-tight text-white md:text-4xl">
      Build your knowledge. Develop your skills.
    </h2>

    <p className="mt-4 max-w-3xl text-sm leading-7 text-zinc-400 md:text-base">
      Explore structured trading lessons with visual examples, practical
      explanations and knowledge assessments. Learn at your own pace
      and explore topics in any order, regardless of your experience level.
    </p>

    <div className="mt-10 grid gap-8 md:grid-cols-2">

      {/* BASIC ACADEMY */}
      <div>
        <h3 className="text-2xl font-black text-white">
          Basic Academy
        </h3>

        <p className="mt-3 text-sm leading-7 text-zinc-400 md:text-base">
          Develop a strong foundation by understanding how trading works,
          how prices move and how trading decisions affect your capital.
        </p>

        <p className="mt-3 text-sm leading-7 text-zinc-400 md:text-base">
          Learn to interpret charts, manage risk, recognize emotional
          influences and develop a structured approach to trading before
          putting real capital at risk.
        </p>

      </div>

      {/* ADVANCED ACADEMY */}
      <div>
        <h3 className="text-2xl font-black text-white">
          Advanced Academy
        </h3>

        <p className="mt-3 text-sm leading-7 text-zinc-400 md:text-base">
          Develop a deeper understanding of technical analysis, market
          behavior and the relationships between price, momentum and
          market structure.
        </p>

        <p className="mt-3 text-sm leading-7 text-zinc-400 md:text-base">
          Learn how to interpret complex market conditions, combine
          analytical techniques, evaluate their limitations and apply
          your knowledge across different trading environments.
        </p>

      </div>

    </div>

  </div>
</section>

{/* MARKET EDUCATION */}
<section className="bg-black px-5 py-12 md:px-10 md:py-16">
  <div className="mx-auto max-w-[1200px] border-t border-white/10 pt-12">

    <p className="text-xs font-black uppercase tracking-[0.24em] text-cyan-400">
      Market Education
    </p>

    <h2 className="mt-4 text-3xl font-black leading-tight text-white md:text-4xl">
      Understand the markets beyond the charts.
    </h2>

    <p className="mt-4 max-w-3xl text-sm leading-7 text-zinc-400 md:text-base">
      Expand your financial knowledge by exploring the cryptocurrency
      market, stock market and global economy. Understand the technologies
      behind digital assets, how companies and investment products work,
      and how economic developments influence financial markets.
    </p>

    <p className="mt-4 max-w-3xl text-sm leading-7 text-zinc-400 md:text-base">
      Discover the underlying mechanisms, opportunities and risks that
      shape the financial world, helping you develop a broader perspective
      beyond technical analysis and price movements.
    </p>

  </div>
</section>

{/* MEET GABY AI */}
<section className="bg-black px-5 py-12 md:px-10 md:py-16">
  <div className="mx-auto max-w-[1200px] border-t border-white/10 pt-12">

    <p className="text-xs font-black uppercase tracking-[0.24em] text-cyan-400">
      Meet Gaby AI
    </p>

    <h2 className="mt-4 text-3xl font-black leading-tight text-white md:text-4xl">
      Your personal AI trading educator and coach.
    </h2>

    <p className="mt-4 max-w-3xl text-sm leading-7 text-zinc-400 md:text-base">
      Learning to trade can be challenging, especially when you are
      trying to understand unfamiliar concepts, interpret changing
      market conditions or recognize mistakes in your own decisions.
    </p>

    <p className="mt-4 max-w-3xl text-sm leading-7 text-zinc-400 md:text-base">
      Gaby is designed specifically for the TradeNestX learning experience.
      More than a conversational AI, she connects trading education,
      market intelligence and practical experience to support you
      throughout your trading journey.
    </p>

    <div className="mt-10 grid gap-8 border-t border-white/10 pt-8 md:grid-cols-2">

      {/* PERSONAL TRADING EDUCATION */}
      <div>
        <h3 className="text-2xl font-black text-white">
          Personal Trading Education
        </h3>

        <p className="mt-3 text-sm leading-7 text-zinc-400 md:text-base">
          Ask questions, explore unfamiliar concepts and receive detailed
          explanations adapted to your level of understanding. Learn not
          only what a trading concept means, but why it matters and how
          it applies in practice.
        </p>
      </div>

      {/* LIVE MARKET INTELLIGENCE */}
      <div>
        <h3 className="text-2xl font-black text-white">
          Live Market Intelligence
        </h3>

        <p className="mt-3 text-sm leading-7 text-zinc-400 md:text-base">
          Explore current market conditions using real market data.
          Gaby analyzes market direction, price structure, momentum,
          potential reversals and the relationships between different
          trading timeframes, explaining the reasoning behind her
          observations.
        </p>
      </div>

      {/* INTERACTIVE CHART ANALYSIS */}
      <div>
        <h3 className="text-2xl font-black text-white">
          Interactive Chart Analysis
        </h3>

        <p className="mt-3 text-sm leading-7 text-zinc-400 md:text-base">
          Gaby goes beyond written explanations by visually highlighting
          important price levels directly on your trading chart, helping
          you connect market analysis with what you actually see.
        </p>
      </div>

      {/* VOICE AND TEXT CONVERSATIONS */}
      <div>
        <h3 className="text-2xl font-black text-white">
          Voice and Text Conversations
        </h3>

        <p className="mt-3 text-sm leading-7 text-zinc-400 md:text-base">
          Communicate naturally with Gaby through written questions or
          voice interaction. Discuss market conditions, request
          explanations and ask follow-up questions without leaving
          your trading environment.
        </p>
      </div>

      {/* TRADE ANALYSIS AND FEEDBACK */}
      <div>
        <h3 className="text-2xl font-black text-white">
          Trade Analysis and Feedback
        </h3>

        <p className="mt-3 text-sm leading-7 text-zinc-400 md:text-base">
          Review your trading decisions, evaluate your entries and
          exits, identify potential mistakes and understand how your
          approach to risk and trade management could improve.
        </p>
      </div>

      {/* PERSONAL TRADER DEVELOPMENT */}
      <div>
        <h3 className="text-2xl font-black text-white">
          Personal Trader Development
        </h3>

        <p className="mt-3 text-sm leading-7 text-zinc-400 md:text-base">
          Examine your trading habits, decision-making patterns,
          consistency and risk management over time. Recognize your
          strengths, identify recurring mistakes and discover areas
          that require further development.
        </p>
      </div>

      {/* PLATFORM GUIDANCE */}
      <div>
        <h3 className="text-2xl font-black text-white">
          Platform Guidance
        </h3>

        <p className="mt-3 text-sm leading-7 text-zinc-400 md:text-base">
          Receive assistance navigating TradeNestX, understanding its
          features and learning how to use its trading tools across
          desktop and mobile devices.
        </p>
      </div>

    </div>

    {/* CONTINUOUS DEVELOPMENT */}
    <div className="mt-10 border-t border-white/10 pt-8">

      <h3 className="text-2xl font-black text-white">
        Continuously evolving.
      </h3>

      <p className="mt-3 max-w-3xl text-sm leading-7 text-zinc-400 md:text-base">
        Gaby&apos;s capabilities continue to expand as TradeNestX develops,
        with ongoing improvements to her market understanding, analytical
        abilities, educational knowledge and interaction with the
        trading environment.
      </p>



    </div>

  </div>
</section>

{/* TRADING SIMULATOR */}
<section className="bg-black px-5 py-12 md:px-10 md:py-16">
  <div className="mx-auto max-w-[1200px] border-t border-white/10 pt-12">

    <p className="text-xs font-black uppercase tracking-[0.24em] text-cyan-400">
      Trading Simulator
    </p>

    <h2 className="mt-4 text-3xl font-black leading-tight text-white md:text-4xl">
      More than a demo account.
    </h2>

    <p className="mt-4 max-w-3xl text-sm leading-7 text-zinc-400 md:text-base">
      Practice stock, cryptocurrency spot and futures trading using
      real market data, interactive charts, technical analysis tools
      and simulated capital. Unlike a conventional demo account
      focused primarily on trade execution, TradeNestX is designed
      to turn practical trading experience into an ongoing learning
      process.
    </p>

    <div className="mt-10 grid gap-8 md:grid-cols-2">

      {/* INTEGRATED AI COACHING */}
      <div>
        <h3 className="text-2xl font-black text-white">
          Integrated AI Coaching
        </h3>

        <p className="mt-3 text-sm leading-7 text-zinc-400 md:text-base">
          Learn while you trade with Gaby directly integrated into
          your trading environment, bridging the gap between
          understanding a concept and applying it in practice.
        </p>
      </div>

      {/* STRUCTURED TRADER DEVELOPMENT */}
      <div>
        <h3 className="text-2xl font-black text-white">
          Structured Trader Development
        </h3>

        <p className="mt-3 text-sm leading-7 text-zinc-400 md:text-base">
          Turn your trading history into a learning resource through
          documented trade reviews, performance records and
          development reports that extend beyond account balances
          and financial results.
        </p>
      </div>

    </div>

  </div>
</section>

{/* FREE VS PRO */}
<section id="pro" className="bg-black px-5 py-8 md:px-10 md:py-10">
  <div className="mx-auto max-w-[1200px] border-t border-white/10 pt-8">

    <p className="text-xs font-black uppercase tracking-[0.24em] text-cyan-400">
      Membership
    </p>

    <h2 className="mt-4 text-3xl font-black leading-tight text-white md:text-4xl">
      Choose your learning experience.
    </h2>

    <p className="mt-4 text-sm leading-7 text-zinc-400 md:text-base">
      Start free. Upgrade when you&apos;re ready to take your
      development further.
    </p>

    <div className="mt-6 grid gap-6 border-t border-white/10 pt-5 md:grid-cols-2 md:gap-16">

      {/* FREE */}
      <div className="flex flex-col">

        <h3 className="text-2xl font-black text-white">
          Free
        </h3>

        <div className="mt-4 flex items-baseline gap-2">
          <span className="text-4xl font-black text-white">$0</span>
          <span className="text-sm text-zinc-400">/ month</span>
        </div>

        <p className="mt-4 text-sm leading-7 text-zinc-400 md:text-base">
          Build your knowledge and start practicing.
        </p>

        <div className="mt-4 space-y-1.5 text-sm text-zinc-300 md:text-base">
          <p><span className="mr-2 text-cyan-400">✓</span> Basic Academy</p>
          <p><span className="mr-2 text-cyan-400">✓</span> Advanced Academy</p>
          <p><span className="mr-2 text-cyan-400">✓</span> Market Education</p>
          <p><span className="mr-2 text-cyan-400">✓</span> Trading Simulator</p>
          <p><span className="mr-2 text-cyan-400">✓</span> 5 Gaby questions</p>
          <p><span className="mr-2 text-cyan-400">✓</span> Gaby Support</p>
        </div>

        <Link
          href="/learn"
          className="mt-5 flex h-9 w-full max-w-[160px] items-center justify-center rounded-lg border border-cyan-400 bg-black text-sm font-black text-cyan-300 transition-colors duration-300 hover:bg-cyan-400 hover:text-black"
        >
          Start Free
        </Link>

      </div>

      {/* PRO */}
      <div className="flex flex-col border-t border-white/10 pt-8 md:border-l md:border-t-0 md:pl-16 md:pt-0">

        <h3 className="text-2xl font-black text-white">
          <TradeNestXName pro />
        </h3>

        <div className="mt-4 flex items-baseline gap-2">
          <span className="text-4xl font-black text-white">$24.99</span>
          <span className="text-sm text-zinc-400">/ month</span>
        </div>

        <p className="mt-4 text-sm leading-7 text-zinc-400 md:text-base">
          Everything in Free, plus:
        </p>

        <div className="mt-4 space-y-1.5 text-sm text-zinc-300 md:text-base">
          <p><span className="mr-2 text-cyan-400">✓</span> Unlimited Gaby AI Coach</p>
          <p><span className="mr-2 text-cyan-400">✓</span> Gaby conversation memory</p>
          <p><span className="mr-2 text-cyan-400">✓</span> Saved simulator data</p>
          <p><span className="mr-2 text-cyan-400">✓</span> Trade history</p>
          <p><span className="mr-2 text-cyan-400">✓</span> Trade reviews</p>
          <p><span className="mr-2 text-cyan-400">✓</span> Trader Development Reports</p>
          <p><span className="mr-2 text-cyan-400">✓</span> Community access</p>
        </div>

        <button
          onClick={async () => {
            const res = await fetch("/api/stripe/checkout", {
              method: "POST",
            });

            const data = await res.json();

            if (res.status === 401) {
              window.location.href = "/sign-in";
              return;
            }

            if (res.status === 409) {
              setShowAlreadyPro(true);
              return;
            }

            if (data.url) {
              window.location.href = data.url;
            }
          }}
          className="mt-5 flex h-9 w-full max-w-[160px] items-center justify-center rounded-lg border border-cyan-400 bg-black text-sm font-black text-cyan-300 transition-colors duration-300 hover:bg-cyan-400 hover:text-black"
        >
          Upgrade to Pro
        </button>

        <p className="mt-4 text-xs leading-5 text-zinc-400">
          Monthly subscription. Cancel anytime. Pro access remains active
          through the end of your paid billing period.
        </p>

      </div>

    </div>

  </div>
</section>

{/* FOOTER */}
<footer className="border-t border-white/10 bg-[#050816] px-5 py-6 md:px-10">
  <div className="mx-auto max-w-[1400px]">

    {/* TOP */}
    <div className="grid gap-5 md:grid-cols-[1.2fr_1fr_1fr_1fr]">
      <div>
        <p className="text-xl font-black">
          <TradeNestXName />
        </p>

        <p className="mt-2 max-w-sm text-base leading-6 text-zinc-400">
          Trading education, market learning, simulator practice, and
          AI-powered explanations in one platform.
        </p>
      </div>

      {/* PLATFORM */}
      <div>
        <p className="text-sm font-black uppercase tracking-wider text-zinc-300">
          Platform
        </p>

        <div className="mt-2 space-y-1.5 text-base text-zinc-400">
          <p>
            <Link href="/learn" className="hover:text-cyan-300">
              Learn
            </Link>
          </p>

          <p>
            <Link href="/simulator" className="hover:text-cyan-300">
              Simulator
            </Link>
          </p>

          <p>
            <Link
              href="/market-education"
              className="hover:text-cyan-300"
            >
              Market Education
            </Link>
          </p>

          <p>
            <Link href="/news" className="hover:text-cyan-300">
              News
            </Link>
          </p>
        </div>
      </div>

      {/* HELP */}
      <div>
        <p className="text-sm font-black uppercase tracking-wider text-zinc-300">
          Help
        </p>

        <div className="mt-2 space-y-1.5 text-base text-zinc-400">
          <p>
            <Link href="/support" className="hover:text-cyan-300">
              Support
            </Link>
          </p>

          <p>
            <a
              href="mailto:support@tradenestxacademy.com"
              className="hover:text-cyan-300"
            >
              Contact
            </a>
          </p>
        </div>
      </div>

{/* LEGAL */}
<div>
  <p className="text-sm font-black uppercase tracking-wider text-zinc-300">
    Legal
  </p>

  <div className="mt-2 text-base text-zinc-400">
    <Link
      href="/legal"
      className="transition hover:text-cyan-300"
    >
      Legal & Disclosures
    </Link>
  </div>
</div>
    </div>

    {/* DISCLOSURES */}
    <div className="mt-5 grid gap-4 border-t border-white/10 pt-4 text-sm leading-5 text-zinc-400 md:grid-cols-3">
      <p>
        <span className="font-bold text-zinc-300">
          Educational Use:
        </span>{" "}
        TradeNestX provides educational and informational content only and
        does not provide personalized financial, investment, tax, or legal
        advice.
      </p>

      <p>
        <span className="font-bold text-zinc-300">
          Trading Risk:
        </span>{" "}
        Trading and investing involve risk, including possible loss of
        capital. Past performance and simulated results do not guarantee
        future results.
      </p>

      <p>
        <span className="font-bold text-zinc-300">
          Simulator & AI:
        </span>{" "}
        Simulator funds and trades are not real money. Gaby uses AI and may
        produce inaccurate information. Important financial information
        should be independently verified.
      </p>
    </div>

    {/* BOTTOM */}
    <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-4 text-sm text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
      <p>
        © {new Date().getFullYear()} TradeNestX. All rights reserved.
      </p>

      <p>support@tradenestxacademy.com</p>
    </div>

  </div>
</footer>

      </main>

      {showAlreadyPro && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 px-4">
          <div className="w-full max-w-md rounded-2xl border border-cyan-400/30 bg-[#0f172a] p-6 text-center shadow-2xl">
            <h2 className="text-xl font-black text-white">
              You're Already Pro
            </h2>

<p className="mt-3 text-sm leading-6 text-zinc-300">
  Your TradeNestX Pro subscription is active. You can manage your subscription from your account settings.
</p>

            <button
              onClick={() => setShowAlreadyPro(false)}
              className="mt-5 h-11 w-full rounded-xl bg-cyan-400 text-sm font-black text-black transition hover:bg-cyan-300"
            >
              Got It
            </button>
          </div>
        </div>
      )}

    </>
  );
}