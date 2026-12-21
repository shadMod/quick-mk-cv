from __future__ import annotations

from pydantic import Field, model_validator

from cv_maker.services.constants import (
    DEFAULT_LAYOUT,
    DEFAULT_PRIVACY_TEXT,
    SECTION_KEYS,
)
from cv_maker.services.models.base_model import _Base


class Layout(_Base):
    """Layout model."""

    main: list[str] = Field(default_factory=lambda: list(DEFAULT_LAYOUT["main"]))
    sidebar: list[str] = Field(default_factory=lambda: list(DEFAULT_LAYOUT["sidebar"]))

    @model_validator(mode="after")
    def _clean(self) -> Layout:
        seen: set[str] = set()
        for column in ("main", "sidebar"):
            keys: list[str] = []
            for key in getattr(self, column):
                if key in SECTION_KEYS and key not in seen:
                    seen.add(key)
                    keys.append(key)
            setattr(self, column, keys)
        return self


class Privacy(_Base):
    enabled: bool = True
    text: str = ""

    @property
    def text_to_show(self) -> str | None:
        if not self.enabled:
            return None
        return self.text.strip() or DEFAULT_PRIVACY_TEXT


class Settings(_Base):
    lang: str = "it"
    template: str | None = None
    ats_mode: bool = False
    photo: str | None = None
