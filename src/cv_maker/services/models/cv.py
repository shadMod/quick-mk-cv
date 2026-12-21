from __future__ import annotations

from pydantic import Field

from cv_maker.services.constants import DEFAULT_LABELS
from cv_maker.services.models.base_model import _Base
from cv_maker.services.models.person import Contact, Person
from cv_maker.services.models.sections import (
    Certification,
    Education,
    Experience,
    Project,
)
from cv_maker.services.models.settings import Layout, Privacy, Settings
from cv_maker.services.models.skills import Language, SkillGroup


class CV(_Base):
    settings: Settings = Field(default_factory=Settings)
    theme: dict[str, str] = Field(default_factory=dict)
    privacy: Privacy = Field(default_factory=Privacy)
    layout: Layout = Field(default_factory=Layout)
    labels: dict[str, str] = Field(default_factory=dict)

    person: Person = Field(default_factory=Person)
    contacts: list[Contact] = Field(default_factory=list)
    summary: str = ""
    experience: list[Experience] = Field(default_factory=list)
    projects: list[Project] = Field(default_factory=list)
    achievements: list[str] = Field(default_factory=list)
    hard_skills: list[SkillGroup] = Field(default_factory=list)
    soft_skills: list[str] = Field(default_factory=list)
    languages: list[Language] = Field(default_factory=list)
    education: list[Education] = Field(default_factory=list)
    certifications: list[Certification] = Field(default_factory=list)

    @property
    def all_labels(self) -> dict[str, str]:
        """Default labels overridden by those in the file.

        Returns:
            dict[str, str]: Default labels overridden by those in the file.
        """
        return {**DEFAULT_LABELS, **self.labels}
