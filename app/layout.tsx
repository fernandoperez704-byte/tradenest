import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.tradenestxacademy.com"),

  applicationName: "TradeNestX",

  title: {
    default: "TradeNestX | Trading Education, Simulation & AI Coaching",
    template: "%s | TradeNestX",
  },

  description:
    "Build your trading knowledge, skills, and discipline with TradeNestX. Explore market education, realistic simulation, performance analysis, and community, guided by Gaby, your integrated AI Trading Coach, designed to deepen your market understanding, improve decision-making, and support your development as an independent trader.",

  keywords: [
    "TradeNestX",
    "trading education",
    "trading simulator",
    "stock trading simulator",
    "crypto trading simulator",
    "paper trading",
    "learn trading",
    "crypto futures simulator",
    "stock market simulator",
    "trade review",
    "trader development report",
    "trading performance analysis",
    "trading risk management",
    "market education",
    "Gaby AI",
  ],

  openGraph: {
    type: "website",
    url: "https://www.tradenestxacademy.com",
    siteName: "TradeNestX",
    title: "TradeNestX | Trading Education, Simulation & AI Coaching",
    description:
      "Build your trading knowledge, skills, and discipline with TradeNestX. Explore market education, realistic simulation, performance analysis, and community, guided by Gaby, your integrated AI Trading Coach, designed to deepen your market understanding, improve decision-making, and support your development as an independent trader.",
  },

  twitter: {
    card: "summary_large_image",
    title: "TradeNestX | Trading Education, Simulation & AI Coaching",
    description:
      "Build your trading knowledge, skills, and discipline with TradeNestX. Explore market education, realistic simulation, performance analysis, and community, guided by Gaby, your integrated AI Trading Coach, designed to deepen your market understanding, improve decision-making, and support your development as an independent trader.",
  },

  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ClerkProvider>
          {children}
        </ClerkProvider>
        <Analytics />
      </body>
    </html>
  );
}