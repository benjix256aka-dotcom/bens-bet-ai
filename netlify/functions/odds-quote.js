export default async () => {
  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
      }
    });

  const token = process.env.ODDSRELAY_KEY;
  if (!token) {
    return json({ error: "ODDSRELAY_KEY is not configured in Netlify." }, 503);
  }

  const url = new URL("https://api.oddsrelay.io/v2/odds/raw");
  url.searchParams.set("region", "ug");
  url.searchParams.set("sports", "soccer");
  url.searchParams.set("markets", "h2h");
  url.searchParams.set("quote", "true");

  try {
    const response = await fetch(url, {
      headers: {
        "Authorization": "Bearer " + token,
        "Accept": "application/json",
        "Accept-Encoding": "gzip"
      }
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      const detail = payload.error?.message || payload.error?.code || "HTTP " + response.status;
      return json({ error: "OddsRelay: " + detail }, response.status);
    }

    return json({
      source: "OddsRelay",
      region: "ug",
      sport: "soccer",
      markets: ["h2h"],
      quoteOnly: true,
      cost: payload.cost ?? null,
      remaining: payload.remaining ?? null,
      rate_card: payload.rate_card ?? null,
      message: "Cost preview only. No odds have been downloaded and no paid request has been made."
    });
  } catch (error) {
    return json({
      error: "Could not contact OddsRelay.",
      detail: error instanceof Error ? error.message : "Unknown function error."
    }, 502);
  }
};