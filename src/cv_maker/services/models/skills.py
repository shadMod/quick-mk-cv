from __future__ import annotations

from typing import Any

from pydantic import Field, computed_field

from cv_maker.services.models.base_model import _Base
from cv_maker.services.models.utils import parse_level

Level = str | int | float | None


class Language(_Base):
    name: str = ""
    level: Level = None
    percent: Level = None

    @computed_field
    @property
    def pct(self) -> int | None:
        return parse_level(self.percent if self.percent is not None else self.level)


class SkillBar(_Base):
    name: str = ""
    level: Level = None
    level_label: str | None = None


class SkillGroup(_Base):
    category: str | None = None
    items: list[str | SkillBar] = Field(default_factory=list)

    @computed_field
    @property
    def plain(self) -> list[str]:
        return [it for it in self.items if isinstance(it, str)]

    @computed_field
    @property
    def bars(self) -> list[dict[str, Any]]:
        return [
            {"name": it.name, "level": it.level_label, "pct": parse_level(it.level)}
            for it in self.items
            if isinstance(it, SkillBar)
        ]
