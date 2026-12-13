function validatePublicationDate(publishedAt, now = new Date()) {
  if (
    typeof publishedAt !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(publishedAt)
  ) {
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

const testDate = new Date("2026-12-13T15:00:00Z");

const testDates = [
  "2026-12-13",
  "2026-12-12",
  "2026-12-11",
  "2026-12-10",
  "2026-12-09",
  "2026-12-14",
  "2026-02-30",
  "unknown",
  "",
];

console.table(
  testDates.map((publishedAt) => ({
    publishedAt,
    ...validatePublicationDate(publishedAt, testDate),
  }))
);

const trustedPublishers = [
  "reuters.com",
  "apnews.com",
  "cnbc.com",
  "bloomberg.com",
  "coindesk.com",
  "theblock.co",
  "cointelegraph.com",
];

function validatePublisherUrl(articleUrl) {
  try {
    const url = new URL(articleUrl);

    if (url.protocol !== "https:") {
      return false;
    }

    if (url.username || url.password || url.port) {
      return false;
    }

    const hostname = url.hostname.toLowerCase();

    const trusted = trustedPublishers.some(
      (domain) =>
        hostname === domain ||
        hostname === `www.${domain}`
    );

    if (!trusted) {
      return false;
    }

    return url.pathname !== "/";
  } catch {
    return false;
  }
}

const testUrls = [
  "https://apnews.com/article/example",
  "https://www.coindesk.com/markets/example",
  "https://www.reuters.com/markets/example",
  "https://unknown-news.com/article/example",
  "https://reuters.com.fake-news.com/article/example",
  "https://fake-reuters.com/article/example",
  "http://www.reuters.com/markets/example",
  "https://www.reuters.com/",
  "https://reuters.com@fake-news.com/article",
  "invalid-url",
];

console.log("\nPUBLISHER VALIDATION:\n");

console.table(
  testUrls.map((url) => ({
    url,
    valid: validatePublisherUrl(url),
  }))
);

function normalizeArticleUrl(articleUrl) {
  const url = new URL(articleUrl);

  const hostname = url.hostname
    .toLowerCase()
    .replace(/^www\./, "");

  const pathname = url.pathname.replace(/\/+$/, "");

  return `${hostname}${pathname}`;
}

function normalizeHeadline(title) {
  return title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function removeDuplicateHeadlines(headlines) {
  const seenUrls = new Set();
  const seenTitles = new Set();

  return headlines.filter((headline) => {
    const url = normalizeArticleUrl(headline.url);
    const title = normalizeHeadline(headline.title);

    if (seenUrls.has(url) || seenTitles.has(title)) {
      return false;
    }

    seenUrls.add(url);
    seenTitles.add(title);

    return true;
  });
}

const duplicateTestHeadlines = [
  {
    title: "Bitcoin rebounds as markets recover",
    url: "https://www.coindesk.com/markets/article-one",
  },
  {
    title: "Bitcoin rebounds as markets recover",
    url: "https://www.coindesk.com/markets/article-one?utm_source=test",
  },
  {
    title: "BITCOIN REBOUNDS AS MARKETS RECOVER!",
    url: "https://apnews.com/article/article-two",
  },
  {
    title: "Federal Reserve holds interest rates steady",
    url: "https://www.reuters.com/markets/article-three",
  },
];

const uniqueHeadlines = removeDuplicateHeadlines(
  duplicateTestHeadlines
);

console.log("\nDUPLICATE VALIDATION:\n");
console.log("ORIGINAL HEADLINES:", duplicateTestHeadlines.length);
console.log("UNIQUE HEADLINES:", uniqueHeadlines.length);
console.log(
  "DUPLICATE TEST PASSED:",
  uniqueHeadlines.length === 2
);

console.table(uniqueHeadlines);

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function validateDailyMarketBrief(
  brief,
  sourceUrls,
  now = new Date()
) {
  const errors = [];

  if (!brief || typeof brief !== "object") {
    return {
      valid: false,
      errors: ["Invalid report"],
    };
  }

  if (
    !Array.isArray(brief.headlines) ||
    brief.headlines.length < 1 ||
    brief.headlines.length > 5
  ) {
    errors.push("Report must contain 1 to 5 headlines");
  } else {
    brief.headlines.forEach((headline, index) => {
      const label = `Headline ${index + 1}`;

      const requiredFields = [
        "title",
        "source",
        "publishedAt",
        "url",
        "summary",
        "gabyInsight",
      ];

      const complete = requiredFields.every(
        (field) => isNonEmptyString(headline?.[field])
      );

      if (!complete) {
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

      if (!validatePublisherUrl(headline.url)) {
        errors.push(`${label}: Invalid publisher URL`);
      }

      if (!sourceUrls.has(headline.url)) {
        errors.push(`${label}: Source URL not matched`);
      }
    });

    if (errors.length === 0) {
      const unique = removeDuplicateHeadlines(
        brief.headlines
      );

      if (unique.length !== brief.headlines.length) {
        errors.push("Duplicate headlines detected");
      }
    }
  }

  if (!isNonEmptyString(brief.breakdown)) {
    errors.push("Missing market breakdown");
  }

  if (
    !Array.isArray(brief.concepts) ||
    brief.concepts.length < 3 ||
    brief.concepts.length > 5
  ) {
    errors.push("Report must contain 3 to 5 concepts");
  } else {
    brief.concepts.forEach((concept, index) => {
      if (
        !isNonEmptyString(concept?.title) ||
        !isNonEmptyString(concept?.explanation)
      ) {
        errors.push(`Concept ${index + 1}: Missing fields`);
      }
    });
  }

  if (
    !Array.isArray(brief.categories) ||
    brief.categories.length === 0 ||
    !brief.categories.every(isNonEmptyString)
  ) {
    errors.push("Missing or invalid market categories");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

const validTestBrief = {
  headlines: [
    {
      title: "Bitcoin rebounds as markets recover",
      source: "CoinDesk",
      publishedAt: "2026-12-12",
      url: "https://www.coindesk.com/markets/article-one",
      summary: "Example market recovery summary.",
      gabyInsight: "Market recoveries can reflect changing sentiment.",
    },
  ],
  breakdown: "Example educational market overview.",
  concepts: [
    {
      title: "Market Sentiment",
      explanation: "The overall attitude of market participants.",
    },
    {
      title: "Volatility",
      explanation: "The degree of price fluctuation.",
    },
    {
      title: "Liquidity",
      explanation: "The ease of buying or selling an asset.",
    },
  ],
  categories: ["Cryptocurrency", "Market Sentiment"],
};

const testSourceUrls = new Set([
  "https://www.coindesk.com/markets/article-one",
]);

const invalidTestBrief = {
  ...validTestBrief,
  headlines: [
    {
      ...validTestBrief.headlines[0],
      publishedAt: "2026-12-09",
      url: "https://unknown-news.com/article/example",
    },
  ],
  breakdown: "",
  concepts: [],
  categories: [],
};

console.log("\nREPORT COMPLETENESS VALIDATION:\n");

console.log(
  "VALID REPORT:",
  validateDailyMarketBrief(
    validTestBrief,
    testSourceUrls,
    testDate
  )
);

console.log(
  "INVALID REPORT:",
  validateDailyMarketBrief(
    invalidTestBrief,
    testSourceUrls,
    testDate
  )
);

const {
  validateDailyMarketBrief: validateProductionBrief,
} = await import("./lib/news/validateDailyMarketBrief.ts");

console.log("\nPRODUCTION MODULE VALIDATION:\n");

console.log(
  "VALID REPORT:",
  validateProductionBrief(
    validTestBrief,
    testSourceUrls,
    testDate
  )
);

console.log(
  "INVALID REPORT:",
  validateProductionBrief(
    invalidTestBrief,
    testSourceUrls,
    testDate
  )
);

console.log(
  "DUPLICATE REPORT:",
  validateProductionBrief(
    {
      ...validTestBrief,
      headlines: [
        validTestBrief.headlines[0],
        validTestBrief.headlines[0],
      ],
    },
    testSourceUrls,
    testDate
  )
);

console.log(
  "EMPTY REPORT:",
  validateProductionBrief(
    null,
    testSourceUrls,
    testDate
  )
);

const publisherNameTests = [
  {
    source: "CoinDesk",
    expected: true,
  },
  {
    source: "coindesk",
    expected: true,
  },
  {
    source: "  CoinDesk  ",
    expected: true,
  },
  {
    source: "Reuters",
    expected: false,
  },
  {
    source: "Bloomberg",
    expected: false,
  },
  {
    source: "Unknown Publisher",
    expected: false,
  },
];

console.log("\nPUBLISHER NAME VALIDATION:\n");

console.table(
  publisherNameTests.map(({ source, expected }) => {
    const result = validateProductionBrief(
      {
        ...validTestBrief,
        headlines: [
          {
            ...validTestBrief.headlines[0],
            source,
          },
        ],
      },
      testSourceUrls,
      testDate
    );

    return {
      source,
      expected,
      valid: result.valid,
      passed: result.valid === expected,
    };
  })
);