import { getStrings } from '../i18n.js';

// Control panel, reorganised by the question each layer answers (UX spec §7).
// Plain language first, technical name as subtitle; analyst layers live
// under a closed-by-default "Advanced" disclosure. All layers and data are
// preserved — this is presentation only.
// ctx = { lang, activeIds, onToggle(layer,on), onLang(next),
//         searchItems:[{label,sub,lat,lng,zoom,kind}], onSearchSelect(item),
//         onClear() }

const UI = {
  en: {
    brand: 'BYLD', title: 'Madrid plots',
    purpose: 'What can be built, what it sells for, who can build it.',
    search: 'Search a place or plot', searchHint: 'Plots and sites BYLD has pinned — not any address yet.',
    noResults: 'No pinned plot matches. Try a town, e.g. Torrelodones.',
    demos: 'See the process',
    icon: 'ICON · proven', agent: 'AGENT · live', tortosa: 'Tortosa 8 · homeowner (gated)',
    layersOn: (n) => `${n} layer${n === 1 ? '' : 's'} on`, clear: 'Clear',
    advanced: 'Advanced — analyst layers',
    advancedHint: 'Planning detail, constraints, masterplans and scores.',
    mapStyle: 'Map style', legend: 'What this shows',
    show: 'Show map panel', hide: 'Hide map panel', panel: 'Map layers',
    note: 'Click a plot pin for its facts, or any parcel for a buildability check. Planning rules still need the cédula urbanística.',
    sections: {
      plots: 'Plots', build: 'Can I build here?', sell: 'What will it sell for?',
      builders: 'Who can build it?', proof: 'What has BYLD built?',
    },
  },
  es: {
    brand: 'BYLD', title: 'Parcelas en Madrid',
    purpose: 'Qué se puede construir, por cuánto se vende y quién puede construirlo.',
    search: 'Busca un lugar o parcela', searchHint: 'Parcelas y sitios fijados por BYLD — aún no cualquier dirección.',
    noResults: 'Ninguna parcela fijada coincide. Prueba un municipio, p. ej. Torrelodones.',
    demos: 'Ver el proceso',
    icon: 'ICON · probado', agent: 'AGENT · en vivo', tortosa: 'Tortosa 8 · vivienda (con clave)',
    layersOn: (n) => `${n} capa${n === 1 ? '' : 's'} activa${n === 1 ? '' : 's'}`, clear: 'Limpiar',
    advanced: 'Avanzado — capas de análisis',
    advancedHint: 'Detalle urbanístico, afecciones, planes maestros e índices.',
    mapStyle: 'Estilo de mapa', legend: 'Qué muestra',
    show: 'Mostrar panel del mapa', hide: 'Ocultar panel del mapa', panel: 'Capas del mapa',
    note: 'Haz clic en una parcela para ver sus datos, o en cualquier parcela para una comprobación. Las reglas urbanísticas requieren la cédula urbanística.',
    sections: {
      plots: 'Parcelas', build: '¿Puedo construir aquí?', sell: '¿Por cuánto se venderá?',
      builders: '¿Quién puede construirlo?', proof: '¿Qué ha construido BYLD?',
    },
  },
};

// layer id -> [section, plain EN, plain ES, technical subtitle]
const PLAIN = {
  'overlay-sites': ['plots', 'Plots BYLD is studying', 'Parcelas en estudio', 'Study plots + identified sites'],
  'overlay-plotcard': ['plots', 'Check any parcel (click it)', 'Comprobar una parcela (clic)', 'Plot card · buildability checks'],
  'overlay-landclass': ['build', 'Is the land buildable?', '¿Es edificable el suelo?', 'Land classification (clasificación del suelo)'],
  'overlay-cm-zoning': ['build', 'Protected-area limits', 'Límites de espacios protegidos', 'PORN/PRUG zoning'],
  'overlay-flood': ['build', 'Flood risk', 'Riesgo de inundación', 'Flood zones (zonas inundables)'],
  'overlay-water': ['build', 'Rivers and streams', 'Ríos y arroyos', 'Water bodies + setbacks'],
  'overlay-exit-price': ['sell', 'Sold prices nearby', 'Precios de venta cercanos', 'Exit price €/m² · Notariado'],
  'overlay-tx-volume': ['sell', 'How fast homes sell', 'Ritmo de ventas', 'Transaction volume · Notariado'],
  'overlay-pp': ['sell', 'Local incomes', 'Renta local', 'Purchasing power'],
  'overlay-suppliers': ['builders', 'Prefab builders in Spain', 'Constructores prefabricados', 'Suppliers · 222 mapped'],
  'overlay-byld-projects': ['proof', 'ICON + AGENT, Davos', 'ICON + AGENT, Davos', 'BYLD projects · flies to Davos'],
};
const SECTION_ORDER = ['plots', 'build', 'sell', 'builders', 'proof'];

let advancedOpen = false; // closed by default; survives language re-render

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const norm = (s = '') => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function buildPanel(el, layers, ctx) {
  const s = getStrings(ctx.lang);
  const ui = UI[ctx.lang] || UI.en;
  const byId = Object.fromEntries(layers.map((l) => [l.id, l]));
  const baseLayers = layers.filter((l) => l.group === 'base');
  const overlayLayers = layers.filter((l) => l.group !== 'base');
  const advanced = overlayLayers.filter((l) => !PLAIN[l.id]);
  const activeOverlays = overlayLayers.filter((l) => ctx.activeIds.has(l.id)).length;

  const row = (layer) => {
    const plain = PLAIN[layer.id];
    const label = plain ? (ctx.lang === 'es' ? plain[2] : plain[1]) : (s.layers[layer.id]?.label || layer.label);
    const sub = plain ? plain[3] : '';
    const on = ctx.activeIds.has(layer.id);
    const legend = s.layers[layer.id]?.legend || layer.legend;
    return `
      <div class="rowwrap">
        <label class="row">
          <input type="checkbox" data-layer="${layer.id}" ${on ? 'checked' : ''}
            aria-label="${esc(label)}">
          <span class="rowtext"><span class="rowlabel">${esc(label)}</span>
          ${sub ? `<span class="rowsub">${esc(sub)}</span>` : ''}</span>
        </label>
        ${legend ? `<div class="legend" data-legend="${layer.id}" ${on ? '' : 'hidden'}>
          <details><summary>${ui.legend}</summary><div class="legendbody">${legend}</div></details>
        </div>` : ''}
      </div>`;
  };

  el.innerHTML = `
    <div class="phead">
      <div class="ptitle">
        <div class="brand">${ui.brand}</div>
        <h1>${ui.title}</h1>
        <div class="sub">${ui.purpose}</div>
      </div>
      <div class="pbtns">
        <button class="lang" type="button" aria-label="Language / Idioma"
          title="Language / Idioma">${ctx.lang === 'en' ? 'ES' : 'EN'}</button>
        <button class="collapse" type="button" aria-expanded="true"
          aria-label="${ui.hide}" title="${ui.hide}"><span class="collapse-label">${ui.panel}</span></button>
      </div>
    </div>
    <div class="pbody">
      <div class="searchbox">
        <label class="sr-only" for="map-search">${ui.search}</label>
        <input id="map-search" type="search" autocomplete="off"
          placeholder="${ui.search}" aria-describedby="search-hint">
        <div id="search-hint" class="hint">${ui.searchHint}</div>
        <div class="searchresults" role="listbox" hidden></div>
      </div>
      <nav class="demolinks" aria-label="${ui.demos}">
        <span class="demolinks-label">${ui.demos}</span>
        <a href="icon/">${ui.icon}</a><a href="agent/">${ui.agent}</a><a href="tortosa8/">${ui.tortosa}</a>
      </nav>
      <div class="activebar">
        <span aria-live="polite">${ui.layersOn(activeOverlays)}</span>
        ${activeOverlays > 1 ? `<button type="button" class="clear">${ui.clear}</button>` : ''}
      </div>
      ${SECTION_ORDER.map((sec) => {
        const order = Object.keys(PLAIN);
        const items = overlayLayers.filter((l) => PLAIN[l.id]?.[0] === sec)
          .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
        if (!items.length) return '';
        return `<section class="group" aria-label="${esc(ui.sections[sec])}">
          <h2>${ui.sections[sec]}</h2>${items.map(row).join('')}</section>`;
      }).join('')}
      <details class="advanced" ${advancedOpen ? 'open' : ''}>
        <summary>${ui.advanced}<span class="advhint">${ui.advancedHint}</span></summary>
        ${advanced.map(row).join('')}
      </details>
      <div class="basestyle" role="radiogroup" aria-label="${ui.mapStyle}">
        <span>${ui.mapStyle}</span>
        ${baseLayers.map((l) => `
          <label class="basepill">
            <input type="radio" name="base" data-layer="${l.id}"
              ${ctx.activeIds.has(l.id) ? 'checked' : ''}>
            <span>${esc(s.layers[l.id]?.label || l.label)}</span>
          </label>`).join('')}
      </div>
      <div class="note">${ui.note}</div>
    </div>`;

  const stored = localStorage.getItem('byld.collapsed');
  const startCollapsed = stored != null ? stored === '1'
    : window.matchMedia('(max-width: 600px)').matches;
  const collapseBtn = el.querySelector('.collapse');
  const setCollapsed = (c) => {
    el.classList.toggle('collapsed', c);
    collapseBtn.setAttribute('aria-expanded', String(!c));
    collapseBtn.setAttribute('aria-label', c ? ui.show : ui.hide);
    collapseBtn.title = c ? ui.show : ui.hide;
  };
  setCollapsed(startCollapsed);
  collapseBtn.addEventListener('click', () => {
    const c = !el.classList.contains('collapsed');
    localStorage.setItem('byld.collapsed', c ? '1' : '0');
    setCollapsed(c);
  });

  el.querySelector('.lang').addEventListener('click', () =>
    ctx.onLang(ctx.lang === 'en' ? 'es' : 'en'));
  el.querySelector('.clear')?.addEventListener('click', () => ctx.onClear?.());
  el.querySelector('.advanced').addEventListener('toggle', (e) => {
    advancedOpen = e.target.open;
  });

  el.querySelectorAll('input[data-layer]').forEach((input) => {
    input.addEventListener('change', () => {
      const layer = byId[input.dataset.layer];
      if (input.type === 'radio') {
        baseLayers.forEach((l) => ctx.onToggle(l, l.id === layer.id));
      } else {
        ctx.onToggle(layer, input.checked);
        const n = overlayLayers.filter((l) => ctx.activeIds.has(l.id)).length;
        const bar = el.querySelector('.activebar span');
        if (bar) bar.textContent = ui.layersOn(n);
      }
    });
  });

  const input = el.querySelector('#map-search');
  const results = el.querySelector('.searchresults');
  const items = ctx.searchItems || [];
  input.addEventListener('input', () => {
    const q = norm(input.value.trim());
    if (q.length < 2) { results.hidden = true; results.innerHTML = ''; return; }
    const hits = items.filter((i) => norm(`${i.label} ${i.sub}`).includes(q)).slice(0, 8);
    results.innerHTML = hits.length
      ? hits.map((h, i) => `<button type="button" role="option" data-hit="${i}">
          <span>${esc(h.label)}</span><small>${esc(h.sub)}</small></button>`).join('')
      : `<div class="noresults">${ui.noResults}</div>`;
    results.hidden = false;
    results.querySelectorAll('[data-hit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        results.hidden = true;
        input.value = hits[Number(btn.dataset.hit)].label;
        ctx.onSearchSelect?.(hits[Number(btn.dataset.hit)]);
        if (window.matchMedia('(max-width: 600px)').matches) setCollapsed(true);
      });
    });
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') results.querySelector('[data-hit]')?.click();
    if (e.key === 'Escape') { results.hidden = true; input.blur(); }
  });
}

export function setLegendVisible(el, layerId, visible) {
  const legend = el.querySelector(`[data-legend="${layerId}"]`);
  if (legend) legend.hidden = !visible;
}
