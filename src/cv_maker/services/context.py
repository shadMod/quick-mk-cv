from __future__ import annotations

from pathlib import Path
from typing import Any

from cv_maker.services.assets import data_uri
from cv_maker.services.constants import CONTENT_KEYS
from cv_maker.services.models import CV
from cv_maker.services.paths import DATA_DIR, ICONS


class GenerateCVContext:
    """Builds the Jinja context based on the data from the resume."""

    def __init__(self, data: dict, force_ats: bool = False) -> None:
        """Init the GenerateCVContext service."""
        self._cv = CV.model_validate(data)
        self._settings = self._cv.settings.model_dump()
        if force_ats:
            self._settings["ats_mode"] = True

    def _build_ctx_photo(self) -> str | None:
        photo = self._settings.get("photo")
        if photo and str(photo).startswith("data:"):
            return photo
        if photo:
            photo_path = (DATA_DIR / photo).resolve()
            if photo_path.is_file():
                return data_uri(photo_path)
            print(f"Avviso: foto non trovata ({photo}), la salto.")
        return None

    def _build_ctx_contacts(self) -> list[dict[str, Any]]:
        contacts = []
        for c in self._cv.contacts:
            icon = ICONS / f"{c.type}.svg"
            if not icon.is_file():
                icon = ICONS / "generic.svg"
            contacts.append(
                {
                    "label": c.label,
                    "value": c.value,
                    "text": c.value,
                    "href": c.href,
                    "icon_uri": data_uri(icon),
                }
            )
        return contacts

    def build_context(self, template_dir: Path) -> dict:
        cv = self._cv
        css_style = template_dir / "style.css"

        ctx = cv.model_dump(include=CONTENT_KEYS)
        ctx.update(
            settings=self._settings,
            contacts=self._build_ctx_contacts(),
            photo_uri=self._build_ctx_photo(),
            initials=cv.person.initials,
            css=css_style.read_text(encoding="utf-8") if css_style.is_file() else "",
            labels=cv.all_labels,
            privacy_text=cv.privacy.text_to_show,
        )
        return ctx
