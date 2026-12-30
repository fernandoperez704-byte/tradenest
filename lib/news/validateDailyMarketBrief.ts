export type DailyMarketHeadline = {
  title: string;
  source: string;
  publishedAt: string;
  url: string;
  summary: string;
  gabyInsight: string;
};

export type DailyMarketConcept = {
  title: string;
  explanation: string;
};

export type DailyMarketTopic = {
  title: string;
  explanation: string;
  sourceUrl: string;
};

export type BitcoinMarketZone = {
  low: number;
  high: number;
};

export type BitcoinMarketSnapshot = {
  capturedAt: string;
  price: number;
  direction: string;
  structure: string;
  nearestSupport: BitcoinMarketZone | null;
  nearestResistance: BitcoinMarketZone | null;
};

export type BitcoinDailyAnalysis = {
  explanation: string;
  generatedAt: string;
  snapshot: BitcoinMarketSnapshot;
};

export type DailyMarketBrief = {
  headlines: DailyMarketHeadline[];
  breakdown: string;
  concepts: DailyMarketConcept[];
  categories: string[];
  dailyTopic?: DailyMarketTopic;
  bitcoinAnalysis?: BitcoinDailyAnalysis;
};

export type NewsValidationResult = {
  valid: boolean;
  errors: string[];
};

const trustedPublishers: Record<string, string[]> = {
  "reuters.com": ["reuters"],
  "apnews.com": ["associated press", "ap", "ap news"],
  "cnbc.com": ["cnbc"],
  "bloomberg.com": ["bloomberg", "bloomberg news"],
  "coindesk.com": ["coindesk"],
  "theblock.co": ["the block"],
  "cointelegraph.com": ["cointelegraph"],
};

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function validatePublicationDate(
  publishedAt: string,
  now: Date
) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(publishedAt)) {
    return {
      valid: false,
      reason: "Invalid publication date format",
    };
  }

  const publicationDate = new Date(
    `${publishedAt}T00:00:00.000Z`
  );

  if (
    Number.isNaN(publicationDate.getTime()) ||
    publicationDate.toISOString().slice(0, 10) !== publishedAt
  ) {
    return {
      valid: false,
      reason: "Invalid publication date",
    };
  }

  const today = new Date(
    `${now.toISOString().slice(0, 10)}T00:00:00.000Z`
  );

  const ageInDays =
    (today.getTime() - publicationDate.getTime()) /
    (24 * 60 * 60 * 1000);

  if (ageInDays < 0) {
    return {
      valid: false,
      reason: "Future publication date",
    };
  }

  if (ageInDays > 3) {
    return {
      valid: false,
      reason: "Outside allowed news window",
    };
  }

  return {
    valid: true,
    reason: "Publication date within allowed range",
  };
}

function validatePublisherUrl(
  articleUrl: string,
  source: string
): boolean {
  try {
    const url = new URL(articleUrl);

    if (url.protocol !== "https:") {
      return false;
    }

    if (url.username || url.password || url.port) {
      return false;
    }

    const hostname = url.hostname
      .toLowerCase()
      .replace(/^www\./, "");

    if (!Object.hasOwn(trustedPublishers, hostname)) {
      return false;
    }

    const allowedNames = trustedPublishers[hostname];

    const normalizedSource = source
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();

    if (!allowedNames.includes(normalizedSource)) {
      return false;
    }

    return url.pathname !== "/";
  } catch {
    return false;
  }
}

function normalizeArticleUrl(articleUrl: string): string {
  const url = new URL(articleUrl);

  const hostname = url.hostname
    .toLowerCase()
    .replace(/^www\./, "");

  const pathname = url.pathname.replace(/\/+$/, "");

  return `${hostname}${pathname}`;
}

function normalizeVerificationUrl(
  articleUrl: string
): string | null {
  try {
    const url = new URL(articleUrl);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port
    ) {
      return null;
    }

    const hostname = url.hostname
      .toLowerCase()
      .replace(/^www\./, "");

    if (!Object.hasOwn(trustedPublishers, hostname)) {
      return null;
    }

    const trackingParameters = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_content",
      "utm_term",
      "utm_id",
    ];

    for (const parameter of trackingParameters) {
      url.searchParams.delete(parameter);
    }

    return `${hostname}${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

function matchesVerifiedSource(
  articleUrl: string,
  sourceUrls: ReadonlySet<string>
): boolean {
  if (sourceUrls.has(articleUrl)) {
    return true;
  }

  const normalized = normalizeVerificationUrl(articleUrl);

  if (normalized === null) {
    return false;
  }

  for (const sourceUrl of sourceUrls) {
    if (
      normalizeVerificationUrl(sourceUrl) === normalized
    ) {
      return true;
    }
  }

  return false;
}

function normalizeHeadline(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function filterVerifiedHeadlines(
  headlines: unknown,
  sourceUrls: ReadonlySet<string>,
  now = new Date()
): DailyMarketHeadline[] {
  if (
    !Array.isArray(headlines) ||
    Number.isNaN(now.getTime())
  ) {
    return [];
  }

  const verified: DailyMarketHeadline[] = [];

  const rejections: Record<string, number> = {};

  function reject(reason: string) {
    rejections[reason] = (rejections[reason] ?? 0) + 1;
  }
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();

  for (const headline of headlines) {
    if (
      !isRecord(headline) ||
      !isNonEmptyString(headline.title) ||
      !isNonEmptyString(headline.source) ||
      !isNonEmptyString(headline.publishedAt) ||
      !isNonEmptyString(headline.url) ||
      !isNonEmptyString(headline.summary) ||
      !isNonEmptyString(headline.gabyInsight)
    ) {
      reject("Missing required fields");
      continue;
    }

    const dateValidation = validatePublicationDate(
      headline.publishedAt,
      now
    );

    if (!dateValidation.valid) {
      reject(dateValidation.reason);
      continue;
    }

    if (
      !validatePublisherUrl(
        headline.url,
        headline.source
      )
    ) {
      reject("Invalid publisher URL");
      continue;
    }

    if (!matchesVerifiedSource(headline.url, sourceUrls)) {
      reject("Source URL not matched");
      continue;
    }

    const normalizedUrl = normalizeArticleUrl(
      headline.url
    );

    const normalizedTitle = normalizeHeadline(
      headline.title
    );

    if (
      seenUrls.has(normalizedUrl) ||
      seenTitles.has(normalizedTitle)
    ) {
      reject("Duplicate headline");
      continue;
    }

    seenUrls.add(normalizedUrl);
    seenTitles.add(normalizedTitle);

    verified.push({
      title: headline.title,
      source: headline.source,
      publishedAt: headline.publishedAt,
      url: headline.url,
      summary: headline.summary,
      gabyInsight: headline.gabyInsight,
    });

    if (verified.length === 10) {
      break;
    }
  }

  if (Object.keys(rejections).length > 0) {
    console.log(
      "[Daily Market Brief] Headline rejection reasons",
      rejections
    );
  }

  return verified;
}

export function validateDailyMarketBrief(
  brief: unknown,
  sourceUrls: ReadonlySet<string>,
  now = new Date(),
  options: {
    allowPartialReport?: boolean;
  } = {}
): NewsValidationResult {
  const errors: string[] = [];

  if (!isRecord(brief)) {
    return {
      valid: false,
      errors: ["Invalid report"],
    };
  }

  if (Number.isNaN(now.getTime())) {
    return {
      valid: false,
      errors: ["Invalid validation date"],
    };
  }

  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();

  if (
    !Array.isArray(brief.headlines) ||
    brief.headlines.length < 1 ||
    brief.headlines.length > 10
  ) {
    errors.push("Report must contain 1 to 10 headlines");
  } else {
    brief.headlines.forEach((headline, index) => {
      const label = `Headline ${index + 1}`;

      if (
        !isRecord(headline) ||
        !isNonEmptyString(headline.title) ||
        !isNonEmptyString(headline.source) ||
        !isNonEmptyString(headline.publishedAt) ||
        !isNonEmptyString(headline.url) ||
        !isNonEmptyString(headline.summary) ||
        !isNonEmptyString(headline.gabyInsight)
      ) {
        errors.push(`${label}: Missing required fields`);
        return;
      }

      const dateValidation = validatePublicationDate(
        headline.publishedAt,
        now
      );

      if (!dateValidation.valid) {
        errors.push(`${label}: ${dateValidation.reason}`);
      }

      const validPublisher = validatePublisherUrl(
        headline.url,
        headline.source
      );

      if (!validPublisher) {
        errors.push(`${label}: Invalid publisher URL`);
      }

      if (!matchesVerifiedSource(headline.url, sourceUrls)) {
        errors.push(`${label}: Source URL not matched`);
      }

      if (validPublisher) {
        const normalizedUrl = normalizeArticleUrl(
          headline.url
        );

        const normalizedTitle = normalizeHeadline(
          headline.title
        );

        if (
          seenUrls.has(normalizedUrl) ||
          seenTitles.has(normalizedTitle)
        ) {
          errors.push(`${label}: Duplicate headline detected`);
        }

        seenUrls.add(normalizedUrl);
        seenTitles.add(normalizedTitle);
      }
    });
  }

  if (!isNonEmptyString(brief.breakdown)) {
    errors.push("Missing market breakdown");
  }

  if (brief.dailyTopic !== undefined) {
    const topic = brief.dailyTopic;

    if (
      !isRecord(topic) ||
      !isNonEmptyString(topic.title) ||
      !isNonEmptyString(topic.explanation) ||
      !isNonEmptyString(topic.sourceUrl)
    ) {
      errors.push("Missing or invalid daily topic");
    } else {
      const matchesHeadline =
        Array.isArray(brief.headlines) &&
        brief.headlines.some(
          (headline) =>
            isRecord(headline) &&
            headline.url === topic.sourceUrl
        );

      if (!matchesHeadline || !matchesVerifiedSource(topic.sourceUrl, sourceUrls)) {
        errors.push("Daily topic source does not match a verified headline");
      }
    }
  }

  if (
    !Array.isArray(brief.concepts) ||
    (
      !(options.allowPartialReport && brief.concepts.length === 0) &&
      (
        brief.concepts.length < 3 ||
        brief.concepts.length > 5
      )
    )
  ) {
    errors.push("Report must contain 3 to 5 concepts");
  } else {
    brief.concepts.forEach((concept, index) => {
      if (
        !isRecord(concept) ||
        !isNonEmptyString(concept.title) ||
        !isNonEmptyString(concept.explanation)
      ) {
        errors.push(`Concept ${index + 1}: Missing fields`);
      }
    });
  }

  if (
    !Array.isArray(brief.categories) ||
    (
      !options.allowPartialReport &&
      brief.categories.length === 0
    ) ||
    !brief.categories.every(isNonEmptyString)
  ) {
    errors.push("Missing or invalid market categories");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}