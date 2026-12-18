"""Streamlit dashboard for the Bens Bet AI Poisson baseline.

This is a transparent calculation tool, not a trained or validated betting model.
All xG and odds are entered by the user; the app does not fetch live data.
"""
import streamlit as st

from predict import predict

st.set_page_config(page_title="Bens Bet AI", page_icon="⚽", layout="centered")
st.title("⚽ Bens Bet AI")
st.caption("Football probability dashboard · Poisson baseline")

st.warning(
    "No live data is connected. Entered xG and bookmaker odds are user-supplied. "
    "Only mark xG verified after checking a reliable source. Missing or unverified "
    "inputs default to NO BET."
)

with st.form("match_form"):
    st.subheader("Match")
    c1, c2 = st.columns(2)
    with c1:
        home = st.text_input("Home team", placeholder="e.g. Arsenal")
        home_xg = st.number_input("Home expected goals (xG)", min_value=0.0, max_value=5.0, value=1.4, step=0.1)
    with c2:
        away = st.text_input("Away team", placeholder="e.g. Chelsea")
        away_xg = st.number_input("Away expected goals (xG)", min_value=0.0, max_value=5.0, value=1.1, step=0.1)

    verified = st.checkbox("I checked both xG inputs against a reliable source")
    st.subheader("Optional bookmaker odds (decimal)")
    st.caption("Enter all three 1X2 prices or leave all three blank. Prices are not independently verified.")
    o1, o2, o3 = st.columns(3)
    with o1:
        odds_home = st.number_input("Home odds", min_value=0.0, value=0.0, step=0.01, format="%.2f")
    with o2:
        odds_draw = st.number_input("Draw odds", min_value=0.0, value=0.0, step=0.01, format="%.2f")
    with o3:
        odds_away = st.number_input("Away odds", min_value=0.0, value=0.0, step=0.01, format="%.2f")

    submitted = st.form_submit_button("Calculate probabilities", type="primary")

if submitted:
    odds_values = [odds_home, odds_draw, odds_away]
    if all(value == 0 for value in odds_values):
        odds_args = (None, None, None)
    elif all(value > 1 for value in odds_values):
        odds_args = tuple(odds_values)
    else:
        st.error("For odds comparison, enter all three 1X2 odds above 1.00, or leave all three at 0.")
        st.stop()

    result = predict(
        home.strip(), away.strip(), float(home_xg), float(away_xg), verified,
        *odds_args,
    )

    st.subheader("Result")
    if result.status == "UNVERIFIED":
        st.error(f"NO BET · {result.reason}")
    else:
        st.metric("Decision", result.decision)
        st.write(result.reason)
        st.subheader("Model probabilities")
        p1, px, p2 = st.columns(3)
        p1.metric("Home win", f"{result.home_win_probability:.1%}")
        px.metric("Draw", f"{result.draw_probability:.1%}")
        p2.metric("Away win", f"{result.away_win_probability:.1%}")
        p_over, p_under = st.columns(2)
        p_over.metric("Over 2.5 goals", f"{result.over_2_5_probability:.1%}")
        p_under.metric("Under 2.5 goals", f"{result.under_2_5_probability:.1%}")
        st.subheader("Fair 1X2 odds (model estimates)")
        f1, fx, f2 = st.columns(3)
        f1.metric("Home", f"{result.fair_odds_1x2['home']:.2f}")
        fx.metric("Draw", f"{result.fair_odds_1x2['draw']:.2f}")
        f2.metric("Away", f"{result.fair_odds_1x2['away']:.2f}")
        if result.value_check:
            st.subheader("Odds comparison")
            st.write(f"Best market by model edge: **{result.value_check['best_market']}**")
            st.write(f"Model edge: **{result.value_check['best_model_edge_percentage_points']:.2f} percentage points**")
            st.write(f"Bookmaker overround: **{result.value_check['overround_percent']:.2f}%**")
            st.info("Odds were user-supplied and are not independently verified. REVIEW ONLY is not a betting recommendation.")
        st.caption("Probabilities are estimates from a simple independent-Poisson model; they are not proof of accuracy or guaranteed outcomes.")

st.divider()
st.caption("Responsible use: this tool does not guarantee results. If data quality is uncertain, do not bet.")
