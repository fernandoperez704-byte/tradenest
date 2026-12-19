import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import Navbar from "@/app/components/Navbar";
import { isCommunityFounder } from "@/lib/community/communityIdentity";
import { adminDb } from "@/lib/firebaseAdmin";
import { getCommunityCollections } from "@/lib/community/communityEnvironment";
import CommunityReportReview from "../components/CommunityReportReview";
import CommunityRestoreAccess from "../components/CommunityRestoreAccess";

export default async function CommunityReportsPage() {
  const { userId, sessionId, redirectToSignIn } = await auth();

  if (!userId || !sessionId) {
    return redirectToSignIn();
  }

  if (!isCommunityFounder(userId)) {
    notFound();
  }

  const collections = getCommunityCollections();

  const revokedSession = await adminDb
    .collection(collections.revokedSessions)
    .doc(sessionId)
    .get();

  if (revokedSession.exists) {
    notFound();
  }

  const reports = await adminDb
    .collection(collections.reports)
    .where("status", "in", ["pending", "processing"])
    .limit(20)
    .get();

  const restrictedUsers = await adminDb
    .collection(collections.moderation)
    .where("restricted", "==", true)
    .get();

  return (
    <main className="min-h-screen bg-black text-white">
      <Navbar />

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <header className="border-b border-zinc-800 pb-6">
          <Link
            href="/community"
            className="text-xs font-semibold text-zinc-400 hover:text-white"
          >
            ← Back to Community
          </Link>

          <h1 className="mt-4 text-xl font-bold text-white">
            Community Reports
          </h1>

          <p className="mt-2 text-sm text-zinc-400">
            Review reported messages with Gaby.
          </p>
        </header>

        <div className="mt-6 space-y-4">
          {reports.empty ? (
            <p className="py-8 text-center text-sm text-zinc-500">
              No pending reports.
            </p>
          ) : (
            reports.docs.map((report) => {
              const data = report.data();

              return (
                <div
                  key={report.id}
                  className="rounded-lg border border-zinc-800 p-4"
                >
                  <p className="text-sm font-semibold text-cyan-400">
                    {data.reportedUsername}
                  </p>

                  <p className="mt-3 whitespace-pre-wrap break-words text-sm text-white">
                    {data.reportedText}
                  </p>

                  <p className="mt-3 text-xs text-zinc-400">
                    Reason: {data.reason || "Not specified"}
                  </p>

                  {data.details && (
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-zinc-400">
                      {data.details}
                    </p>
                  )}

                  <CommunityReportReview
                    key={`${report.id}-${data.status}`}
                    reportId={report.id}
                    initialProcessing={
                      data.status === "processing"
                    }
                    initialRejected={
                      data.founderDecision === "REJECTED"
                    }
                    initialReview={
                      data.gabyReview &&
                      ["DISMISS", "REMOVE_MESSAGE", "RESTRICT_USER"].includes(
                        data.gabyReview.action
                      ) &&
                      typeof data.gabyReview.reason === "string" &&
                      data.gabyReview.reason.trim()
                        ? {
                            action: data.gabyReview.action,
                            reason: data.gabyReview.reason,
                          }
                        : null
                    }
                  />
                </div>
              );
            })
          )}
        </div>

        <section className="mt-8 border-t border-zinc-800 pt-6">
          <h2 className="text-lg font-bold text-white">
            Restricted Users
          </h2>

          {restrictedUsers.empty ? (
            <p className="mt-4 text-sm text-zinc-500">
              No restricted users.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {restrictedUsers.docs.map((user) => (
                <div
                  key={user.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800 p-4"
                >
                  <p className="break-all text-sm font-semibold text-white">
                    {user.data().username || user.id}
                  </p>

                  <CommunityRestoreAccess userId={user.id} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}