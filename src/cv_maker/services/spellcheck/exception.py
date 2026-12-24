class DictionaryNotFoundError(RuntimeError):
    """The Hunspell files (`.dic` + `.aff`) for the requested language are missing."""
