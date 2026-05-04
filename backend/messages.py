"""
Smart Copy Engine — generates contextual, varied notification copy based on
event type, user profile, A/B test strategy, and tone.

No external AI/LLM dependency — uses intelligent template composition with
dynamic segments based on user signals and experiment context.
"""

import random
import hashlib

# ── Base templates per event type ─────────────────────────────────────
# Each event has templates per tone: friendly, urgent, personalized, minimal

COPY_TEMPLATES = {
    "refill_due": {
        "friendly": [
            "Hi {name}, your refill is due soon — tap to reorder in seconds.",
            "Time for a refill, {name}! Don't run out — order now.",
            "Reminder: your prescription refill is coming up, {name}.",
        ],
        "urgent": [
            "URGENT: {name}, your refill is DUE — reorder now before it's too late!",
            "DON'T RUN OUT, {name}! Your refill needs action TODAY.",
            "URGENT: {name}, your prescription refill can't wait — order now!",
        ],
        "personalized": [
            "Hey {name}, based on your refill history, it's time to reorder. {engagement_hook}",
            "{name}, we noticed you usually refill around now — {engagement_hook}",
        ],
        "minimal": [
            "Refill reminder for {name}.",
            "{name}: refill due.",
        ],
    },
    "inactivity": {
        "friendly": [
            "We miss you, {name}! Check out what's new in the app.",
            "Hey {name}, it's been a while. Come see your latest updates.",
            "{name}, you have new recommendations waiting for you!",
        ],
        "urgent": [
            "{name}, you're missing out! Jump back in before offers expire.",
            "{name}, things have changed — see what's new NOW!",
            "DON'T MISS THIS, {name}! Your recommendations are expiring soon.",
        ],
        "personalized": [
            "Hey {name}, it's been {inactive_days} days! {engagement_hook}",
            "{name}, we've saved {inactive_days} days of updates for you. {engagement_hook}",
        ],
        "minimal": [
            "Activity reminder for {name}.",
            "{name}: it's been a while.",
        ],
    },
    "app_open": {
        "friendly": [
            "Welcome back, {name}! Here's a quick tip for you.",
            "Good to see you, {name}. Explore today's highlights.",
        ],
        "urgent": [
            "{name}, act fast — today's highlights won't last!",
            "{name}, don't miss today's top picks — check now!",
        ],
        "personalized": [
            "Welcome back, {name}! {engagement_hook}",
        ],
        "minimal": [
            "Welcome back, {name}.",
        ],
    },
    "promo_offer": {
        "friendly": [
            "{name}, a special offer just dropped — check it out!",
            "Exclusive deal for you, {name}. Limited time only.",
        ],
        "urgent": [
            "FLASH DEAL, {name}! This offer expires in hours — grab it NOW!",
            "LAST CHANCE, {name}! Your exclusive promo ends today!",
            "{name}, BIGGEST DEAL of the month — act before it's gone!",
        ],
        "personalized": [
            "{name}, we picked this deal just for you. {engagement_hook}",
            "Based on your preferences, {name}: {engagement_hook}",
        ],
        "minimal": [
            "New offer available, {name}.",
        ],
    },
}

# ── Fallback for unknown event types ──────────────────────────────────
DEFAULT_TEMPLATES = {
    "friendly": ["Hi {name}, you have a new notification."],
    "urgent": ["{name}, you have an important notification — check now!"],
    "personalized": ["{name}, something tailored for you. {engagement_hook}"],
    "minimal": ["Notification for {name}."],
}

# ── Engagement hooks based on user signals ────────────────────────────

def _engagement_hook(user: dict) -> str:
    """Generate a contextual hook based on user engagement profile."""
    open_rate = user.get("open_rate", 0.5)
    ignored = user.get("ignored_recently", 0)
    last_active = user.get("last_active_days", 0)

    if open_rate >= 0.7:
        hooks = [
            "You're one of our most engaged users — this one's for you.",
            "As a valued member, we thought you'd want to see this first.",
            "You rarely miss the important stuff — here's the latest.",
        ]
    elif open_rate >= 0.4:
        hooks = [
            "We think you'll find this relevant.",
            "This might interest you based on your activity.",
            "Quick update we thought you'd appreciate.",
        ]
    else:
        hooks = [
            "We'll keep this brief — one thing worth checking.",
            "Just a quick heads up.",
            "Here's something you might have missed.",
        ]

    if ignored >= 3:
        hooks = [
            "We know you're busy — this one's actually important.",
            "We wouldn't ping you unless it mattered.",
        ]

    if last_active >= 7:
        hooks.append(f"It's been {last_active} days — lots has changed!")

    # Deterministic selection based on user id
    seed = int(hashlib.md5(user.get("id", "").encode()).hexdigest()[:8], 16)
    return hooks[seed % len(hooks)]


# ── A/B strategy-aware copy modifiers ─────────────────────────────────

def _apply_strategy_copy(message: str, test_type: str, variant: str, user: dict) -> str:
    """Modify copy based on the A/B test strategy being tested."""
    if not test_type:
        return message

    if test_type == "send_aggressiveness" and variant != "control":
        # Aggressive variant: add urgency nudge
        suffixes = [" Don't miss out!", " Act while you can!", " Worth a look!"]
        seed = int(hashlib.md5(user.get("id", "x").encode()).hexdigest()[:4], 16)
        message += suffixes[seed % len(suffixes)]

    elif test_type == "frequency_cap" and variant != "control":
        # Higher frequency: make copy shorter and punchier to reduce fatigue
        # Always produce shorter variant to reduce notification fatigue at higher volume
        for sep in ["—", "!", ".", ","]:
            if sep in message[5:]:
                message = message[:message.index(sep, 5)].strip()
                break
        message = message.rstrip(".,!—") + "!"

    elif test_type == "cooldown_period" and variant != "control":
        # Short cooldown: add "just now" freshness signals
        prefixes = ["Just in: ", "Fresh update: ", "Right now: "]
        seed = int(hashlib.md5(user.get("id", "x").encode()).hexdigest()[:4], 16)
        message = prefixes[seed % len(prefixes)] + message[0].lower() + message[1:]

    elif test_type == "personalization" and variant != "control":
        # Personalization variant: force personalized template
        pass  # Handled by tone override below

    elif test_type == "send_timing" and variant != "control":
        # Immediate send: add time-sensitivity
        message = message.rstrip("!.") + " — sent at the perfect moment!"

    return message


# ── Main API ──────────────────────────────────────────────────────────

def _dynamic_event_templates(event_label: str, event_description: str) -> dict:
    """Generate templates dynamically from event label + description for unknown events.
    This means ANY new event uploaded by the user gets contextual, specific copy — no OpenAI needed."""
    label_lower = event_label.lower()
    desc = event_description or event_label
    return {
        "friendly": [
            f"Hi {{name}}, heads up: {desc.lower()}. Tap to take action.",
            f"{{name}}, you have a {label_lower} update — check it out!",
            f"Quick update for you, {{name}}: {desc.lower()}.",
        ],
        "urgent": [
            f"{{name}}, ACTION NEEDED: {desc}!",
            f"{{name}}, don't miss this — {label_lower} requires your attention NOW!",
            f"URGENT for {{name}}: {desc}. Act now!",
        ],
        "personalized": [
            f"{{name}}, based on your activity: {desc.lower()}. {{engagement_hook}}",
            f"Hey {{name}}, this {label_lower} is relevant to you. {{engagement_hook}}",
        ],
        "minimal": [
            f"{event_label} for {{name}}.",
            f"{{name}}: {label_lower}.",
        ],
    }


def generate_message(
    event_type: str,
    user_name: str,
    tone: str = "friendly",
    user: dict = None,
    test_type: str = None,
    variant: str = None,
    event: dict = None,
) -> str:
    """
    Generate a smart, contextual notification message.

    Args:
        event_type: The event ID (e.g. "refill_due")
        user_name: Display name for personalization
        tone: "friendly", "urgent", "personalized", or "minimal"
        user: Full user dict (for engagement-aware personalization)
        test_type: A/B test type if running an experiment
        variant: "control" or "variant" — to adapt copy per group
        event: Full event dict — used to generate copy dynamically for unknown event types
    """
    user = user or {"id": "unknown", "name": user_name, "open_rate": 0.5, "ignored_recently": 0, "last_active_days": 0}

    # If personalization test variant, override tone
    if test_type == "personalization" and variant and variant != "control":
        tone = "personalized"

    # Pick template set — if event is unknown, dynamically generate from event metadata
    if event_type in COPY_TEMPLATES:
        event_templates = COPY_TEMPLATES[event_type]
    elif event and (event.get("label") or event.get("description")):
        event_templates = _dynamic_event_templates(
            event.get("label", event_type),
            event.get("description", ""),
        )
    else:
        event_templates = DEFAULT_TEMPLATES

    tone_templates = event_templates.get(tone, event_templates.get("friendly", DEFAULT_TEMPLATES["friendly"]))

    # Deterministic template pick per user+event combo
    seed_key = f"{user.get('id', 'x')}:{event_type}:{tone}"
    seed = int(hashlib.md5(seed_key.encode()).hexdigest()[:8], 16)
    template = tone_templates[seed % len(tone_templates)]

    # Fill template variables
    hook = _engagement_hook(user)
    message = template.format(
        name=user_name,
        engagement_hook=hook,
        inactive_days=user.get("last_active_days", "a few"),
    )

    # Apply A/B strategy-specific copy tweaks
    message = _apply_strategy_copy(message, test_type, variant or "control", user)

    return message


def recommended_time(preferred_hour: int) -> str:
    """Suggest the best send time based on user preference."""
    h = preferred_hour % 24
    period = "AM" if h < 12 else "PM"
    display = h if h <= 12 else h - 12
    if display == 0:
        display = 12
    return f"{display}:00 {period}"

