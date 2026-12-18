export default async () => {
  const token = process.env.FOOTBALL_DATA_API_KEY;
  if (!token) {
    return { statusCode: 503, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ error: "Football data API key is not configured in Netlify." }) };
  }
  const now = new Date();
  const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const date = d => d.toISOString().slice(0, 10);
  const url = new URL("https://api.football-data.org/v4/matches");
  url.searchParams.set("dateFrom", date(now));
  url.searchParams.set("dateTo", date(end));
  url.searchParams.set("competitions", "PL,PD,SA,BL1,FL1,CL");
  try {
    const response = await fetch(url, { headers: { "X-Auth-Token": token } });
    if (!response.ok) {
      return { statusCode: response.status, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ error: "Fixture provider returned HTTP " + response.status }) };
    }
    const payload = await response.json();
    const matches = (payload.matches || [])
      .filter(m => m.status === "SCHEDULED" || m.status === "TIMED")
      .sort((a, b) => new Date(a.utcDate) - new Date(b.utcDate));
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300" },
      body: JSON.stringify({ source: "football-data.org", updatedAt: new Date().toISOString(), matches })
    };
  } catch {
    return { statusCode: 502, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ error: "Could not contact the fixture provider." }) };
  }
};
