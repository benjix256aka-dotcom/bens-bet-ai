# Ben's Bet AI

A conservative football prediction dashboard with a strict **UNVERIFIED → NO BET** default.

## Interfaces

- `index.html`: existing fixtures dashboard.
- `analysis.html`: verified-input market analysis for 1X2, Over/Under 2.5 and BTTS.
- `netlify/functions/analyze.js`: server-side probability, odds, EV and stake calculations.
- `CHATGPT_BOT_INSTRUCTIONS.md`: reusable instructions for running the matching prediction assistant in ChatGPT.
- `netlify/functions/fixtures.js`: fixture retrieval from OddsRelay.
- `netlify/functions/odds-quote.js`: OddsRelay cost preview only; it does not retrieve bookmaker prices.
- `predict.py`: original Python Poisson baseline.
- `tests/test_predict.py`: Python engine tests.

## Deployment

Netlify should be connected to `benjix256aka-dotcom/bens-bet-ai`, branch `main`, with publish directory `.` and no build command. The OddsRelay secret must remain in Netlify environment variables as `ODDSRELAY_KEY`; never put it in browser code or commit it to GitHub.

The new feature is proposed in pull request #1 on branch `feature/verified-bet-engine`. It is not live on the production site until the pull request is reviewed, merged into `main`, and Netlify deploys the updated commit.

## Quantitative rules

- Requires source names and timestamps for statistics and odds, explicit confirmation of team-news review, an injury/suspension status and a confirmed lineup status.
- Odds older than 30 minutes, missing sources, missing lineups, incomplete odds, or invalid xG result in **UNVERIFIED / NO BET**.
- Fair probabilities are estimated from supplied home/away xG using an independent Poisson baseline. This is not a trained or accuracy-validated machine-learning model.
- Calculates raw implied probabilities, market overround, de-vigged implied probabilities, fair probabilities, edge and EV.
- A candidate requires at least **4.00 percentage points** of edge versus de-vigged implied probability and positive EV.
- Stake sizing is fixed at 0.25 fractional Kelly, capped at 2% of bankroll per single. Parlays are disabled.
- Player props are not currently modeled.
- Odds and data entered by a user are not independently authenticated by this application. A confirmation checkbox is not proof that a source is correct.

## Responsible use

Model probabilities are estimates, not guarantees. Never invent missing inputs or treat a candidate as a guaranteed win. If the evidence is incomplete, do not bet.
