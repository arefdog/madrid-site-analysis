import L from 'leaflet';
import { SOURCES } from '../config.js';
import { parseGmlRings } from './sites.js';
import data from '../../data/auctions.json';

// Land for sale at public auction in the Comunidad de Madrid, swept from the
// BOE Portal de Subastas by scripts/fetch-auctions.mjs (npm run data:auctions,
// refreshed daily by .github/workflows/sweep-auctions.yml).
//
// Each lot starts as a pin at its municipality; when it has a cadastral
// reference the official parcel outline is fetched from Catastro in the
// browser and the pin snaps into it. Colour = how much to verify first:
//   red    serious catch (partial share sold, occupied)
//   amber  something to check (no cadastral ref, no minimum bid, charges…)
//   green  clean listing on paper

const SERIOUS = new Set(['partial-share', 'occupied']);
const COLORS = { red: '#dc2626', amber: '#d97706', green: '#16a34a' };

function level(lot) {
  if (lot.flags.some((f) => SERIOUS.has(f.code))) return 'red';
  return lot.flags.length ? 'amber' : 'green';
}

const eur = (n) => (n == null ? '—' : `€${Math.round(n).toLocaleString('en-GB')}`);
const m2 = (n) => (n == null ? '—' : `${Math.round(n).toLocaleString('en-GB')} m²`);
const day = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function daysLeft(iso) {
  if (!iso) return '';
  const d = Math.ceil((new Date(iso) - Date.now()) / 86400000);
  return d < 0 ? 'closed' : d === 0 ? 'closes today' : `${d} day${d === 1 ? '' : 's'} left`;
}

function popup(lot, official) {
  const lv = level(lot);
  const area = official?.area ?? lot.areaM2;
  // A partial share buys only that fraction of the land: price it per m² owned.
  const ownedArea = area && lot.share ? area * (lot.share / 100) : area;
  const perM2 = lot.value && ownedArea ? lot.value / ownedArea : null;
  const kind = lot.kind === 'solar' ? 'Urban plot (solar)' : 'Rural land (finca rústica)';
  const flags = lot.flags.length
    ? `<ul style="margin:6px 0 0;padding-left:16px;color:${COLORS[lv]}">${lot.flags.map((f) => `<li>${esc(f.text)}</li>`).join('')}</ul>`
    : '<div style="margin-top:6px;color:#16a34a">No red flags on paper — still get the nota simple.</div>';
  const plotCardBtn = official?.center
    ? `<button class="sr-open" onclick="__byldPlotCardAt && __byldPlotCardAt(${official.center[0]},${official.center[1]},'${esc(lot.rc14)}','${esc(lot.locality)}')">Plot card</button>`
    : '';
  return `
    <div style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:${COLORS[lv]};font-weight:600">
      Auction · ${esc(kind)} · ${esc(daysLeft(lot.ends))}</div>
    <b>${esc(lot.title || lot.address || lot.locality)}</b><br>
    <span style="color:#555">${esc(lot.locality)}${lot.address ? ` · ${esc(lot.address)}` : ''}</span>
    <table style="margin-top:6px;font-size:12px;border-collapse:collapse">
      <tr><td style="color:#666;padding-right:8px">Auction value</td><td><b>${eur(lot.value)}</b></td></tr>
      <tr><td style="color:#666;padding-right:8px">Deposit</td><td>${eur(lot.deposit)}</td></tr>
      <tr><td style="color:#666;padding-right:8px">Area</td><td>${m2(area)}${official?.area ? ' <span style="color:#888">(Catastro)</span>' : ''}</td></tr>
      <tr><td style="color:#666;padding-right:8px">€ / m² land</td><td>${perM2 ? `€${perM2.toFixed(perM2 < 10 ? 2 : 0)}` : '—'}${lot.share && perM2 ? ` <span style="color:#888">(on the ${lot.share}% sold)</span>` : ''}</td></tr>
      <tr><td style="color:#666;padding-right:8px">Ends</td><td>${day(lot.ends)}</td></tr>
      <tr><td style="color:#666;padding-right:8px">Cadastral ref</td><td>${lot.rc ? `<a href="${SOURCES.cadastreSheet.replace('{rc}', lot.rc14)}" target="_blank" rel="noopener"><code>${esc(lot.rc)}</code></a>` : '—'}</td></tr>
      <tr><td style="color:#666;padding-right:8px">Seller</td><td>${esc(lot.type || '')}</td></tr>
    </table>
    ${flags}
    <div style="margin-top:8px">${plotCardBtn}
      <a href="${esc(lot.url)}" target="_blank" rel="noopener">BOE auction ↗</a></div>
    ${official ? '' : `<div style="color:#888;font-size:11px;margin-top:4px">${lot.rc ? 'Pin at municipality until the Catastro outline loads' : 'Approximate location (municipality)'}</div>`}`;
}

export default {
  id: 'overlay-auctions',
  label: 'Land at auction',
  group: 'overlay',
  enabled: false,
  create() {
    const group = L.layerGroup();
    // Lots of the same municipality would stack exactly: fan them out a little.
    const seen = new Map();
    for (const lot of data.lots) {
      if (!lot.approx) continue;
      const k = lot.approx.join(',');
      const i = seen.get(k) || 0;
      seen.set(k, i + 1);
      const start = [lot.approx[0] + 0.004 * Math.sin(i * 2.1) * (i ? 1 : 0), lot.approx[1] + 0.005 * Math.cos(i * 2.1) * (i ? 1 : 0)];
      const color = COLORS[level(lot)];
      const marker = L.circleMarker(start, {
        radius: 8, color: '#fff', weight: 2, fillColor: color, fillOpacity: 0.95,
        dashArray: lot.rc ? null : '3 2',
      })
        .bindTooltip(`Auction · ${lot.locality} · ${eur(lot.value)}`, { direction: 'top' })
        .bindPopup(popup(lot, null), { maxWidth: 300 })
        .addTo(group);

      if (!lot.rc14) continue;
      fetch(SOURCES.cadastreParcelWfs.replace('{rc}', lot.rc14))
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`Catastro ${r.status}`))))
        .then((gml) => {
          const rings = parseGmlRings(gml);
          if (!rings.length) throw new Error('no geometry');
          const area = Number(/<cp:areaValue[^>]*>([\d.]+)</.exec(gml)?.[1]) || null;
          const poly = L.polygon(rings, { color, weight: 2, fillColor: color, fillOpacity: 0.2 });
          const center = poly.getBounds().getCenter();
          const official = { area, center: [center.lat, center.lng] };
          marker.setLatLng(center).setPopupContent(popup(lot, official));
          poly.bindPopup(popup(lot, official), { maxWidth: 300 }).addTo(group);
        })
        .catch((e) => console.warn(`[auctions] ${lot.rc14}:`, e.message));
    }
    return group;
  },
};
