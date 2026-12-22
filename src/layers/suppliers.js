import L from 'leaflet';
import suppliersUrl from '../../data/suppliers-spain.geojson?url';

// Prefab / building-system suppliers serving Spain (245 records, 222 with
// town-level HQ/factory coordinates; compiled Dec 2026 from BYLD sheets +
// external research). Data is fetched lazily as a static asset on first
// activation so the 245 features stay out of the JS bundle.
// Pins are coloured by broad system family; records sharing town coordinates
// are spread on a deterministic spiral so every pin stays clickable.
// Filters: system family / B2B capability. (Public build: BYLD-internal
// supplier status/scores are stripped before publishing — see
// map-publish-tools/sanitize-suppliers-public.mjs in the workspace.)

const FAMILIES = [
  { id: 'timber', label: 'CLT / mass timber', color: '#1b7837', match: /CLT|mass timber|glulam/i },
  { id: 'frame', label: 'Light timber frame', color: '#66a61e', match: /Light timber frame/i },
  { id: 'steel', label: 'Steel modular', color: '#386cb0', match: /Steel modular/i },
  { id: 'concrete', label: 'Concrete / precast', color: '#7f7f7f', match: /Concrete panel|Aerated concrete|3D printed concrete/i },
  { id: 'container', label: 'Container / capsule', color: '#e7298a', match: /container|ADU|capsule/i },
  { id: 'panel', label: 'SIP / envelope / pods', color: '#fdbf6f', match: /SIP|Envelope-only|pods/i },
  { id: 'natural', label: 'Natural materials', color: '#a6761d', match: /Straw|Hemp|Cork|Bamboo|Earth/i },
  { id: 'other-mat', label: 'Other materials', color: '#984ea3', match: /Ceramic|Aluminium|Glass|Composite|Recycled/i },
  { id: 'foreign', label: 'Foreign, serving Spain', color: '#e41a1c', match: /Foreign/i },
  { id: 'other', label: 'Other / hybrid / tiny', color: '#333333', match: /.*/ },
];

const familyOf = (cat = '') => FAMILIES.find((f) => f.match.test(cat));
const isB2B = (v = '') => /B2B|developer|professional|promoter/i.test(v);

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function popup(p) {
  const fam = familyOf(p.category);
  const links = [];
  if (p.url && /^https?:\/\//.test(p.url)) {
    links.push(`<a href="${esc(p.url)}" target="_blank" rel="noopener">Website</a>`);
  }
  if (p.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) {
    links.push(`<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`);
  }
  return `<div class="pop-verdict ok">${esc(p.name)}<small>Prefab builder serving Spain · verify scope before relying</small></div>`
    + `<span style="color:${fam.color}">●</span> ${esc(p.category)} <span class="ev ev-estimate">Dataset record</span><br>`
    + (p.material_system ? `System: ${esc(p.material_system)}<br>` : '')
    + (p.hq_factory ? `HQ/factory: ${esc(p.hq_factory)}<br>` : '')
    + (p.scope ? `Scope: ${esc(p.scope)}<br>` : '')
    + `${esc(p.b2b_b2c || '')}`
    + (links.length ? `<br>${links.join(' · ')}` : '')
    + '';
}

export default {
  id: 'overlay-suppliers',
  label: 'Suppliers (Spain)',
  group: 'overlay',
  enabled: false,
  create(map) {
    const group = L.layerGroup();
    const state = { family: 'all', b2b: 'all' };
    let features = null;
    let control = null;

    function render() {
      group.clearLayers();
      if (!features) return;
      const shown = features.filter((f) => {
        const p = f.properties;
        if (state.family !== 'all' && familyOf(p.category).id !== state.family) return false;
        if (state.b2b === 'b2b' && !isB2B(p.b2b_b2c)) return false;
        if (state.b2b === 'b2c' && isB2B(p.b2b_b2c)) return false;
        return true;
      });
      // Spiral-jitter pins that share town coordinates.
      const seen = new Map();
      shown.forEach((f) => {
        const [lng, lat] = f.geometry.coordinates;
        const key = `${lng.toFixed(4)},${lat.toFixed(4)}`;
        const n = seen.get(key) || 0;
        seen.set(key, n + 1);
        const r = n === 0 ? 0 : 0.012 * Math.sqrt(n);
        const a = n * 2.39996; // golden angle
        const fam = familyOf(f.properties.category);
        L.circleMarker([lat + r * Math.sin(a), lng + r * Math.cos(a)], {
          radius: 6, weight: 1.2, color: '#fff',
          fillColor: fam.color, fillOpacity: 0.9,
        }).bindPopup(popup(f.properties), { maxWidth: 320 }).addTo(group);
      });
      const countEl = control?.getContainer()?.querySelector('[data-supplier-count]');
      if (countEl) countEl.textContent = `${shown.length} shown · 222 mapped of 245`;
    }

    function buildControl() {
      const ctl = L.control({ position: 'bottomright' });
      ctl.onAdd = () => {
        const div = L.DomUtil.create('div', 'leaflet-bar');
        div.style.cssText = 'background:#fff;padding:12px 14px;font:12.5px/1.6 "Helvetica Neue",Helvetica,Arial,sans-serif;color:#0a0a0a;max-width:240px;border-radius:14px';
        div.innerHTML = `<b>Who can build it?</b> <span data-supplier-count style="color:#5f5f5f"></span><br>`
          + `<label>System <select data-f="family"><option value="all">All</option>`
          + FAMILIES.map((f) => `<option value="${f.id}">${f.label}</option>`).join('')
          + `</select></label><br>`
          + `<label>Channel <select data-f="b2b"><option value="all">All</option>`
          + `<option value="b2b">B2B capable</option><option value="b2c">B2C only</option></select></label><br>`
          + `<div style="margin-top:4px">`
          + FAMILIES.map((f) => `<span style="color:${f.color}">●</span> ${f.label}`).join('<br>')
          + `</div>`;
        L.DomEvent.disableClickPropagation(div);
        div.querySelectorAll('select').forEach((sel) => {
          sel.addEventListener('change', () => { state[sel.dataset.f] = sel.value; render(); });
        });
        return div;
      };
      return ctl;
    }

    group.on('add', () => {
      if (!control) control = buildControl();
      control.addTo(map);
      if (!features) {
        fetch(suppliersUrl)
          .then((r) => r.json())
          .then((geo) => {
            features = geo.features.filter((f) => f.geometry?.coordinates);
            render();
          })
          .catch((e) => console.warn('[suppliers]', e.message));
      } else {
        render();
      }
    });
    group.on('remove', () => { if (control) map.removeControl(control); });

    return group;
  },
};
