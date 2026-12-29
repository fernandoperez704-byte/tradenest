import { adminDb } from "@/lib/firebaseAdmin";
import {
  BASIC_ACADEMY_LESSONS,
} from "@/lib/basicAcademyLessons";

export async function loadGabyBasicLearningProgress(
  userId: string
) {
  const snapshot = await adminDb
    .collection("lessonProgress")
    .doc(userId)
    .get();

  const data = snapshot.data();

  if (
    snapshot.exists &&
    !Array.isArray(data?.completedLessons)
  ) {
    return {
      available: false,
      reason: "Saved reading progress is invalid or unavailable.",
    };
  }

  const completed = new Set<string>(
    (data?.completedLessons ?? []).filter(
      (id: unknown): id is string =>
        typeof id === "string" &&
        BASIC_ACADEMY_LESSONS.some(
          lesson => lesson.id === id
        )
    )
  );

  const lessons = BASIC_ACADEMY_LESSONS.map(lesson => ({
    id: lesson.id,
    title: lesson.label,
    kind: lesson.id === "quiz"
      ? "CHECKPOINT"
      : "READING",
    markedCompleted: completed.has(lesson.id),
  }));

  const readingLessons = lessons.filter(
    lesson => lesson.kind === "READING"
  );

  const savedLesson = BASIC_ACADEMY_LESSONS.find(
    lesson => lesson.id === data?.currentLesson
  );

  return {
    available: true,
    academy: "BASIC",
    hasSavedRecord: snapshot.exists,

    readingLessonCount: readingLessons.length,

    markedReadingCount: readingLessons.filter(
      lesson => lesson.markedCompleted
    ).length,

    checkpointCompleted: completed.has("quiz"),

    lastSelectedLesson: savedLesson?.label ?? null,

    lessons,

    note:
      "Reading completion is a saved progress indicator, not evidence of mastery or a required learning sequence. Checkpoint completion is recorded separately. Advanced Academy completion is not tracked here.",
  };
}