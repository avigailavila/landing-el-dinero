# El dinero: una abstracción con consecuencias materiales

Ensayo de economía política de **Avigail Avila** (Barcelona, 26 de diciembre de 2026), publicado como landing page editorial.

**Sitio:** https://avigailavila.github.io/landing-el-dinero/

## Contenido

| Archivo | Papel |
|---|---|
| `index.html` | Cascarón semántico de la página. |
| `data/ensayo.json` | Fuente única de contenido: hero, índice, 13 capítulos, nota, referencias y cierre. |
| `data/ensayo.md` | Ensayo fuente en Markdown. |
| `tools/construir_json.py` | Genera `data/ensayo.json` a partir de `data/ensayo.md`. |
| `css/estilos.css` | Hoja de estilos (tema «billete grabado + revista editorial», responsive e impresión A4). |
| `js/app.js` | Renderiza la página desde el JSON e implementa la interacción, sin dependencias externas. |

## Ejecución local

El navegador bloquea `fetch('data/ensayo.json')` bajo `file://`, así que sirve la carpeta por HTTP:

```bash
python3 -m http.server 8792 --bind 127.0.0.1
```

Y abre http://127.0.0.1:8792/.

Si editas `data/ensayo.md`, regenera el JSON:

```bash
python3 tools/construir_json.py
```

## Créditos

Texto y edición: Avigail Avila. Tipografías: Fraunces, Newsreader e IBM Plex Mono (Google Fonts).
