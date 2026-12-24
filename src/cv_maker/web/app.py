from __future__ import annotations

import argparse
import json
import threading
import webbrowser

import uvicorn
from fastapi import Body, FastAPI, HTTPException
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from cv_maker.services.assets import list_templates
from cv_maker.services.paths import DEFAULT_TEMPLATE
from cv_maker.services.pdf import html_to_pdf
from cv_maker.services.render import GenerateCVRender
from cv_maker.services.spellcheck import DictionaryNotFoundError, SpellCheckCV
from cv_maker.web.paths import CV_DATA_EXAMPLE, EDITOR_DIR, EDITOR_STATIC_DIR

app = FastAPI(title="CV Editor", docs_url=None, redoc_url=None)
app.mount("/static", StaticFiles(directory=EDITOR_STATIC_DIR), name="static")


@app.get("/", include_in_schema=False)
def index() -> FileResponse:
    """Return the main page of the web editor.

    Returns:
        FileResponse: The HTML response.
    """
    return FileResponse(EDITOR_DIR / "index.j2", media_type="text/html")


@app.get("/api/example")
def example() -> JSONResponse:
    """Starting points for a new resume.

    Returns:
        JSONResponse: Return JSON with starting points for a new resume.
    """
    return JSONResponse(json.loads(CV_DATA_EXAMPLE.read_text(encoding="utf-8")))


@app.get("/api/templates")
def templates() -> JSONResponse:
    """Available Templates.

    Returns:
        JSONResponse: Return JSON with available templates.
    """
    return JSONResponse({"templates": list_templates(), "default": DEFAULT_TEMPLATE})


def render_safe(data: dict, ats: bool) -> str:
    """Generates HTML from data received from the web.

    Args:
        data (dict): Dict with all data.
        ats (bool): If True force ATS, False otherwise.

    Returns:
        str: Return the CV in HTML format.
    """
    settings = data.get("settings")
    if isinstance(settings, dict):
        photo = settings.get("photo")
        if not (isinstance(photo, str) and photo.startswith("data:image/")):
            settings.pop("photo", None)
    try:
        return GenerateCVRender(data, force_ats=ats).render()
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Dati non validi: {exc}") from exc


@app.post("/api/preview", response_class=HTMLResponse)
def preview(data: dict = Body(...), ats: bool = False) -> HTMLResponse:
    """Returns the CV in HTML (standalone) based on the form data.

    Args:
        data (dict): Dict with all data.
        ats (bool): If True force ATS, False otherwise.

    Returns:
        HTMLResponse: Return the CV in HTML response.
    """
    return HTMLResponse(render_safe(data, ats))


@app.post("/api/spellcheck")
def spellcheck(
    data: dict = Body(...),
    lang: str | None = None,
    ignore: list[str] = Body(default=[]),
) -> JSONResponse:
    """Offline spell check of the free-text fields.

    Args:
        data (dict): Dict with all data.
        lang (str | None): Language code. Defaults to None.
        ignore (list[str]): Words to accept.

    Returns:
        JSONResponse: Return `{"issues": [{word, path, label, suggestions}]}`.
    """
    try:
        issues = SpellCheckCV(data).check_cv(lang, ignore)
    except DictionaryNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return JSONResponse({"issues": [i.to_dict() for i in issues]})


@app.post("/api/pdf")
def pdf(data: dict = Body(...), ats: bool = False) -> Response:
    """Returns the CV in PDF.

    Args:
        data (dict): Dict with all data.
        ats (bool): If True force ATS, False otherwise.

    Returns:
        HTMLResponse: Return the PDF CV.
    """
    html = render_safe(data, ats)
    try:
        content = html_to_pdf(html)
    except RuntimeError as exc:  # WeasyPrint mancante
        raise HTTPException(status_code=501, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Generazione PDF non riuscita: {exc}"
        ) from exc
    return Response(
        content=content,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="cv.pdf"'},
    )


def main() -> None:
    ap = argparse.ArgumentParser(description="Editor web del CV")
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--no-browser", action="store_true")
    args = ap.parse_args()

    if not args.no_browser:
        url = (
            f"http://{'127.0.0.1' if args.host == '0.0.0.0' else args.host}:{args.port}"
        )
        threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    uvicorn.run(app, host=args.host, port=args.port, log_level="warning")


if __name__ == "__main__":
    main()
