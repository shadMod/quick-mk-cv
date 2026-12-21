from __future__ import annotations


def html_to_pdf(html: str) -> bytes:
    """Convert your resume's HTML to PDF with WeasyPrint.

    Args:
        html (str): resume's HTML.

    Returns:
        bytes: resume's PDF.
    """
    try:
        from weasyprint import HTML
    except ImportError as exc:
        raise RuntimeError("WeasyPrint non è installato: esegui `uv sync`.") from exc

    try:
        from weasyprint.urls import URLFetcher

        fetcher = URLFetcher(allowed_protocols=["data"])
    except ImportError:
        from weasyprint.urls import default_url_fetcher

        def fetcher(url: str, *args, **kwargs):
            if not url.startswith("data:"):
                raise ValueError(f"Risorsa esterna non consentita: {url}")
            return default_url_fetcher(url, *args, **kwargs)

    return HTML(string=html, url_fetcher=fetcher).write_pdf()
