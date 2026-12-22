import L from 'leaflet';

// BYLD projects — proof pins for built work, starting with Davos.
// Facts verified 2026-12-21 (davos-icon-agent-data-pack). AGENT has no
// public spec yet: placeholder copy only, invent nothing. The site's
// "installed in 48 hours, 200+ sqm" ICON claim is unsubstantiated and
// deliberately not used here (press consistently says ~180 m²).
// Enabling the layer flies the map to Davos: the pins sit far outside
// the Spain/Madrid working view and would otherwise never be seen.

const PROJECTS = [
  {
    name: 'ICON',
    latlng: [46.80217, 9.83179],
    popup: `<div class="pop-verdict ok">Built proof — third edition Jan 2027<small>ICON · Symondsstrasse 7, Davos</small></div>`
      + `Demountable timber pavilion, 180 m² over two levels. `
      + `Swiss timber on removable screw piles.<br>`
      + `<span class="ev ev-confirmed">Confirmed</span> Architizer A+Awards 2026, Popular Choice Winner `
      + `(Pop-Ups &amp; Temporary).<br>`
      + `Hub Culture Davos Leadership Campus venue, 18–24 Jan 2027.<br>`
      + `<button type="button" class="icon-demo-open" data-icon-demo>Watch the process</button>`,
  },
  {
    name: 'AGENT',
    latlng: [46.80156, 9.83324],
    popup: `<div class="pop-verdict warn">Being built now — opens 18 Jan 2027<small>AGENT · Promenade 107, Davos</small></div>`
      + `BYLD's second Davos structure for Jan 2027, `
      + `Hub Culture Davos Leadership Campus.<br>`
      + `Live process tracker: site to demount, updated as it is built.<br>`
      + `<button type="button" class="icon-demo-open" data-agent-demo>Watch it being built</button>`,
  },
];

const icon = () => L.divIcon({
  className: 'byld-project-icon',
  html: '<span></span>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  popupAnchor: [0, -12],
});

export default {
  id: 'overlay-byld-projects',
  label: 'BYLD projects (Davos)',
  group: 'overlay',
  enabled: false,
  create(map) {
    const group = L.layerGroup();
    PROJECTS.forEach((p) => {
      L.marker(p.latlng, { icon: icon(), title: `${p.name} — Davos`, zIndexOffset: 1000 })
        .bindTooltip(p.name, {
          permanent: true,
          direction: 'top',
          offset: [0, -12],
          className: 'byld-project-label',
        })
        .bindPopup(p.popup, { maxWidth: 300 })
        .addTo(group);
    });

    group.on('add', () => {
      const bounds = L.latLngBounds(PROJECTS.map((p) => p.latlng));
      map.flyToBounds(bounds, { padding: [90, 90], maxZoom: 16, duration: 1.4 });
    });

    return group;
  },
};
