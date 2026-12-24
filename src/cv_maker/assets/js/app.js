"use strict";

const STORE_KEY = "cv-editor-data-v1";
const CEFR = ["", "A1", "A2", "B1", "B2", "C1", "C2", "madrelingua"];
const CONTACT_TYPES = [
    ["phone", "Telefono"], ["email", "E-mail"], ["location", "Città"],
    ["linkedin", "LinkedIn"], ["github", "GitHub"], ["web", "Sito web"], ["generic", "Altro"],
];

const SECTIONS = [
    {
        key: "person", title: "Dati personali", kind: "object", fields: [
            {k: "first_name", label: "Nome"},
            {k: "last_name", label: "Cognome"},
            {k: "title", label: "Titolo professionale", wide: true, ph: "es. Sviluppatrice Web"},
        ]
    },
    {key: "appearance", title: "Foto e aspetto", kind: "custom"},
    {key: "layout", title: "Disposizione sezioni", kind: "custom"},
    {
        key: "contacts", title: "Contatti", kind: "list", item: "Contatto",
        blank: () => ({type: "email", label: "E-mail", value: ""}),
        fields: [
            {k: "type", label: "Tipo", t: "select", options: CONTACT_TYPES},
            {k: "label", label: "Etichetta"},
            {k: "value", label: "Valore", wide: true},
            {k: "url", label: "Link (facoltativo)", wide: true, ph: "https://…"},
        ]
    },
    {
        key: "summary", title: "Profilo professionale", kind: "scalar", t: "textarea", rows: 5,
        hint: "3-4 righe: ruolo, settore, competenze distintive, un risultato concreto."
    },
    {
        key: "experience", title: "Esperienze lavorative", kind: "list", item: "Esperienza",
        blank: () => ({role: "", company: "", location: "", start: "", end: null, description: "", bullets: []}),
        fields: [
            {k: "role", label: "Ruolo", wide: true},
            {k: "company", label: "Azienda"},
            {k: "location", label: "Luogo"},
            {k: "start", label: "Inizio", ph: "03/2022"},
            {k: "end", label: "Fine", t: "end", ph: "vuoto = in corso"},
            {k: "description", label: "Descrizione breve (facoltativa)", t: "textarea", rows: 2, wide: true},
            {
                k: "bullets", label: "Attività e risultati", t: "lines", rows: 4, wide: true,
                hint: "Un punto elenco per riga. Meglio se con un risultato misurabile."
            },
        ]
    },
    {
        key: "projects", title: "Progetti rilevanti", kind: "list", item: "Progetto",
        blank: () => ({name: "", year: "", description: "", technologies: [], url: ""}),
        fields: [
            {k: "name", label: "Nome progetto"},
            {k: "year", label: "Anno"},
            {k: "description", label: "Descrizione", t: "textarea", rows: 3, wide: true},
            {k: "technologies", label: "Tecnologie", t: "csv", wide: true, hint: "Separate da virgola."},
            {k: "url", label: "Link (facoltativo)", wide: true},
        ]
    },
    {
        key: "achievements", title: "Risultati e traguardi", kind: "scalar", t: "lines", rows: 3,
        hint: "Uno per riga."
    },
    {
        key: "hard_skills", title: "Competenze tecniche", kind: "list", item: "Gruppo",
        blank: () => ({category: "", items: []}),
        fields: [
            {k: "category", label: "Categoria", wide: true, ph: "es. Linguaggi"},
            {
                k: "items", label: "Competenze", t: "skills", rows: 4, wide: true,
                hint: "Una per riga. Per una barra di livello: «Python | 80 | Avanzato» (livello 0-100, etichetta facoltativa)."
            },
        ]
    },
    {
        key: "soft_skills", title: "Competenze trasversali", kind: "scalar", t: "lines", rows: 3,
        hint: "Una per riga."
    },
    {
        key: "languages", title: "Lingue", kind: "list", item: "Lingua",
        blank: () => ({name: "", level: "B1"}),
        fields: [
            {k: "name", label: "Lingua"},
            {k: "level", label: "Livello", t: "select", options: CEFR.map(v => [v, v || "—"])},
        ]
    },
    {
        key: "education", title: "Istruzione e formazione", kind: "list", item: "Titolo",
        blank: () => ({degree: "", institution: "", period: "", notes: ""}),
        fields: [
            {k: "degree", label: "Titolo di studio", wide: true},
            {k: "institution", label: "Istituto", wide: true},
            {k: "period", label: "Periodo", ph: "2015 – 2018"},
            {k: "notes", label: "Note"},
        ]
    },
    {
        key: "certifications", title: "Certificazioni", kind: "list", item: "Certificazione",
        blank: () => ({name: "", issuer: "", year: ""}),
        fields: [
            {k: "name", label: "Nome", wide: true},
            {k: "issuer", label: "Ente"},
            {k: "year", label: "Anno"},
        ]
    },
];

const PRIVACY_DEFAULT = "Autorizzo il trattamento dei miei dati personali presenti nel CV ai sensi dell'art. 13 d. lgs. 30 giugno 2003 n. 196 - \"Codice in materia di protezione dei dati personali\" e dell'art. 13 GDPR 679/16 - \"Regolamento europeo sulla protezione dei dati personali\".";

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
}[c]));

let cv = {};
let lastHtml = "";
let templates = {list: [], default: "classico"};

/* ---------- conversione campo <-> valore del JSON ---------- */
function toText(f, v) {
    switch (f.t) {
        case "lines":
            return (v || []).join("\n");
        case "csv":
            return (v || []).join(", ");
        case "skills":
            return (v || []).map(it => typeof it === "string" ? it
                : [it.name, it.level ?? "", it.level_label ?? ""].join(" | ").replace(/( \| )+$/, "")).join("\n");
        default:
            return v ?? "";
    }
}

function fromText(f, text) {
    switch (f.t) {
        case "lines":
            return text.split("\n").map(s => s.trim()).filter(Boolean);
        case "csv":
            return text.split(",").map(s => s.trim()).filter(Boolean);
        case "end":
            return text.trim() || null;
        case "skills":
            return text.split("\n").map(s => s.trim()).filter(Boolean).map(line => {
                const [name, level, label] = line.split("|").map(s => s.trim());
                if (level === undefined || level === "") return name;
                const item = {name, level: /^\d+$/.test(level) ? Number(level) : level};
                if (label) item.level_label = label;
                return item;
            });
        default:
            return text;
    }
}

/* ---------- rendering del form ---------- */
function controlHTML(f, value, attrs) {
    const ph = f.ph ? ` placeholder="${esc(f.ph)}"` : "";
    if (f.t === "select") {
        const cur = value ?? "";
        const opts = f.options.map(([v, l]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(l)}</option>`);
        if (cur && !f.options.some(([v]) => v === cur)) opts.push(`<option value="${esc(cur)}" selected>${esc(cur)}</option>`);
        return `<select ${attrs}>${opts.join("")}</select>`;
    }
    const multiline = ["textarea", "lines", "skills"].includes(f.t);
    const control = multiline
        ? `<textarea rows="${f.rows || 3}" ${attrs}${ph}>${esc(toText(f, value))}</textarea>`
        : `<input type="text" ${attrs}${ph} value="${esc(toText(f, value))}">`;
    // Modalità ortografia: il mirror (sottolineature) deve precedere il controllo (vedi spellMirror)
    return spell.on && attrs.includes("data-sec")
        ? `<div class="spell-wrap"><div class="spell-mirror${multiline ? "" : " line"}" aria-hidden="true"></div>${control}</div>`
        : control;
}

function fieldHTML(f, value, attrs) {
    return `<label class="f${f.wide ? " wide" : ""}"><span>${esc(f.label)}</span>${controlHTML(f, value, attrs)}${f.hint ? `<small>${esc(f.hint)}</small>` : ""}</label>`;
}

function appearanceHTML() {
    const s = cv.settings || {}, th = cv.theme || {};
    const photo = s.photo && s.photo.startsWith("data:") ? s.photo : "";
    const current = s.template || templates.default;
    const templateSelect = templates.list.length > 1
        ? `<label class="f"><span>Template</span><select data-template>${templates.list.map(t =>
            `<option value="${esc(t)}"${t === current ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`
        : "";
    return `${templateSelect}<div class="photo-row">
      ${photo ? `<img src="${photo}" alt="Anteprima foto">` : ""}
      <button type="button" data-act="photo-pick">${photo ? "Cambia foto" : "Carica foto"}</button>
      ${photo ? `<button type="button" data-act="photo-del">Rimuovi</button>` : ""}
      <input id="file-photo" type="file" accept="image/*" hidden>
    </div>
    <div class="grid">
      <label class="color">Colore principale <input type="color" data-theme="navy" value="${esc(th.navy || "#1f3453")}"></label>
      <label class="color">Colore secondario <input type="color" data-theme="mint" value="${esc(th.mint || "#cdeddc")}"></label>
    </div>
    <label class="check"><input type="checkbox" data-privacy-enabled ${cv.privacy?.enabled === false ? "" : "checked"}>
      Mostra l'autorizzazione al trattamento dei dati personali nel footer</label>
    <label class="f"><span>Testo dell'autorizzazione (vuoto = testo standard italiano)</span>
      <textarea rows="3" data-privacy-text placeholder="${esc(PRIVACY_DEFAULT)}">${esc(cv.privacy?.text || "")}</textarea>
      <small>Non è obbligatoria per legge per inviare un CV: usala se ti è richiesta o se la vuoi. Non inserire dati sensibili (salute, ecc.).</small></label>
    <label class="check"><input type="checkbox" data-ats ${s.ats_mode ? "checked" : ""}>
      Versione ATS (colonna singola, senza grafica: più leggibile dai software di selezione)</label>`;
}

/* ---------- disposizione delle sezioni (layout) ---------- */
const DEFAULT_LAYOUT = {
    main: ["summary", "experience", "projects", "achievements"],
    sidebar: ["contacts", "hard_skills", "soft_skills", "languages", "education", "certifications"],
};
const LAYOUT_KEYS = [...DEFAULT_LAYOUT.main, ...DEFAULT_LAYOUT.sidebar];
const LAYOUT_TITLES = Object.fromEntries(
    LAYOUT_KEYS.map(k => [k, (SECTIONS.find(s => s.key === k) || {}).title || k]));
const COLUMNS = [["main", "Colonna principale"], ["sidebar", "Colonna laterale"], ["hidden", "Nascosta"]];

function layoutOf() {
    const l = (cv.layout ||= JSON.parse(JSON.stringify(DEFAULT_LAYOUT)));
    l.main ||= [];
    l.sidebar ||= [];
    return l;
}

const columnOf = key => {
    const l = layoutOf();
    return l.main.includes(key) ? "main" : l.sidebar.includes(key) ? "sidebar" : "hidden";
};

function layoutMove(key, delta) {
    const list = layoutOf()[columnOf(key)];
    if (!list) return;
    const i = list.indexOf(key), j = i + delta;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
}

function layoutSetColumn(key, column) {
    const l = layoutOf();
    l.main = l.main.filter(k => k !== key);
    l.sidebar = l.sidebar.filter(k => k !== key);
    if (column !== "hidden") l[column].push(key);
}

function layoutHTML() {
    const l = layoutOf();
    const hidden = LAYOUT_KEYS.filter(k => !l.main.includes(k) && !l.sidebar.includes(k));
    const row = (key, col, i, n) => `<div class="lay-row">
      <span>${esc(LAYOUT_TITLES[key])}</span>
      <button type="button" data-act="lay-up" data-key="${key}" title="Sposta su" ${col === "hidden" || i === 0 ? "disabled" : ""}>↑</button>
      <button type="button" data-act="lay-down" data-key="${key}" title="Sposta giù" ${col === "hidden" || i === n - 1 ? "disabled" : ""}>↓</button>
      <select data-layout="${key}" aria-label="Colonna di ${esc(LAYOUT_TITLES[key])}">${COLUMNS.map(([v, t]) =>
        `<option value="${v}"${v === col ? " selected" : ""}>${t}</option>`).join("")}</select></div>`;
    return `<p class="hint">Scegli dove mostrare ogni sezione e in che ordine. Le sezioni «Nascoste» non compaiono nel CV.</p>`
        + [["main", l.main], ["sidebar", l.sidebar], ["hidden", hidden]].map(([col, keys]) =>
            keys.map((k, i) => row(k, col, i, keys.length)).join("")).join("");
}

function sectionHTML(sec, open) {
    let body = "";
    if (sec.kind === "object") {
        const obj = cv[sec.key] || {};
        body = `<div class="grid">${sec.fields.map(f => fieldHTML(f, obj[f.k], `data-sec="${sec.key}" data-k="${f.k}"`)).join("")}</div>`;
    } else if (sec.kind === "scalar") {
        if (sec.hint) body += `<p class="hint">${esc(sec.hint)}</p>`;
        body += controlHTML(sec, cv[sec.key], `data-sec="${sec.key}" data-scalar`);
    } else if (sec.kind === "custom") {
        body = sec.key === "layout" ? layoutHTML() : appearanceHTML();
    } else {
        const items = cv[sec.key] || [];
        body = items.map((it, i) => `<div class="card">
        <div class="card-head"><strong>${esc(sec.item)} ${i + 1}</strong>
          <button type="button" data-act="up" data-sec="${sec.key}" data-i="${i}" title="Sposta su" ${i === 0 ? "disabled" : ""}>↑</button>
          <button type="button" data-act="down" data-sec="${sec.key}" data-i="${i}" title="Sposta giù" ${i === items.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" data-act="del" data-sec="${sec.key}" data-i="${i}" title="Elimina">✕</button></div>
        <div class="grid">${sec.fields.map(f => fieldHTML(f, it[f.k], `data-sec="${sec.key}" data-i="${i}" data-k="${f.k}"`)).join("")}</div>
      </div>`).join("");
        body += `<button type="button" class="add" data-act="add" data-sec="${sec.key}">+ Aggiungi ${esc(sec.item.toLowerCase())}</button>`;
    }
    return `<details class="sec" data-open-key="${sec.key}"${open ? " open" : ""}><summary>${esc(sec.title)}</summary><div class="sec-body">${body}</div></details>`;
}

function renderForm() {
    const panel = $("#form");
    const openKeys = new Set([...panel.querySelectorAll("details[open]")].map(d => d.dataset.openKey));
    const first = !panel.children.length;
    panel.innerHTML = SECTIONS.map(s => sectionHTML(s, first ? ["person", "summary"].includes(s.key) : openKeys.has(s.key))).join("")
        + `<div class="sec-body"><button type="button" data-act="reset-example">Ricomincia dall'esempio</button>
       <button type="button" data-act="reset-empty">Svuota tutto</button></div>`;
    afterRenderSpell();
}

/* ---------- eventi del form ---------- */
const fieldOf = el => {
    const sec = SECTIONS.find(s => s.key === el.dataset.sec);
    return sec && (sec.kind === "scalar" ? sec : sec.fields.find(f => f.k === el.dataset.k));
};

$("#form").addEventListener("input", e => {
    const el = e.target;
    if (el.dataset.theme) {
        (cv.theme ||= {})[el.dataset.theme] = el.value;
        return changed();
    }
    if ("template" in el.dataset) {
        (cv.settings ||= {}).template = el.value;
        return changed();
    }
    if ("privacyEnabled" in el.dataset) {
        (cv.privacy ||= {}).enabled = el.checked;
        return changed();
    }
    if ("privacyText" in el.dataset) {
        (cv.privacy ||= {}).text = el.value;
        return changed();
    }
    if ("ats" in el.dataset) {
        (cv.settings ||= {}).ats_mode = el.checked;
        return changed();
    }
    if (!el.dataset.sec) return;
    const f = fieldOf(el);
    if (!f) return;
    const val = fromText(f, el.value);
    if ("scalar" in el.dataset) cv[el.dataset.sec] = val;
    else if (el.dataset.i !== undefined) cv[el.dataset.sec][+el.dataset.i][el.dataset.k] = val;
    else (cv[el.dataset.sec] ||= {})[el.dataset.k] = val;
    changed();
});

$("#form").addEventListener("change", e => {
    const el = e.target;
    if (el.id === "file-photo") return loadPhoto(el.files[0]);
    if (el.dataset.layout) {
        layoutSetColumn(el.dataset.layout, el.value);
        renderForm();
        return changed();
    }
    // Cambio tipo contatto: aggiorna l'etichetta se era quella predefinita
    if (el.dataset.sec === "contacts" && el.dataset.k === "type") {
        const c = cv.contacts[+el.dataset.i];
        const defaults = CONTACT_TYPES.map(t => t[1]);
        if (!c.label || defaults.includes(c.label)) c.label = CONTACT_TYPES.find(t => t[0] === el.value)[1];
        renderForm();
        changed();
    }
});

$("#form").addEventListener("click", e => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const sec = SECTIONS.find(s => s.key === b.dataset.sec), i = +b.dataset.i;
    switch (b.dataset.act) {
        case "add":
            (cv[sec.key] ||= []).push(sec.blank());
            break;
        case "del":
            cv[sec.key].splice(i, 1);
            break;
        case "up":
            [cv[sec.key][i - 1], cv[sec.key][i]] = [cv[sec.key][i], cv[sec.key][i - 1]];
            break;
        case "down":
            [cv[sec.key][i + 1], cv[sec.key][i]] = [cv[sec.key][i], cv[sec.key][i + 1]];
            break;
        case "lay-up":
            layoutMove(b.dataset.key, -1);
            break;
        case "lay-down":
            layoutMove(b.dataset.key, 1);
            break;
        case "photo-pick":
            return $("#file-photo").click();
        case "photo-del":
            delete cv.settings.photo;
            break;
        case "reset-example":
            if (!confirm("Sostituire i dati attuali con l'esempio?")) return;
            return loadExample();
        case "reset-empty":
            if (!confirm("Cancellare tutti i dati inseriti?")) return;
            cv = emptyCv();
            break;
    }
    renderForm();
    changed();
});

/* ---------- foto: ritaglio quadrato + riduzione ---------- */
function loadPhoto(file) {
    if (!file) return;
    const img = new Image();
    img.onload = () => {
        const size = 480, c = document.createElement("canvas");
        c.width = c.height = size;
        const side = Math.min(img.width, img.height);
        c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        (cv.settings ||= {}).photo = c.toDataURL("image/jpeg", 0.85);
        URL.revokeObjectURL(img.src);
        renderForm();
        changed();
    };
    img.onerror = () => alert("Immagine non valida.");
    img.src = URL.createObjectURL(file);
}

/* ---------- stato, salvataggio locale, anteprima ---------- */
function emptyCv() {
    const keep = {settings: {lang: "it", ats_mode: false}, theme: cv.theme, labels: cv.labels, layout: cv.layout};
    return {
        ...keep, person: {}, contacts: [], summary: "", experience: [], projects: [], achievements: [],
        hard_skills: [], soft_skills: [], languages: [], education: [], certifications: []
    };
}

function cleanData() {
    const data = JSON.parse(JSON.stringify(cv));
    delete data._nota;
    const empty = o => Object.values(o).every(v => v === "" || v === null || (Array.isArray(v) && !v.length));
    for (const s of SECTIONS) if (s.kind === "list" && data[s.key]) data[s.key] = data[s.key].filter(it => !empty(it));
    return data;
}

let timer;

function changed() {
    localStorage.setItem(STORE_KEY, JSON.stringify(cv));
    setStatus("Salvato nel browser");
    clearTimeout(timer);
    timer = setTimeout(updatePreview, 350);
}

function setStatus(msg, isError) {
    const s = $("#status");
    s.textContent = msg;
    s.style.color = isError ? "#ffb4b4" : "";
}

async function updatePreview() {
    try {
        const res = await fetch(`/api/preview?ats=${cv.settings?.ats_mode ? "true" : "false"}`, {
            method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(cleanData()),
        });
        if (!res.ok) throw new Error((await res.json()).detail || res.statusText);
        lastHtml = await res.text();
        $("#frame").srcdoc = lastHtml;
    } catch (err) {
        setStatus("Anteprima non disponibile: " + err.message, true);
    }
}

/* Anteprima: iframe larga 794px (A4) scalata per stare nel pannello */
function fitPreview() {
    const frame = $("#frame"), stage = $("#stage"), box = $(".preview");
    const scale = Math.min(1, (box.clientWidth - 24) / 794);
    try {
        frame.style.height = frame.contentDocument.documentElement.scrollHeight + "px";
    } catch (_) {
    }
    stage.style.width = "794px";
    stage.style.transform = `scale(${scale})`;
    stage.style.marginBottom = `${-(frame.offsetHeight * (1 - scale))}px`;
}

$("#frame").addEventListener("load", () => {
    markPreview();
    fitPreview();
});
window.addEventListener("resize", fitPreview);

/* ---------- barra superiore ---------- */
function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], {type}));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
}

const fileBase = () => "cv_" + ((cv.person?.last_name || "").trim().toLowerCase().replace(/\W+/g, "_") || "mio");

$("#btn-save").onclick = () => download(fileBase() + ".json", JSON.stringify(cleanData(), null, 2), "application/json");
$("#btn-html").onclick = () => lastHtml ? download(fileBase() + ".html", lastHtml, "text/html") : setStatus("Anteprima non pronta", true);
$("#btn-pdf").onclick = async e => {
    const btn = e.currentTarget;
    btn.disabled = true;
    setStatus("Creo il PDF…");
    try {
        const res = await fetch(`/api/pdf?ats=${cv.settings?.ats_mode ? "true" : "false"}`, {
            method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(cleanData()),
        });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || res.statusText);
        const a = document.createElement("a");
        a.href = URL.createObjectURL(await res.blob());
        a.download = fileBase() + ".pdf";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        setStatus("PDF creato");
    } catch (err) {
        setStatus("PDF non creato: " + err.message, true);
    } finally {
        btn.disabled = false;
    }
};
$("#btn-print").onclick = () => {
    try {
        $("#frame").contentWindow.print();
    } catch (_) {
        setStatus("Stampa non disponibile", true);
    }
};
/* ---------- controllo ortografico (offline, lato server locale) ---------- */
const IGNORE_KEY = "cv-editor-ignored-words";
const ignoredWords = () => JSON.parse(localStorage.getItem(IGNORE_KEY) || "[]");

/*
 * Modalità ortografia: ogni campo di testo è avvolto in `.spell-wrap`, con un "mirror" dietro
 * (stesso testo, trasparente) in cui le parole errate sono sottolineate in rosso. Il click su una
 * parola sottolineata apre un popover con i suggerimenti. I campi sono identificati da una chiave
 * `sezione|indice|campo`, la stessa per l'elemento del form e per il `path` restituito dal server.
 */
const spell = {on: false, issues: [], words: new Map(), suggestions: new Map(), seq: 0, timer: 0};
const WORD_RE = /\p{L}{2,}/gu;

const pathKey = ([sec, a, b]) =>
    typeof a === "number" ? (b === undefined ? `${sec}||` : `${sec}|${a}|${b}`) : `${sec}||${a ?? ""}`;
const elKey = el => `${el.dataset.sec}|${el.dataset.i ?? ""}|${"scalar" in el.dataset ? "" : el.dataset.k ?? ""}`;
const spellMirror = el => el.previousElementSibling;
const spellControls = () => [...$("#form").querySelectorAll(".spell-wrap > :is(input, textarea)")];

function setSpellIssues(issues) {
    spell.issues = issues;
    spell.words = new Map();
    spell.suggestions = new Map();
    for (const it of issues) {
        const key = pathKey(it.path), word = it.word.toLowerCase();
        if (!spell.words.has(key)) spell.words.set(key, new Set());
        spell.words.get(key).add(word);
        spell.suggestions.set(word, it.suggestions);
    }
}

/* Intervalli [start, end) delle parole errate nel testo corrente del campo. */
function misspelledRanges(el) {
    const words = spell.words.get(elKey(el));
    if (!words) return [];
    return [...el.value.matchAll(WORD_RE)]
        .filter(m => words.has(m[0].toLowerCase()))
        .map(m => [m.index, m.index + m[0].length]);
}

function syncMirror(el) {
    const m = spellMirror(el);
    m.scrollTop = el.scrollTop;
    m.scrollLeft = el.scrollLeft;
    // La scrollbar della textarea restringe il testo: il mirror deve andare a capo allo stesso punto.
    if (el.tagName === "TEXTAREA") m.style.paddingRight = `${9 + el.offsetWidth - el.clientWidth - 2}px`;
}

function refreshMirror(el) {
    const text = el.value;
    let html = "", at = 0;
    for (const [s, e] of misspelledRanges(el)) {
        html += esc(text.slice(at, s)) + `<mark>${esc(text.slice(s, e))}</mark>`;
        at = e;
    }
    spellMirror(el).innerHTML = html + esc(text.slice(at)) + "\n";
    syncMirror(el);
}

/*
 * Sottolinea le parole errate anche nell'anteprima. Agisce solo sul DOM dell'iframe (mai su `lastHtml`):
 * HTML scaricato e PDF restano puliti, e `@media print` toglie la sottolineatura dalla stampa.
 */
function markPreview() {
    const doc = $("#frame").contentDocument;
    if (!doc?.body) return;
    for (const span of doc.querySelectorAll("span.spell-err")) span.replaceWith(doc.createTextNode(span.textContent));
    doc.body.normalize();
    if (!spell.on || !spell.suggestions.size) return;

    if (!doc.getElementById("spell-style")) {
        const style = doc.createElement("style");
        style.id = "spell-style";
        const wave = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='6' height='3' viewBox='0 0 6 3'>"
            + "<path d='M0 2 Q1.5 0 3 2 T6 2' fill='none' stroke='%23d93025' stroke-width='1.2'/></svg>";
        style.textContent = `.spell-err{background:url("${wave}") repeat-x left bottom/6px 3px}`
            + "@media print{.spell-err{background:none}}";
        doc.head.append(style);
    }
    const walker = doc.createTreeWalker(doc.body, doc.defaultView.NodeFilter.SHOW_TEXT);
    const nodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode())
        if (!["SCRIPT", "STYLE"].includes(n.parentElement?.tagName)) nodes.push(n);

    for (const node of nodes) {
        const text = node.nodeValue;
        const hits = [...text.matchAll(WORD_RE)].filter(m => spell.suggestions.has(m[0].toLowerCase()));
        if (!hits.length) continue;
        const frag = doc.createDocumentFragment();
        let at = 0;
        for (const m of hits) {
            frag.append(text.slice(at, m.index));
            const span = doc.createElement("span");
            span.className = "spell-err";
            span.textContent = m[0];
            frag.append(span);
            at = m.index + m[0].length;
        }
        frag.append(text.slice(at));
        node.replaceWith(frag);
    }
}

const refreshMirrors = () => {
    spellControls().forEach(refreshMirror);
    markPreview();
};

function updateSpellButton(state) {
    const btn = $("#btn-spell");
    btn.setAttribute("aria-pressed", String(spell.on));
    btn.textContent = !spell.on ? "Controlla ortografia"
        : state === "checking" ? "Ortografia: controllo…"
            : spell.issues.length ? `Ortografia: ${spell.issues.length} da rivedere` : "Ortografia: tutto ok ✓";
}

async function runSpellcheck() {
    const seq = ++spell.seq;
    updateSpellButton("checking");
    try {
        // Dati non filtrati (gli indici devono coincidere con `cv`) e senza la foto (base64 pesante).
        const data = {...cv, settings: {...cv.settings, photo: undefined}};
        const res = await fetch("/api/spellcheck", {
            method: "POST", headers: {"Content-Type": "application/json"},
            body: JSON.stringify({data, ignore: ignoredWords()}),
        });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || res.statusText);
        const {issues} = await res.json();
        if (seq !== spell.seq || !spell.on) return;  // risposta superata o modalità spenta
        setSpellIssues(issues);
        refreshMirrors();
    } catch (err) {
        setStatus("Controllo ortografico non riuscito: " + err.message, true);
    }
    updateSpellButton();
}

function scheduleSpellcheck(delay = 700) {
    if (!spell.on) return;
    clearTimeout(spell.timer);
    spell.timer = setTimeout(runSpellcheck, delay);
}

/* Chiamata alla fine di renderForm(): ripristina i mirror con gli errori già noti. */
function afterRenderSpell() {
    if (!spell.on) return;
    refreshMirrors();
    scheduleSpellcheck(300);
}

function toggleSpell() {
    spell.on = !spell.on;
    spell.seq++;
    closeSpellPop();
    if (spell.on) {
        setSpellIssues([]);
        renderForm();
        clearTimeout(spell.timer);
        runSpellcheck();
    } else {
        clearTimeout(spell.timer);
        renderForm();
        markPreview();
        updateSpellButton();
    }
}

/* ----- popover con i suggerimenti ----- */
const spellPop = document.createElement("div");
spellPop.className = "spell-pop";
spellPop.hidden = true;
document.body.append(spellPop);
let spellTarget = null;  // {el, start, end}

function closeSpellPop() {
    spellPop.hidden = true;
    spellTarget = null;
}

function openSpellPop(el, index) {
    const [start, end] = misspelledRanges(el)[index];
    const word = el.value.slice(start, end);
    const sugg = spell.suggestions.get(word.toLowerCase()) || [];
    spellTarget = {el, start, end};
    spellPop.innerHTML = `<div class="spell-pop-word">«${esc(word)}» non è nel dizionario</div>
      <div class="spell-pop-sugg">${sugg.length
        ? sugg.map((s, k) => `<button type="button" data-sugg="${k}">${esc(s)}</button>`).join("")
        : "<em>Nessun suggerimento</em>"}</div>
      <div class="spell-pop-actions"><button type="button" data-ignore>Ignora sempre</button></div>`;
    spellPop.hidden = false;

    const rect = spellMirror(el).querySelectorAll("mark")[index].getClientRects()[0];
    const w = spellPop.offsetWidth, h = spellPop.offsetHeight;
    const below = rect.bottom + 6 + h <= window.innerHeight || rect.top - 6 - h < 0;
    spellPop.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - w - 8))}px`;
    spellPop.style.top = `${below ? rect.bottom + 6 : rect.top - 6 - h}px`;
    spellPop.querySelector("button")?.focus({preventScroll: true});
}

function applySuggestion(text) {
    const {el, start, end} = spellTarget;
    const original = el.value.slice(start, end);
    const fixed = original[0] !== original[0].toLowerCase() ? text[0].toUpperCase() + text.slice(1) : text;
    el.setRangeText(fixed, start, end, "end");
    el.dispatchEvent(new Event("input", {bubbles: true}));  // aggiorna `cv` e l'anteprima
    closeSpellPop();
    el.focus();
}

spellPop.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b || !spellTarget) return;
    if ("sugg" in b.dataset) {
        const word = spellTarget.el.value.slice(spellTarget.start, spellTarget.end).toLowerCase();
        return applySuggestion(spell.suggestions.get(word)[+b.dataset.sugg]);
    }
    const {el, start, end} = spellTarget;
    const word = el.value.slice(start, end).toLowerCase();
    localStorage.setItem(IGNORE_KEY, JSON.stringify([...new Set([...ignoredWords(), word])]));
    setSpellIssues(spell.issues.filter(it => it.word.toLowerCase() !== word));
    refreshMirrors();
    updateSpellButton();
    closeSpellPop();
    el.focus();
});

/* Click su una parola sottolineata -> popover; ogni modifica -> mirror subito, ricontrollo dopo. */
$("#form").addEventListener("click", e => {
    const el = e.target;
    if (!spell.on || !el.matches?.(".spell-wrap > :is(input, textarea)")) return;
    if (el.selectionStart !== el.selectionEnd) return closeSpellPop();
    const caret = el.selectionStart;
    const index = misspelledRanges(el).findIndex(([s, end]) => caret >= s && caret <= end);
    index < 0 ? closeSpellPop() : openSpellPop(el, index);
});
$("#form").addEventListener("input", e => {
    if (!spell.on || !e.target.matches?.(".spell-wrap > :is(input, textarea)")) return;
    closeSpellPop();
    refreshMirror(e.target);
    scheduleSpellcheck();
});
$("#form").addEventListener("scroll", e => {
    if (spell.on && e.target.matches?.(".spell-wrap > :is(input, textarea)")) syncMirror(e.target);
}, true);
document.addEventListener("pointerdown", e => {
    if (!spellPop.hidden && !spellPop.contains(e.target)) closeSpellPop();
});
document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !spellPop.hidden) {
        const el = spellTarget?.el;
        closeSpellPop();
        el?.focus();
    }
});
window.addEventListener("scroll", closeSpellPop, true);
window.addEventListener("resize", closeSpellPop);

$("#btn-spell").onclick = toggleSpell;

$("#btn-load").onclick = () => $("#file-json").click();
$("#file-json").onchange = async e => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
        const data = JSON.parse(await file.text());
        if (typeof data !== "object" || Array.isArray(data)) throw new Error("formato non riconosciuto");
        setCv(data);
        setStatus("File caricato");
    } catch (err) {
        alert("Impossibile leggere il file JSON: " + err.message);
    }
};

function setCv(data) {
    cv = data;
    for (const s of SECTIONS) {
        if (s.kind === "list") cv[s.key] ||= [];
        if (s.kind === "object") cv[s.key] ||= {};
    }
    cv.settings ||= {};
    cv.theme ||= {};
    renderForm();
    changed();
}

async function loadExample() {
    setCv(await (await fetch("/api/example")).json());
}

/* Errori JavaScript visibili nella barra in alto (invece di una pagina bianca) */
window.addEventListener("error", e => setStatus("Errore: " + e.message, true));
window.addEventListener("unhandledrejection", e => setStatus("Errore: " + (e.reason?.message || e.reason), true));

/* ---------- avvio ---------- */
(async function init() {
    try {
        const res = await fetch("/api/templates");
        const t = res.ok ? await res.json() : null;
        if (t && Array.isArray(t.templates)) templates = {list: t.templates, default: t.default || "classico"};
    } catch (_) { /* server senza multi-template: si usa il predefinito */
    }
    const saved = localStorage.getItem(STORE_KEY);
    if (saved) {
        try {
            return setCv(JSON.parse(saved));
        } catch (_) {
        }
    }
    await loadExample();
})();
