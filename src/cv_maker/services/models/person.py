from __future__ import annotations

from pydantic import computed_field

from cv_maker.services.models.base_model import _Base


class Person(_Base):
    first_name: str = ""
    last_name: str = ""
    title: str = ""
    monogram: str | None = None

    @computed_field
    @property
    def initials(self) -> str:
        base = self.monogram or (self.first_name[:1] + self.last_name[:1])
        return base[:2].upper()


class Contact(_Base):
    type: str = "generic"
    label: str = ""
    value: str = ""
    url: str | None = None

    @computed_field
    @property
    def href(self) -> str | None:
        if self.url:
            return self.url
        if self.type == "email" and self.value:
            return f"mailto:{self.value}"
        if self.type == "phone" and self.value:
            return "tel:" + "".join(c for c in self.value if c.isdigit() or c == "+")
        return None
