from collections.abc import Iterator
from pathlib import Path
from typing import Any

from cv_maker.services.paths import USER_DICTIONARY
from cv_maker.services.spellcheck.constants import APOSTROPHES, SENTENCE_END
from cv_maker.services.spellcheck.regex_patterns import WORD_RE


def as_str(value: Any) -> str:
    return value if isinstance(value, str) else ""


def as_list(value: Any) -> list:
    return value if isinstance(value, list) else []


def as_dict(value: Any) -> dict:
    return value if isinstance(value, dict) else {}


def load_user_words(path: Path | None = None) -> set[str]:
    user_dict_path = path or USER_DICTIONARY
    if not user_dict_path.is_file():
        return set()
    words = (
        line.strip() for line in user_dict_path.read_text(encoding="utf-8").splitlines()
    )
    return {w.lower() for w in words if w and not w.startswith("#")}


def worth_words(text: str) -> Iterator[str]:
    """Words worth checking."""
    for m in WORD_RE.finditer(text):
        word = m.group()
        if word.isupper() or text[m.end() : m.end() + 1] in APOSTROPHES:
            continue
        if word[0].isupper():
            before = text[: m.start()].rstrip()
            if before and not before.endswith(SENTENCE_END):
                continue
        yield word
