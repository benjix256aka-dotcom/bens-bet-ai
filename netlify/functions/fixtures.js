export default async () => {
  const json = (data, status = 200, extraHeaders = {}) =>
    new Response(JSON.stringify(data), {
      status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        ...extraHeaders
      }
    });

  const token = process.env.ODDSRELAY_KEY;
  if (!token) {
    return json({ error: "ODDSRELAY_KEY is not configured in Netlify." }, 503);
  }

  const now = new Date();
  const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const url = new URL("https://api.oddsrelay.io/v2/events");
  url.searchParams.set("region", "ug");
  url.searchParams.set("sport", "soccer");

  try {
    const response = await fetch(url, {
      headers: {
        "Authorization": "Bearer " + token,
        "Accept": "application/json"
      }
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = payload.error?.message || payload.error?.code || "HTTP " + response.status;
      return json({ error: "OddsRelay: " + detail }, response.status);
    }

    const rows = Array.isArray(payload.data)
      ? payload.data
      : Array.isArray(payload)
        ? payload
        : [];

    const matches = rows
      .filter(match => match.home_team && match.away_team && match.commence_time)
      .filter(match => {
        const kickoff = new Date(match.commence_time).getTime();
        return Number.isFinite(kickoff) && kickoff >= now.getTime() && kickoff <= end.getTime();
      })
      .sort((a, b) => new Date(a.commence_time) - new Date(b.commence_time));

    return json({
      source: "OddsRelay",
      region: "ug",
      updatedAt: new Date().toISOString(),
      matches
    }, 200, { "Cache-Control": "public, max-age=300" });
  } catch (error) {
    return json({
      error: "Could not contact OddsRelay.",
      detail: error instanceof Error ? error.message : "Unknown function error."
    }, 502);
  }
};
