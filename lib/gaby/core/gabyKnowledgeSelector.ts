import { tradenestxKnowledge } from "./tradenestxKnowledge";

export function getGabyKnowledgeDirectory(): string[] {
  const sections = tradenestxKnowledge.split(
    /\r?\n(?=[A-Z][A-Z0-9 &/(),’'\-]*\r?\n)/
  );

  return Array.from(
    new Set(
      sections
        .map((section) => section.split(/\r?\n/)[0].trim())
        .filter((heading) =>
          /^[A-Z][A-Z0-9 &/(),’'\-]*$/.test(heading)
        )
    )
  );
}

export function getKnowledgeSections(
  headings: string[]
): string {
  const requestedHeadings = new Set(headings);

  const sections = tradenestxKnowledge.split(
    /\r?\n(?=[A-Z][A-Z0-9 &/(),’'\-]*\r?\n)/
  );

  return sections
    .filter((section) => {
      const heading = section.split(/\r?\n/)[0].trim();

      return requestedHeadings.has(heading);
    })
    .map((section) => section.trim())
    .join("\n\n");
}
