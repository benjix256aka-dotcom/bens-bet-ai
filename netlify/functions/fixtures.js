export default async () => {
  const token = process.env.ODDSRELAY_KEY;
  const headers = { "Content-Type": "application/json" };
  if (!token) {
    return { statusCode: 503, headers, body: JSON.stringify({ error: "ODDSRELAY_KEY is not configured in Netlify." }) };
  }
  const now = new Date();
  const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const url = new URL("https://api.oddsrelay.io/v2/events");
  url.searchParams.set("region", "ug");
  url.searchParams.set("sport", "soccer");
  url.searchParams.set("commenceTimeFrom", now.toISOString());
  url.searchParams.set("commenceTimeTo", end.toISOString());
  try {
    const response = await fetch(url, {
      headers: { "Authorization": "Bearer " + token, "Accept-Encoding": "gzip" }
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = payload.error?.message || payload.error?.code || "HTTP " + response.status;
      return { statusCode: response.status, headers, body: JSON.stringify({ error: "OddsRelay: " + detail }) };
    }
    const rows = Array.isArray(payload.data) ? payload.data : [];
    const matches = rows
      .filter(m => m.home_team && m.away_team && m.commence_time)
      .filter(m => {
        const t = new Date(m.commence_time).getTime();
        return Number.isFinite(t) && t >= now.getTime() && t <= end.getTime();
      })
      .sort((a, b) => new Date(a.commence_time) - new Date(b.commence_time));
    return {
      statusCode: 200,
      headers: { ...headers, "Cache-Control": "public, max-age=300" },
      body: JSON.stringify({ source: "OddsRelay", region: "ug", updatedAt: new Date().toISOString(), matches })
    };
  } catch {
    return { statusCode: 502, headers, body: JSON.stringify({ error: "Could not contact OddsRelay." }) };
  }
};
