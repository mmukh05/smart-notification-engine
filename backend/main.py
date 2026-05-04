"""
Smart Notification Decision Engine — FastAPI backend.
Stateless, in-memory data, zero external dependencies beyond FastAPI.
"""

import csv
import io
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import data as data_module
from data import USERS, EVENTS, USER_SCHEMA, EVENT_SCHEMA, COMBINED_SCHEMA, replace_users, replace_events, _load_users_csv, _load_events_csv
from rules import evaluate_rules
from scoring import compute_scores
from messages import generate_message, recommended_time
from ab_testing import apply_ab_test, list_experiments

app = FastAPI(
    title="Smart Notification Decision Engine",
    version="1.0.0",
    description="Lightweight rule + scoring engine that decides whether to send a notification.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request / Response models ────────────────────────────────────────

class EvaluateRequest(BaseModel):
    user_id: str
    event_type: str


class WhatIfRequest(BaseModel):
    """Allow overriding user attributes to simulate different scenarios."""
    user_id: str
    event_type: str
    open_rate: float = None
    last_active_days: int = None
    notifications_today: int = None
    ignored_recently: int = None
    opted_out: bool = None
    last_notification_hours_ago: float = None


def _evaluate_pair(user_id: str, event_type: str) -> dict:
    """Core evaluation logic shared by single and batch endpoints."""
    user = data_module.USERS.get(user_id)
    event = data_module.EVENTS.get(event_type)
    if not user or not event:
        return None

    # Step 1 — Rules (hard gates)
    rule_result = evaluate_rules(user)

    # Step 2 — Scoring
    score_result = compute_scores(user, event)

    # Step 3 — A/B Testing (may adjust threshold & tone)
    ab_result = apply_ab_test(user_id, score_result)

    if rule_result["blocked"]:
        final_decision = "suppress"
        explanation = "Blocked by rules: " + "; ".join(rule_result["block_reasons"])
    else:
        final_decision = ab_result["decision"]
        threshold_used = ab_result["threshold_used"]
        if final_decision == "send":
            explanation = (
                f"Score {score_result['final_score']:.2f} exceeds threshold "
                f"{threshold_used} (A/B). User is engaged and event is important."
            )
        else:
            explanation = (
                f"Score {score_result['final_score']:.2f} below threshold "
                f"{threshold_used} (A/B). Consider suppressing to avoid fatigue."
            )

    # Step 4 — Channel recommendation (based on historical rates)
    push_rate = user.get("push_open_rate", 0.5)
    sms_rate = user.get("sms_response_rate", 0.5)
    if push_rate >= sms_rate:
        recommended_channel = "push"
        channel_confidence = push_rate / (push_rate + sms_rate) if (push_rate + sms_rate) > 0 else 0.5
    else:
        recommended_channel = "sms"
        channel_confidence = sms_rate / (push_rate + sms_rate) if (push_rate + sms_rate) > 0 else 0.5
    channel_reason = (
        f"User responds better to {'push' if push_rate >= sms_rate else 'SMS'} "
        f"(push: {push_rate:.0%}, SMS: {sms_rate:.0%})"
    )

    # Step 5 — Message (use tone from A/B test)
    tone = ab_result["tone"]
    message = generate_message(event_type, user["name"], tone=tone, user=user, event=event) if final_decision == "send" else None
    rec_time = recommended_time(user["preferred_hour"])

    return {
        "user": {"id": user["id"], "name": user["name"]},
        "event": {"id": event["id"], "label": event["label"]},
        "eligible": not rule_result["blocked"],
        "rules_applied": rule_result["rules_applied"],
        "engagement_score": score_result["engagement_score"],
        "conversion_score": score_result["conversion_score"],
        "fatigue_score": score_result["fatigue_score"],
        "final_score": score_result["final_score"],
        "decision": final_decision,
        "recommended_channel": recommended_channel,
        "channel_confidence": round(channel_confidence, 2),
        "channel_reason": channel_reason,
        "push_open_rate": push_rate,
        "sms_response_rate": sms_rate,
        "recommended_time": rec_time,
        "message": message,
        "explanation": explanation,
        "ab_tests": ab_result["assignments"],
        "threshold_used": ab_result["threshold_used"],
        "tone_used": ab_result["tone"],
    }


# ── Endpoints ────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "ok", "service": "Smart Notification Decision Engine"}


@app.get("/segments")
def get_segments():
    """Classify all users into business segments based on their behavior."""
    segments = {"power_users": [], "engaged": [], "at_risk": [], "dormant": []}

    for uid, user in data_module.USERS.items():
        score_result = compute_scores(user, data_module.EVENTS.get("refill_due", list(data_module.EVENTS.values())[0]))  # use a baseline event
        eng = score_result["engagement_score"]
        fat = score_result["fatigue_score"]

        if eng >= 0.7 and fat < 0.3:
            seg = "power_users"
        elif eng >= 0.4 and fat < 0.5:
            seg = "engaged"
        elif eng >= 0.2 or fat >= 0.5:
            seg = "at_risk"
        else:
            seg = "dormant"

        segments[seg].append({
            "id": uid,
            "name": user["name"],
            "open_rate": user["open_rate"],
            "last_active_days": user["last_active_days"],
            "engagement_score": eng,
            "fatigue_score": fat,
            "opted_out": user["opted_out"],
            "push_open_rate": user.get("push_open_rate", 0.5),
            "sms_response_rate": user.get("sms_response_rate", 0.5),
            "preferred_channel": "push" if user.get("push_open_rate", 0.5) >= user.get("sms_response_rate", 0.5) else "sms",
        })

    return {
        "segments": {
            "power_users": {"label": "Power Users", "description": "High engagement, low fatigue — your best audience", "users": segments["power_users"]},
            "engaged": {"label": "Engaged", "description": "Moderate engagement, healthy fatigue levels", "users": segments["engaged"]},
            "at_risk": {"label": "At Risk", "description": "Declining engagement or rising fatigue — handle with care", "users": segments["at_risk"]},
            "dormant": {"label": "Dormant", "description": "Very low engagement — re-activation needed", "users": segments["dormant"]},
        },
        "summary": {k: len(v) for k, v in segments.items()},
    }


class FeedbackRequest(BaseModel):
    user_id: str
    event_type: str
    action: str  # "opened", "ignored", "converted", "opted_out"


@app.post("/simulate-feedback")
def simulate_feedback(req: FeedbackRequest):
    """
    Simulate what happens to a user's profile after they respond to a notification.
    Shows the feedback loop: send → user reacts → scores change → next decision changes.
    """
    user = data_module.USERS.get(req.user_id)
    event = data_module.EVENTS.get(req.event_type)
    if not user or not event:
        raise HTTPException(status_code=404, detail="User or event not found")

    # Before state
    before_scores = compute_scores(user, event)
    before_rules = evaluate_rules(user)

    # Simulate updated user based on their action
    updated = dict(user)
    if req.action == "opened":
        updated["open_rate"] = min(1.0, round(user["open_rate"] + 0.05, 2))
        updated["last_active_days"] = 0
        updated["ignored_recently"] = max(0, user["ignored_recently"] - 1)
        updated["last_notification_hours_ago"] = 0.1
        updated["notifications_today"] = user["notifications_today"] + 1
    elif req.action == "ignored":
        updated["open_rate"] = max(0.0, round(user["open_rate"] - 0.03, 2))
        updated["ignored_recently"] = user["ignored_recently"] + 1
        updated["last_notification_hours_ago"] = 0.1
        updated["notifications_today"] = user["notifications_today"] + 1
    elif req.action == "converted":
        updated["open_rate"] = min(1.0, round(user["open_rate"] + 0.08, 2))
        updated["last_active_days"] = 0
        updated["ignored_recently"] = max(0, user["ignored_recently"] - 2)
        updated["last_notification_hours_ago"] = 0.1
        updated["notifications_today"] = user["notifications_today"] + 1
    elif req.action == "opted_out":
        updated["opted_out"] = True
        updated["notifications_today"] = user["notifications_today"] + 1

    # After state
    after_scores = compute_scores(updated, event)
    after_rules = evaluate_rules(updated)

    # What would next decision be?
    if after_rules["blocked"]:
        next_decision = "suppress"
    else:
        next_decision = "send" if after_scores["final_score"] > 0.50 else "suppress"

    return {
        "user": {"id": user["id"], "name": user["name"]},
        "event": {"id": event["id"], "label": event["label"]},
        "action": req.action,
        "before": {
            "engagement": before_scores["engagement_score"],
            "conversion": before_scores["conversion_score"],
            "fatigue": before_scores["fatigue_score"],
            "final_score": before_scores["final_score"],
            "decision": before_scores["decision"],
            "opted_out": user["opted_out"],
        },
        "after": {
            "engagement": after_scores["engagement_score"],
            "conversion": after_scores["conversion_score"],
            "fatigue": after_scores["fatigue_score"],
            "final_score": after_scores["final_score"],
            "decision": next_decision,
            "opted_out": updated["opted_out"],
        },
        "changes": {
            "open_rate": {"before": user["open_rate"], "after": updated["open_rate"]},
            "ignored_recently": {"before": user["ignored_recently"], "after": updated["ignored_recently"]},
            "last_active_days": {"before": user["last_active_days"], "after": updated["last_active_days"]},
        },
        "insight": {
            "opened": "User engaged! Open rate ↑, fatigue ↓. Future notifications more likely to be sent.",
            "ignored": "User disengaged. Open rate ↓, fatigue ↑. Engine will start suppressing to prevent opt-out.",
            "converted": "High-value action! Open rate ↑↑, fatigue ↓↓. This user becomes a priority for future sends.",
            "opted_out": "User opted out. All future notifications will be blocked regardless of score.",
        }.get(req.action, ""),
    }


@app.get("/users")
def list_users():
    """Return all users (built-in or uploaded)."""
    return list(data_module.USERS.values())


@app.get("/events")
def list_events():
    """Return all event types (built-in or uploaded)."""
    return list(data_module.EVENTS.values())


@app.get("/schema")
def get_schema():
    """Return the unified data schema for users and events — so anyone knows what fields to provide."""
    return COMBINED_SCHEMA


class UploadCSV(BaseModel):
    csv_content: str


class UploadJSON(BaseModel):
    data: list


@app.post("/upload-users")
def upload_users(payload: UploadJSON):
    """Replace all users at runtime with uploaded JSON data.
    Expects a list of user objects matching the schema from GET /schema."""
    try:
        new_users = {}
        for u in payload.data:
            uid = str(u["id"]).strip()
            new_users[uid] = {
                "id": uid,
                "name": str(u["name"]).strip(),
                "open_rate": float(u.get("open_rate", 0.5)),
                "last_active_days": int(u.get("last_active_days", 0)),
                "notifications_today": int(u.get("notifications_today", 0)),
                "ignored_recently": int(u.get("ignored_recently", 0)),
                "opted_out": bool(u.get("opted_out", False)),
                "last_notification_hours_ago": float(u.get("last_notification_hours_ago", 24)),
                "preferred_hour": int(u.get("preferred_hour", 9)),
            }
        if not new_users:
            raise ValueError("No valid users found")
        replace_users(new_users)
        return {"status": "ok", "users_loaded": len(new_users), "user_ids": list(new_users.keys())}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid user data: {e}")


@app.post("/upload-events")
def upload_events(payload: UploadJSON):
    """Replace all events at runtime with uploaded JSON data.
    Expects a list of event objects matching the schema from GET /schema."""
    try:
        new_events = {}
        for ev in payload.data:
            eid = str(ev["id"]).strip()
            new_events[eid] = {
                "id": eid,
                "label": str(ev.get("label", eid)).strip(),
                "importance": float(ev.get("importance", 0.5)),
                "description": str(ev.get("description", "")).strip(),
            }
        if not new_events:
            raise ValueError("No valid events found")
        replace_events(new_events)
        return {"status": "ok", "events_loaded": len(new_events), "event_ids": list(new_events.keys())}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid event data: {e}")


@app.post("/upload-users-csv")
def upload_users_csv(payload: UploadCSV):
    """Upload users via raw CSV content string."""
    try:
        reader = csv.DictReader(io.StringIO(payload.csv_content))
        new_users = {}
        for row in reader:
            uid = row["id"].strip()
            new_users[uid] = {
                "id": uid,
                "name": row["name"].strip(),
                "open_rate": float(row["open_rate"]),
                "last_active_days": int(row["last_active_days"]),
                "notifications_today": int(row["notifications_today"]),
                "ignored_recently": int(row["ignored_recently"]),
                "opted_out": row["opted_out"].strip().lower() in ("true", "1", "yes"),
                "last_notification_hours_ago": float(row["last_notification_hours_ago"]),
                "preferred_hour": int(row["preferred_hour"]),
            }
        if not new_users:
            raise ValueError("No valid users in CSV")
        replace_users(new_users)
        return {"status": "ok", "users_loaded": len(new_users)}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"CSV parse error: {e}")


@app.post("/upload-events-csv")
def upload_events_csv(payload: UploadCSV):
    """Upload events via raw CSV content string."""
    try:
        reader = csv.DictReader(io.StringIO(payload.csv_content))
        new_events = {}
        for row in reader:
            eid = row["id"].strip()
            new_events[eid] = {
                "id": eid,
                "label": row["label"].strip(),
                "importance": float(row["importance"]),
                "description": row["description"].strip(),
            }
        if not new_events:
            raise ValueError("No valid events in CSV")
        replace_events(new_events)
        return {"status": "ok", "events_loaded": len(new_events)}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"CSV parse error: {e}")


class UploadCombinedJSON(BaseModel):
    users: list = []
    events: list = []


@app.post("/upload-combined")
def upload_combined(payload: UploadCombinedJSON):
    """Upload both users and events in a single request.
    At least one of users or events must be provided."""
    results = {}
    if payload.users:
        try:
            new_users = {}
            for u in payload.users:
                uid = str(u["id"]).strip()
                new_users[uid] = {
                    "id": uid,
                    "name": str(u["name"]).strip(),
                    "open_rate": float(u.get("open_rate", 0.5)),
                    "last_active_days": int(u.get("last_active_days", 0)),
                    "notifications_today": int(u.get("notifications_today", 0)),
                    "ignored_recently": int(u.get("ignored_recently", 0)),
                    "opted_out": bool(u.get("opted_out", False)),
                    "last_notification_hours_ago": float(u.get("last_notification_hours_ago", 24)),
                    "preferred_hour": int(u.get("preferred_hour", 9)),
                }
            replace_users(new_users)
            results["users_loaded"] = len(new_users)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid user data: {e}")
    if payload.events:
        try:
            new_events = {}
            for ev in payload.events:
                eid = str(ev["id"]).strip()
                new_events[eid] = {
                    "id": eid,
                    "label": str(ev.get("label", eid)).strip(),
                    "importance": float(ev.get("importance", 0.5)),
                    "description": str(ev.get("description", "")).strip(),
                }
            replace_events(new_events)
            results["events_loaded"] = len(new_events)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid event data: {e}")
    if not results:
        raise HTTPException(status_code=400, detail="No users or events provided")
    results["status"] = "ok"
    return results


@app.post("/reset-data")
def reset_data():
    """Reset users and events back to built-in defaults."""
    data_module.reload_data()
    return {"status": "ok", "users": len(data_module.USERS), "events": len(data_module.EVENTS)}


@app.get("/experiments")
def get_experiments():
    """Return all A/B test experiments and their variants."""
    return list_experiments()


@app.post("/evaluate")
def evaluate(req: EvaluateRequest):
    """Single user × event evaluation."""
    result = _evaluate_pair(req.user_id, req.event_type)
    if not result:
        raise HTTPException(status_code=404, detail="User or event not found")
    return result


@app.post("/evaluate-all")
def evaluate_all():
    """Batch: every user × every event. Returns a matrix for the dashboard."""
    results = []
    for uid in data_module.USERS:
        for eid in data_module.EVENTS:
            r = _evaluate_pair(uid, eid)
            if r:
                results.append(r)
    send_count = sum(1 for r in results if r["decision"] == "send")

    # Business insights
    avg_score = round(sum(r["final_score"] for r in results) / len(results), 3) if results else 0
    fatigued_users = set()
    for r in results:
        if r["fatigue_score"] > 0.6:
            fatigued_users.add(r["user"]["id"])
    high_value_suppressed = [r for r in results if r["decision"] == "suppress" and r["conversion_score"] >= 0.8]

    return {
        "results": results,
        "summary": {
            "total": len(results),
            "send": send_count,
            "suppress": len(results) - send_count,
            "send_rate": round(send_count / len(results), 3) if results else 0,
            "avg_score": avg_score,
            "fatigued_user_count": len(fatigued_users),
            "high_value_suppressed": len(high_value_suppressed),
        },
    }


@app.post("/what-if")
def what_if(req: WhatIfRequest):
    """
    Simulate a decision with overridden user attributes.
    Lets business users ask: "What if this user had a higher open rate?"
    """
    user = USERS.get(req.user_id)
    if not user:
        raise HTTPException(status_code=404, detail=f"User '{req.user_id}' not found")
    event = EVENTS.get(req.event_type)
    if not event:
        raise HTTPException(status_code=404, detail=f"Event '{req.event_type}' not found")

    # Clone user and apply overrides
    sim_user = dict(user)
    overrides = {}
    for field in ["open_rate", "last_active_days", "notifications_today",
                   "ignored_recently", "opted_out", "last_notification_hours_ago"]:
        val = getattr(req, field)
        if val is not None:
            overrides[field] = {"original": sim_user[field], "simulated": val}
            sim_user[field] = val

    rule_result = evaluate_rules(sim_user)
    score_result = compute_scores(sim_user, event)
    ab_result = apply_ab_test(req.user_id, score_result)

    if rule_result["blocked"]:
        final_decision = "suppress"
        explanation = "Blocked by rules: " + "; ".join(rule_result["block_reasons"])
    else:
        final_decision = ab_result["decision"]
        threshold_used = ab_result["threshold_used"]
        if final_decision == "send":
            explanation = f"Score {score_result['final_score']:.2f} exceeds threshold {threshold_used} (A/B)."
        else:
            explanation = f"Score {score_result['final_score']:.2f} below threshold {threshold_used} (A/B)."

    tone = ab_result["tone"]
    message = generate_message(req.event_type, sim_user["name"], tone=tone, user=sim_user, event=event) if final_decision == "send" else None

    return {
        "user": {"id": sim_user["id"], "name": sim_user["name"]},
        "event": {"id": event["id"], "label": event["label"]},
        "overrides_applied": overrides,
        "eligible": not rule_result["blocked"],
        "rules_applied": rule_result["rules_applied"],
        "engagement_score": score_result["engagement_score"],
        "conversion_score": score_result["conversion_score"],
        "fatigue_score": score_result["fatigue_score"],
        "final_score": score_result["final_score"],
        "decision": final_decision,
        "message": message,
        "explanation": explanation,
        "ab_tests": ab_result["assignments"],
        "threshold_used": ab_result["threshold_used"],
        "tone_used": ab_result["tone"],
    }


class CompareABRequest(BaseModel):
    experiment_name: str = "Notification Strategy Test"
    hypothesis: str = ""
    test_type: str = "send_aggressiveness"  # see TEST_PRESETS below
    audience_pct: int = 100
    split_ratio: int = 50
    duration_days: int = 14
    event_types: list = []


# Pre-built test scenarios that map to engine parameters
TEST_PRESETS = {
    "send_aggressiveness": {
        "label": "Send More vs. Send Less",
        "description": "Should we send notifications more aggressively or be more conservative?",
        "control": {"label": "Conservative (current)", "description": "Only send to highly engaged users (score > 0.50)", "threshold": 0.50, "tone": "friendly", "daily_cap": 2, "cooldown": 2.0},
        "variant": {"label": "Aggressive", "description": "Send to moderately engaged users too (score > 0.35)", "threshold": 0.35, "tone": "friendly", "daily_cap": 2, "cooldown": 2.0},
    },
    "message_tone": {
        "label": "Friendly vs. Urgent Tone",
        "description": "Does urgent/action-oriented copy drive more engagement than friendly copy?",
        "control": {"label": "Friendly (current)", "description": "Warm, conversational tone", "threshold": 0.50, "tone": "friendly", "daily_cap": 2, "cooldown": 2.0},
        "variant": {"label": "Urgent", "description": "Action-oriented, time-sensitive tone", "threshold": 0.50, "tone": "urgent", "daily_cap": 2, "cooldown": 2.0},
    },
    "frequency_cap": {
        "label": "Higher Frequency vs. Lower Frequency",
        "description": "Can we send more notifications per day without causing fatigue?",
        "control": {"label": "2 per day (current)", "description": "Max 2 notifications per user per day", "threshold": 0.50, "tone": "friendly", "daily_cap": 2, "cooldown": 2.0},
        "variant": {"label": "4 per day", "description": "Allow up to 4 notifications per user per day", "threshold": 0.50, "tone": "friendly", "daily_cap": 4, "cooldown": 1.0},
    },
    "cooldown_period": {
        "label": "Short Cooldown vs. Long Cooldown",
        "description": "Should we wait longer between notifications to reduce annoyance?",
        "control": {"label": "2-hour cooldown (current)", "description": "Wait 2 hours between notifications", "threshold": 0.50, "tone": "friendly", "daily_cap": 2, "cooldown": 2.0},
        "variant": {"label": "30-min cooldown", "description": "Allow notifications 30 minutes apart", "threshold": 0.50, "tone": "friendly", "daily_cap": 2, "cooldown": 0.5},
    },
    "personalization": {
        "label": "Personalized vs. Generic",
        "description": "Do personalized messages (using engagement score) outperform one-size-fits-all?",
        "control": {"label": "Generic (same threshold for all)", "description": "Fixed threshold 0.50 for everyone", "threshold": 0.50, "tone": "friendly", "daily_cap": 2, "cooldown": 2.0},
        "variant": {"label": "Personalized", "description": "Lower threshold for high-engagement users (rewards loyalty)", "threshold": 0.30, "tone": "friendly", "daily_cap": 2, "cooldown": 2.0},
    },
    "send_timing": {
        "label": "Respect Preferred Hour vs. Send Immediately",
        "description": "Is it better to wait for the user's preferred time or send right away?",
        "control": {"label": "Wait for preferred hour (current)", "description": "Delay until user's preferred time window", "threshold": 0.50, "tone": "friendly", "daily_cap": 2, "cooldown": 2.0},
        "variant": {"label": "Send immediately", "description": "Send as soon as event fires (outside quiet hours)", "threshold": 0.50, "tone": "friendly", "daily_cap": 2, "cooldown": 2.0},
    },
    "channel_preference": {
        "label": "Push vs. SMS Channel",
        "description": "Does sending via the user's historically preferred channel (push or SMS) improve outcomes vs. always using push?",
        "control": {"label": "Always Push", "description": "Send all notifications via push regardless of user history", "threshold": 0.50, "tone": "friendly", "daily_cap": 2, "cooldown": 2.0, "force_channel": "push"},
        "variant": {"label": "Best channel per user", "description": "Route each user to their historically best-performing channel (push or SMS)", "threshold": 0.50, "tone": "friendly", "daily_cap": 2, "cooldown": 2.0, "force_channel": None},
    },
}


@app.get("/ab-presets")
def get_ab_presets():
    """Return available A/B test presets for the frontend."""
    return {k: {"label": v["label"], "description": v["description"], "control_label": v["control"]["label"], "variant_label": v["variant"]["label"]} for k, v in TEST_PRESETS.items()}


@app.post("/compare-ab")
def compare_ab(req: CompareABRequest):
    """
    Real-world A/B experimentation:
    1. Business picks a test scenario (preset)
    2. System randomly assigns users to groups
    3. Rules are validated (consent, quiet hours, etc.)
    4. Each group is evaluated with its own strategy
    """
    import random
    import hashlib
    from datetime import datetime, timedelta

    preset = TEST_PRESETS.get(req.test_type)
    if not preset:
        return {"error": f"Unknown test type: {req.test_type}"}

    control_config = preset["control"]
    variant_config = preset["variant"]

    # Determine audience
    all_users = list(data_module.USERS.values())
    audience_size = max(1, int(len(all_users) * req.audience_pct / 100))

    # Deterministic random assignment
    seed = int(hashlib.md5(req.experiment_name.encode()).hexdigest()[:8], 16)
    rng = random.Random(seed)
    shuffled = all_users[:]
    rng.shuffle(shuffled)
    audience = shuffled[:audience_size]

    split_point = max(1, int(len(audience) * req.split_ratio / 100))
    control_users = audience[:split_point]
    variant_users = audience[split_point:]

    # Events
    event_ids = req.event_types if req.event_types else list(data_module.EVENTS.keys())
    test_events = [data_module.EVENTS[eid] for eid in event_ids if eid in data_module.EVENTS]

    # Timeframe
    start_date = datetime.now().strftime("%Y-%m-%d")
    end_date = (datetime.now() + timedelta(days=req.duration_days)).strftime("%Y-%m-%d")

    def evaluate_group(users, config, group_name="control"):
        results = []
        for user in users:
            # Apply config-specific rules
            rule_result = evaluate_rules(user)
            # Override daily cap check with config
            cap_blocked = user["notifications_today"] >= config["daily_cap"]
            cooldown_blocked = user["last_notification_hours_ago"] < config["cooldown"]

            # Rebuild blocked status with custom thresholds
            custom_blocked = rule_result["rules_applied"][2]["blocked"] or rule_result["rules_applied"][0]["blocked"]  # opt_out or quiet_hours
            custom_blocked = custom_blocked or cap_blocked or cooldown_blocked
            block_reasons = []
            if rule_result["rules_applied"][0]["blocked"]:
                block_reasons.append("Quiet hours")
            if cap_blocked:
                block_reasons.append(f"Daily cap ({user['notifications_today']}/{config['daily_cap']})")
            if rule_result["rules_applied"][2]["blocked"]:
                block_reasons.append("User opted out")
            if cooldown_blocked:
                block_reasons.append(f"Cooldown ({user['last_notification_hours_ago']}h < {config['cooldown']}h)")

            for event in test_events:
                score_result = compute_scores(user, event)
                fs = round(score_result["final_score"], 3)

                if custom_blocked:
                    decision = "suppress"
                    reason = "Blocked by rules"
                    msg = None
                else:
                    decision = "send" if fs > config["threshold"] else "suppress"
                    reason = f"Score {fs} {'>' if decision == 'send' else '≤'} {config['threshold']}"
                    msg = generate_message(event["id"], user["name"], tone=config["tone"], user=user, test_type=req.test_type, variant=group_name, event=event) if decision == "send" else None

                # Channel recommendation
                push_rate = user.get("push_open_rate", 0.5)
                sms_rate = user.get("sms_response_rate", 0.5)
                force_ch = config.get("force_channel")
                if force_ch:
                    rec_channel = force_ch
                elif push_rate >= sms_rate:
                    rec_channel = "push"
                else:
                    rec_channel = "sms"

                results.append({
                    "user_id": user["id"],
                    "user_name": user["name"],
                    "event_id": event["id"],
                    "event_label": event["label"],
                    "score": fs,
                    "decision": decision,
                    "reason": reason,
                    "message": msg,
                    "channel": rec_channel,
                    "push_open_rate": push_rate,
                    "sms_response_rate": sms_rate,
                    "blocked": custom_blocked,
                    "block_reasons": block_reasons if custom_blocked else [],
                    "rule_checks": [
                        {"rule": "quiet_hours", "passed": not rule_result["rules_applied"][0]["blocked"]},
                        {"rule": "daily_cap", "passed": not cap_blocked, "detail": f"{user['notifications_today']}/{config['daily_cap']}"},
                        {"rule": "consent", "passed": not rule_result["rules_applied"][2]["blocked"]},
                        {"rule": "cooldown", "passed": not cooldown_blocked, "detail": f"{user['last_notification_hours_ago']}h/{config['cooldown']}h"},
                    ],
                })
        return results

    control_results = evaluate_group(control_users, control_config, "control")
    variant_results = evaluate_group(variant_users, variant_config, "variant")

    def summarize(results):
        total = len(results)
        sends = sum(1 for r in results if r["decision"] == "send")
        blocked = sum(1 for r in results if r["blocked"])
        return {
            "total": total,
            "sends": sends,
            "suppressed": total - sends,
            "blocked_by_rules": blocked,
            "send_rate": round(sends / total, 3) if total else 0,
        }

    ctrl_summary = summarize(control_results)
    var_summary = summarize(variant_results)

    return {
        "experiment": {
            "name": req.experiment_name,
            "hypothesis": req.hypothesis,
            "test_type": req.test_type,
            "test_label": preset["label"],
            "audience_pct": req.audience_pct,
            "split_ratio": req.split_ratio,
            "duration_days": req.duration_days,
            "start_date": start_date,
            "end_date": end_date,
            "events_tested": [e["label"] for e in test_events],
        },
        "strategies": {
            "control": {**control_config},
            "variant": {**variant_config},
        },
        "groups": {
            "control": {
                "users": [{"id": u["id"], "name": u["name"], "opted_out": u["opted_out"]} for u in control_users],
                "summary": ctrl_summary,
                "results": control_results,
            },
            "variant": {
                "users": [{"id": u["id"], "name": u["name"], "opted_out": u["opted_out"]} for u in variant_users],
                "summary": var_summary,
                "results": variant_results,
            },
        },
        "outcome": {
            "control_send_rate": ctrl_summary["send_rate"],
            "variant_send_rate": var_summary["send_rate"],
            "lift_pct": round((var_summary["send_rate"] - ctrl_summary["send_rate"]) * 100, 1),
            "winner": "Variant" if var_summary["send_rate"] > ctrl_summary["send_rate"] else ("Tie" if var_summary["send_rate"] == ctrl_summary["send_rate"] else "Control"),
            "recommendation": (
                f"Variant strategy ({variant_config['label']}) shows +{round((var_summary['send_rate'] - ctrl_summary['send_rate']) * 100, 1)}% higher send rate. "
                "Recommend monitoring open rates and opt-out rates for 2 weeks before full rollout."
                if var_summary["send_rate"] > ctrl_summary["send_rate"]
                else "Control strategy performs equal or better. No change recommended at this time."
            ),
        },
        "roi": {
            "avg_revenue_per_send": 2.50,
            "avg_cost_per_optout": 15.00,
            "control_projected_revenue": round(ctrl_summary["sends"] * 2.50, 2),
            "variant_projected_revenue": round(var_summary["sends"] * 2.50, 2),
            "revenue_delta": round((var_summary["sends"] - ctrl_summary["sends"]) * 2.50, 2),
            "additional_sends": var_summary["sends"] - ctrl_summary["sends"],
            "estimated_optout_risk": max(0, round((var_summary["sends"] - ctrl_summary["sends"]) * 0.02, 1)),
            "optout_cost": round(max(0, (var_summary["sends"] - ctrl_summary["sends"]) * 0.02) * 15.00, 2),
            "net_impact": round((var_summary["sends"] - ctrl_summary["sends"]) * 2.50 - max(0, (var_summary["sends"] - ctrl_summary["sends"]) * 0.02) * 15.00, 2),
        },
    }
