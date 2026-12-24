from __future__ import annotations

from collections.abc import Iterable, Iterator
from functools import lru_cache
from itertools import islice

from spylls.hunspell import Dictionary

from cv_maker.services.paths import HUNSPELL_DIR
from cv_maker.services.spellcheck.constants import (
    DEFAULT_LANG,
    HUNSPELL_FILES,
    MAX_SUGGESTIONS,
    SUPPORTED_LANGS,
)
from cv_maker.services.spellcheck.exception import DictionaryNotFoundError
from cv_maker.services.spellcheck.helpers import (
    as_dict,
    as_list,
    as_str,
    load_user_words,
    worth_words,
)
from cv_maker.services.spellcheck.regex_patterns import WORD_RE
from cv_maker.services.spellcheck.type import Issue, Path_


@lru_cache(maxsize=len(SUPPORTED_LANGS))
def _dictionary(lang: str) -> Dictionary | None:
    """Load (once) the Hunspell dictionary of `lang`; None if its files are missing."""
    base = HUNSPELL_DIR / HUNSPELL_FILES[lang]
    if not (base.with_suffix(".dic").is_file() and base.with_suffix(".aff").is_file()):
        return None
    return Dictionary.from_files(str(base))


@lru_cache(maxsize=8192)
def _is_known(lang: str, word: str) -> bool:
    dictionary = _dictionary(lang)
    return dictionary is not None and dictionary.lookup(word)


@lru_cache(maxsize=1024)
def _suggest(lang: str, word: str) -> tuple[str, ...]:
    """Best suggestions first (spylls is slow: cached, since the editor re-checks often)."""
    dictionary = _dictionary(lang)
    if dictionary is None:
        return ()
    found = islice(dictionary.suggest(word), MAX_SUGGESTIONS * 2)
    return tuple(dict.fromkeys(found))[:MAX_SUGGESTIONS]


class SpellCheckCV:
    def __init__(self, cv: dict):
        self._cv = cv

    @property
    def cv(self) -> dict:
        return self._cv

    def _iter_texts(self) -> Iterator[tuple[Path_, str, str]]:
        """Yield `(path, human label, text)` for each free-text field."""
        yield (
            ("person", "title"),
            "Titolo professionale",
            as_str(as_dict(self.cv.get("person")).get("title")),
        )
        yield ("summary",), "Profilo professionale", as_str(self.cv.get("summary"))

        for i, exp in enumerate(map(as_dict, as_list(self.cv.get("experience")))):
            where = f"Esperienza {i + 1}"
            yield ("experience", i, "role"), f"{where} › Ruolo", as_str(exp.get("role"))
            yield (
                ("experience", i, "description"),
                f"{where} › Descrizione",
                as_str(exp.get("description")),
            )
            for j, text in enumerate(as_list(exp.get("bullets"))):
                yield (
                    ("experience", i, "bullets", j),
                    f"{where} › Attività {j + 1}",
                    as_str(text),
                )

        for i, prj in enumerate(map(as_dict, as_list(self.cv.get("projects")))):
            yield (
                ("projects", i, "description"),
                f"Progetto {i + 1} › Descrizione",
                as_str(prj.get("description")),
            )

        for key, label in (
            ("achievements", "Risultato"),
            ("soft_skills", "Competenza trasversale"),
        ):
            for i, text in enumerate(as_list(self.cv.get(key))):
                yield (key, i), f"{label} {i + 1}", as_str(text)

        for i, grp in enumerate(map(as_dict, as_list(self.cv.get("hard_skills")))):
            yield (
                ("hard_skills", i, "category"),
                f"Gruppo competenze {i + 1} › Categoria",
                as_str(grp.get("category")),
            )

        for i, edu in enumerate(map(as_dict, as_list(self.cv.get("education")))):
            where = f"Titolo {i + 1}"
            yield (
                ("education", i, "degree"),
                f"{where} › Titolo di studio",
                as_str(edu.get("degree")),
            )
            yield ("education", i, "notes"), f"{where} › Note", as_str(edu.get("notes"))

        for i, cert in enumerate(map(as_dict, as_list(self.cv.get("certifications")))):
            yield (
                ("certifications", i, "name"),
                f"Certificazione {i + 1} › Nome",
                as_str(cert.get("name")),
            )

    def _iter_names(self) -> Iterator[str]:
        person = as_dict(self.cv.get("person"))
        yield from (as_str(person.get(k)) for k in ("first_name", "last_name"))
        for exp in map(as_dict, as_list(self.cv.get("experience"))):
            yield from (as_str(exp.get(k)) for k in ("company", "location"))
        for prj in map(as_dict, as_list(self.cv.get("projects"))):
            yield as_str(prj.get("name"))
            yield from map(as_str, as_list(prj.get("technologies")))
        for grp in map(as_dict, as_list(self.cv.get("hard_skills"))):
            for item in as_list(grp.get("items")):
                yield as_str(item.get("name") if isinstance(item, dict) else item)
        for edu in map(as_dict, as_list(self.cv.get("education"))):
            yield as_str(edu.get("institution"))
        for cert in map(as_dict, as_list(self.cv.get("certifications"))):
            yield as_str(cert.get("issuer"))

    def _resolve_lang(self, lang: str | None) -> str:
        lang = (lang or as_str(as_dict(self.cv.get("settings")).get("lang"))).lower()
        return lang if lang in SUPPORTED_LANGS else DEFAULT_LANG

    def check_cv(
        self,
        lang: str | None = None,
        ignore: Iterable[str] = (),
        user_words: Iterable[str] | None = None,
    ) -> list[Issue]:
        """Return the misspelled words found in the free-text fields of `cv`.

        Args:
            lang (str | None, optional): Language code. Defaults to None.
            ignore (Iterable[str], optional): Iterable str that ignored.
            user_words (Iterable[str] | None, optional): Add me. Defaults to None.

        Returns:
            list[Issue]: Add me, please...
        """
        lang = self._resolve_lang(lang)
        if _dictionary(lang) is None:
            base = HUNSPELL_DIR / HUNSPELL_FILES[lang]
            raise DictionaryNotFoundError(
                f"Dizionario mancante: servono {base.name}.dic e {base.name}.aff in {HUNSPELL_DIR}"
            )
        # Words valid in another (installed) language are accepted too: CVs mix IT/EN terms.
        langs = [lang] + [c for c in SUPPORTED_LANGS if c != lang and _dictionary(c)]

        accepted = {w.lower() for w in ignore}
        accepted |= (
            load_user_words() if user_words is None else {w.lower() for w in user_words}
        )
        for name in self._iter_names():
            accepted.update(w.lower() for w in WORD_RE.findall(name))

        issues: list[Issue] = []
        for path, label, text in self._iter_texts():
            seen: set[str] = set()
            for word in worth_words(text):
                key = word.lower()
                if key in seen or key in accepted:
                    continue
                seen.add(key)
                if any(_is_known(code, word) for code in langs):
                    continue
                issues.append(Issue(word, path, label, list(_suggest(lang, word))))
        return issues
