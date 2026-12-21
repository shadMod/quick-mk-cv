from __future__ import annotations

import base64
import mimetypes
import sys
from pathlib import Path
from typing import Any

from cv_maker.services.constants import (
    CEFR,
    DEFAULT_LAYOUT,
    DEFAULT_PRIVACY_TEXT,
    SECTION_KEYS,
)
from cv_maker.services.paths import PROFILE_DIR, TEMPLATES_DIR


def list_templates() -> list[str]:
    """Names of available templates.

    Returns:
        list[str]: Names of available templates.
    """
    if not TEMPLATES_DIR.is_dir():
        return []
    return sorted(
        d.name
        for d in TEMPLATES_DIR.iterdir()
        if d.is_dir()
        and not d.name.startswith(("_", "."))
        and (d / "template.j2").is_file()
    )


def pick_default_data() -> Path:
    """Pick default data path file.

    Returns:
        Path: default data path file.
    """
    for name in ("cv_data.json", "cv_data_example.json"):
        if (PROFILE_DIR / name).exists():
            return PROFILE_DIR / name
    sys.exit("Nessun file dati trovato (cv_data.json / cv_data_example.json).")


def level_pct(value: Any) -> int | None:
    if value is None or value == "":
        return None
    if isinstance(value, (int, float)):
        return max(0, min(100, int(value)))
    text = str(value).strip()
    if text.isdigit():
        return max(0, min(100, int(text)))
    return CEFR.get(text.upper()) or CEFR.get(text.lower())


def data_uri(path: Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode()}"


def resolve_privacy(privacy) -> str | None:
    """Text of the privacy consent notice to be displayed in the footer, or None."""
    if not isinstance(privacy, dict):
        return DEFAULT_PRIVACY_TEXT
    if privacy.get("enabled") is False:
        return None
    return (privacy.get("text") or "").strip() or DEFAULT_PRIVACY_TEXT


def resolve_layout(layout) -> dict[str, list[str]]:
    """Normalize “layout”: ignore unknown and duplicate keys."""
    if not isinstance(layout, dict):
        return {k: list(v) for k, v in DEFAULT_LAYOUT.items()}
    seen: set[str] = set()
    result: dict[str, list[str]] = {}
    for column in ("main", "sidebar"):
        keys = []
        for key in layout.get(column) or []:
            if key in SECTION_KEYS and key not in seen:
                seen.add(key)
                keys.append(key)
        result[column] = keys
    return result
