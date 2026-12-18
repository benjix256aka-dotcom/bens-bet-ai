// Netlify Function: verified, conservative football market analysis.
// No external statistics or odds are invented or fetched by this function.
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

const finite = (v) => typeof v === "number" && Number.isFinite(v);
const validOdds = (v) => finite(v) && v > 1;
const poisson = (k, lambda) => {
  if (lambda === 0) return k === 0 ? 1 : 0;
  let p = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) p *= lambda / i;
  return p;
};

function modelProbabilities(homeXg, awayXg) {
  const maxGoals = 20;
  const hp = Array.from({ length: maxGoals + 1 }, (_, i) => poisson(i, homeXg));
  const ap = Array.from({ length: maxGoals + 1 }, (_, i) => poisson(i, awayXg));
  let home = 0, draw = 0, away = 0, over = 0, bttsYes = 0, total = 0;
  for (let h = 0; h <= maxGoals; h++) {
    for (let a = 0; a <= maxGoals; a++) {
      const p = hp[h] * ap[a];
      total += p;
      if (h > a) home += p;
      else if (h === a) draw += p;
      else away += p;
      if (h + a >= 3) over += p;
      if (h > 0 && a > 0) bttsYes += p;
    }
  }
  return {
    home: home / total, draw: draw / total, away: away / total,
    over25: over / total, under25: 1 - over / total,
    bttsYes: bttsYes / total, bttsNo: 1 - bttsYes / total
  };
}

function marketRows(name, oddsMap, fairMap, labels, minEdge) {
  const keys = Object.keys(fairMap);
  const odds = keys.map(k => oddsMap?.[k]);
  if (!odds.every(validOdds)) {
    return { market: name, status: "UNVERIFIED", reason: "Complete valid decimal odds above 1.00 are required.", rows: [] };
  }
  const raw = odds.map(o => 1 / o);
  const overround = raw.reduce((a, b) => a + b, 0) - 1;
  const total = raw.reduce((a, b) => a + b, 0);
  const rows = keys.map((key, i) => {
    const fair = fairMap[key];
    const implied = raw[i];
    const noVig = implied / total;
    const edge = fair - noVig;
    const ev = fair * odds[i] - 1;
    const b = odds[i] - 1;
    const kelly = Math.max(0, (b * fair - (1 - fair)) / b);
    return {
      market: labels[key], odds: odds[i],
      impliedProbability: implied, noVigProbability: noVig,
      fairProbability: fair, edge, ev,
      overround, eligible: edge >= minEdge && ev > 0,
      keyRisk: "Poisson baseline and user-supplied inputs are not independently validated."
    };
  });
  const strongest = rows.reduce((best, row) => !best || row.fairProbability > best.fairProbability ? row : best, null);
  return {
    market: name, status: "CALCULATED", overround, rows,
    strongestCase: strongest ? strongest.market + " has the highest model fair probability (" + (strongest.fairProbability * 100).toFixed(2) + "%)." : "UNVERIFIED",
    countercase: "The Poisson estimate may miss match-specific factors; user-entered sources and prices are not independently authenticated."
  };
}

export default async (request) => {
  if (request.method !== "POST") return json({ error: "Use POST with a JSON analysis request." }, 405);
  let input;
  try { input = await request.json(); } catch { return json({ error: "Request body must be valid JSON." }, 400); }

  const home = String(input.homeTeam || "").trim();
  const away = String(input.awayTeam || "").trim();
  if (!home || !away) return json({ status: "UNVERIFIED", decision: "NO BET", reason: "Home and away team names are required." }, 400);

  const v = input.verification || {};
  const missing = [];
  if (v.statsConfirmed !== true) missing.push("Verified performance/statistics confirmation");
  if (!String(v.statsSource || "").trim()) missing.push("Statistics source");
  if (!String(v.statsTimestamp || "").trim() || !Number.isFinite(Date.parse(v.statsTimestamp))) missing.push("Statistics timestamp");
  if (v.teamNewsConfirmed !== true) missing.push("Injuries, suspensions and lineup review confirmation");
  if (!String(v.teamNewsSource || "").trim()) missing.push("Team-news source");
  if (!String(v.injuryStatus || "").trim() || /unverified|unknown|unavailable|not available|not released|not confirmed|awaiting|pending/i.test(String(v.injuryStatus))) missing.push("Verified injury/suspension status");
  if (!String(v.lineupStatus || "").trim() || /unverified|unknown|unavailable|not available|not released|not confirmed|awaiting|pending/i.test(String(v.lineupStatus))) missing.push("Confirmed lineup status");
  if (v.oddsConfirmed !== true) missing.push("Bookmaker odds verification confirmation");
  if (!String(v.oddsSource || "").trim()) missing.push("Bookmaker/source name");
  if (!String(v.oddsTimestamp || "").trim() || !Number.isFinite(Date.parse(v.oddsTimestamp))) missing.push("Odds timestamp");
  else if (Date.now() - Date.parse(v.oddsTimestamp) > 30 * 60 * 1000 || Date.parse(v.oddsTimestamp) > Date.now() + 5 * 60 * 1000) missing.push("Fresh odds timestamp (within the last 30 minutes)");

  const hx = input.homeXg, ax = input.awayXg;
  if (!finite(hx) || !finite(ax) || hx < 0 || hx > 5 || ax < 0 || ax > 5) missing.push("Valid verified home and away xG values (0–5)");
  if (missing.length) return json({
    status: "UNVERIFIED", decision: "NO BET", missing,
    reason: "One or more required inputs are missing or unverified. No fair probabilities or stakes are issued."
  });

  const fair = modelProbabilities(hx, ax);
  const minEdge = 0.04;
  const markets = [
    marketRows("1X2", input.odds?.oneXtwo, { home: fair.home, draw: fair.draw, away: fair.away },
      { home: "Home win", draw: "Draw", away: "Away win" }, minEdge),
    marketRows("Over/Under 2.5", input.odds?.totals, { over: fair.over25, under: fair.under25 },
      { over: "Over 2.5", under: "Under 2.5" }, minEdge),
    marketRows("BTTS", input.odds?.btts, { yes: fair.bttsYes, no: fair.bttsNo },
      { yes: "BTTS Yes", no: "BTTS No" }, minEdge)
  ];

  const bankroll = input.bankroll;
  const fractionalKelly = 0.25;
  const maxStakePct = 0.02;
  const bankrollValid = finite(bankroll) && bankroll > 0;
  const recommendations = [];
  for (const group of markets) {
    for (const row of group.rows) {
      const rawKelly = Math.max(0, ((row.odds - 1) * row.fairProbability - (1 - row.fairProbability)) / (row.odds - 1));
      const stakePct = row.eligible && bankrollValid ? Math.min(rawKelly * fractionalKelly, maxStakePct) : 0;
      row.stakePercent = stakePct;
      row.stakeAmount = bankrollValid ? bankroll * stakePct : null;
      row.decision = row.eligible && bankrollValid ? "BET CANDIDATE" : "NO BET";
      if (row.decision === "BET CANDIDATE") recommendations.push(row);
    }
  }

  return json({
    status: "CALCULATED_FROM_USER_CONFIRMED_INPUTS",
    decision: recommendations.length ? "QUALIFIED CANDIDATE(S)" : "NO BET",
    model: "Independent Poisson baseline; not accuracy-validated machine learning",
    fixture: { home, away, competition: input.competition || "UNVERIFIED", kickoff: input.kickoff || "UNVERIFIED" },
    sources: { statistics: v.statsSource, statsTimestamp: v.statsTimestamp, bookmaker: v.oddsSource, oddsTimestamp: v.oddsTimestamp },
    fairProbabilities: fair,
    rules: { minimumEdge: minEdge, edgeBasis: "fair probability minus de-vigged implied probability", fractionalKelly, maxStakePct, parlays: "DISABLED" },
    bankroll: bankrollValid ? bankroll : "UNVERIFIED",
    currency: String(input.currency || "UNVERIFIED"),
    markets,
    recommendationCount: recommendations.length,
    caution: "User confirmations and entered sources are not independently authenticated by this function. Verify source data before staking."
  });
};
