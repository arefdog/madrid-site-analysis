import L from 'leaflet';
import muniUrl from '../../data/madrid-municipios.geojson?url';
import market from '../../data/market-prices.json';
import study from '../../data/study-plots.json';

// Land discount — where is land cheap compared with what finished homes sell for?
//
//   discount  = 1 − (land € per buildable m²) ÷ (finished new-build € per m²)
//
// Towns are coloured by the REQUIRED discount: how far below the finished
// price land must be for a BYLD project to still make its margin there. It
// comes from the residual land value (max land € per buildable m²):
//
//   maxLand = finished × (1 − margin − saleCosts) − buildCost
//
// with defaults calibrated to the study-plot model (land worth €0 at
// €2,950/m² finished — market-prices.json `zeroLand` — and €1,119/m²
// buildable at €4,650/m², plot S). Plots are dots showing their ACTUAL
// discount; a plot works when actual ≥ required.
//
// Lean version: finished prices are new-build ASKING prices from
// market-prices.json (indicative), and plots come from study-plots.json.
// Official transaction prices and live listings plug in later.

const MODEL = { margin: 0.20, saleCosts: 0.142, buildCost: 1942 };

const maxLand = (finished) => Math.max(0, finished * (1 - MODEL.margin - MODEL.saleCosts) - MODEL.buildCost);
const requiredDiscount = (finished) => 1 - maxLand(finished) / finished;

const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
  .replace(/\(.*?\)/g, '').replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

const MARKET = new Map(Object.entries(market.municipalities).map(([k, v]) => [norm(k), { name: k, ...v }]));

// Required-discount colour ramp: low (easy) = deep green → high (hard) = red.
const RAMP = [
  [0.70, '#15803d'], [0.75, '#4ade80'], [0.80, '#facc15'], [0.85, '#fb923c'], [0.90, '#ef4444'], [1.01, '#991b1b'],
];
const rampColor = (d) => RAMP.find(([t]) => d < t)[1];

const eur = (n) => `€${Math.round(n).toLocaleString('en-GB')}`;
const pct = (x) => `${Math.round(x * 100)}%`;

// Study plots inside the Comunidad de Madrid with a price per buildable m².
// Prefer the plot's own modelled sale price ("model, €4,650/m²") — it is
// specific to that street — over the town average.
function plotPoints() {
  return study.plots
    .filter((p) => /\(Madrid\)/.test(p.municipality) && p.eurM2e)
    .map((p) => {
      const own = /€\s?([\d,]+)\s*\/m²/.exec(p.margin || '');
      const town = MARKET.get(norm(p.municipality));
      const finished = own ? Number(own[1].replace(/,/g, '')) : town?.nb;
      if (!finished) return null;
      const actual = 1 - p.eurM2e / finished;
      const required = requiredDiscount(finished);
      return {
        p, finished, actual, required,
        source: own ? 'plot model' : `${town.name.toLowerCase()} new-build average${town.est ? ' (estimate)' : ''}`,
        works: actual >= required,
      };
    })
    .filter(Boolean);
}

function control(state, redraw) {
  const c = L.control({ position: 'bottomright' });
  c.onAdd = () => {
    const el = L.DomUtil.create('div', 'ld-ctl');
    el.innerHTML = `
      <style>
        .ld-ctl{background:#fff;padding:10px 12px;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.2);font:12px/1.4 system-ui,sans-serif;width:230px}
        .ld-ctl b{font-size:13px}.ld-ctl input[type=range]{width:100%}
        .ld-ramp{display:flex;margin:6px 0 2px}.ld-ramp span{flex:1;height:8px}
        .ld-lab{display:flex;justify-content:space-between;color:#666;font-size:10px}
      </style>
      <b>Land discount</b>
      <div style="margin-top:6px">Show plots with discount ≥ <b class="ld-v">${pct(state.min)}</b></div>
      <input type="range" min="0" max="95" step="5" value="${state.min * 100}">
      <label style="display:block;margin-top:4px"><input type="checkbox" ${state.onlyWorks ? 'checked' : ''}> Only plots that still make the margin</label>
      <div style="margin-top:8px;color:#444">Towns: discount land needs to work</div>
      <div class="ld-ramp">${RAMP.map(([, c]) => `<span style="background:${c}"></span>`).join('')}</div>
      <div class="ld-lab"><span>&lt;70% easier</span><span>&gt;90% harder</span></div>
      <div style="margin-top:6px;color:#777;font-size:10px">Model: ${pct(MODEL.margin)} margin, ${pct(MODEL.saleCosts)} sale costs, ${eur(MODEL.buildCost)}/m² build. Finished prices = new-build asking (indicative).</div>`;
    L.DomEvent.disableClickPropagation(el);
    L.DomEvent.disableScrollPropagation(el);
    const range = el.querySelector('input[type=range]');
    range.addEventListener('input', () => {
      state.min = Number(range.value) / 100;
      el.querySelector('.ld-v').textContent = pct(state.min);
      redraw();
    });
    el.querySelector('input[type=checkbox]').addEventListener('change', (e) => {
      state.onlyWorks = e.target.checked;
      redraw();
    });
    return el;
  };
  return c;
}

export default {
  id: 'overlay-land-discount',
  label: 'Land discount',
  group: 'overlay',
  enabled: false,
  create(map) {
    const group = L.layerGroup();
    const state = { min: 0, onlyWorks: false };

    // Towns with a finished price, coloured by required discount (loaded
    // async like the purchasing-power layer, so the toggle stays instant).
    const towns = L.layerGroup().addTo(group);
    fetch(muniUrl).then((r) => r.json()).then((geo) => L.geoJSON(geo, {
      filter: (f) => MARKET.has(norm(f.properties.name)),
      style: (f) => {
        const m = MARKET.get(norm(f.properties.name));
        return { color: '#fff', weight: 1, fillColor: rampColor(requiredDiscount(m.nb)), fillOpacity: 0.45, dashArray: m.est ? '4 3' : null };
      },
      onEachFeature: (f, layer) => {
        const m = MARKET.get(norm(f.properties.name));
        const ml = maxLand(m.nb);
        layer.bindTooltip(`${f.properties.name} · needs ${pct(requiredDiscount(m.nb))} discount`, { sticky: true });
        layer.bindPopup(`
          <b>${f.properties.name}</b><br>
          Finished new-build: <b>${eur(m.nb)}/m²</b>${m.est ? ' <span style="color:#888">(estimate)</span>' : ''}<br>
          Max land price that works: <b>${ml ? `${eur(ml)}/m² buildable` : '€0 — below break-even'}</b><br>
          Land must be <b>≥ ${pct(requiredDiscount(m.nb))}</b> below the finished price.
          ${m.note ? `<div style="color:#b45309;margin-top:4px">${m.note}</div>` : ''}`);
      },
    }).addTo(towns)).then(() => dots.eachLayer((l) => l.bringToFront()));

    const dots = L.layerGroup().addTo(group);
    const points = plotPoints();
    const redraw = () => {
      dots.clearLayers();
      for (const pt of points) {
        if (pt.actual < state.min || (state.onlyWorks && !pt.works)) continue;
        const head = pt.actual - pt.required;
        L.circleMarker(pt.p.marker, {
          radius: 9, color: '#111', weight: 2,
          fillColor: pt.works ? '#16a34a' : '#dc2626', fillOpacity: 0.95,
        })
          .bindTooltip(`${pt.p.id} · ${pct(pt.actual)} discount (needs ${pct(pt.required)})`, { direction: 'top' })
          .bindPopup(`
            <b>${pt.p.name}</b><br>
            Land: <b>${eur(pt.p.eurM2e)}/m² buildable</b><br>
            Finished: <b>${eur(pt.finished)}/m²</b> <span style="color:#888">(${pt.source})</span><br>
            Discount: <b>${pct(pt.actual)}</b> · needs ${pct(pt.required)} →
            <b style="color:${pt.works ? '#16a34a' : '#dc2626'}">${head >= 0 ? '+' : ''}${Math.round(head * 100)} pts ${pt.works ? 'works' : 'short'}</b><br>
            Max land price: ${eur(maxLand(pt.finished))}/m² buildable
            <div style="margin-top:6px"><button class="sr-open" onclick="__byldPlotCard && __byldPlotCard('${pt.p.id}')">Plot card</button></div>`, { maxWidth: 290 })
          .addTo(dots);
      }
    };
    redraw();

    const ctl = control(state, redraw);
    group.on('add', () => ctl.addTo(map));
    group.on('remove', () => ctl.remove());
    return group;
  },
};
