from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any

Path_ = tuple[str | int, ...]


@dataclass(frozen=True)
class Issue:
    """A word not found in the dictionary."""

    word: str
    path: Path_
    label: str
    suggestions: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        """Return the issue as a dictionary.

        Returns:
            dict[str, Any]: Return the issue as a dictionary.
        """
        return asdict(self)
