import L from 'leaflet';
import './styles.css';
import { MAP, ICON_DEMO_PUBLIC } from './config.js';
import { layers } from './layers/index.js';
import { buildPanel, setLegendVisible } from './ui/panel.js';
import { requireAccess } from './gate.js';
import 'leaflet-rotate';

// Fix Leaflet's default marker icon paths under bundlers.
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
L.Icon.Default.mergeOptions({ iconUrl: markerIcon, iconRetinaUrl: markerIcon2x, shadowUrl: markerShadow });

// /icon route: the ICON development-process demo. With ICON_DEMO_PUBLIC
// (config.js) it opens without the password, in demo mode only — no layer
// panel, no plot/supplier detail; exiting goes to the full map, which
// prompts the gate as usual. Flip the flag to gate /icon too.
const isIconRoute = /(^|\/)icon\/?$/.test(window.location.pathname);
if (isIconRoute && ICON_DEMO_PUBLIC) {
  initApp({ startDemo: true });
} else {
  // Gate the app behind the collaborator password before building the map.
  requireAccess().then(() => initApp({ startDemo: isIconRoute }));
}

function initApp({ startDemo = false } = {}) {
const isTouchDevice = () => (('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (navigator.msMaxTouchPoints > 0));
const touch = isTouchDevice();
const map = L.map('map', {
  preferCanvas: true,
  // Demo opens already at Davos (ICON/AGENT both in frame).
  center: startDemo ? [46.8019, 9.8325] : MAP.center,
  zoom: startDemo ? 16 : MAP.zoom,
  minZoom: MAP.minZoom,
  maxZoom: MAP.maxZoom,
  // Map rotation. On desktop: Shift-drag to rotate + a draggable compass
  // (bottom-right). On touch: rotation starts OFF (north-locked) so two-finger
  // gestures only pan/zoom; the compass button (bottom-right) toggles two-finger
  // rotation on/off. See the custom control below.
  rotate: true,
  touchRotate: !touch, // desktop on (no touch anyway); mobile starts locked
  shiftKeyRotate: true,
  rotateControl: touch ? false : { closeOnZeroBearing: false, position: 'bottomright' },
});
window.__map = map; // debug/automation handle

// Touch devices: a simple on/off compass bottom-right. Tap to enable two-finger
// rotation (arrow shows bearing), tap again to disable and snap back to north.
// Overrides leaflet-rotate's 3-state cycle so there's no device-orientation mode.
if (touch) {
  const RotateToggle = L.Control.Rotate.extend({
    _cycleState() {
      const m = this._map;
      if (!m) return;
      if (m.touchRotate.enabled()) {
        m.touchRotate.disable();
        m.setBearing(0);
      } else {
        m.touchRotate.enable();
      }
      this._restyle();
    },
  });
  new RotateToggle({ closeOnZeroBearing: false, position: 'bottomright' }).addTo(map);
}

// Lazily instantiate each layer's Leaflet object on first activation.
const instances = new Map();
function instanceOf(layer) {
  if (!instances.has(layer.id)) instances.set(layer.id, layer.create(map));
  return instances.get(layer.id);
}

// Track which layers are on so the panel can be re-rendered (e.g. on language
// switch) without losing state.
const activeIds = new Set();
let lang = localStorage.getItem('byld.lang') || 'en';

function toggle(layer, on) {
  const lyr = instanceOf(layer);
  if (on) {
    lyr.addTo(map);
    if (layer.group === 'base' && lyr.bringToBack) lyr.bringToBack();
    activeIds.add(layer.id);
  } else {
    map.removeLayer(lyr);
    activeIds.delete(layer.id);
  }
  setLegendVisible(panelEl, layer.id, on);
}

function render() {
  buildPanel(panelEl, layers, { lang, activeIds, onToggle: toggle, onLang: setLang });
}

function setLang(next) {
  lang = next;
  localStorage.setItem('byld.lang', next);
  render();
}

const panelEl = document.getElementById('panel');

// ICON process demo (lazy chunk — not in the initial bundle).
let demo = null;
async function openDemo(onExit, onSeePlots) {
  if (demo) return;
  const { openIconDemo } = await import('./demo/iconDemo.js');
  demo = openIconDemo(map, {
    lang,
    onExit: () => { demo = null; onExit(); },
    onSeePlots,
  });
}

if (startDemo) {
  // Demo mode only: street base + Davos pins, no panel, no other layers.
  panelEl.hidden = true;
  ['base-light', 'overlay-byld-projects'].forEach((id) => {
    const layer = layers.find((l) => l.id === id);
    if (layer) instanceOf(layer).addTo(map);
  });
  // Exiting (or the Madrid CTA) goes to the full map, which gates as usual.
  openDemo(() => { window.location.href = '../'; },
           () => { window.location.href = '../'; });
} else {
  // Activate default layers first so the panel reflects their state, then render
  // (otherwise default-on layers show on the map but read as unchecked).
  layers.filter((l) => l.enabled).forEach((l) => toggle(l, true));
  render();

  // Entry from the ICON pin popup ("Watch the process").
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-icon-demo]')) return;
    map.closePopup();
    const projects = layers.find((l) => l.id === 'overlay-byld-projects');
    if (projects && !activeIds.has(projects.id)) toggle(projects, true);
    panelEl.hidden = true;
    openDemo(
      () => { panelEl.hidden = false; render(); },
      () => { panelEl.hidden = false; render(); map.flyTo(MAP.center, MAP.zoom); },
    );
  });
}
}
