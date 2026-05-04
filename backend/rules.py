"""
Rule Engine — evaluates hard business rules before scoring.
Each rule returns (blocked: bool, reason: str).
"""

from datetime import datetime
from typing import Optional, Tuple, List, Dict


def check_quiet_hours(current_hour: Optional[int] = None) -> Tuple[bool, str]:
    """No notifications between 9 PM and 7 AM."""
    hour = current_hour if current_hour is not None else datetime.now().hour
    if hour >= 21 or hour < 7:
        return True, "Blocked: quiet hours (9 PM – 7 AM)"
    return False, "Quiet hours check passed"


def check_daily_cap(notifications_today: int, cap: int = 2) -> Tuple[bool, str]:
    """Max N notifications per user per day."""
    if notifications_today >= cap:
        return True, f"Blocked: daily cap reached ({notifications_today}/{cap})"
    return False, f"Daily cap OK ({notifications_today}/{cap})"


def check_opt_out(opted_out: bool) -> Tuple[bool, str]:
    """Respect user opt-out preference."""
    if opted_out:
        return True, "Blocked: user opted out"
    return False, "User has not opted out"


def check_cooldown(last_notification_hours_ago: float, cooldown: float = 2.0) -> Tuple[bool, str]:
    """Suppress if last notification was sent less than `cooldown` hours ago."""
    if last_notification_hours_ago < cooldown:
        return True, f"Blocked: cooldown ({last_notification_hours_ago:.1f}h < {cooldown}h)"
    return False, f"Cooldown OK ({last_notification_hours_ago:.1f}h since last)"


def evaluate_rules(user: dict, current_hour: Optional[int] = None) -> dict:
    """Run all rules and return aggregated result."""
    checks = [
        ("quiet_hours", check_quiet_hours(current_hour)),
        ("daily_cap", check_daily_cap(user["notifications_today"])),
        ("opt_out", check_opt_out(user["opted_out"])),
        ("cooldown", check_cooldown(user["last_notification_hours_ago"])),
    ]

    rules_applied = []
    blocked = False
    block_reasons = []

    for name, (is_blocked, reason) in checks:
        rules_applied.append({"rule": name, "blocked": is_blocked, "detail": reason})
        if is_blocked:
            blocked = True
            block_reasons.append(reason)

    return {
        "blocked": blocked,
        "rules_applied": rules_applied,
        "block_reasons": block_reasons,
    }
