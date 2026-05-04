"""
A/B Testing Layer — assigns users to experiment variants and applies
different decision strategies per group.

Sits between scoring and final decision in the pipeline:
  event → rules → scoring → **A/B test** → decision → message
"""

import hashlib
from typing import Optional

# ── Active Experiments ────────────────────────────────────────────────
# Each experiment defines variants with different decision parameters.
# In production these would live in a config service or feature flag tool.

EXPERIMENTS = {
    "threshold_test": {
        "id": "threshold_test",
        "name": "Score Threshold Test",
        "description": "Tests whether a lower send threshold (0.40) increases engagement without raising fatigue",
        "active": True,
        "variants": {
            "control": {
                "label": "Control",
                "description": "Default threshold (0.50)",
                "threshold": 0.50,
                "weight": 50,  # 50% of traffic
            },
            "variant_a": {
                "label": "Variant A — Lower Threshold",
                "description": "Lowered threshold (0.40) to send more notifications",
                "threshold": 0.40,
                "weight": 50,
            },
        },
    },
    "message_tone_test": {
        "id": "message_tone_test",
        "name": "Message Tone Test",
        "description": "Tests whether urgent tone drives higher conversion than friendly tone",
        "active": True,
        "variants": {
            "control": {
                "label": "Control — Friendly",
                "description": "Default friendly message tone",
                "tone": "friendly",
                "weight": 50,
            },
            "variant_a": {
                "label": "Variant A — Urgent",
                "description": "Urgent / action-oriented message tone",
                "tone": "urgent",
                "weight": 50,
            },
        },
    },
}


def _hash_assignment(user_id: str, experiment_id: str) -> float:
    """
    Deterministic hash so the same user always lands in the same variant
    for a given experiment (consistent assignment).
    Returns a float in [0, 1).
    """
    key = f"{user_id}:{experiment_id}"
    h = hashlib.md5(key.encode()).hexdigest()
    return int(h[:8], 16) / 0xFFFFFFFF


def assign_variant(user_id: str, experiment_id: str) -> Optional[dict]:
    """Assign a user to a variant for the given experiment."""
    experiment = EXPERIMENTS.get(experiment_id)
    if not experiment or not experiment["active"]:
        return None

    bucket = _hash_assignment(user_id, experiment_id)
    cumulative = 0.0
    for variant_key, variant in experiment["variants"].items():
        cumulative += variant["weight"] / 100.0
        if bucket < cumulative:
            return {"variant_key": variant_key, **variant}

    # Fallback to last variant
    last_key = list(experiment["variants"].keys())[-1]
    return {"variant_key": last_key, **experiment["variants"][last_key]}


def apply_ab_test(user_id: str, score_result: dict, default_threshold: float = 0.50) -> dict:
    """
    Run all active experiments for this user and return:
    - adjusted threshold (from threshold_test)
    - message tone (from message_tone_test)
    - list of experiment assignments for transparency
    """
    assignments = []
    threshold = default_threshold
    tone = "friendly"

    for exp_id, exp in EXPERIMENTS.items():
        if not exp["active"]:
            continue
        variant = assign_variant(user_id, exp_id)
        if not variant:
            continue

        assignments.append({
            "experiment_id": exp_id,
            "experiment_name": exp["name"],
            "variant_key": variant["variant_key"],
            "variant_label": variant["label"],
            "description": variant["description"],
        })

        # Apply variant effects
        if "threshold" in variant:
            threshold = variant["threshold"]
        if "tone" in variant:
            tone = variant["tone"]

    # Re-evaluate decision with (possibly adjusted) threshold
    final_score = score_result["final_score"]
    decision = "send" if final_score > threshold else "suppress"

    return {
        "threshold_used": threshold,
        "tone": tone,
        "decision": decision,
        "assignments": assignments,
    }


def list_experiments() -> list:
    """Return all experiments (for the UI)."""
    out = []
    for exp in EXPERIMENTS.values():
        out.append({
            "id": exp["id"],
            "name": exp["name"],
            "description": exp["description"],
            "active": exp["active"],
            "variants": [
                {"key": k, "label": v["label"], "description": v["description"], "weight": v["weight"]}
                for k, v in exp["variants"].items()
            ],
        })
    return out
