import type { ReactNode } from "react";
import Navbar from "../../components/Navbar";
import MarketEducationSidebar from "./MarketEducationSidebar";

type MarketEducationLayoutProps = {
  children: ReactNode;
};

export default function MarketEducationLayout({
  children,
}: MarketEducationLayoutProps) {
  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-black px-6 py-8 text-white xl:h-[calc(100dvh-78px)] xl:min-h-0 xl:overflow-hidden xl:px-4 xl:pt-2 xl:pb-8">

        <div className="mx-auto w-full max-w-[1780px] xl:grid xl:h-full xl:min-h-0 xl:grid-cols-[220px_minmax(0,1fr)] xl:grid-rows-[minmax(0,1fr)] xl:gap-4 xl:px-6">

          <MarketEducationSidebar />

          <div className="mx-auto w-full max-w-[1200px] xl:min-h-0 xl:min-w-0 xl:max-w-none xl:overflow-y-auto xl:pr-2 xl:pt-4 education-scrollbar">

            <div className="mx-auto w-full xl:max-w-[1200px] xl:px-8">

              {children}

            </div>

          </div>

        </div>

      </main>
    </>
  );
}