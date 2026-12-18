export default async () => {
  const token = process.env.ODDSRELAY_KEY;
  if (!token) {
    return { statusCode: 503, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ error: "OddsRelay API key is not configured in Netlify." }) };
  }
  const now = new Date();
  const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const url = new URL("https://api.oddsrelay.io/v2/events");
  url.searchParams.set("region", "ug");
  url.searchParams.set("sport", "soccer");
  try {
    const response = await fetch(url, { headers: { "Authorization": "Bearer " + token, "Accept-Encoding": "gzip" } });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = payload.error?.message || payload.error || "HTTP " + response.status;
      return { statusCode: response.status, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ error: "OddsRelay: " + detail }) };
    }
    const rows = Array.isArray(payload.data) ? payload.data : (Array.isArray(payload.events) ? payload.events : []);
    const matches = rows
      .filter(m => m.home_team && m.away_team && m.commence_time)
      .filter(m => {
        const t = new Date(m.commence_time).getTime();
        return Number.isFinite(t) && t >= now.getTime() && t <= end.getTime();
      })
      .sort((a, b) => new Date(a.commence_time) - new Date(b.commence_time));
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300" },
      body: JSON.stringify({ source: "OddsRelay", region: "ug", updatedAt: new Date().toISOString(), matches })
    };
  } catch {
    return { statusCode: 502, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ error: "Could not contact OddsRelay." }) };
  }
};
