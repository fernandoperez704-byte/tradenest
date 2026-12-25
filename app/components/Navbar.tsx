"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SignInButton,
  UserButton,
  useClerk,
  useUser,
} from "@clerk/nextjs";
import { useEffect, useState } from "react";
import CommunityAvatarPicker from "@/app/community/components/CommunityAvatarPicker";

export default function Navbar() {
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useUser();
const { openSignIn } = useClerk();

const [showCommunity, setShowCommunity] = useState(false);
const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

const [isPaid, setIsPaid] = useState(false);
const [showUpgrade, setShowUpgrade] = useState(false);
const [showMobileStartNow, setShowMobileStartNow] = useState(false);

useEffect(() => {
  if (pathname !== "/") {
    setShowMobileStartNow(false);
    return;
  }

  const heroButtons = document.getElementById("homepage-hero-buttons");

  if (!heroButtons) return;

  const observer = new IntersectionObserver(
    ([entry]) => {
      setShowMobileStartNow(
        entry.boundingClientRect.bottom <= 56
      );
    },
    {
      rootMargin: "-56px 0px 0px 0px",
      threshold: 0,
    }
  );

  observer.observe(heroButtons);

  return () => observer.disconnect();
}, [pathname]);

useEffect(() => {
  if (!isSignedIn) {
    setIsPaid(false);
    return;
  }

  fetch("/api/subscription/status")
    .then((res) => res.json())
    .then((data) => setIsPaid(Boolean(data.isPaid)))
    .catch(() => setIsPaid(false));
}, [isSignedIn]);

function handleProtectedLink(
  event: React.MouseEvent<HTMLAnchorElement>,
  destination: string
) {
  if (!isLoaded) {
    event.preventDefault();
    return;
  }

  if (!isSignedIn) {
    event.preventDefault();

openSignIn({
  forceRedirectUrl: destination,
});
  }
}

  return (
  <>
    <nav className="sticky top-0 z-50 w-full border-b border-cyan-500/10 bg-[#050816]/95 backdrop-blur-2xl shadow-[0_8px_40px_rgba(0,0,0,0.45)]">
      <div className="page-container relative flex h-[56px] items-center justify-between">

<button
  onClick={() => setMobileMenuOpen(true)}
  className="flex h-10 w-11 items-center justify-center rounded-xl border border-zinc-800 bg-[#18181b] text-3xl font-black text-white md:hidden"
>
  ☰
</button>

        <div className="flex items-center gap-8 xl:gap-16">
          <Link
  href="/"
  onClick={(e) => {
    if (pathname === "/") {
      e.preventDefault();

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }
  }}
  className={`group absolute transition-all duration-[400ms] ease-in-out motion-reduce:transition-none md:static md:translate-x-0 ${
    pathname === "/" && showMobileStartNow
      ? "left-[60px] translate-x-0"
      : "left-1/2 -translate-x-1/2"
  }`}
>
            <div className={`relative flex items-center font-black tracking-tight transition-all duration-[400ms] ease-in-out motion-reduce:transition-none md:text-4xl ${
              pathname === "/" && showMobileStartNow
                ? "text-xl"
                : "text-3xl"
            }`}>
              <span className="text-white transition-all duration-300 group-hover:text-zinc-100">
                TradeNest
              </span>

              <span className="text-cyan-400 drop-shadow-[0_0_18px_rgba(34,211,238,0.75)] transition-all duration-300 group-hover:text-cyan-300">
                X
              </span>
            </div>
          </Link>

          <div className="hidden items-center gap-4 md:flex">
<Link
  href="/learn"
  
  className={`flex h-10 items-center rounded-xl border px-4 text-[15px] font-bold transition-all duration-200 hover:-translate-y-[1px] xl:px-5 ${
    pathname === "/learn"
      ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.12)]"
      : "border-zinc-800 bg-[#18181b] text-zinc-200 hover:border-cyan-500/40 hover:text-cyan-400"
  }`}
>
  Learn
</Link>

            <Link
              href="/simulator"
              
              className={`flex h-10 items-center rounded-xl border px-4 text-[15px] font-bold transition-all duration-200 hover:-translate-y-[1px] xl:px-5 ${
                pathname === "/simulator"
                  ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.12)]"
                  : "border-zinc-800 bg-[#18181b] text-zinc-200 hover:border-cyan-500/40 hover:text-cyan-400"
              }`}
            >
              Simulator
            </Link>

<Link
  href="/market-education"
  className={`flex h-10 items-center rounded-xl border px-4 text-[15px] font-bold transition-all duration-200 hover:-translate-y-[1px] xl:px-5 ${
    pathname === "/market-education" ||
    pathname.startsWith("/market-education/")
      ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.12)]"
      : "border-zinc-800 bg-[#18181b] text-zinc-200 hover:border-cyan-500/40 hover:text-cyan-400"
  }`}
>
  Market Education
</Link>

            <Link
              href="/news"
              
              className={`flex h-10 items-center rounded-xl border px-4 text-[15px] font-bold transition-all duration-200 hover:-translate-y-[1px] xl:px-5 ${
                pathname === "/news"
                  ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.12)]"
                  : "border-zinc-800 bg-[#18181b] text-zinc-200 hover:border-cyan-500/40 hover:text-cyan-400"
              }`}
            >
              News
            </Link>

<Link
  href="/community"
  onClick={(event) => handleProtectedLink(event, "/community")}
  className={`flex h-10 items-center rounded-xl border px-4 text-[15px] font-bold transition-all duration-200 hover:-translate-y-[1px] xl:px-5 ${
    pathname === "/community"
      ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.12)]"
      : "border-zinc-800 bg-[#18181b] text-zinc-200 hover:border-cyan-500/40 hover:text-cyan-400"
  }`}
>
  Community
</Link>
<Link
  href="/support"
  
  className={`flex h-10 items-center rounded-xl border px-4 text-[15px] font-bold transition-all duration-200 hover:-translate-y-[1px] xl:px-5 ${
    pathname === "/support"
      ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.12)]"
      : "border-zinc-800 bg-[#18181b] text-zinc-200 hover:border-cyan-500/40 hover:text-cyan-400"
  }`}
>
  Support
</Link>
          </div>
        </div>

{pathname === "/" && (
  <Link
    href="/learn"
    tabIndex={showMobileStartNow ? 0 : -1}
    aria-hidden={!showMobileStartNow}
    className={`absolute right-6 flex h-9 min-w-[135px] items-center justify-center whitespace-nowrap rounded-xl border border-cyan-400 bg-black/40 px-5 text-sm font-black text-cyan-300 backdrop-blur-md transition-all duration-[400ms] ease-in-out hover:bg-cyan-400 hover:text-black motion-reduce:transition-none md:hidden ${
      showMobileStartNow
        ? "translate-x-0 opacity-100"
        : "pointer-events-none translate-x-4 opacity-0"
    }`}
  >
    Start Now
  </Link>
)}

<div className="hidden min-w-[150px] items-center justify-end gap-4 md:flex">
  {!isLoaded ? (
    <div className="h-10 w-[92px]" />
  ) : isSignedIn ? (
    <div suppressHydrationWarning className="flex h-12 w-12 items-center justify-center">
<UserButton
  appearance={{
    elements: {
      userButtonAvatarBox: {
        width: "44px",
        height: "44px",
        border: "1px solid #3f3f46",
      },
    },
  }}
>
  {isPaid && (
    <UserButton.MenuItems>
      <UserButton.Action
        label="Manage Subscription"
        labelIcon={<span>💳</span>}
        onClick={async () => {
          const res = await fetch("/api/stripe/portal", { method: "POST" });
          const data = await res.json();
          if (data.url) window.location.href = data.url;
        }}
      />
    </UserButton.MenuItems>
  )}
  <UserButton.UserProfilePage
    label="TradeNestX Avatars"
    url="tradenestx-avatars"
    labelIcon={
      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-current text-[9px] font-bold">
        X
      </span>
    }
  >
    <CommunityAvatarPicker />
  </UserButton.UserProfilePage>
</UserButton>
    </div>
  ) : (
    <SignInButton mode="modal">
      <button className="h-10 rounded-xl bg-cyan-500 px-5 text-sm font-black text-black transition-all duration-200 hover:bg-cyan-400">
        Sign In
      </button>
    </SignInButton>
  )}
</div>



      </div>

    </nav>

{mobileMenuOpen && (
  <div className="fixed inset-0 z-[9999] md:hidden">
    {/* Dark backdrop */}
    <button
      type="button"
      aria-label="Close navigation menu"
      onClick={() => setMobileMenuOpen(false)}
      className="absolute inset-0 bg-black/70 backdrop-blur-sm"
    />

    {/* Slide-in menu */}
    <div className="relative flex h-full w-[86%] max-w-[360px] flex-col border-r border-white/10 bg-[#050816] text-white shadow-[20px_0_60px_rgba(0,0,0,0.55)]">
      {/* Header */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="text-2xl font-black tracking-tight"
        >
          TradeNest<span className="text-cyan-400">X</span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-2xl font-bold text-zinc-300 transition hover:border-cyan-400/40 hover:text-white"
        >
          ×
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
{[
  {
    label: "Learn",
    href: "/learn",
    requiresSignIn: false,
  },
  {
    label: "Simulator",
    href: "/simulator",
    requiresSignIn: false,
  },
{
  label: "Market Education",
  href: "/market-education",
  requiresSignIn: false,
},
  {
    label: "News",
    href: "/news",
    requiresSignIn: false,
  },
  {
    label: "Community",
    href: "/community",
    requiresSignIn: true,
  },
  {
    label: "Support",
    href: "/support",
    requiresSignIn: false,
  },
].map(({ label, href, requiresSignIn }) => {
  const active = pathname === href;

  return (
    <Link
      key={href}
      href={href}
      onClick={(event) => {
        if (requiresSignIn) {
          handleProtectedLink(event, href);

          if (!isLoaded || !isSignedIn) {
            setMobileMenuOpen(false);
            return;
          }
        }

        setMobileMenuOpen(false);
      }}
      className={`mb-2 flex h-14 items-center justify-between rounded-xl px-4 text-lg font-bold transition-all ${
        active
          ? "border border-cyan-400/30 bg-cyan-500/10 text-cyan-400"
          : "border border-transparent text-zinc-200 hover:border-white/10 hover:bg-white/5 hover:text-white"
      }`}
    >
      <span>{label}</span>
      <span className="text-xl text-zinc-500">›</span>
    </Link>
  );
})}

      </div>

      {/* Account section */}
      <div className="px-4 pt-4 pb-8">
        {!isLoaded ? (
          <div className="h-12 w-full animate-pulse rounded-xl bg-white/5" />
        ) : isSignedIn ? (
          <div className="flex h-14 items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4">
<UserButton
  appearance={{
    elements: {
      userButtonAvatarBox: {
        width: "44px",
        height: "44px",
        border: "1px solid #3f3f46",
      },
    },
  }}
>
  {isPaid && (
    <UserButton.MenuItems>
      <UserButton.Action
        label="Manage Subscription"
        labelIcon={<span>💳</span>}
        onClick={async () => {
          const res = await fetch("/api/stripe/portal", { method: "POST" });
          const data = await res.json();
          if (data.url) window.location.href = data.url;
        }}
      />
    </UserButton.MenuItems>
  )}
  <UserButton.UserProfilePage
    label="TradeNestX Avatars"
    url="tradenestx-avatars"
    labelIcon={
      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-current text-[9px] font-bold">
        X
      </span>
    }
  >
    <CommunityAvatarPicker />
  </UserButton.UserProfilePage>
</UserButton>

            <span className="text-base font-bold text-zinc-200">
              Account
            </span>
          </div>
        ) : (
          <SignInButton mode="modal">
            <button className="mx-auto flex h-12 min-w-[135px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-cyan-400 bg-black/40 px-5 text-sm font-black text-cyan-300 backdrop-blur-md transition-colors duration-300 hover:bg-cyan-400 hover:text-black">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="7" r="4" />
                <path d="M4 22v-2a8 8 0 0 1 16 0v2z" />
              </svg>
              Sign In
            </button>
          </SignInButton>
        )}
      </div>
    </div>
  </div>
)}
  </>
);
}