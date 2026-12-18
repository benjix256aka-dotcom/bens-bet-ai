# Bens Bet AI

A conservative football probability dashboard using a transparent independent-Poisson baseline.

## Deploy on Netlify

1. Sign in to https://app.netlify.com/ with GitHub.
2. Choose **Add new project** → **Import an existing project**.
3. Choose GitHub and authorize Netlify to access `benjix256aka-dotcom/bens-bet-ai`.
4. Select the `main` branch.
5. Set **Build command** to blank (no build command is needed).
6. Set **Publish directory** to `.`.
7. Deploy the site.

Netlify will publish the static dashboard from `index.html`. After deployment, Netlify will show the website URL.

## Files

- `index.html`: mobile-friendly browser dashboard (static hosting).
- `netlify.toml`: Netlify publish configuration.
- `predict.py`: Python probability engine.
- `tests/test_predict.py`: automated Python tests.
- `requirements.txt`: retained for local Streamlit development; Netlify does not install it for this static site.

## Important limitations

This is a baseline calculator, not a trained or accuracy-validated machine-learning model. It does not fetch fixtures, team statistics, injuries, lineups, or live bookmaker odds. The user must enter expected goals and explicitly confirm they have verified them. Odds are user-entered and are not independently checked. Missing or unverified inputs result in **NO BET**; a calculated edge is for review only, not a betting recommendation.

Never treat model probabilities as guarantees. Check data quality independently and bet responsibly.
