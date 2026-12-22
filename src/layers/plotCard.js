import L from 'leaflet';
import { SOURCES } from '../config.js';
import { parseGmlRings } from './sites.js';
import { onMapTap } from './util/mapTap.js';
import zoningUrl from '../../data/cm-protected-zonification.json?url';
import market from '../../data/market-prices.json';
import study from '../../data/study-plots.json';

const STUDY = Object.fromEntries(study.plots.map((p) => [p.id, p]));
const eur = (n) => (n == null ? '—' : `€${Number(n).toLocaleString('en-GB')}`);

// Plot card: click any parcel and get one buildability verdict.
//
// Runs every screening check in parallel against public services and shows the
// result as a traffic-light checklist in a side panel:
//   cadastre (ref, address, plot area)   — Catastro OVC + INSPIRE CP WFS
//   existing building (empty / built)    — Catastro INSPIRE BU WFS
//   land class (urbano / …)              — SIU ArcGIS identify
//   flood zone                           — SNCZI WMS GetFeatureInfo
//   protected area (+ distance)          — vendored CM PORN/PRUG zonification
//   slope across the plot                — Open-Meteo (Copernicus DEM), EU-DEM fallback
//   market (new-build €/m²)              — data/market-prices.json
// Every check degrades to "unknown" on failure — the card never blocks.
// The planning rules (edificabilidad, height, units) are NOT in any public
// dataset: the card says so and points to the cédula urbanística.

const G = 'ok', A = 'warn', R = 'bad', U = 'unknown';
const ICON = { [G]: '●', [A]: '●', [R]: '●', [U]: '○' };

// ---------- geometry helpers ----------
const toRad = (d) => (d * Math.PI) / 180;
function dist(a, b) { // metres between [lat,lng]
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
function ringArea(ring) { // m², local equirectangular projection
  const lat0 = toRad(ring[0][0]);
  const pts = ring.map(([la, ln]) => [toRad(ln) * 6371000 * Math.cos(lat0), toRad(la) * 6371000]);
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    s += x1 * y2 - x2 * y1;
  }
  return Math.abs(s) / 2;
}
function centroid(ring) {
  const n = ring.length;
  return [ring.reduce((s, p) => s + p[0], 0) / n, ring.reduce((s, p) => s + p[1], 0) / n];
}
function inRing(pt, ring) { // ring in [lng,lat] GeoJSON order
  const [y, x] = pt;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function polygonsOf(geom) {
  if (geom.type === 'Polygon') return [geom.coordinates];
  if (geom.type === 'MultiPolygon') return geom.coordinates;
  return [];
}
const norm = (s) => String(s || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/Ñ/g, 'N').trim();

// ---------- checks ----------
async function cadastreAt(lat, lng) {
  const url = SOURCES.cadastreByCoord.replace('{x}', lng.toFixed(7)).replace('{y}', lat.toFixed(7));
  const xml = await (await fetch(url)).text();
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  const t = (tag) => doc.getElementsByTagName(tag)[0]?.textContent?.trim() || '';
  if (t('des')) return null;
  return { rc: t('pc1') + t('pc2'), address: t('ldt') };
}

async function parcelGeometry(rc) {
  const gml = await (await fetch(SOURCES.cadastreParcelWfs.replace('{rc}', rc))).text();
  const rings = parseGmlRings(gml);
  const m = gml.match(/areaValue[^>]*>([\d.]+)</);
  const area = m ? Number(m[1]) : rings[0] ? ringArea(rings[0]) : null;
  return { rings, area };
}

async function buildingCheck(rc) {
  const url = `https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&version=2.0.0&request=GetFeature&STOREDQUERY_ID=GetBuildingByParcel&srsName=EPSG::4326&refcat=${rc}`;
  const gml = await (await fetch(url)).text();
  if (/ExceptionReport|ows:Exception/i.test(gml)) throw new Error('BU service error');
  const floors = [...gml.matchAll(/numberOfFloorsAboveGround[^>]*>(\d+)</g)].map((m) => Number(m[1]));
  const uses = [...gml.matchAll(/currentUse[^>]*>([^<]+)</g)].map((m) => m[1].replace(/^\d_/, ''));
  const years = [...gml.matchAll(/<bu-core2d:beginning>(\d{4})/g)].map((m) => Number(m[1]));
  const builtArea = [...gml.matchAll(/<bu-ext2d:value[^>]*>([\d.]+)</g)].map((m) => Number(m[1]));
  if (!floors.length && !uses.length) {
    return { level: G, text: 'Empty — no building in cadastre', detail: 'Solar sin edificar' };
  }
  const maxF = floors.length ? Math.max(...floors) : null;
  const year = years.length ? Math.min(...years) : null;
  const sqm = builtArea.length ? builtArea.reduce((a, b) => a + b, 0) : null;
  const old = year && year < 1980;
  return {
    level: A,
    text: `Built: ${maxF != null ? `${maxF} floor${maxF === 1 ? '' : 's'}` : 'building'}${year ? `, ${year}` : ''}`,
    detail: `${uses[0] ? `${uses[0]}. ` : ''}${sqm ? `~${Math.round(sqm)} m² built. ` : ''}${old ? 'Older stock — demolition likely; check heritage catalogue.' : 'Demolition or reuse needed.'}`,
  };
}

async function landClassCheck(lat, lng) {
  const s = SOURCES.arcgis.landClass;
  const d = 0.0009;
  const p = new URLSearchParams({
    f: 'json', geometry: `${lng},${lat}`, geometryType: 'esriGeometryPoint', sr: '4326',
    layers: 'top:0', tolerance: '3',
    mapExtent: [lng - d, lat - d, lng + d, lat + d].join(','), imageDisplay: '256,256,96', returnGeometry: 'false',
  });
  const data = await (await fetch(`${s.url}/identify?${p}`)).json();
  const attrs = data?.results?.[0]?.attributes;
  const cls = attrs ? String(attrs[s.classField] ?? Object.values(attrs).find((v) => /URBAN|RUSTIC|NO URB/i.test(String(v))) ?? '').toUpperCase() : '';
  if (!cls) return { level: U, text: 'Land class not found', detail: 'Check the land classification layer.' };
  if (/NO URBANIZABLE|RUSTICO|RÚSTICO/.test(cls)) return { level: R, text: cls.toLowerCase(), detail: 'Not buildable for housing (rústico / no urbanizable).' };
  if (/URBANO/.test(cls) && !/URBANIZABLE/.test(cls)) return { level: G, text: 'Suelo urbano', detail: 'Municipal-level class. Consolidado vs no consolidado needs the cédula.' };
  if (/URBANIZABLE/.test(cls)) return { level: A, text: cls.toLowerCase(), detail: 'Future development land — reparcelación/urbanisation likely pending.' };
  return { level: R, text: cls.toLowerCase(), detail: 'Not buildable for housing (rústico / no urbanizable).' };
}

async function floodCheck(lat, lng) {
  const w = SOURCES.wms.floodZones;
  // Query each return period separately (fluvial + coastal) so the card can
  // tell a 1-in-100-year zone (strong restrictions) from 500-year-only.
  const LAYERS = ['NZ.Flood.FluvialT100', 'NZ.Flood.FluvialT500', 'NZ.Flood.MarinaT100', 'NZ.Flood.MarinaT500'];
  const d = 0.0005;
  const p = new URLSearchParams({
    SERVICE: 'WMS', VERSION: '1.3.0', REQUEST: 'GetFeatureInfo', LAYERS: LAYERS.join(','), QUERY_LAYERS: LAYERS.join(','),
    CRS: 'EPSG:4326', BBOX: [lat - d, lng - d, lat + d, lng + d].join(','), WIDTH: '101', HEIGHT: '101',
    I: '50', J: '50', INFO_FORMAT: 'text/plain', FEATURE_COUNT: '10', STYLES: '',
  });
  const res = await fetch(`${w.url}?${p}`);
  if (!res.ok) throw new Error(`SNCZI ${res.status}`);
  const txt = await res.text();
  if (/Exception/i.test(txt)) throw new Error('SNCZI exception');
  // Raster bands report GRAY_INDEX per layer. Observed coding:
  //   >0…<999 modelled water depth (m) · 0 no water · 999 studied reach, dry · ±3.4e38 no data
  const val = {};
  for (const m of txt.matchAll(/:(Fluvial|Marina)(T\d+)[^']*'[\s\S]*?GRAY_INDEX\s*=\s*(-?[\d.]+(?:E[+-]?\d+)?)/gi)) {
    const v = Number(m[3]);
    val[`${m[1]}${m[2]}`.toLowerCase()] = v > 0.01 && v < 999 ? v : v === 999 ? 'dry' : null; // 0 = no water (coastal layers return 0 inland)
  }
  if (!Object.keys(val).length) throw new Error('no flood data returned');
  const depth = (k) => (typeof val[k] === 'number' ? val[k] : null);
  const f100 = depth('fluvialt100'), f500 = depth('fluvialt500');
  const m100 = depth('marinat100'), m500 = depth('marinat500');
  const src = 'SNCZI hazard maps (RD 903/2010, by the basin authority). Point check at plot centre — overlap at the edges may differ.';
  if (f100 != null || m100 != null) {
    const parts = [f100 != null && `river ~${f100.toFixed(1)} m`, m100 != null && `coastal ~${m100.toFixed(1)} m`].filter(Boolean).join(', ');
    return { level: R, text: `1-in-100-year flood zone (${parts})`, detail: `Zona inundable T100: new housing heavily restricted (RDPH art. 9 bis–ter and regional rules). ${src}` };
  }
  if (f500 != null || m500 != null) {
    const parts = [f500 != null && `river ~${f500.toFixed(1)} m`, m500 != null && `coastal ~${m500.toFixed(1)} m`].filter(Boolean).join(', ');
    return { level: A, text: `1-in-500-year flood zone only (${parts})`, detail: `Low-probability zone: usually buildable with conditions (raised ground floor, no basements, flood-risk statement); some regions are stricter. Ask the water authority. ${src}` };
  }
  if (Object.values(val).includes('dry')) {
    return { level: G, text: 'No flood zone', detail: 'Inside a studied reach but outside the 100- and 500-year zones.' };
  }
  return { level: G, text: 'No flood zone mapped', detail: 'No SNCZI study here (usually away from rivers and coast). Check the Water Bodies layer for nearby streams.' };
}

let zoningCache = null;
async function loadZoning() {
  if (!zoningCache) zoningCache = await (await fetch(zoningUrl)).json();
  return zoningCache;
}

async function protectedCheck(pts) {
  const zoning = await loadZoning();
  let nearest = Infinity;
  let nearestZone = null;
  for (const f of zoning.features) {
    for (const poly of polygonsOf(f.geometry)) {
      const outer = poly[0];
      for (const pt of pts) {
        if (inRing(pt, outer)) {
          const tier = f.properties.tier;
          return {
            level: tier <= 2 ? R : A,
            text: `Inside ${f.properties.parkName}`,
            detail: `${f.properties.ds} ${tier <= 2 ? 'No building allowed.' : 'Regulated by the park plan — check allowed uses.'}`,
          };
        }
      }
      for (const [ln, la] of outer) {
        const dm = dist(pts[0], [la, ln]);
        if (dm < nearest) { nearest = dm; nearestZone = f.properties; }
      }
    }
  }
  if (nearest < 250) {
    return { level: A, text: `~${Math.round(nearest / 10) * 10} m from protected zone`, detail: `${nearestZone.parkName} (${nearestZone.ds}). Expect landscape conditions and scrutiny.` };
  }
  return { level: G, text: 'Not in a protected area', detail: `Nearest regional park zone ~${nearest < 1e6 ? `${(nearest / 1000).toFixed(1)} km` : 'far'} away (Comunidad de Madrid data only).` };
}

async function slopeCheck(rings, c) {
  // The public terrain models are 25–90 m grids, so sampling plot corners a
  // few metres apart produces cell-edge artefacts. Instead read the local
  // terrain gradient from points 60 m N/S/E/W of the plot centre.
  void rings;
  const R_M = 60;
  const dLat = R_M / 111320;
  const dLng = R_M / (111320 * Math.cos(toRad(c[0])));
  const pts = [c, [c[0] + dLat, c[1]], [c[0] - dLat, c[1]], [c[0], c[1] + dLng], [c[0], c[1] - dLng]];
  // Open-Meteo elevation (Copernicus DEM, CORS-enabled, batch); fall back to
  // the map's EU-DEM service, which blocks some origins.
  let z = [];
  try {
    const om = `https://api.open-meteo.com/v1/elevation?latitude=${pts.map((p) => p[0].toFixed(5)).join(',')}&longitude=${pts.map((p) => p[1].toFixed(5)).join(',')}`;
    z = (await (await fetch(om)).json())?.elevation || [];
  } catch {
    const url = SOURCES.elevation.replace('{lat},{lng}', pts.map((p) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`).join('|'));
    const data = await (await fetch(url)).json();
    z = (data?.results || []).map((r) => r.elevation);
  }
  if (z.length !== pts.length || z.some((v) => v == null)) throw new Error('no elevation');
  const gNS = (z[1] - z[2]) / (2 * R_M);
  const gEW = (z[3] - z[4]) / (2 * R_M);
  const pct = Math.hypot(gNS, gEW) * 100;
  const level = pct < 10 ? G : pct < 20 ? A : R;
  return {
    level,
    text: `~${pct.toFixed(0)}% terrain slope, ${Math.round(z[0])} m a.s.l.`,
    detail: `${level === G ? 'Flat enough for standard modules.' : level === A ? 'Stepped or split-level design; retaining and crane access cost extra.' : 'Steep — heavy groundworks, hard module delivery.'} Coarse terrain model (25–90 m): indicative only on small plots.`,
  };
}

function marketCheck(address) {
  const m = address.match(/\(([^)]+)\)\s*$/);
  const head = address.replace(/\s*\([^)]*\)\s*$/, '');
  const th = market._thresholds;
  const entries = Object.entries(market.municipalities);
  const hit = entries.find(([name]) => norm(head).endsWith(norm(name)));
  if (!hit) {
    return { level: U, text: 'No market data for this town', detail: `${m ? `${m[1]}. ` : ''}Add it to data/market-prices.json.` };
  }
  const [name, d] = hit;
  const level = d.nb >= th.green ? G : d.nb >= th.amber ? A : R;
  const fmt = d.nb.toLocaleString('en-GB');
  const msg = level === G ? 'Strong enough to leave a real land budget.'
    : level === A ? 'Thin land budget — only cheap plots work.'
      : d.nb < th.zeroLand ? 'Below break-even — land is worth nothing to BYLD.' : 'Too weak for BYLD margins.';
  return { level, text: `New-build ~€${fmt}/m²${d.est ? ' (est.)' : ''}`, detail: `${name.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase())}: ${msg}${d.note ? ` ${d.note}.` : ''}` };
}

// ---------- verdict + render ----------
function verdict(rows) {
  const levels = rows.map((r) => r.level);
  if (levels.includes(R)) return { level: R, text: 'Not buildable as-is — a deal-breaker found' };
  const warns = levels.filter((l) => l === A).length;
  const unknowns = levels.filter((l) => l === U).length;
  if (warns) return { level: A, text: `Buildable with conditions — ${warns} point${warns > 1 ? 's' : ''} to check` };
  if (unknowns) return { level: A, text: 'Not yet assessed — some checks could not run' };
  return { level: G, text: 'Looks buildable — worth a planning certificate (cédula urbanística)' };
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function studyHtml(sp) {
  if (!sp || sp.adhoc) return '';
  return `<div class="pc-study">
    <div class="pc-study-h">Study plot ${esc(sp.id)} · ${sp.tier === 1 ? 'Top 5' : 'Second tier'}</div>
    <div>${esc(sp.name)}</div>
    <div class="pc-study-g">
      <span>Asking</span><b>${sp.price ? eur(sp.price) : 'on request'} <span class="ev ev-claim">Listing claim</span></b>
      <span>Plot</span><b>${sp.plotM2 ? `${sp.plotM2.toLocaleString('en-GB')} m²` : '—'}</b>
      <span>Buildable</span><b>${esc(sp.m2e)}</b>
      <span>€/m² buildable</span><b>${sp.eurM2e ? eur(sp.eurM2e) : '—'} vs max ${eur(sp.rlv)}</b>
      <span>Margin on GDV</span><b>${esc(sp.margin)} <span class="ev ev-estimate">BYLD estimate</span></b>
    </div>
    <div class="pc-detail">${esc(sp.caveat)}</div>
    <a href="${sp.url}" target="_blank" rel="noopener">Open listing ↗</a>
    ${sp.rc ? '' : '<div class="pc-detail"><i>Pin is approximate — the checks below are for the parcel under the pin, not necessarily the plot for sale.</i></div>'}
  </div>`;
}

function render(el, state) {
  const { cad, area, rows, loading } = state;
  const v = loading ? null : verdict(rows.map((r) => r.result));
  el.innerHTML = `
    <button class="pc-close" aria-label="Close">×</button>
    <div class="pc-kicker">Plot check · evidence-labelled</div>
    <div class="pc-title">${esc(cad.address || 'Parcel')}</div>
    <div class="pc-meta"><code>${esc(cad.rc)}</code>${area ? ` · ${Math.round(area).toLocaleString('en-GB')} m² plot` : ''}
      · <a href="${SOURCES.cadastreSheet.replace('{rc}', cad.rc)}" target="_blank" rel="noopener">Catastro ↗</a></div>
    ${studyHtml(state.study)}
    ${v ? `<div class="pc-verdict pc-${v.level}">${esc(v.text)}</div>` : '<div class="pc-verdict pc-unknown">Running checks…</div>'}
    <ul class="pc-list">
      ${rows.map((r) => {
        const res = r.result || { level: U, text: 'Checking…', detail: '' };
        return `<li><span class="pc-dot pc-${res.level}">${ICON[res.level]}</span>
          <div><div class="pc-row"><b>${esc(r.label)}</b> ${esc(res.text)}</div>
          ${res.detail ? `<div class="pc-detail">${esc(res.detail)}</div>` : ''}</div></li>`;
      }).join('')}
      <li><span class="pc-dot pc-unknown">○</span><div><div class="pc-row"><b>How much can be built</b> <span class="ev ev-unknown">Not published</span></div>
        <div class="pc-detail">Buildable area, height, setbacks and units (edificabilidad) come from the planning certificate (cédula urbanística) — request it from the town hall (ayuntamiento) before any offer.</div></div></li>
    </ul>`;
  el.querySelector('.pc-close').onclick = () => state.onClose();
}

const CSS = `
.plotcard{position:absolute;top:12px;right:12px;z-index:1000;width:330px;max-height:calc(100% - 24px);overflow:auto;
  background:#fff;color:#0a0a0a;border:1px solid #e3e1dc;border-radius:16px;box-shadow:0 12px 36px rgba(0,0,0,.18);padding:16px 18px 12px;font:13.5px/1.5 "Helvetica Neue",Helvetica,Arial,system-ui,sans-serif}
.plotcard[hidden]{display:none}
.pc-close{position:absolute;top:8px;right:10px;border:0;background:none;font-size:20px;line-height:1;cursor:pointer;color:#888}
.pc-kicker{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#888}
.pc-title{font-weight:600;font-size:14px;margin:2px 22px 2px 0}
.pc-meta{color:#666;font-size:12px}
.pc-meta code{font-size:11px}
.pc-verdict{margin:10px 0 6px;padding:11px 13px;border-radius:12px;font-weight:650}
.pc-verdict.pc-ok{background:#e7f6ec;color:#146c2e}.pc-verdict.pc-warn{background:#fff4dc;color:#8a5a00}
.pc-verdict.pc-bad{background:#fde8e8;color:#a61b1b}.pc-verdict.pc-unknown{background:#f2f2f4;color:#555}
.pc-list{list-style:none;margin:0;padding:0}
.pc-list li{display:flex;gap:8px;padding:7px 0;border-top:1px solid #f0f0f0}
.pc-dot{font-size:14px;line-height:1.3}
.pc-dot.pc-ok{color:#1f9d4c}.pc-dot.pc-warn{color:#e0a100}.pc-dot.pc-bad{color:#d33}.pc-dot.pc-unknown{color:#aaa}
.pc-row b{margin-right:4px}
.pc-detail{color:#666;font-size:12px}
.pc-study{margin:10px 0 4px;padding:9px 10px;border:1px solid #e3e3e8;border-radius:8px;background:#fafafa}
.pc-study-h{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#d97706;font-weight:600}
.pc-study-g{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin:6px 0;font-size:12px}
.pc-study-g span{color:#777}
@media (max-width:600px){.plotcard{top:auto;bottom:8px;right:8px;left:8px;width:auto;max-height:62dvh;border-radius:18px}}`;

export default {
  id: 'overlay-plotcard',
  label: 'Plot card (click a parcel for a buildability check)',
  group: 'overlay',
  enabled: true,
  legend: `<div><b>Click any parcel</b> for a one-panel check: cadastre, existing building, land class, flood, protected areas, slope and market. Planning rules still need the cédula urbanística.</div>`,
  create(map) {
    if (!document.getElementById('plotcard-css')) {
      const st = document.createElement('style');
      st.id = 'plotcard-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    const el = document.createElement('div');
    el.className = 'plotcard';
    el.hidden = true;
    L.DomEvent.disableClickPropagation(el);
    L.DomEvent.disableScrollPropagation(el);
    map.getContainer().appendChild(el);

    const outline = L.layerGroup().addTo(map); // also used when opened from a site pin
    const group = L.layerGroup();
    let reqId = 0;
    let unbind = null;

    const close = () => { el.hidden = true; outline.clearLayers(); reqId++; };

    const onTap = async (e, sp = null) => {
      const id = ++reqId;
      const { lat, lng } = e.latlng;
      el.hidden = false;
      el.innerHTML = '<div class="pc-kicker">Plot check · evidence-labelled</div><div class="pc-title">Looking up parcel…</div>';
      outline.clearLayers();
      let cad;
      if (sp?.rc) cad = { rc: sp.rc, address: sp.municipality };
      else {
        try { cad = await cadastreAt(lat, lng); } catch (err) { cad = undefined; }
      }
      if (id !== reqId) return;
      if (cad && sp && !cad.address) cad.address = sp.municipality;
      if (!cad) {
        el.innerHTML = `<button class="pc-close" aria-label="Close">×</button><div class="pc-kicker">Plot check · evidence-labelled</div>
          <div class="pc-title">${cad === null ? 'No cadastral parcel here' : 'Catastro lookup failed'}</div>
          ${studyHtml(sp)}
          <div class="pc-detail">${sp ? 'The pin sits on a street or open area, so no parcel checks ran. Zoom in and click the plot itself.' : 'Click inside a plot (streets have no parcel). Best at street zoom.'}</div>`;
        el.querySelector('.pc-close').onclick = close;
        return;
      }

      let geom = { rings: [], area: null };
      try { geom = await parcelGeometry(cad.rc); } catch { /* keep going without geometry */ }
      if (id !== reqId) return;
      if (geom.rings.length) {
        geom.rings.forEach((r) => L.polygon(r, { color: '#ff3b30', weight: 3, fillOpacity: 0.12 }).addTo(outline));
      }
      const c = geom.rings[0] ? centroid(geom.rings[0]) : [lat, lng];
      const samplePts = [c, ...(geom.rings[0] || [])];

      const state = {
        cad, area: geom.area, loading: true, onClose: close, study: sp,
        rows: [
          { label: 'Land class', run: () => landClassCheck(c[0], c[1]) },
          { label: 'On the plot', run: () => buildingCheck(cad.rc) },
          { label: 'Flood', run: () => floodCheck(c[0], c[1]) },
          { label: 'Protected', run: async () => protectedCheck(samplePts) },
          { label: 'Slope', run: () => slopeCheck(geom.rings, c) },
          { label: 'Market', run: async () => marketCheck(cad.address) },
        ],
      };
      render(el, state);
      await Promise.all(state.rows.map(async (r) => {
        try { r.result = await r.run(); } catch (err) {
          r.result = { level: U, text: 'Could not check', detail: `${err.message || err}. Use the matching map layer instead.` };
        }
        if (id === reqId) render(el, state);
      }));
      if (id !== reqId) return;
      state.loading = false;
      render(el, state);
    };

    // Open the card for a study plot (from the BYLD Sites layer pins).
    window.__byldPlotCard = (plotId) => {
      const sp = STUDY[plotId];
      if (!sp) return;
      map.closePopup();
      map.setView(sp.marker, Math.max(map.getZoom(), 18));
      onTap({ latlng: L.latLng(sp.marker[0], sp.marker[1]) }, sp);
    };

    // Deep link: #study=S opens that study plot's card (shareable per plot).
    const openFromHash = () => {
      const m = /[#&]study=([A-Za-z0-9]+)/.exec(location.hash);
      if (m && STUDY[m[1].toUpperCase()]) window.__byldPlotCard(m[1].toUpperCase());
    };
    window.addEventListener('hashchange', openFromHash);
    setTimeout(openFromHash, 0);

    // Open the card for any point / cadastral ref (BYLD Sites popups).
    window.__byldPlotCardAt = (lat, lng, rc = null, name = null) => {
      map.closePopup();
      map.setView([lat, lng], Math.max(map.getZoom(), 18));
      onTap({ latlng: L.latLng(lat, lng) }, rc ? { rc, municipality: name || '', tier: 0, adhoc: true } : null);
    };

    group.on('add', () => { unbind = onMapTap(map, onTap); });
    group.on('remove', () => { if (unbind) unbind(); unbind = null; close(); });
    return group;
  },
};
