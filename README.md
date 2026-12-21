# A Quick CV Generator

Although it goes faster with AI, maybe...

## Info

Generate your resume in HTML (and PDF directly from your browser) from a JSON file.

You can use it from the command line or with a **web editor** designed for those who don’t want to deal with JSON.

- Content (JSON), structure (Jinja2 template), and style (CSS) are separate.
- Multiple interchangeable templates: `classic` (two columns, chart) and `minimal` (single column, ATS-friendly).
- **ATS** version for each template.
- Print-ready A4 format.

## Quick Start

### Editor web (consigliato)

```bash
uv run python src/cv_maker/web/app.py
```

Open your browser to `http://127.0.0.1:8000`:

- fill out the form
- view the live preview
- use the buttons to:
    - **Download JSON**
    - **Upload JSON**
    - **Download Resume (HTML)**
    - **Mk PDF**

### Note

- The data remains **in your browser** (localStorage): the server does not save anything.
- Options: `--port 8080`, `--no-browser`, `--host 0.0.0.0` (to host it, see below).

---

WIP