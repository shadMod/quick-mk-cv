DEFAULT_LABELS = {
    "contacts": "Contatti",
    "summary": "Profilo professionale",
    "experience": "Esperienze lavorative",
    "projects": "Progetti rilevanti",
    "achievements": "Risultati e traguardi",
    "hard_skills": "Competenze tecniche",
    "soft_skills": "Competenze trasversali",
    "languages": "Lingue",
    "education": "Istruzione e formazione",
    "certifications": "Certificazioni",
    "technologies": "Tecnologie",
    "present": "Presente",
}

CEFR = {
    "A1": 17,
    "A2": 33,
    "B1": 50,
    "B2": 67,
    "C1": 83,
    "C2": 100,
    "madrelingua": 100,
}

SECTION_KEYS = (
    "summary",
    "experience",
    "projects",
    "achievements",
    "contacts",
    "hard_skills",
    "soft_skills",
    "languages",
    "education",
    "certifications",
)

DEFAULT_LAYOUT = {
    "main": ["summary", "experience", "projects", "achievements"],
    "sidebar": [
        "contacts",
        "hard_skills",
        "soft_skills",
        "languages",
        "education",
        "certifications",
    ],
}

DEFAULT_PRIVACY_TEXT = (
    "Autorizzo il trattamento dei miei dati personali presenti nel CV ai sensi "
    "dell'art. 13 d. lgs. 30 giugno 2003 n. 196 - \"Codice in materia di protezione "
    'dei dati personali" e dell\'art. 13 GDPR 679/16 - "Regolamento europeo sulla '
    'protezione dei dati personali".'
)

CONTENT_KEYS = {
    "person",
    "summary",
    "experience",
    "projects",
    "achievements",
    "hard_skills",
    "soft_skills",
    "languages",
    "education",
    "certifications",
    "layout",
    "theme",
}
