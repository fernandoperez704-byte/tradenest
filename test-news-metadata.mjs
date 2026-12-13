const articleUrl =
  "https://www.coindesk.com/markets/2026/12/12/bitcoin-rebounds-toward-usd48-000-as-it-closes-in-on-snapping-nine-week-slide";

try {
  const response = await fetch(articleUrl, {
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    headers: {
      Accept: "text/html",
    },
  });

  console.log("HTTP STATUS:", response.status);

  if (!response.ok) {
    throw new Error(`Publisher returned ${response.status}`);
  }

  const html = await response.text();

  const datePublished = html.match(
    /"datePublished"\s*:\s*"([^"]+)"/i
  );

  const dateModified = html.match(
    /"dateModified"\s*:\s*"([^"]+)"/i
  );

  const publishedTime = html.match(
    /<meta\b[^>]*\bproperty=["']article:published_time["'][^>]*>/i
  );

  console.log(
    "DATE PUBLISHED:",
    datePublished?.[1] ?? "Not available"
  );

  console.log(
    "DATE MODIFIED:",
    dateModified?.[1] ?? "Not available"
  );

  console.log(
    "PUBLICATION META TAG:",
    publishedTime?.[0] ?? "Not available"
  );
} catch (error) {
  console.error("METADATA ERROR:", error.message);
}