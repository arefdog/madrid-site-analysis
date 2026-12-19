// Sweep the BOE Portal de Subastas for LAND on sale in the Comunidad de Madrid.
//
//   npm run data:auctions            -> data/auctions.json
//
// Source: https://subastas.boe.es (official, public; judicial, notarial, AEAT,
// regional tax and general administrative auctions all publish here).
// Query: province 28 (Madrid), property type "Inmueble", subtypes Solar (506)
// and Finca rústica (507), status "Celebrándose" (open for bids) and
// "Próxima apertura" (announced). Each auction's detail page is read for its
// lots: only Solar / Finca rústica items are kept (mixed lots often bundle
// garages or flats with land).
//
// Output per lot: values, cadastral reference, area, share sold, possession,
// charges, and FLAGS — the "verify first" signals (partial share, occupied,
// no cadastral ref, …) that must keep a too-good-to-be-true price from
// ranking first. Parcel geometry is NOT fetched here: Catastro refuses many
// datacentre clients, so the map resolves each cadastral ref in the browser.
//
// Polite by design: one request at a time with a pause between them.

import { readFile, writeFile } from 'node:fs/promises';

const BASE = 'https://subastas.boe.es';
const UA = 'Mozilla/5.0 (compatible; byld-site-analysis/0.1; land-auction sweep)';
const PAUSE_MS = 1200;
// 599 "Otros" is searched too: land is sometimes filed there, so those items
// are kept only when their description reads as land (see landKind).
const SUBTYPES = { 506: 'solar', 507: 'rustica', 599: 'otros' };
const STATUSES = { EJ: 'open', PU: 'announced' };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, body) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: body ? 'POST' : 'GET',
        headers: {
          'User-Agent': UA,
          ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
        },
        body,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      await sleep(PAUSE_MS);
      return text;
    } catch (e) {
      if (attempt === 3) throw new Error(`${url}: ${e.message}`);
      await sleep(PAUSE_MS * attempt * 2);
    }
  }
}

// --- HTML helpers ------------------------------------------------------------

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function decode(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}
const text = (html) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

// <th>Label</th><td>Value</td> pairs, in document order.
function pairs(html) {
  const out = {};
  const re = /<th[^>]*>([\s\S]*?)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>/g;
  let m;
  while ((m = re.exec(html))) {
    const k = text(m[1]);
    if (!(k in out)) out[k] = text(m[2]);
  }
  return out;
}

// "180.703,17 €" -> 180703.17 ; anything else -> null
function euros(s) {
  if (!s) return null;
  const m = /([\d.]+(?:,\d+)?)\s*€/.exec(s);
  return m ? Number(m[1].replace(/\./g, '').replace(',', '.')) : null;
}

// Largest plausible m² figure in free text ("SUPERFICIE CATASTRAL 47.928 M2",
// "1.250 m²", "500 metros cuadrados"). Written-out numbers are ignored —
// the map reads the official area from Catastro anyway.
function areaM2(...texts) {
  let best = null;
  const re = /(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?\s*(?:m2|m²|mts?2?|metros\s+cuadrados)\b/gi;
  for (const t of texts) {
    if (!t) continue;
    let m;
    while ((m = re.exec(t))) {
      const v = Number(m[1].replace(/\./g, ''));
      if (v >= 20 && (best == null || v > best)) best = v;
    }
    const ha = /(\d+(?:,\d+)?)\s*(?:ha|hect[aá]reas?)\b/i.exec(t);
    if (ha) {
      const v = Math.round(Number(ha[1].replace(',', '.')) * 10000);
      if (best == null || v > best) best = v;
    }
  }
  return best;
}

// "22,10% del pleno dominio" -> 22.1 ; full ownership / unknown -> null
function sharePct(...texts) {
  for (const t of texts) {
    const m = t && /(\d{1,3}(?:[.,]\d+)?)\s*%/.exec(t);
    if (m) {
      const v = Number(m[1].replace(',', '.'));
      if (v > 0 && v < 100) return v;
    }
  }
  return null;
}

const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

// --- municipality fallback position -----------------------------------------

async function municipalityIndex() {
  const g = JSON.parse(await readFile(new URL('../data/madrid-municipios.geojson', import.meta.url)));
  const idx = new Map();
  for (const f of g.features) {
    const ring = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0];
    let lat = 0, lng = 0;
    for (const [x, y] of ring) { lat += y; lng += x; }
    const pos = [+(lat / ring.length).toFixed(5), +(lng / ring.length).toFixed(5)];
    idx.set(norm(f.properties.name), { code: f.properties.code, name: f.properties.name, pos });
  }
  return idx;
}

function findMunicipality(idx, ...candidates) {
  for (const c of candidates) {
    const n = norm(c).replace(/^(el|la|los|las) /, '');
    if (!n) continue;
    for (const [k, v] of idx) {
      const kk = k.replace(/^(el|la|los|las) /, '');
      if (kk === n || n.includes(kk) || kk.includes(n)) return v;
    }
  }
  return null;
}

// --- search ------------------------------------------------------------------

async function search(status, subtype) {
  const f = new URLSearchParams({
    'campo[0]': 'SUBASTA.ORIGEN', 'dato[0]': '',
    'campo[2]': 'SUBASTA.ESTADO.CODIGO', 'dato[2]': status,
    'campo[3]': 'BIEN.TIPO', 'dato[3]': 'I',
    'campo[4]': 'BIEN.SUBTIPO', 'dato[4]': String(subtype),
    'campo[8]': 'BIEN.COD_PROVINCIA', 'dato[8]': '28',
    page_hits: '500',
    'sort_field[0]': 'SUBASTA.FECHA_FIN', 'sort_order[0]': 'asc',
    accion: 'Buscar',
  });
  const html = await get(`${BASE}/subastas_ava.php`, f.toString());
  return [...new Set([...html.matchAll(/detalleSubasta\.php\?idSub=([A-Z0-9-]+)/g)].map((m) => m[1]))];
}

// --- detail ------------------------------------------------------------------

// Split a "Bienes"/"Lote" tab into its items: each starts at <h4>Bien N - Inmueble (Type)</h4>.
function items(html) {
  const parts = html.split(/<h4[^>]*>/).slice(1);
  return parts.map((p) => {
    const head = text(p.slice(0, p.indexOf('</h4>')));
    const kind = /\(([^)]+)\)/.exec(head)?.[1] || '';
    return { head, kind, fields: pairs(p) };
  });
}

function landKind(kind, desc = '') {
  const k = norm(kind);
  if (k.includes('solar')) return 'solar';
  if (k.includes('rustica')) return 'rustica';
  if (k.includes('otros')) {
    const d = norm(desc);
    if (/\b(local|garaje|vivienda|piso|trastero|nave|apartamento|oficina)\b/.test(d)) return null;
    if (/\b(rustica|tierra|poligono|secano|regadio|olivar|labor)\b/.test(d)) return 'rustica';
    if (/\b(solar|parcela de terreno|terreno urbano|terreno)\b/.test(d)) return 'solar';
  }
  return null;
}
const isLand = (it) => landKind(it.kind, it.fields['Descripción']);

function buildLot(auction, lotNo, lotFields, item, muniIdx) {
  const f = item.fields;
  const rc = (f['Referencia catastral'] || '').replace(/\s+/g, '').toUpperCase() || null;
  const desc = f['Descripción'] || '';
  const extra = f['Información adicional'] || '';
  const title = f['Título jurídico'] || '';
  const area = areaM2(extra, desc);
  const share = sharePct(title, desc, extra);
  const possession = f['Situación posesoria'] || null;
  const charges = f['Cargas'] || null;
  const value = euros(lotFields['Valor subasta'] || lotFields['Valor Subasta']);
  const appraisal = euros(lotFields['Tasación'] || lotFields['Valor de tasación']);
  const minBidRaw = lotFields['Puja mínima'] || '';
  const muni = findMunicipality(muniIdx, f['Localidad'], desc);

  // Rústico land without a ref usually still names its polígono / parcela.
  const ppm = /pol[ií]gono\s*(?:n[ºo°.]*\s*)?(\d+)[\s\S]{0,40}?parcela\s*(?:n[ºo°.]*\s*)?(\d+)|parcela\s*(?:n[ºo°.]*\s*)?(\d+)\s*(?:del?\s*)?pol[ií]gono\s*(?:n[ºo°.]*\s*)?(\d+)/i.exec(desc);
  const pp = ppm ? { poligono: Number(ppm[1] || ppm[4]), parcela: Number(ppm[2] || ppm[3]) } : null;

  const flags = [];
  if (share != null) flags.push({ code: 'partial-share', text: `Only ${share}% of the property is sold` });
  if (!rc) flags.push({ code: 'no-rc', text: pp
    ? `No cadastral reference — polígono ${pp.poligono}, parcela ${pp.parcela}: look it up in Catastro`
    : 'No cadastral reference — location approximate' });
  if (possession && /ocupad|arrend|inquilin/i.test(possession)) flags.push({ code: 'occupied', text: `Possession: ${possession}` });
  if (charges && !/^no constan?/i.test(charges)) flags.push({ code: 'charges', text: `Charges: ${charges.slice(0, 160)}` });
  if (/sin puja m[ií]nima/i.test(minBidRaw)) flags.push({ code: 'no-min-bid', text: 'No minimum bid (judicial) — court may reject low bids' });
  if (/sareb/i.test(desc)) flags.push({ code: 'sareb', text: 'Debt assigned to SAREB' });

  const id = lotNo ? `${auction.id}/${lotNo}` : auction.id;
  return {
    id,
    auctionId: auction.id,
    lot: lotNo,
    kind: landKind(item.kind, desc),
    poligonoParcela: pp,
    status: auction.status,
    title: auction.title,
    authority: auction.authority,
    type: auction.type,
    starts: auction.starts,
    ends: auction.ends,
    value,
    appraisal,
    minBid: euros(minBidRaw),
    deposit: euros(lotFields['Importe del depósito']),
    rc,
    rc14: rc ? rc.slice(0, 14) : null,
    idufir: f['IDUFIR'] || null,
    address: f['Dirección'] || null,
    postcode: f['Código Postal'] || null,
    locality: (f['Localidad'] || muni?.name || '').replace(/[.\s]+$/, '') || null,
    municipality: muni ? { code: muni.code, name: muni.name } : null,
    approx: muni?.pos || null,
    areaM2: area,
    // Per m² actually acquired: a partial share buys only that fraction.
    eurPerM2: value && area ? Math.round((value / (area * (share ? share / 100 : 1))) * 100) / 100 : null,
    share,
    possession,
    charges,
    description: desc.slice(0, 600),
    flags,
    url: `${BASE}/detalleSubasta.php?idSub=${auction.id}${lotNo ? `&ver=3&idLote=${lotNo}` : '&ver=3'}`,
  };
}

const iso = (s) => /ISO:\s*([0-9T:+-]+)/.exec(s || '')?.[1] || null;

async function auctionLots(id, status, muniIdx) {
  const general = await get(`${BASE}/detalleSubasta.php?idSub=${id}&ver=1`);
  const g = pairs(general);
  const authorityHtml = await get(`${BASE}/detalleSubasta.php?idSub=${id}&ver=2`);
  const a = pairs(authorityHtml);
  const auction = {
    id,
    status,
    type: g['Tipo de subasta'] || null,
    starts: iso(g['Fecha de inicio']),
    ends: iso(g['Fecha de conclusión']),
    authority: a['Descripción'] || a['Nombre'] || null,
    title: null,
  };
  const bienes = await get(`${BASE}/detalleSubasta.php?idSub=${id}&ver=3`);
  auction.title = text(/<div class="caja">([\s\S]*?)<\/div>/.exec(bienes)?.[1] || '') || null;
  const lotNos = [...new Set([...bienes.matchAll(/idLote=(\d+)/g)].map((m) => Number(m[1])))].sort((x, y) => x - y);

  const out = [];
  if (!lotNos.length) {
    for (const it of items(bienes)) if (isLand(it)) out.push(buildLot(auction, null, g, it, muniIdx));
    return out;
  }
  for (const n of lotNos) {
    const html = n === 1 ? bienes : await get(`${BASE}/detalleSubasta.php?idSub=${id}&ver=3&idLote=${n}`);
    // Lot-level values sit between "Datos relacionados con la subasta del lote N" and the first item.
    const head = html.split(/<h4[^>]*>/)[0];
    const at = head.search(/Datos relacionados con la subasta/i);
    const lotFields = pairs(at >= 0 ? head.slice(at) : head);
    for (const it of items(html)) if (isLand(it)) out.push(buildLot(auction, n, lotFields, it, muniIdx));
  }
  return out;
}

// --- main --------------------------------------------------------------------

async function main() {
  const muniIdx = await municipalityIndex();
  const found = new Map(); // auction id -> status
  for (const [st, label] of Object.entries(STATUSES)) {
    for (const sub of Object.keys(SUBTYPES)) {
      const ids = await search(st, sub);
      console.log(`search ${label} / ${SUBTYPES[sub]}: ${ids.length} auction(s)`);
      for (const id of ids) if (!found.has(id)) found.set(id, label);
    }
  }

  const lots = [];
  for (const [id, status] of found) {
    try {
      const l = await auctionLots(id, status, muniIdx);
      console.log(`  ${id}: ${l.length} land lot(s)`);
      lots.push(...l);
    } catch (e) {
      console.warn(`  ${id}: skipped — ${e.message}`);
    }
  }
  lots.sort((x, y) => (x.ends || '').localeCompare(y.ends || ''));

  const out = {
    meta: {
      source: 'BOE Portal de Subastas — https://subastas.boe.es',
      query: 'Province 28 (Madrid) · Inmueble · Solar + Finca rústica + land filed as Otros · open + announced',
      fetchedAt: new Date().toISOString(),
      auctionsScanned: found.size,
      lots: lots.length,
      note: 'Values are the auction valuation, not market value. Flags mark what to verify before bidding.',
    },
    lots,
  };
  await writeFile(new URL('../data/auctions.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
  console.log(`\n${lots.length} land lot(s) from ${found.size} auction(s) -> data/auctions.json`);
  for (const l of lots) {
    console.log(`- ${l.id} · ${l.kind} · ${l.locality} · ${l.value != null ? `€${l.value.toLocaleString('en-GB')}` : '—'}` +
      ` · ${l.areaM2 ? `${l.areaM2.toLocaleString('en-GB')} m²` : 'area ?'} · ends ${l.ends?.slice(0, 10)}` +
      (l.flags.length ? ` · ⚠ ${l.flags.map((f) => f.code).join(', ')}` : ''));
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
