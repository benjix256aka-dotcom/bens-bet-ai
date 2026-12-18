import unittest

from predict import predict


class PredictionTests(unittest.TestCase):
    def test_missing_verification_defaults_to_no_bet(self):
        result = predict("Home FC", "Away FC", 1.4, 0.9, False)
        self.assertEqual(result.decision, "NO BET")
        self.assertEqual(result.status, "UNVERIFIED")

    def test_missing_xg_defaults_to_no_bet(self):
        result = predict("Home FC", "Away FC", None, 0.9, True)
        self.assertEqual(result.decision, "NO BET")

    def test_probabilities_are_bounded_and_sum_to_one(self):
        result = predict("Home FC", "Away FC", 1.5, 1.0, True)
        self.assertEqual(result.status, "CALCULATED_FROM_VERIFIED_INPUTS")
        self.assertAlmostEqual(
            result.home_win_probability
            + result.draw_probability
            + result.away_win_probability,
            1.0,
            places=4,
        )
        for probability in (
            result.home_win_probability,
            result.draw_probability,
            result.away_win_probability,
            result.over_2_5_probability,
            result.under_2_5_probability,
        ):
            self.assertGreaterEqual(probability, 0.0)
            self.assertLessEqual(probability, 1.0)

    def test_no_odds_means_no_bet(self):
        result = predict("Home FC", "Away FC", 1.5, 1.0, True)
        self.assertEqual(result.decision, "NO BET")
        self.assertIsNone(result.value_check)

    def test_partial_odds_are_rejected(self):
        result = predict(
            "Home FC", "Away FC", 1.5, 1.0, True,
            odds_home=2.1,
        )
        self.assertEqual(result.decision, "NO BET")
        self.assertIn("All three valid", result.reason)


if __name__ == "__main__":
    unittest.main()
