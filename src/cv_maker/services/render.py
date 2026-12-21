from __future__ import annotations

from pathlib import Path

from jinja2 import Environment, FileSystemLoader, select_autoescape

from cv_maker.services.assets import list_templates
from cv_maker.services.context import GenerateCVContext
from cv_maker.services.paths import DEFAULT_TEMPLATE, TEMPLATES_DIR


class GenerateCVRender:
    """Generate CV render service."""

    def __init__(
        self, data: dict, force_ats: bool = False, template: str | None = None
    ) -> None:
        """Init GenerateCVRender service.

        Args:
            data (dict): Dict with all data.
            force_ats (bool, optional): If True force ATS, False otherwise. Default to False.
            template (str | None, optional): Name of template for rendering. Default to None.
        """
        name = template or (data.get("settings") or {}).get("template")

        self._template_dir = self._resolve_template(name)
        self._service_ctx = GenerateCVContext(data, force_ats)

    @staticmethod
    def _resolve_template(name: str | None) -> Path:
        """Returns the template folder, validating the name.

        Args:
            name (str | None): Name of template folder.

        Returns:
            Path: Returns the template folder.
        """
        name = name or DEFAULT_TEMPLATE
        available = list_templates()
        if name not in available:
            raise ValueError(
                f"Template sconosciuto: {name!r}. Disponibili: {', '.join(available) or 'nessuno'}"
            )
        return TEMPLATES_DIR / name

    def render(self) -> str:
        """Generate the CV HTML.

        Returns:
            str: Returns the render CV HTML.
        """
        env = Environment(
            loader=FileSystemLoader(self._template_dir),
            autoescape=select_autoescape(["html"]),
            trim_blocks=True,
            lstrip_blocks=True,
        )
        context = self._service_ctx.build_context(self._template_dir)
        return env.get_template("template.j2").render(**context)
