#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from cv_maker.services.assets import list_templates, pick_default_data
from cv_maker.services.paths import DATA_DIR
from cv_maker.services.pdf import html_to_pdf
from cv_maker.services.render import GenerateCVRender
from cv_maker.services.spellcheck import (
    SUPPORTED_LANGS,
    DictionaryNotFoundError,
    SpellCheckCV,
)


def main() -> None:
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument(
        "--data",
        type=Path,
        help="File JSON con i dati (default: cv_data.json, poi cv_data_example.json)",
    )
    ap.add_argument("--output", type=Path, default=DATA_DIR / "output" / "cv.html")
    ap.add_argument(
        "--ats", action="store_true", help="Versione ATS-friendly a colonna singola"
    )
    ap.add_argument(
        "--template",
        help="Nome del template in templates/ (default: settings.template, poi 'classico')",
    )
    ap.add_argument(
        "--pdf",
        action="store_true",
        help="Genera anche il PDF (WeasyPrint), accanto all'HTML",
    )
    ap.add_argument(
        "--list-templates", action="store_true", help="Elenca i template disponibili"
    )
    ap.add_argument(
        "--spellcheck",
        action="store_true",
        help="Controlla l'ortografia (offline) ed esce, senza generare il CV",
    )
    ap.add_argument(
        "--lang",
        choices=SUPPORTED_LANGS,
        help="Lingua del controllo ortografico (default: settings.lang)",
    )
    args = ap.parse_args()

    if args.list_templates:
        print("\n".join(list_templates()) or "Nessun template trovato.")
        return

    data_path = args.data or pick_default_data()
    try:
        data = json.loads(data_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        sys.exit(f"JSON non valido in {data_path}: {e}")

    if args.spellcheck:
        try:
            issues = SpellCheckCV(data).check_cv(args.lang)
        except DictionaryNotFoundError as e:
            sys.exit(str(e))
        for issue in issues:
            hint = f" → {', '.join(issue.suggestions)}" if issue.suggestions else ""
            print(f"{issue.label}: {issue.word}{hint}")
        print(f"{len(issues)} parole sospette in {data_path.name}")
        sys.exit(1 if issues else 0)

    try:
        html = GenerateCVRender(data, args.ats, args.template).render()
    except ValueError as e:
        sys.exit(str(e))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(html, encoding="utf-8")
    print(f"CV generato: {args.output}  (dati: {data_path.name})")

    if args.pdf:
        try:
            pdf = html_to_pdf(html)
        except RuntimeError as e:
            sys.exit(str(e))
        pdf_path = args.output.with_suffix(".pdf")
        pdf_path.write_bytes(pdf)
        print(f"PDF generato: {pdf_path}")


if __name__ == "__main__":
    main()
