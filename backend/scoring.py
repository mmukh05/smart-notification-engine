"""
Scoring Engine — lightweight ML-like scoring using simple formulas.
No heavy frameworks needed.
"""

import math


def engagement_score(open_rate: float, last_active_days: int) -> float:
    """
    Higher open_rate → higher score.
    More recent activity → higher score.
    Recency decays with a simple exponential.
    """
    recency = math.exp(-0.1 * last_active_days)  # 1.0 if today, ~0.37 at 10 days
    score = 0.6 * open_rate + 0.4 * recency
    return round(min(max(score, 0), 1), 3)


def conversion_score(event_importance: float) -> float:
    """Score driven by the event's business importance."""
    return round(min(max(event_importance, 0), 1), 3)


def fatigue_score(notifications_today: int, ignored_recently: int) -> float:
    """
    Higher when user is over-notified or ignoring messages.
    Caps at 1.0.
    """
    notif_factor = min(notifications_today / 3, 1.0)
    ignore_factor = min(ignored_recently / 5, 1.0)
    score = 0.5 * notif_factor + 0.5 * ignore_factor
    return round(min(max(score, 0), 1), 3)


def final_score(engagement: float, conversion: float, fatigue: float) -> float:
    """Weighted combination: reward engagement & conversion, penalise fatigue."""
    score = (0.4 * engagement) + (0.4 * conversion) - (0.2 * fatigue)
    return round(min(max(score, 0), 1), 3)


def compute_scores(user: dict, event: dict) -> dict:
    """Compute all scores for a user–event pair."""
    eng = engagement_score(user["open_rate"], user["last_active_days"])
    conv = conversion_score(event["importance"])
    fat = fatigue_score(user["notifications_today"], user["ignored_recently"])
    final = final_score(eng, conv, fat)

    decision = "send" if final > 0.5 else "suppress"

    return {
        "engagement_score": eng,
        "conversion_score": conv,
        "fatigue_score": fat,
        "final_score": final,
        "decision": decision,
        "threshold": 0.5,
    }
