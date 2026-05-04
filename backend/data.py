"""
User and event data — loads from CSV/JSON if available, falls back to built-in defaults.

To use your own data:
  Option 1: Place users.csv / events.csv in this directory
  Option 2: Place users.json / events.json in this directory
  Option 3: Upload via the UI or POST /upload-users, /upload-events at runtime

See sample_users.csv and sample_events.csv for the required format.
"""

import csv
import json
import os

_DIR = os.path.dirname(os.path.abspath(__file__))


def _load_users_csv(path: str) -> dict:
    """Load users from a CSV file. Returns dict keyed by user id."""
    users = {}
    with open(path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            uid = row["id"].strip()
            users[uid] = {
                "id": uid,
                "name": row["name"].strip(),
                "open_rate": float(row["open_rate"]),
                "last_active_days": int(row["last_active_days"]),
                "notifications_today": int(row["notifications_today"]),
                "ignored_recently": int(row["ignored_recently"]),
                "opted_out": row["opted_out"].strip().lower() in ("true", "1", "yes"),
                "last_notification_hours_ago": float(row["last_notification_hours_ago"]),
                "preferred_hour": int(row["preferred_hour"]),
                "push_open_rate": float(row["push_open_rate"]) if "push_open_rate" in row and row["push_open_rate"] else 0.5,
                "sms_response_rate": float(row["sms_response_rate"]) if "sms_response_rate" in row and row["sms_response_rate"] else 0.5,
            }
    return users


def _load_users_json(path: str) -> dict:
    """Load users from a JSON file (list of user objects)."""
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    if isinstance(data, list):
        return {u["id"]: u for u in data}
    return data  # already a dict keyed by id


def _load_events_csv(path: str) -> dict:
    """Load events from a CSV file."""
    events = {}
    with open(path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            eid = row["id"].strip()
            events[eid] = {
                "id": eid,
                "label": row["label"].strip(),
                "importance": float(row["importance"]),
                "description": row["description"].strip(),
            }
    return events


def _load_events_json(path: str) -> dict:
    """Load events from a JSON file (list of event objects)."""
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    if isinstance(data, list):
        return {e["id"]: e for e in data}
    return data


def _try_load_users() -> dict:
    """Try CSV → JSON → built-in defaults."""
    for ext, loader in [("csv", _load_users_csv), ("json", _load_users_json)]:
        path = os.path.join(_DIR, f"users.{ext}")
        if os.path.exists(path):
            print(f"Loading users from {path}")
            return loader(path)
    print("Using built-in default users")
    return _DEFAULT_USERS.copy()


def _try_load_events() -> dict:
    """Try CSV → JSON → built-in defaults."""
    for ext, loader in [("csv", _load_events_csv), ("json", _load_events_json)]:
        path = os.path.join(_DIR, f"events.{ext}")
        if os.path.exists(path):
            print(f"Loading events from {path}")
            return loader(path)
    print("Using built-in default events")
    return _DEFAULT_EVENTS.copy()


# ── Built-in defaults (used when no external file exists) ────────────

_DEFAULT_USERS = {
    "u1": {
        "id": "u1",
        "name": "Alice Johnson",
        "open_rate": 0.82,
        "last_active_days": 1,
        "notifications_today": 0,
        "ignored_recently": 1,
        "opted_out": False,
        "last_notification_hours_ago": 5,
        "preferred_hour": 9,
        "push_open_rate": 0.85,
        "sms_response_rate": 0.40,
    },
    "u2": {
        "id": "u2",
        "name": "Bob Martinez",
        "open_rate": 0.35,
        "last_active_days": 7,
        "notifications_today": 2,
        "ignored_recently": 4,
        "opted_out": False,
        "last_notification_hours_ago": 1,
        "preferred_hour": 12,
        "push_open_rate": 0.20,
        "sms_response_rate": 0.55,
    },
    "u3": {
        "id": "u3",
        "name": "Carol Smith",
        "open_rate": 0.60,
        "last_active_days": 3,
        "notifications_today": 1,
        "ignored_recently": 2,
        "opted_out": True,
        "last_notification_hours_ago": 10,
        "preferred_hour": 18,
        "push_open_rate": 0.55,
        "sms_response_rate": 0.65,
    },
    "u4": {
        "id": "u4",
        "name": "David Lee",
        "open_rate": 0.91,
        "last_active_days": 0,
        "notifications_today": 1,
        "ignored_recently": 0,
        "opted_out": False,
        "last_notification_hours_ago": 3,
        "preferred_hour": 10,
        "push_open_rate": 0.93,
        "sms_response_rate": 0.30,
    },
    "u5": {
        "id": "u5",
        "name": "Eva Chen",
        "open_rate": 0.15,
        "last_active_days": 14,
        "notifications_today": 0,
        "ignored_recently": 6,
        "opted_out": False,
        "last_notification_hours_ago": 48,
        "preferred_hour": 8,
        "push_open_rate": 0.10,
        "sms_response_rate": 0.25,
    },
    "u6": {
        "id": "u6",
        "name": "Frank Williams",
        "open_rate": 0.72,
        "last_active_days": 2,
        "notifications_today": 1,
        "ignored_recently": 1,
        "opted_out": False,
        "last_notification_hours_ago": 6,
        "preferred_hour": 11,
        "push_open_rate": 0.70,
        "sms_response_rate": 0.75,
    },
    "u7": {
        "id": "u7",
        "name": "Grace Park",
        "open_rate": 0.45,
        "last_active_days": 5,
        "notifications_today": 0,
        "ignored_recently": 3,
        "opted_out": False,
        "last_notification_hours_ago": 24,
        "preferred_hour": 14,
        "push_open_rate": 0.35,
        "sms_response_rate": 0.60,
    },
    "u8": {
        "id": "u8",
        "name": "Henry Nguyen",
        "open_rate": 0.88,
        "last_active_days": 0,
        "notifications_today": 0,
        "ignored_recently": 0,
        "opted_out": False,
        "last_notification_hours_ago": 12,
        "preferred_hour": 9,
        "push_open_rate": 0.90,
        "sms_response_rate": 0.45,
    },
    "u9": {
        "id": "u9",
        "name": "Irene Davis",
        "open_rate": 0.28,
        "last_active_days": 10,
        "notifications_today": 2,
        "ignored_recently": 5,
        "opted_out": False,
        "last_notification_hours_ago": 0.5,
        "preferred_hour": 17,
        "push_open_rate": 0.15,
        "sms_response_rate": 0.50,
    },
    "u10": {
        "id": "u10",
        "name": "Jake Thompson",
        "open_rate": 0.55,
        "last_active_days": 4,
        "notifications_today": 0,
        "ignored_recently": 2,
        "opted_out": False,
        "last_notification_hours_ago": 8,
        "preferred_hour": 13,
        "push_open_rate": 0.50,
        "sms_response_rate": 0.55,
    },
}

_DEFAULT_EVENTS = {
    "refill_due": {
        "id": "refill_due",
        "label": "Refill Due",
        "importance": 0.9,
        "description": "User's prescription refill is coming up",
    },
    "inactivity": {
        "id": "inactivity",
        "label": "Inactivity Alert",
        "importance": 0.5,
        "description": "User hasn't opened the app recently",
    },
    "app_open": {
        "id": "app_open",
        "label": "App Opened",
        "importance": 0.3,
        "description": "User just opened the app",
    },
    "promo_offer": {
        "id": "promo_offer",
        "label": "Promotional Offer",
        "importance": 0.6,
        "description": "New promotional offer available",
    },
}


# ── Active data (mutable at runtime via upload) ─────────────────────

USERS: dict = _try_load_users()
EVENTS: dict = _try_load_events()


def reload_data():
    """Re-scan for CSV/JSON files and reload."""
    global USERS, EVENTS
    USERS = _try_load_users()
    EVENTS = _try_load_events()


def replace_users(new_users: dict):
    """Replace users at runtime (e.g. from upload)."""
    global USERS
    USERS = new_users


def replace_events(new_events: dict):
    """Replace events at runtime (e.g. from upload)."""
    global EVENTS
    EVENTS = new_events


# ── Schema reference (for validation & documentation) ────────────────

USER_SCHEMA = {
    "id":                        {"type": "string",  "required": True,  "example": "u1",             "description": "Unique user identifier"},
    "name":                      {"type": "string",  "required": True,  "example": "Alice Johnson",  "description": "Display name"},
    "open_rate":                  {"type": "float",   "required": True,  "range": "0.0–1.0",         "description": "Historical notification open rate (0=never opens, 1=always opens). Drives engagement score."},
    "last_active_days":           {"type": "int",     "required": True,  "range": "0+",              "description": "Days since last app activity. 0=today. Drives engagement recency decay."},
    "notifications_today":        {"type": "int",     "required": True,  "range": "0+",              "description": "How many notifications already sent today. Drives fatigue score + daily_cap rule."},
    "ignored_recently":           {"type": "int",     "required": True,  "range": "0+",              "description": "Count of recently ignored notifications. Drives fatigue score."},
    "opted_out":                  {"type": "bool",    "required": True,  "example": False,           "description": "Has the user opted out? If true, always suppressed."},
    "last_notification_hours_ago":{"type": "float",   "required": True,  "range": "0+",              "description": "Hours since last notification was sent. Drives cooldown rule."},
    "preferred_hour":             {"type": "int",     "required": True,  "range": "0–23",            "description": "User's preferred hour (24h format). Used for recommended send time."},
    "push_open_rate":              {"type": "float",   "required": False, "range": "0.0–1.0",         "description": "Historical open rate for push notifications. Used for channel recommendation."},
    "sms_response_rate":           {"type": "float",   "required": False, "range": "0.0–1.0",         "description": "Historical response rate for SMS messages. Used for channel recommendation."},
}

EVENT_SCHEMA = {
    "id":          {"type": "string", "required": True, "example": "refill_due",    "description": "Unique event identifier"},
    "label":       {"type": "string", "required": True, "example": "Refill Due",    "description": "Display name for the event"},
    "importance":  {"type": "float",  "required": True, "range": "0.0–1.0",        "description": "Business importance weight. Directly becomes the conversion score."},
    "description": {"type": "string", "required": True, "example": "Prescription refill is due", "description": "Human-readable description"},
}

COMBINED_SCHEMA = {
    "upload_format": {
        "description": "Upload a single JSON file with both users and events, or upload CSV files (auto-detected by columns).",
        "json_structure": '{"users": [...], "events": [...]}',
    },
    "fields": [
        {"field": "id",                         "applies_to": "user & event", "type": "string", "range": "—",       "required": True, "description": "Unique identifier"},
        {"field": "name",                       "applies_to": "user",         "type": "string", "range": "—",       "required": True, "description": "Display name"},
        {"field": "open_rate",                  "applies_to": "user",         "type": "float",  "range": "0.0–1.0", "required": True, "description": "Historical notification open rate. Drives engagement score."},
        {"field": "last_active_days",           "applies_to": "user",         "type": "int",    "range": "0+",      "required": True, "description": "Days since last app activity (0=today). Drives engagement recency."},
        {"field": "notifications_today",        "applies_to": "user",         "type": "int",    "range": "0+",      "required": True, "description": "Notifications already sent today. Drives fatigue + daily cap rule."},
        {"field": "ignored_recently",           "applies_to": "user",         "type": "int",    "range": "0+",      "required": True, "description": "Recently ignored notifications. Drives fatigue score."},
        {"field": "opted_out",                  "applies_to": "user",         "type": "bool",   "range": "—",       "required": True, "description": "User opted out? If true, always suppressed."},
        {"field": "last_notification_hours_ago", "applies_to": "user",        "type": "float",  "range": "0+",      "required": True, "description": "Hours since last notification. Drives cooldown rule."},
        {"field": "preferred_hour",             "applies_to": "user",         "type": "int",    "range": "0–23",    "required": True, "description": "Preferred notification hour (24h). Used for send-time optimization."},
        {"field": "push_open_rate",             "applies_to": "user",         "type": "float",  "range": "0.0–1.0", "required": False, "description": "Historical push notification open rate. Used for channel recommendation."},
        {"field": "sms_response_rate",          "applies_to": "user",         "type": "float",  "range": "0.0–1.0", "required": False, "description": "Historical SMS response rate. Used for channel recommendation."},
        {"field": "label",                      "applies_to": "event",        "type": "string", "range": "—",       "required": True, "description": "Display name for the event."},
        {"field": "importance",                 "applies_to": "event",        "type": "float",  "range": "0.0–1.0", "required": True, "description": "Business importance weight → becomes conversion score."},
        {"field": "description",                "applies_to": "event",        "type": "string", "range": "—",       "required": True, "description": "Human-readable event description."},
    ]
}
