from __future__ import annotations

from typing import Any

from cv_maker.services.constants import CEFR


def parse_level(value: Any) -> int | None:
    """Parse to level
        -> percentage 0–100

    Args:
        value (Any): Value to parse.

    Returns:
        int | None: Result of parsing.
    """
    if value is None or isinstance(value, bool) or value == "":
        return None
    if isinstance(value, (int, float)):
        return max(0, min(100, int(value)))
    text = str(value).strip()
    if text.isdigit():
        return max(0, min(100, int(text)))
    return CEFR.get(text.upper()) or CEFR.get(text.lower())
