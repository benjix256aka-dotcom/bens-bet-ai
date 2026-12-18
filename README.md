# Bens Bet AI

A conservative football probability dashboard using a transparent independent-Poisson baseline.

## What is included

- `predict.py`: probability engine for 1X2 and over/under 2.5 goals.
- `dashboard.py`: Streamlit web dashboard.
- `tests/test_predict.py`: automated tests for key safety checks.
- `requirements.txt`: dashboard dependency.

## Run locally

Use Python 3.10 or newer.

```bash
python -m pip install -r requirements.txt
streamlit run dashboard.py
```

## Deploy on Streamlit Community Cloud

1. Sign in at https://share.streamlit.io/ using the GitHub account that can access this repository.
2. Choose **Create app**.
3. Select repository `benjix256aka-dotcom/bens-bet-ai` and branch `main`.
4. Set the main file path to `dashboard.py`.
5. Select **Deploy** and wait for the build to finish.

The app should then provide a public web address that you can open on your phone. Keep the repository public, or grant Streamlit access if it is private.

## Important limitations

This is a baseline calculator, not a trained or accuracy-validated machine-learning model. It does not fetch fixtures, team statistics, injuries, lineups, or live bookmaker odds. The user must enter expected goals and explicitly confirm they have verified them. Odds are user-entered and are not independently checked. Missing or unverified inputs result in **NO BET**; a calculated edge is for review only, not a betting recommendation.

Never treat model probabilities as guarantees. Check data quality independently and bet responsibly.
