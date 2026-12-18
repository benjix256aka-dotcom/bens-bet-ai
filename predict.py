"""
Bens Bet AI — conservative football probability engine.

This is a transparent Poisson baseline, not a trained machine-learning model.
It only calculates probabilities from explicitly supplied expected-goals inputs.
Missing/unverified inputs produce NO BET; no statistics or odds are fabricated.
"""
from __future__ import annotations

import argparse
import json
import math
from dataclasses import asdict, dataclass
from typing import Optional


@dataclass
class Prediction:
    home_team: str
    away_team: str
    status: str
    decision: str
    reason: str
    home_win_probability: Optional[float] = None
    draw_probability: Optional[float] = None
    away_win_probability: Optional[float] = None
    over_2_5_probability: Optional[float] = None
    under_2_5_probability: Optional[float] = None
    fair_odds_1x2: Optional[dict] = None
    value_check: Optional[dict] = None


def poisson_pmf(goals: int, expected_goals: float) -> float:
    return math.exp(-expected_goals) * expected_goals**goals / math.factorial(goals)


def no_bet(home: str, away: str, reason: str) -> Prediction:
    return Prediction(home, away, "UNVERIFIED", "NO BET", reason)


def predict(
    home_team: str,
    away_team: str,
    home_xg: Optional[float],
    away_xg: Optional[float],
    inputs_verified: bool,
    odds_home: Optional[float] = None,
    odds_draw: Optional[float] = None,
    odds_away: Optional[float] = None,
    max_goals: int = 10,
) -> Prediction:
    if not home_team.strip() or not away_team.strip():
        return no_bet(home_team, away_team, "Both team names are required.")
    if not inputs_verified:
        return no_bet(home_team, away_team, "Expected-goals inputs have not been verified.")
    if home_xg is None or away_xg is None:
        return no_bet(home_team, away_team, "Both home_xg and away_xg are required.")
    if not (0 <= home_xg <= 5 and 0 <= away_xg <= 5):
        return no_bet(home_team, away_team, "Expected goals must be between 0 and 5.")
    if max_goals < 6 or max_goals > 15:
        return no_bet(home_team, away_team, "max_goals must be between 6 and 15.")

    home_probs = [poisson_pmf(i, home_xg) for i in range(max_goals + 1)]
    away_probs = [poisson_pmf(i, away_xg) for i in range(max_goals + 1)]
    matrix = [[h * a for a in away_probs] for h in home_probs]

    p_home = sum(matrix[h][a] for h in range(max_goals + 1) for a in range(max_goals + 1) if h > a)
    p_draw = sum(matrix[i][i] for i in range(max_goals + 1))
    p_away = sum(matrix[h][a] for h in range(max_goals + 1) for a in range(max_goals + 1) if h < a)
    p_over = sum(matrix[h][a] for h in range(max_goals + 1) for a in range(max_goals + 1) if h + a >= 3)
    # Normalize to account for the tiny Poisson tail beyond max_goals.
    total = p_home + p_draw + p_away
    p_home, p_draw, p_away = p_home / total, p_draw / total, p_away / total
    p_over = min(1.0, max(0.0, p_over / total))
    p_under = 1.0 - p_over

    fair = {
        "home": round(1 / p_home, 3) if p_home else None,
        "draw": round(1 / p_draw, 3) if p_draw else None,
        "away": round(1 / p_away, 3) if p_away else None,
    }

    supplied_odds = [odds_home, odds_draw, odds_away]
    if any(value is not None for value in supplied_odds):
        if not all(value is not None and value > 1 for value in supplied_odds):
            return no_bet(home_team, away_team, "All three valid 1X2 decimal odds are required for an odds comparison.")
        implied = [1 / value for value in supplied_odds]
        overround = sum(implied) - 1
        probabilities = [p_home, p_draw, p_away]
        edges = [probabilities[i] - implied[i] / sum(implied) for i in range(3)]
        best_index = max(range(3), key=lambda i: edges[i])
        labels = ["home", "draw", "away"]
        value_check = {
            "odds_source": "USER_SUPPLIED_NOT_INDEPENDENTLY_VERIFIED",
            "overround_percent": round(overround * 100, 2),
            "best_model_edge_percentage_points": round(edges[best_index] * 100, 2),
            "best_market": labels[best_index],
            "decision": "REVIEW_ONLY" if edges[best_index] > 0 else "NO VALUE DETECTED",
        }
        decision = "REVIEW ONLY" if edges[best_index] > 0 else "NO BET"
        reason = "Model probabilities calculated from verified xG; odds were supplied by user and are not independently verified."
    else:
        value_check = None
        decision = "NO BET"
        reason = "Probabilities calculated, but no verified bookmaker odds were supplied."

    return Prediction(
        home_team=home_team,
        away_team=away_team,
        status="CALCULATED_FROM_VERIFIED_INPUTS",
        decision=decision,
        reason=reason,
        home_win_probability=round(p_home, 6),
        draw_probability=round(p_draw, 6),
        away_win_probability=round(1.0 - round(p_home, 6) - round(p_draw, 6), 6),
        over_2_5_probability=round(p_over, 6),
        under_2_5_probability=round(1.0 - round(p_over, 6), 6),
        fair_odds_1x2=fair,
        value_check=value_check,
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Conservative Poisson football prediction baseline")
    parser.add_argument("--home", required=True, help="Home team")
    parser.add_argument("--away", required=True, help="Away team")
    parser.add_argument("--home-xg", type=float, help="Verified home expected goals")
    parser.add_argument("--away-xg", type=float, help="Verified away expected goals")
    parser.add_argument("--verified", action="store_true", help="Confirm xG inputs have been checked against a reliable source")
    parser.add_argument("--odds-home", type=float)
    parser.add_argument("--odds-draw", type=float)
    parser.add_argument("--odds-away", type=float)
    args = parser.parse_args()

    result = predict(
        args.home, args.away, args.home_xg, args.away_xg, args.verified,
        args.odds_home, args.odds_draw, args.odds_away,
    )
    print(json.dumps(asdict(result), indent=2))


if __name__ == "__main__":
    main()
