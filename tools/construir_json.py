#!/usr/bin/env python3
"""Convierte data/ensayo.md (Markdown con front matter) en data/ensayo.json.

El JSON es la única fuente de datos que consume js/app.js. Cada sección se
descompone en bloques semánticos (párrafo, cita, tabla, tarjetas, etc.) para
que el renderizador no tenga que interpretar Markdown crudo.
"""
from __future__ import annotations

import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "ensayo.md"
OUT = ROOT / "data" / "ensayo.json"

# id, número, etiqueta de navegación, kicker (antetítulo), tema opcional
SECTIONS_META = [
    ("advertencia", "00", "Advertencia inicial", "Punto de partida", None),
    ("dinero-no-es-riqueza", "01", "Dinero y riqueza", "Fundamento", None),
    ("naturaleza-del-dinero", "02", "Confianza y poder", "Naturaleza", None),
    ("marx-y-el-dinero", "03", "Marx y el valor", "Crítica", None),
    ("bancos-crean-dinero", "04", "Crédito bancario", "Mecanismo", None),
    ("interes", "05", "Interés y deuda", "Acumulación", None),
    ("disciplina-social", "06", "Disciplina social", "Poder", None),
    ("inflacion", "07", "Inflación", "Vida material", None),
    ("concentracion-poder", "08", "Concentración de poder", "Crédito", None),
    ("dinero-digital", "09", "Dinero digital", "Control", None),
    ("tesis-jiang", "10", "Tesis de Jiang", "Atención", None),
    ("sociedad-menos-dependiente", "11", "Alternativas", "Transformación", None),
    ("replica-venezolana", "12", "La réplica venezolana", "Dossier Venezuela", "dark"),
    ("conclusion", "13", "Conclusión", "Síntesis", None),
    ("nota-procedencia", "N", "Nota de procedencia", "Método", None),
    ("referencias", "R", "Referencias", "Fuentes", None),
]

PULLQUOTES = {
    "La conclusión se impone: la escasez económica no equivale a la escasez material. La pregunta decisiva es quién posee el derecho efectivo de acceso a los recursos disponibles.",
    "La libertad formal y la capacidad efectiva de ejercerla son dimensiones diferentes. Esta distinción tiene importancia de primer orden para la economía política y para el diseño de políticas de desarrollo social.",
    "Crecimiento sin acumulación productiva propia. Renta colectiva convertida en fortuna privada. Ese es el balance.",
    "Por eso la discusión sobre el dinero no es abstracta. Quien decide a quién se le asignan las divisas decide, en última instancia, quién produce, quién importa, quién acumula y quién trabaja.",
}

SIGNATURE = {"**Avigail Avila**", "¡COMUNA O NADA!", "VENCEREMOS", "avigailavila@gmail.com"}


def parse_table(tbl_lines: list[str]) -> dict:
    rows: list[list[str]] = []
    for i, line in enumerate(tbl_lines):
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if i == 1 and all(re.fullmatch(r":?-{2,}:?", c or "-") for c in cells):
            continue
        rows.append(cells)
    return {"type": "table", "headers": rows[0], "rows": rows[1:]}


def parse_model(text: str) -> dict:
    m = re.match(r"^\*\*Modelo ([AB]):\s*(.+?)\.\*\*\s*(.*)$", text, re.S)
    letter, subtitle, rest = m.group(1), m.group(2).strip(), m.group(3).strip()
    points = []
    for raw in rest.split(";"):
        p = raw.strip().rstrip(".")
        if p:
            points.append(p[0].upper() + p[1:] + ".")
    return {
        "tag": f"Modelo {letter}",
        "title": subtitle[0].upper() + subtitle[1:],
        "tone": "a" if letter == "A" else "b",
        "points": points,
    }


def parse_pillar(text: str, index: int) -> dict:
    m = re.match(r"^\*\*(Primera|Segunda|Tercera):\s*(.+?)\.\*\*\s*(.*)$", text, re.S)
    title = m.group(2).strip()
    title = title[0].upper() + title[1:]
    return {"num": f"0{index}", "title": title, "text": m.group(3).strip()}


def build() -> dict:
    src = SRC.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", src, re.S)
    fm_raw, body = m.group(1), m.group(2)
    fm: dict[str, str] = {}
    for line in fm_raw.splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            fm[k.strip()] = v.strip().strip('"')

    lines = body.splitlines()
    start = next(i for i, l in enumerate(lines) if l.strip() == "### Advertencia inicial")
    lines = lines[start:]

    sections: list[dict] = []
    current: dict | None = None

    def new_section(title: str, is_h3: bool = False) -> None:
        nonlocal current
        idx = len(sections)
        sid, num, nav, kicker, theme = SECTIONS_META[idx]
        if is_h3:
            clean = title
        else:
            mm = re.match(r"^(\d+)\.\s+(.*)$", title)
            if mm:
                num, clean = mm.group(1).zfill(2), mm.group(2)
            else:
                clean = title
        sec = {"id": sid, "number": num, "nav": nav, "kicker": kicker, "title": clean, "blocks": []}
        if theme:
            sec["theme"] = theme
        sections.append(sec)
        current = sec

    i = 0
    while i < len(lines):
        line = lines[i].strip()
        if not line or line == "---":
            i += 1
            continue
        if line.startswith("## ") and not line.startswith("### "):
            new_section(line[3:].strip())
            i += 1
            continue
        if line.startswith("### "):
            title = line[4:].strip()
            if title == "Advertencia inicial":
                new_section(title, is_h3=True)
            else:
                current["blocks"].append({"type": "h3", "text": title})
            i += 1
            continue
        if line.startswith("|"):
            tbl = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                tbl.append(lines[i])
                i += 1
            current["blocks"].append(parse_table(tbl))
            continue
        if line.startswith("- "):
            items = []
            while i < len(lines) and lines[i].strip().startswith("- "):
                items.append(lines[i].strip()[2:].strip())
                i += 1
            current["blocks"].append({"type": "list", "items": items})
            continue
        current["blocks"].append({"type": "paragraph", "text": line})
        i += 1

    # ---- post-proceso semántico ----
    signature_blocks: list[dict] = []
    for sec in sections:
        is_refs = sec["id"] == "referencias"
        blocks = sec["blocks"]
        out: list[dict] = []
        j = 0
        first_para = True
        while j < len(blocks):
            b = blocks[j]
            t = b["type"]
            text = b.get("text", "")

            if t == "paragraph" and text in SIGNATURE:
                signature_blocks.append(b)
                j += 1
                continue
            if is_refs and t == "paragraph":
                out.append({"type": "reference", "text": text})
                j += 1
                continue
            if t == "paragraph" and text.startswith("**Modelo A:"):
                items = [parse_model(blocks[j]["text"]), parse_model(blocks[j + 1]["text"])]
                out.append({"type": "compare", "items": items})
                j += 2
                continue
            if t == "paragraph" and text.startswith("**Primera:"):
                items = [parse_pillar(blocks[j + k]["text"], k + 1) for k in range(3)]
                out.append({"type": "pillars", "items": items})
                j += 3
                continue
            if t == "paragraph" and text.startswith("**Una aplicación concreta:"):
                mm = re.match(r"^\*\*(.+?)\*\*\s*(.*)$", text, re.S)
                title = re.sub(r"^Una aplicación concreta:\s*", "", mm.group(1)).strip().rstrip(".")
                title = title[0].upper() + title[1:]
                out.append({"type": "feature", "kicker": "Aplicación concreta", "title": title, "text": mm.group(2).strip()})
                j += 1
                continue
            if t == "paragraph" and text in PULLQUOTES:
                out.append({"type": "pullquote", "text": text})
                j += 1
                continue
            if t == "paragraph" and text.startswith("El dinero debe estar al servicio de la humanidad."):
                parts = [p.strip() for p in re.split(r"(?<=\.)\s+", text) if p.strip()]
                out.append({"type": "finale", "lines": parts})
                j += 1
                continue
            if t == "paragraph" and text.startswith("*Esquema conceptual."):
                out.append({"type": "note", "text": text.strip("*")})
                j += 1
                continue
            if t == "paragraph" and text == "Determinemos esas dimensiones.":
                out.append({"type": "kickerline", "text": text})
                j += 1
                continue
            if t == "paragraph" and sec["id"] == "replica-venezolana" and text.startswith("El resultado medible es el que Araujo documentó"):
                out.append({"type": "data-callout", "title": "Crecimiento sin acumulación propia", "text": text})
                j += 1
                continue
            if t == "paragraph" and text.startswith("**"):
                # párrafos que abren con negrita: conservar como párrafo normal
                pass
            if t == "paragraph":
                if first_para and not is_refs:
                    b = {"type": "paragraph", "text": text, "lead": True}
                    if sec["id"] == "advertencia":
                        b["dropcap"] = True
                else:
                    b = {"type": "paragraph", "text": text}
                first_para = False
            out.append(b)
            j += 1
        sec["blocks"] = out

    # ---- métricas ----
    words_list: list[str] = []
    for sec in sections:
        words_list.append(sec["title"])
        for b in sec["blocks"]:
            if "text" in b:
                words_list.append(re.sub(r"[*`\[\]()]", "", b["text"]))
            if b["type"] == "list":
                words_list.extend(b["items"])
            if b["type"] == "compare":
                for it in b["items"]:
                    words_list.extend([it["title"], *it["points"]])
            if b["type"] == "pillars":
                for it in b["items"]:
                    words_list.extend([it["title"], it["text"]])
            if b["type"] == "feature":
                words_list.extend([b["title"], b["text"]])
            if b["type"] == "finale":
                words_list.extend(b["lines"])
            if b["type"] == "data-callout":
                words_list.append(b["text"])
            if b["type"] == "table":
                words_list.extend(b["headers"])
                for r in b["rows"]:
                    words_list.extend(r)
    words = len(" ".join(words_list).split())
    minutes = math.ceil(words / 210)

    title = fm["title"]
    subtitle = fm["subtitle"]

    data = {
        "meta": {
            "title": title,
            "shortTitle": "El dinero",
            "subtitle": subtitle,
            "description": "Ensayo de economía política de Avigail Avila: el dinero como institución social, la creación bancaria de crédito, la inflación, el poder financiero y la réplica venezolana de las divisas preferenciales.",
            "author": fm.get("author", "Avigail Avila"),
            "date": fm.get("date", ""),
            "dateISO": "2026-12-26",
            "lang": fm.get("lang", "es"),
            "words": words,
            "readingMinutes": minutes,
            "shareText": "El dinero no es riqueza: es un derecho socialmente reconocido sobre la riqueza.",
        },
        "nav": [
            {"label": "Advertencia", "href": "#advertencia"},
            {"label": "Índice", "href": "#indice"},
            {"label": "Tesis", "href": "#tesis-jiang"},
            {"label": "Venezuela", "href": "#replica-venezolana"},
            {"label": "Fuentes", "href": "#referencias"},
        ],
        "hero": {
            "eyebrow": "Papel de trabajo · Economía política",
            "serial": "Serie A · N.º 013",
            "place": "Barcelona · 26.12.2026",
            "titleParts": ["El dinero:", "Una abstracción", "con consecuencias", "materiales"],
            "subtitle": subtitle,
            "byline": f"Por {fm.get('author', 'Avigail Avila')}",
            "ctaPrimary": {"label": "Comenzar lectura", "href": "#advertencia"},
            "ctaSecondary": {"label": "Explorar el índice", "href": "#indice"},
            "stats": [
                {"value": "3,5×", "label": "creció la industria manufacturera entre 1950 y 1959", "note": "Araujo, 1968"},
                {"value": "17,85%", "label": "pesaban industria y agricultura en 1959 frente al 29,30% de comercio y servicios", "note": "Producto Territorial Bruto"},
                {"value": "$100.000", "label": "un préstamo bancario crea un depósito nuevo; no proviene del ahorro ajeno", "note": "Creación monetaria"},
                {"value": "13", "label": "capítulos para desmontar la anatomía del poder monetario", "note": "Edición completa"},
            ],
        },
        "ticker": [
            "3,5× · la industria manufacturera entre 1950 y 1959",
            "17,85% · industria y agricultura en 1959",
            "29,30% · comercio y servicios en 1959",
            "16% · variación interanual media de la industria (1950–1959)",
            "259.374 $ · una deuda de 100.000 $ al 10% en diez años",
            "100.000 $ · un préstamo crea un depósito nuevo",
            "20 mil millones $ · denuncia Giordani–Betancourt (2012)",
            "259 mil millones $ · fuga denunciada (1998–2013)",
            "100 mil barriles diarios · extracción denunciada (2014)",
            "10 toneladas · sardinas que no alimentan a quien no tiene dinero",
        ],
        "toc": {
            "eyebrow": "Índice",
            "title": "Mapa del ensayo",
            "text": "Trece capítulos, una nota de procedencia y las fuentes. Cada sección puede leerse en orden o consultarse por separado.",
            "meta": "16 piezas · lectura completa de 24 minutos",
        },
        "sections": sections,
        "closing": {
            "eyebrow": "Cierre",
            "signature": fm.get("author", "Avigail Avila"),
            "motto": ["¡COMUNA O NADA!", "VENCEREMOS"],
            "email": "avigailavila@gmail.com",
            "ringText": "EL DINERO · ABSTRACCIÓN CON CONSECUENCIAS MATERIALES · ",
            "footer": {
                "left": "© 2026 Avigail Avila · Barcelona",
                "center": "Papel de trabajo · Economía política",
                "right": "Volver arriba ↑",
            },
            "note": "Documento de trabajo · Barcelona, 26 de diciembre de 2026",
        },
    }
    return data


def main() -> None:
    data = build()
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK -> {OUT.relative_to(ROOT)} ({OUT.stat().st_size} bytes)")
    print(f"palabras: {data['meta']['words']} · minutos: {data['meta']['readingMinutes']}")
    for s in data["sections"]:
        print(f"  {s['number']:>2}  {s['id']:<28} {len(s['blocks']):>2} bloques")
    # control de asteriscos desbalanceados por bloque
    for s in data["sections"]:
        for b in s["blocks"]:
            for field in ("text",):
                txt = b.get(field, "")
                if txt and txt.count("*") % 2 == 1:
                    print("  AVISO asterisco impar:", s["id"], txt[:80])


if __name__ == "__main__":
    main()
