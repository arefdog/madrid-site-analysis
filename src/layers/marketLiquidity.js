import L from 'leaflet';
import market from '../../data/market-liquidity.json';
import muniUrl from '../../data/madrid-municipios.geojson?url';

// Market liquidity + exit price choropleths by municipality, joined to the
// vendored municipality boundaries by INE code (same pattern as
// purchasingPower.js). Data: data/market-liquidity.json — notarised sales
// volume and signed deed €/m² (12m to Nov 2026, Notariado) plus Idealista
// asking €/m² and annual change (Oct 2026). Only 26 municipalities have
// data; the rest render as "no data", not zero.

// Transaction volume is log-scaled: Madrid capital (38,434 sales) would wash
// out every other municipality on a linear scale.
function volumeColor(sales) {
  if (sales == null) return null;
  const t = Math.log10(sales); // ~2.65 (450) … 4.58 (38,434)
  return t > 4.0 ? '#08306b'
    : t > 3.3 ? '#2171b5'
    : t > 3.0 ? '#4292c6'
    : t > 2.85 ? '#6baed6'
    : '#c6dbef';
}

function priceColor(eurM2) {
  if (eurM2 == null) return null;
  return eurM2 > 4500 ? '#800026'
    : eurM2 > 3600 ? '#bd0026'
    : eurM2 > 3000 ? '#e31a1c'
    : eurM2 > 2500 ? '#fc4e2a'
    : eurM2 > 2000 ? '#fd8d3c'
    : '#feb24c';
}

const fmt = (v) => (v == null ? 'n/a' : v.toLocaleString('en-GB'));

function popup(name, code) {
  const v = market.values[code];
  if (!v) return `<b>${name}</b><br>No market data<br><span style="color:#888">INE ${code}</span>`;
  const trend = v.askingChangePct == null ? 'n/a'
    : `${v.askingChangePct > 0 ? '+' : ''}${v.askingChangePct}%/yr`;
  return `<b>${name}</b><br>`
    + `Sales (12m to Nov 2026): <b>${fmt(v.sales)}</b><br>`
    + `Signed price: <b>${v.deedEurM2 ? '€' + fmt(v.deedEurM2) + '/m²' : 'n/a'}</b><br>`
    + `Asking price: ${v.askingEurM2 ? '€' + fmt(v.askingEurM2) + '/m²' : 'n/a'} (${trend})`
    + `<br><span style="color:#888">Notariado deeds / Idealista asking · INE ${code}</span>`;
}

function choropleth(styleFor) {
  const group = L.layerGroup();
  fetch(muniUrl)
    .then((r) => r.json())
    .then((geo) => {
      const geojson = L.geoJSON(geo, {
        style: (f) => styleFor(market.values[f.properties.code]),
        onEachFeature: (f, layer) => {
          layer.bindPopup(popup(f.properties.name, f.properties.code));
          layer.on('mouseover', () => layer.setStyle({ fillOpacity: 0.85 }));
          layer.on('mouseout', () => geojson.resetStyle(layer));
        },
      });
      group.addLayer(geojson);
    })
    .catch((e) => console.warn('[market-liquidity]', e.message));
  return group;
}

const noData = { fillColor: '#555', weight: 1, color: '#fff', fillOpacity: 0.15 };

export default [
  {
    id: 'overlay-tx-volume',
    label: 'Transaction volume',
    group: 'overlay',
    enabled: false,
    create() {
      return choropleth((v) => {
        const c = v && volumeColor(v.sales);
        return c
          ? { fillColor: c, weight: 1, color: '#fff', fillOpacity: 0.6 }
          : noData;
      });
    },
  },
  {
    id: 'overlay-exit-price',
    label: 'Exit price (€/m²)',
    group: 'overlay',
    enabled: false,
    create() {
      return choropleth((v) => {
        // Signed deed price preferred; asking price as fallback, shown with
        // a dashed outline so the two are never confused.
        const signed = v && v.deedEurM2 != null;
        const c = v && priceColor(signed ? v.deedEurM2 : v.askingEurM2);
        if (!c) return noData;
        return {
          fillColor: c, weight: 1, color: signed ? '#fff' : '#333',
          dashArray: signed ? null : '4 3', fillOpacity: 0.6,
        };
      });
    },
  },
];
