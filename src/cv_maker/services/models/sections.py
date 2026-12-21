from __future__ import annotations

from typing import Any

from pydantic import Field, field_validator

from cv_maker.services.models.base_model import _Base


class Experience(_Base):
    role: str = ""
    company: str = ""
    location: str = ""
    start: str = ""
    end: str | None = None
    description: str = ""
    bullets: list[str] = Field(default_factory=list)


class Project(_Base):
    name: str = ""
    year: str = ""
    description: str = ""
    technologies: list[str] = Field(default_factory=list)
    url: str = ""

    @field_validator("year", mode="before")
    @classmethod
    def _year_to_str(cls, v: Any) -> Any:
        return str(v) if isinstance(v, int) else v


class Education(_Base):
    degree: str = ""
    institution: str = ""
    period: str = ""
    notes: str = ""


class Certification(_Base):
    name: str = ""
    issuer: str = ""
    year: str = ""

    @field_validator("year", mode="before")
    @classmethod
    def _year_to_str(cls, v: Any) -> Any:
        return str(v) if isinstance(v, int) else v
