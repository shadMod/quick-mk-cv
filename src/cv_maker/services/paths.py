from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[3] / "data"
PROFILE_DIR = DATA_DIR / "profiles"

BASE = Path(__file__).resolve().parents[1]
TEMPLATES_DIR = BASE / "templates" / "cv_templates"
ICONS = BASE / "assets" / "icons"
DEFAULT_TEMPLATE = "classico"
