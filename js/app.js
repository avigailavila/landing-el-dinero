/* El dinero: una abstracción con consecuencias materiales
   Renderiza la landing a partir de data/ensayo.json (sin dependencias). */
(function () {
  'use strict';

  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return ESCAPES[ch];
    });
  }

  function safeHref(href) {
    const value = String(href == null ? '' : href).trim();
    if (/^#[A-Za-z0-9_-]+$/.test(value)) return value;
    if (/^mailto:[^\s]+$/i.test(value)) return value;
    if (/^https?:\/\//i.test(value)) return value;
    return '#';
  }

  function highlightNumbers(html) {
    const NUM_RE = /(?:\$\s?)?\d+(?:\.\d{3})*(?:,\d+)?(?:\s?(?:%|×))?/g;
    return html
      .split(/(<[^>]+>)/g)
      .map(function (part, index) {
        return index % 2 ? part : part.replace(NUM_RE, '<span class="num">$&</span>');
      })
      .join('');
  }

  function inlineMd(text, options) {
    const opts = options || {};
    let s = escapeHtml(text);
    let out = '';
    let last = 0;
    const urlRe = /https?:\/\/[^\s<]+/g;
    let match;
    while ((match = urlRe.exec(s)) !== null) {
      out += s.slice(last, match.index);
      let url = match[0];
      let tail = '';
      while (/[.,;:!?]+$/.test(url)) {
        tail = url.slice(-1) + tail;
        url = url.slice(0, -1);
      }
      while (url.endsWith(')') && (url.match(/\(/g) || []).length < (url.match(/\)/g) || []).length) {
        tail = ')' + tail;
        url = url.slice(0, -1);
      }
      out += '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + '</a>' + tail;
      last = match.index + match[0].length;
    }
    s = out + s.slice(last);
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    return opts.highlight ? highlightNumbers(s) : s;
  }

  function rosetteSVG(options) {
    const opts = options || {};
    const size = opts.size || 600;
    const petals = opts.petals || 22;
    const c = size / 2;
    const round = function (n) { return Math.round(n * 100) / 100; };
    let shapes = '';
    [0.97, 0.93, 0.86, 0.62, 0.58, 0.34, 0.3, 0.18].forEach(function (r) {
      shapes += '<circle cx="' + c + '" cy="' + c + '" r="' + round(c * r) + '"/>';
    });
    for (let i = 0; i < petals; i++) {
      const angle = (360 / petals) * i;
      shapes += '<ellipse cx="' + c + '" cy="' + c + '" rx="' + round(c * 0.9) + '" ry="' + round(c * 0.23) +
        '" transform="rotate(' + round(angle) + ' ' + c + ' ' + c + ')"/>';
    }
    for (let i = 0; i < petals; i++) {
      const angle = (360 / petals) * (i + 0.5);
      shapes += '<ellipse cx="' + c + '" cy="' + c + '" rx="' + round(c * 0.7) + '" ry="' + round(c * 0.34) +
        '" transform="rotate(' + round(angle) + ' ' + c + ' ' + c + ')"/>';
    }
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1">' +
      '<g>' + shapes + '</g></svg>';
  }

  function brandMarkSVG() {
    let shapes = '<circle cx="20" cy="20" r="17.5"/><circle cx="20" cy="20" r="12.5"/>';
    for (let i = 0; i < 10; i++) {
      shapes += '<ellipse cx="20" cy="20" rx="18" ry="4.6" transform="rotate(' + (i * 18) + ' 20 20)"/>';
    }
    for (let i = 0; i < 10; i++) {
      shapes += '<ellipse cx="20" cy="20" rx="13.5" ry="6.2" transform="rotate(' + (i * 18 + 9) + ' 20 20)"/>';
    }
    return '<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.05">' +
      '<g>' + shapes + '</g></svg>';
  }

  function sealSVG(text) {
    return '<svg class="seal" viewBox="0 0 260 260" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sello de cierre: El dinero, una abstracción con consecuencias materiales">' +
      '<defs><path id="sealArc" d="M 130,130 m -98,0 a 98,98 0 1,1 196,0 a 98,98 0 1,1 -196,0"/></defs>' +
      '<circle class="seal__rim" cx="130" cy="130" r="122"/>' +
      '<circle class="seal__rim2" cx="130" cy="130" r="110"/>' +
      '<g class="seal__ring"><text class="seal__text"><textPath href="#sealArc" startOffset="0" textLength="610" lengthAdjust="spacing">' +
      escapeHtml(text) + '</textPath></text></g>' +
      '<circle class="seal__inner" cx="130" cy="130" r="76"/>' +
      '<text class="seal__monogram" x="130" y="132" text-anchor="middle">AA</text>' +
      '<text class="seal__year" x="130" y="150" text-anchor="middle">MMXXVI</text>' +
      '<path class="seal__rule" d="M 98 161 H 162"/>' +
      '<text class="seal__mini" x="130" y="178" text-anchor="middle">BARCELONA</text>' +
      '</svg>';
  }

  function renderBrandMark() {
    const mark = document.getElementById('brandMark');
    if (mark) mark.innerHTML = brandMarkSVG();
  }

  function renderHero(data) {
    const hero = data.hero;
    const el = document.getElementById('inicio');
    if (!el) return;
    const lines = hero.titleParts.map(function (line, index) {
      return '<span class="hero__line hero__line--' + (index + 1) + '">' + escapeHtml(line) + '</span>';
    }).join('');
    const stats = hero.stats.map(function (stat, index) {
      return '<li class="stat" data-reveal style="--i:' + (index + 1) + '">' +
        '<span class="stat__value">' + escapeHtml(stat.value) + '</span>' +
        '<span class="stat__label">' + escapeHtml(stat.label) + '</span>' +
        '<span class="stat__note">' + escapeHtml(stat.note) + '</span>' +
        '</li>';
    }).join('');
    const primary = hero.ctaPrimary || { label: 'Comenzar lectura', href: '#advertencia' };
    const secondary = hero.ctaSecondary || { label: 'Explorar el índice', href: '#indice' };
    el.innerHTML =
      '<div class="hero__art" aria-hidden="true">' +
        '<div class="hero__rosette hero__rosette--a">' + rosetteSVG({ petals: 22 }) + '</div>' +
        '<div class="hero__rosette hero__rosette--b">' + rosetteSVG({ petals: 18 }) + '</div>' +
      '</div>' +
      '<div class="hero__inner">' +
        '<div class="hero__top" data-reveal>' +
          '<p>' + escapeHtml(hero.eyebrow) + '</p>' +
          '<p class="hero__serial">' + escapeHtml(hero.serial) + '</p>' +
        '</div>' +
        '<div class="hero__main" data-reveal style="--i:1">' +
          '<div class="hero__copy">' +
            '<h1 class="hero__title" id="hero-title">' + lines + '</h1>' +
            '<div class="hero__lede">' +
              '<div>' +
                '<p class="hero__subtitle">' + escapeHtml(hero.subtitle) + '</p>' +
                '<p class="hero__byline">' + escapeHtml(hero.byline) + ' · ' + escapeHtml(hero.place) + '</p>' +
              '</div>' +
              '<div class="hero__cta">' +
                '<a class="btn btn--gold" href="' + safeHref(primary.href) + '">' + escapeHtml(primary.label) + '</a>' +
                '<a class="btn btn--ghost" href="' + safeHref(secondary.href) + '">' + escapeHtml(secondary.label) + '</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<figure class="hero__cover">' +
            '<img class="hero__cover-img" src="assets/img/portada-el-dinero-1152.webp"' +
              ' srcset="assets/img/portada-el-dinero-768.webp 768w, assets/img/portada-el-dinero-1152.webp 1152w, assets/img/portada-el-dinero-1536.webp 1536w"' +
              ' sizes="(min-width: 901px) 700px, 92vw" width="1536" height="1024" fetchpriority="high" decoding="async"' +
              ' alt="Ilustración de portada: una figura que rompe sus cadenas avanza desde una caverna hacia un paisaje de campo y fábricas; a la izquierda, personas encadenadas observan un billete de dólar y, a la derecha, manos con teléfonos móviles arrastran cadenas.">' +
            '<figcaption class="hero__cover-cap"><span>Portada ilustrada</span> · Serie A · N.º 013</figcaption>' +
          '</figure>' +
        '</div>' +
        '<ul class="hero__stats" aria-label="Cifras clave del ensayo">' + stats + '</ul>' +
      '</div>';
  }

  function renderTicker(items) {
    const el = document.getElementById('ticker');
    if (!el) return;
    const list = '<ul class="ticker__list">' + items.map(function (item) {
      return '<li class="ticker__item">' + escapeHtml(item) + '</li>';
    }).join('') + '</ul>';
    const duplicate = list.replace('class="ticker__list"', 'class="ticker__list" aria-hidden="true"');
    el.innerHTML = '<div class="ticker__viewport"><div class="ticker__track">' + list + duplicate + '</div></div>';
  }

  function renderTopNav(data) {
    const nav = document.getElementById('topnav');
    if (!nav) return;
    nav.innerHTML = data.nav.map(function (item) {
      const href = safeHref(item.href);
      return '<a href="' + href + '" data-nav="' + escapeHtml(href) + '">' + escapeHtml(item.label) + '</a>';
    }).join('');
  }

  function renderToc(data) {
    const el = document.getElementById('indice');
    if (!el) return;
    const toc = data.toc;
    const cards = data.sections.map(function (sec, index) {
      const dark = sec.theme === 'dark' ? ' toc-card--dark' : '';
      return '<li data-reveal style="--i:' + (index % 8) + '">' +
        '<a class="toc-card' + dark + '" href="#' + escapeHtml(sec.id) + '">' +
          '<span class="toc-card__num" aria-hidden="true">' + escapeHtml(sec.number) + '</span>' +
          '<span class="toc-card__kicker">' + escapeHtml(sec.kicker) + '</span>' +
          '<span class="toc-card__title">' + inlineMd(sec.title) + '</span>' +
          '<span class="toc-card__go" aria-hidden="true">Leer →</span>' +
        '</a>' +
      '</li>';
    }).join('');
    el.innerHTML =
      '<div class="toc__inner">' +
        '<header class="toc__head">' +
          '<div data-reveal>' +
            '<p class="eyebrow">' + escapeHtml(toc.eyebrow) + '</p>' +
            '<h2 class="toc__title" id="toc-title">' + inlineMd(toc.title) + '</h2>' +
          '</div>' +
          '<div data-reveal style="--i:1">' +
            '<p class="toc__text">' + escapeHtml(toc.text) + '</p>' +
            '<p class="toc__meta">' + escapeHtml(toc.meta) + '</p>' +
          '</div>' +
        '</header>' +
        '<ol class="toc__grid" aria-label="Capítulos y secciones">' + cards + '</ol>' +
      '</div>';
  }

  function renderSheetNav(data) {
    const nav = document.getElementById('sheetNav');
    if (nav) {
      nav.innerHTML = data.sections.map(function (sec) {
        return '<a class="sheet__link" href="#' + escapeHtml(sec.id) + '" data-sheet-link>' +
          '<span class="sheet__link-num">' + escapeHtml(sec.number) + '</span>' +
          '<span>' +
            '<span class="sheet__link-kicker">' + escapeHtml(sec.kicker) + '</span>' +
            '<span class="sheet__link-title">' + inlineMd(sec.title) + '</span>' +
          '</span>' +
        '</a>';
      }).join('');
    }
    const title = document.getElementById('sheet-title');
    if (title && data.toc) title.textContent = data.toc.title;
  }

  function renderRail(data) {
    const rail = document.getElementById('rail');
    if (!rail) return;
    rail.innerHTML = data.sections.map(function (sec) {
      const label = sec.number + ' · ' + sec.nav;
      return '<a class="rail__link" href="#' + escapeHtml(sec.id) + '" data-rail="' + escapeHtml(sec.id) + '" aria-label="' + escapeHtml(label) + '">' +
        '<span class="rail__dot" aria-hidden="true"></span>' +
        '<span class="rail__label" aria-hidden="true">' + escapeHtml(label) + '</span>' +
      '</a>';
    }).join('');
  }

  function renderTable(block, section, revealAttr) {
    const isNumeric = block.headers.map(function (_, col) {
      const cells = block.rows.map(function (row) { return String(row[col] || '').trim(); });
      return cells.length > 0 && cells.every(function (cell) { return /^[+\-−]?\s*\$?\s*\d/.test(cell); });
    });
    const head = block.headers.map(function (header, index) {
      return '<th scope="col"' + (isNumeric[index] ? ' class="is-num"' : '') + '>' + inlineMd(header) + '</th>';
    }).join('');
    const rows = block.rows.map(function (row) {
      return '<tr>' + row.map(function (cell, index) {
        const cls = isNumeric[index] ? ' class="is-num"' : '';
        if (index === 0) return '<th scope="row"' + cls + '>' + inlineMd(cell) + '</th>';
        return '<td' + cls + '>' + inlineMd(cell) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<div class="table-wrap" role="region" aria-label="Tabla de ' + escapeHtml(section.nav) + '" tabindex="0" ' + revealAttr + '>' +
      '<table><thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function renderBlocks(blocks, section) {
    let html = '';
    let j = 0;
    let revealIndex = 0;
    const rev = function () {
      const attr = 'data-reveal style="--i:' + (revealIndex % 6) + '"';
      revealIndex += 1;
      return attr;
    };

    while (j < blocks.length) {
      const block = blocks[j];
      const type = block.type;

      if (type === 'paragraph') {
        const classes = ['prose'];
        if (block.lead) classes.push('prose--lead');
        if (block.dropcap) classes.push('prose--dropcap');
        html += '<p class="' + classes.join(' ') + '" ' + rev() + '>' + inlineMd(block.text) + '</p>';
      } else if (type === 'h3') {
        html += '<h3 class="subhead" ' + rev() + '>' + inlineMd(block.text) + '</h3>';
      } else if (type === 'pullquote') {
        html += '<blockquote class="pullquote" ' + rev() + '><p>' + inlineMd(block.text) + '</p></blockquote>';
      } else if (type === 'table') {
        html += renderTable(block, section, rev());
      } else if (type === 'note') {
        let text = inlineMd(block.text);
        if (block.text.indexOf('Esquema conceptual.') === 0) {
          text = text.replace('Esquema conceptual.', '<strong>Esquema conceptual.</strong>');
        }
        html += '<aside class="note" role="note" ' + rev() + '><p>' + text + '</p></aside>';
      } else if (type === 'kickerline') {
        html += '<p class="kickerline" ' + rev() + '>' + inlineMd(block.text) + '</p>';
      } else if (type === 'compare') {
        const cards = block.items.map(function (item) {
          return '<article class="compare__card compare__card--' + escapeHtml(item.tone) + '">' +
            '<p class="compare__tag">' + escapeHtml(item.tag) + '</p>' +
            '<h3 class="compare__title">' + inlineMd(item.title) + '</h3>' +
            '<ul class="compare__points">' + item.points.map(function (point) {
              return '<li>' + inlineMd(point) + '</li>';
            }).join('') + '</ul>' +
          '</article>';
        }).join('');
        html += '<div class="compare" role="group" aria-label="Comparación de modelos" ' + rev() + '>' + cards + '</div>';
      } else if (type === 'pillars') {
        const cards = block.items.map(function (item) {
          return '<article class="pillar">' +
            '<span class="pillar__num" aria-hidden="true">' + escapeHtml(item.num) + '</span>' +
            '<h3 class="pillar__title">' + inlineMd(item.title) + '</h3>' +
            '<p class="pillar__text">' + inlineMd(item.text) + '</p>' +
          '</article>';
        }).join('');
        html += '<div class="pillars" ' + rev() + '>' + cards + '</div>';
      } else if (type === 'feature') {
        html += '<aside class="feature" ' + rev() + '>' +
          '<div class="feature__art" aria-hidden="true">' + rosetteSVG({ petals: 20 }) + '</div>' +
          '<p class="feature__kicker">' + escapeHtml(block.kicker || '') + '</p>' +
          '<h3 class="feature__title">' + inlineMd(block.title) + '</h3>' +
          '<p class="feature__text">' + inlineMd(block.text) + '</p>' +
        '</aside>';
      } else if (type === 'data-callout') {
        html += '<aside class="datacallout" aria-label="' + escapeHtml(block.title) + '" ' + rev() + '>' +
          '<h3 class="datacallout__title">' + escapeHtml(block.title) + '</h3>' +
          '<p class="datacallout__text">' + inlineMd(block.text, { highlight: true }) + '</p>' +
        '</aside>';
      } else if (type === 'list') {
        html += '<ol class="keylist" ' + rev() + '>' + block.items.map(function (item) {
          return '<li>' + inlineMd(item) + '</li>';
        }).join('') + '</ol>';
      } else if (type === 'finale') {
        html += '<div class="finale" role="group" aria-label="Tesis final" ' + rev() + '>' +
          block.lines.map(function (line) {
            return '<p class="finale__line">' + inlineMd(line) + '</p>';
          }).join('') +
        '</div>';
      } else if (type === 'reference') {
        const refs = [];
        while (j < blocks.length && blocks[j].type === 'reference') {
          refs.push(blocks[j].text);
          j += 1;
        }
        html += '<ol class="refs" ' + rev() + '>' + refs.map(function (ref) {
          return '<li>' + inlineMd(ref) + '</li>';
        }).join('') + '</ol>';
        continue;
      } else if (block.text) {
        html += '<p class="prose" ' + rev() + '>' + inlineMd(block.text) + '</p>';
      }
      j += 1;
    }
    return html;
  }

  function renderSections(data) {
    return data.sections.map(function (sec) {
      const dark = sec.theme === 'dark';
      const id = escapeHtml(sec.id);
      const art = dark ? '<div class="section__art" aria-hidden="true">' + rosetteSVG({ petals: 26 }) + '</div>' : '';
      return '<section class="section' + (dark ? ' section--dark' : '') + '" id="' + id + '" aria-labelledby="' + id + '-title">' +
        art +
        '<div class="section__inner">' +
          '<header class="section__head" data-reveal>' +
            '<div class="section__num" aria-hidden="true">' + escapeHtml(sec.number) + '</div>' +
            '<div class="section__heading">' +
              '<p class="section__kicker">' + escapeHtml(sec.kicker) + '</p>' +
              '<h2 class="section__title" id="' + id + '-title">' + inlineMd(sec.title) + '</h2>' +
            '</div>' +
          '</header>' +
          '<div class="section__body"><div class="section__content">' + renderBlocks(sec.blocks, sec) + '</div></div>' +
        '</div>' +
      '</section>';
    }).join('');
  }

  function renderClosing(data) {
    const closing = data.closing;
    const el = document.getElementById('cierre');
    if (el) {
      el.innerHTML =
        '<div class="closing__inner">' +
          '<div class="closing__copy" data-reveal>' +
            '<p class="eyebrow eyebrow--light">' + escapeHtml(closing.eyebrow) + '</p>' +
            '<h2 class="closing__signature" id="closing-title">' + escapeHtml(closing.signature) + '</h2>' +
            '<p class="closing__motto">' + closing.motto.map(escapeHtml).join('<br>') + '</p>' +
            '<a class="closing__email" href="mailto:' + escapeHtml(closing.email) + '">' + escapeHtml(closing.email) + '</a>' +
            '<p class="closing__note">' + escapeHtml(closing.note) + '</p>' +
          '</div>' +
          '<div class="closing__seal" data-reveal style="--i:1">' + sealSVG(closing.ringText || '') + '</div>' +
        '</div>';
    }
    const footer = document.getElementById('site-footer');
    if (footer && closing.footer) {
      footer.innerHTML =
        '<div class="site-footer__inner">' +
          '<span>' + escapeHtml(closing.footer.left) + '</span>' +
          '<span>' + escapeHtml(closing.footer.center) + '</span>' +
          '<a href="#inicio">' + escapeHtml(closing.footer.right) + '</a>' +
        '</div>';
    }
  }

  function injectJsonLd(data) {
    const meta = data.meta;
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: meta.title,
      description: meta.description,
      author: { '@type': 'Person', name: meta.author },
      datePublished: meta.dateISO,
      inLanguage: meta.lang,
      wordCount: meta.words,
      timeRequired: 'PT' + meta.readingMinutes + 'M',
      articleSection: data.sections.map(function (sec) { return sec.title; })
    };
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(ld);
    document.head.appendChild(script);
  }

  let revealObserver = null;

  function setupReveal() {
    const elements = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]:not(.is-visible)'));
    if (!('IntersectionObserver' in window)) {
      elements.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -7% 0px', threshold: 0.04 });
    }
    elements.forEach(function (el) { revealObserver.observe(el); });
  }

  function setupScroll(data) {
    const bar = document.getElementById('progressBar');
    const sections = data.sections.map(function (sec) {
      return { id: sec.id, el: document.getElementById(sec.id) };
    }).filter(function (item) { return item.el; });
    const tocEl = document.getElementById('indice');
    const articleEl = document.getElementById('ensayo');
    const closingEl = document.getElementById('cierre');
    const heroEl = document.getElementById('inicio');
    const fabEl = document.getElementById('fab');
    const navLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav]'));
    const railLinks = Array.prototype.slice.call(document.querySelectorAll('[data-rail]'));
    let ticking = false;

    function update() {
      ticking = false;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (bar) bar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';

      if (fabEl && heroEl) {
        fabEl.classList.toggle('is-visible', window.scrollY > Math.max(180, heroEl.offsetHeight - window.innerHeight * 0.6));
      }

      const topbarH = parseFloat(getComputedStyle(doc).getPropertyValue('--topbar-h')) || 64;
      const probe = window.scrollY + topbarH + Math.min(window.innerHeight * 0.28, 260);
      const nearTop = window.scrollY < 80;
      const inClosing = closingEl && (window.scrollY + topbarH + 120 >= closingEl.offsetTop);

      let railActive = '';
      if (!nearTop && !inClosing) {
        for (let i = 0; i < sections.length; i++) {
          if (sections[i].el.offsetTop <= probe) railActive = sections[i].id;
        }
      }

      let navHref = '';
      if (tocEl && articleEl && window.scrollY + topbarH + 80 >= tocEl.offsetTop &&
          window.scrollY + topbarH + 80 < articleEl.offsetTop) {
        navHref = '#indice';
      } else if (railActive) {
        navHref = '#' + railActive;
      }

      navLinks.forEach(function (link) {
        const on = link.getAttribute('data-nav') === navHref;
        link.classList.toggle('is-active', on);
        if (on) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      railLinks.forEach(function (link) {
        const on = link.getAttribute('data-rail') === railActive;
        link.classList.toggle('is-active', on);
        if (on) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }

    function requestUpdate() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    window.addEventListener('load', requestUpdate);
    update();
  }

  function setupSheet() {
    const sheet = document.getElementById('sheet');
    const openers = [document.getElementById('fab'), document.getElementById('menuBtn')].filter(Boolean);
    const closeBtn = document.getElementById('sheetClose');
    const sheetPrint = document.getElementById('sheetPrint');
    if (!sheet) return;

    let lastFocus = null;

    function setExpanded(value) {
      openers.forEach(function (btn) { btn.setAttribute('aria-expanded', String(value)); });
    }

    function handleClosed() {
      document.documentElement.classList.remove('sheet-open');
      setExpanded(false);
      if (lastFocus && typeof lastFocus.focus === 'function') {
        lastFocus.focus({ preventScroll: true });
      }
      lastFocus = null;
    }

    function open() {
      lastFocus = document.activeElement;
      if (typeof sheet.showModal === 'function') {
        if (!sheet.open) sheet.showModal();
      } else {
        sheet.setAttribute('open', '');
      }
      document.documentElement.classList.add('sheet-open');
      setExpanded(true);
      window.requestAnimationFrame(function () {
        const first = sheet.querySelector('.sheet__link') || closeBtn;
        if (first) first.focus({ preventScroll: true });
      });
    }

    function close() {
      if (typeof sheet.close === 'function' && sheet.open) {
        sheet.close();
      } else {
        sheet.removeAttribute('open');
        handleClosed();
      }
    }

    openers.forEach(function (btn) { btn.addEventListener('click', open); });
    if (closeBtn) closeBtn.addEventListener('click', close);
    sheet.addEventListener('close', handleClosed);
    sheet.addEventListener('click', function (event) {
      if (event.target === sheet) close();
    });
    sheet.querySelectorAll('[data-sheet-link]').forEach(function (link) {
      link.addEventListener('click', close);
    });
    if (sheetPrint) {
      sheetPrint.addEventListener('click', function () {
        close();
        window.setTimeout(function () { window.print(); }, 160);
      });
    }
  }

  async function init() {
    renderBrandMark();
    const estado = document.getElementById('estado');
    const printBtn = document.getElementById('printBtn');
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

    try {
      const response = await fetch('data/ensayo.json?v=20261227-1', { cache: 'no-cache' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (!data || !Array.isArray(data.sections) || data.sections.length === 0 || !data.hero || !data.meta) {
        throw new Error('El archivo de datos no tiene la estructura esperada.');
      }

      const description = document.querySelector('meta[name="description"]');
      if (description && data.meta.description) description.setAttribute('content', data.meta.description);

      renderHero(data);
      renderTicker(data.ticker || []);
      renderTopNav(data);
      renderToc(data);
      renderSheetNav(data);
      renderRail(data);
      const ensayo = document.getElementById('ensayo');
      if (ensayo) ensayo.innerHTML = renderSections(data);
      renderClosing(data);
      injectJsonLd(data);

      if (estado) estado.hidden = true;
      setupSheet();
      setupReveal();
      setupScroll(data);

      if (location.hash && location.hash.length > 1) {
        const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (target) {
          window.requestAnimationFrame(function () {
            target.scrollIntoView({ behavior: 'instant', block: 'start' });
            setupReveal();
          });
        }
      }

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { window.dispatchEvent(new Event('resize')); });
      }
      document.documentElement.classList.add('ready');
    } catch (error) {
      console.error('No se pudo cargar el ensayo:', error);
      if (estado) {
        estado.hidden = false;
        estado.classList.add('estado--error');
        estado.setAttribute('role', 'alert');
        estado.innerHTML =
          '<strong>No se pudo cargar el ensayo.</strong>' +
          '<span>Sirve esta carpeta por HTTP local (por ejemplo, <code>python3 -m http.server 8792</code>) y recarga la página. ' +
          'El navegador no permite leer <code>data/ensayo.json</code> desde <code>file://</code>.</span>';
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
