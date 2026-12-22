import './agentDemo.css';

// AGENT live-process demo — /agent route + entry from the AGENT pin.
// Hybrid: Tortosa8 homeowner structure/visual language (verdict card,
// evidence labels, who-chips, tracker timeline, price-certainty levels)
// + ICON demo process steps and map camera, applied to a building that
// is being developed now, not retrospectively.
// Copy discipline: publishable facts only (public listings + email
// curation 2026-12-22, see agent-email-curation note). No invented
// spec, no costs, no confidential partner/end-user material.

const AGENT = [46.80156, 9.83324];
const ICON = [46.80217, 9.83179];
const OPENING = new Date('2027-01-18T00:00:00+01:00');

// Frames: overview, 7 process steps, closing. Camera per frame.
const CAMERAS = [
  [AGENT, 16], [AGENT, 17], [AGENT, 17], [AGENT, 16],
  [[46.95, 9.2], 10], [AGENT, 17], [AGENT, 16], [AGENT, 16],
  [[43.6, 3.0], 6],
];

const STR = {
  en: {
    kicker: 'BYLD · AGENT · Davos — live',
    title: 'A development, happening now',
    exit: 'Exit demo',
    play: 'Play', pause: 'Pause', prev: 'Previous step', next: 'Next step',
    stepOf: (i, n) => `Step ${i} of ${n}`,
    home: 'On your plot, this step is:',
    stages: ['Site', 'Design', 'Approvals', 'Manufacture', 'Assembly', 'Operate', 'Demount'],
    status: { done: 'Done', now: 'In progress', next: 'Upcoming' },
    labels: {
      off: '✔ Confirmed', est: '≈ Planned', unk: '○ Not published yet',
    },
    overview: {
      verdict: '● Assembly scheduled 14–18 December',
      verdictSub: 'Promenade 107, Davos. BYLD\u2019s second structure for the '
        + 'Hub Culture Davos Leadership Campus, 18–24 January 2027 — '
        + 'tracked here through the same process as a house. Assembly '
        + 'confirmation pending; this page updates as milestones land.',
      rows: [
        ['Opening', '18 Jan 2027'],
        ['Countdown', 'DAYS'],
        ['Current stage', 'STAGE'],
        ['Next milestone', 'MILESTONE'],
      ],
      decideTitle: 'What the client decides',
      decide: ['The brief and the programme', 'Design sign-off', 'One fixed price, before construction'],
      byldTitle: 'What BYLD handles',
      byld: ['Site, permits and authorities', 'Manufacture and assembly', 'Handover, demount, site restored'],
      priceNote: 'Price certainty works like this: ① estimate → ② indicative '
        + 'quote after checks → ③ fixed price in the contract, before '
        + 'construction starts. No number is published here — the principle is.',
    },
    steps: [
      {
        title: 'Site and brief', status: 'done', who: 'Hub Culture · BYLD',
        body: 'Promenade 107, at the north end of the WEF Secure Zone, 130 m '
          + 'from ICON. Site, client and deadline fixed first: the building '
          + 'must open on 18 January 2027, with no slip available.',
        home: 'we check the plot and fix the brief before anything is designed.',
        label: 'off',
      },
      {
        title: 'Design and engineering', status: 'done', who: 'BYLD',
        body: 'A new iteration of the ICON system: circular, two floors, '
          + '12.5 m diameter as permitted, ~123 m² footprint. 100% timber '
          + 'structure — CLT floors and roof on glulam columns and beams — '
          + 'behind a translucent polycarbonate façade. The façade is '
          + 'non-structural and replaceable; the floors can rotate '
          + 'independently; partitions relocate. Hub Culture describes it '
          + 'as merging physical and AI hospitality into one experience.',
        home: 'you choose the house; the BYLD architect adapts it to your plot.',
        label: 'off',
      },
      {
        title: 'Approvals', status: 'done', who: 'BYLD · Gemeinde Davos · Brandsicher',
        body: 'Informal council approval of the layout in June 2026; permit '
          + 'package submitted 27 July 2026 — building description, fire '
          + 'approval, energy proof, plans — and permitting completed by '
          + 'November. Fire engineering by Brandsicher, structure by '
          + 'Indermühle.',
        home: 'the cédula urbanística and licence, secured before manufacture.',
        label: 'off',
      },
      {
        title: 'Manufacture', status: 'done', who: 'Künzli Davos · BYLD',
        body: 'Made offsite with Künzli in Davos: CLT and glulam structure, '
          + 'façade modules of identical size on both floors, floor elements '
          + 'combined for assembly. The system is configured to ship in '
          + 'standard containers — manufacture runs in parallel with site '
          + 'preparation, so weather cannot delay it.',
        home: 'your house is manufactured to a fixed spec while foundations are prepared.',
        label: 'off',
      },
      {
        title: 'Assembly', status: 'now', who: 'Künzli Davos · BYLD',
        body: 'Structure and façade assembly scheduled 14–18 December 2026: '
          + 'modules craned onto non-invasive screw piles, entirely on '
          + 'private ground at the Promenade so the street is not disrupted. '
          + 'Fit-out and commissioning follow in January, before opening.',
        home: 'assembly on prepared foundations; weeks on site, not seasons.',
        label: 'est',
      },
      {
        title: 'Operate', status: 'next', who: 'Hub Culture · BYLD',
        body: '18–24 January 2027: a working venue inside the Hub Culture '
          + 'campus through WEF week, programmed back to back — the building '
          + 'earning its keep, not a building site.',
        home: 'handover and keys, warranties in place, a house in use.',
        label: 'off',
      },
      {
        title: 'Demount and repeat', status: 'next', who: 'BYLD',
        body: 'After WEF week the structure comes apart, the Promenade site is '
          + 'restored, and the asset is kept for its next use. Nothing is '
          + 'demolished; the system improves each cycle.',
        home: 'the same process repeats on the next plot — yours.',
        label: 'est',
      },
    ],
    closing: {
      title: 'One process. Any plot.',
      body: 'ICON proved it in Davos in 2025 and 2026 and returns for a third '
        + 'edition in January 2027. AGENT is running it live. Applied to land, '
        + 'it is how BYLD builds housing: plot checked, price fixed before '
        + 'construction, house manufactured and assembled, keys handed over.',
      proof: 'Same process, proven: ICON — 180 m², two levels, Swiss timber on '
        + 'screw piles, Architizer A+Awards 2026 Popular Choice.',
      ctaIcon: 'Watch ICON — the proof',
      ctaTortosa: 'See it on a Madrid plot (gated prototype)',
      ctaTalk: 'Talk to BYLD',
    },
  },
  es: {
    kicker: 'BYLD · AGENT · Davos — en directo',
    title: 'Un desarrollo, en curso',
    exit: 'Salir de la demo',
    play: 'Reproducir', pause: 'Pausar', prev: 'Paso anterior', next: 'Paso siguiente',
    stepOf: (i, n) => `Paso ${i} de ${n}`,
    home: 'En tu parcela, este paso es:',
    stages: ['Parcela', 'Diseño', 'Licencias', 'Fabricación', 'Montaje', 'Uso', 'Desmontaje'],
    status: { done: 'Hecho', now: 'En curso', next: 'Pendiente' },
    labels: {
      off: '✔ Confirmado', est: '≈ Planificado', unk: '○ Aún no publicado',
    },
    overview: {
      verdict: '● Montaje programado 14–18 de diciembre',
      verdictSub: 'Promenade 107, Davos. La segunda estructura de BYLD para el '
        + 'Hub Culture Davos Leadership Campus, 18–24 de enero de 2027 — '
        + 'seguida aquí con el mismo proceso que una vivienda. Confirmación '
        + 'del montaje pendiente; esta página se actualiza con cada hito.',
      rows: [
        ['Apertura', '18 ene 2027'],
        ['Cuenta atrás', 'DAYS'],
        ['Fase actual', 'STAGE'],
        ['Siguiente hito', 'MILESTONE'],
      ],
      decideTitle: 'Lo que decide el cliente',
      decide: ['El encargo y el programa', 'La aprobación del diseño', 'Un precio fijo, antes de construir'],
      byldTitle: 'Lo que gestiona BYLD',
      byld: ['Parcela, licencias y autoridades', 'Fabricación y montaje', 'Entrega, desmontaje, parcela restaurada'],
      priceNote: 'La certeza de precio funciona así: ① estimación → ② presupuesto '
        + 'indicativo tras las comprobaciones → ③ precio fijo en contrato, antes '
        + 'de construir. Aquí no se publica ninguna cifra — sí el principio.',
    },
    steps: [
      {
        title: 'Parcela y encargo', status: 'done', who: 'Hub Culture · BYLD',
        body: 'Promenade 107, en el extremo norte de la zona de seguridad del '
          + 'WEF, a 130 m del ICON. Parcela, cliente y plazo fijados primero: '
          + 'el edificio debe abrir el 18 de enero de 2027, sin margen.',
        home: 'comprobamos la parcela y fijamos el encargo antes de diseñar.',
        label: 'off',
      },
      {
        title: 'Diseño e ingeniería', status: 'done', who: 'BYLD',
        body: 'Una nueva iteración del sistema ICON: circular, dos niveles, '
          + '12,5 m de diámetro según licencia, ~123 m² de huella. Estructura '
          + '100% de madera — forjados y cubierta de CLT sobre pilares y vigas '
          + 'de madera laminada — tras una fachada translúcida de policarbonato. '
          + 'La fachada no es estructural y es sustituible; los niveles pueden '
          + 'girar de forma independiente; los tabiques se reubican. Hub Culture '
          + 'lo describe como la fusión de la hospitalidad física y la IA.',
        home: 'eliges la casa; el arquitecto de BYLD la adapta a tu parcela.',
        label: 'off',
      },
      {
        title: 'Licencias', status: 'done', who: 'BYLD · Gemeinde Davos',
        body: 'Aprobación informal del ayuntamiento en junio de 2026; expediente '
          + 'presentado el 27 de julio de 2026 — memoria, aprobación de '
          + 'incendios, justificación energética y planos — y licencias '
          + 'completadas en noviembre. Ingeniería de incendios de Brandsicher, '
          + 'estructura de Indermühle.',
        home: 'la cédula urbanística y la licencia, aseguradas antes de fabricar.',
        label: 'off',
      },
      {
        title: 'Fabricación', status: 'done', who: 'Künzli Davos · BYLD',
        body: 'Fabricado fuera de la parcela con Künzli en Davos: estructura de '
          + 'CLT y madera laminada, módulos de fachada idénticos en ambos '
          + 'niveles, elementos de forjado combinados para el montaje. El '
          + 'sistema está configurado para viajar en contenedores estándar — la '
          + 'fabricación avanza en paralelo a la preparación de la parcela.',
        home: 'tu casa se fabrica con especificación cerrada mientras se prepara la cimentación.',
        label: 'off',
      },
      {
        title: 'Montaje', status: 'now', who: 'Künzli Davos · BYLD',
        body: 'Montaje de estructura y fachada programado del 14 al 18 de '
          + 'diciembre de 2026: módulos izados con grúa sobre pilotes '
          + 'atornillados no invasivos, íntegramente en suelo privado de la '
          + 'Promenade para no interrumpir la calle. Acabados y puesta en '
          + 'marcha en enero, antes de la apertura.',
        home: 'montaje sobre cimentación preparada; semanas en parcela, no temporadas.',
        label: 'est',
      },
      {
        title: 'Uso', status: 'next', who: 'Hub Culture · BYLD',
        body: '18–24 de enero de 2027: un espacio en funcionamiento dentro del '
          + 'campus de Hub Culture durante la semana del WEF, con programa '
          + 'continuo — el edificio trabajando, no una obra.',
        home: 'entrega y llaves, garantías en vigor, una casa en uso.',
        label: 'off',
      },
      {
        title: 'Desmontaje y repetición', status: 'next', who: 'BYLD',
        body: 'Tras la semana del WEF la estructura se desmonta, la parcela de '
          + 'la Promenade se restaura y el activo se conserva para su siguiente '
          + 'uso. Nada se demuele; el sistema mejora en cada ciclo.',
        home: 'el mismo proceso se repite en la siguiente parcela — la tuya.',
        label: 'est',
      },
    ],
    closing: {
      title: 'Un proceso. Cualquier parcela.',
      body: 'El ICON lo demostró en Davos en 2025 y 2026 y vuelve para una '
        + 'tercera edición en enero de 2027. AGENT lo está ejecutando en '
        + 'directo. Aplicado al suelo, es como BYLD construye vivienda: parcela '
        + 'comprobada, precio fijo antes de construir, casa fabricada y '
        + 'montada, llaves entregadas.',
      proof: 'El mismo proceso, demostrado: ICON — 180 m², dos niveles, madera '
        + 'suiza sobre pilotes atornillados, Architizer A+Awards 2026 Popular Choice.',
      ctaIcon: 'Ver ICON — la prueba',
      ctaTortosa: 'Verlo en una parcela de Madrid (prototipo con acceso)',
      ctaTalk: 'Hablar con BYLD',
    },
  },
};

// Live stage/milestone — updated from email curation 2026-12-22.
// Dates are planned unless marked confirmed in the copy.
const LIVE = {
  en: { stage: 'Assembly (scheduled 14–18 Dec)', milestone: 'Fit-out & commissioning, Jan (planned)' },
  es: { stage: 'Montaje (programado 14–18 dic)', milestone: 'Acabados y puesta en marcha, ene (planificado)' },
};

const STEP_MS = 11000;

export function openAgentDemo(map, { lang = 'en', onExit, onSeePlots } = {}) {
  let curLang = STR[lang] ? lang : 'en';
  let idx = 0; // 0 overview, 1..7 steps, 8 closing
  let playing = false; // live tracker: viewer drives, play is opt-in
  let timer = null;
  let raf = null;
  let progressStart = 0;

  const el = document.createElement('section');
  el.className = 'agent-demo';
  el.setAttribute('aria-label', 'AGENT live development process demo');
  document.body.appendChild(el);

  const t = () => STR[curLang];
  const total = () => t().steps.length + 2;
  const daysLeft = () => Math.max(0, Math.ceil((OPENING - Date.now()) / 86400000));

  function stageStrip() {
    const cur = idx - 1;
    return `<div class="agent-demo-stages" aria-hidden="true">${t().stages.map((s, i) =>
      `<span class="${i < cur || idx === total() - 1 ? 'done' : i === cur ? 'now' : ''}">${s}</span>`).join('')}</div>`;
  }

  function overviewHtml() {
    const o = t().overview;
    const rows = o.rows.map(([k, v]) => {
      const val = v === 'DAYS'
        ? `${daysLeft()} ${curLang === 'es' ? 'días' : 'days'}`
        : v === 'STAGE' ? LIVE[curLang].stage
        : v === 'MILESTONE' ? LIVE[curLang].milestone : v;
      return `<div class="agent-demo-kv"><span class="k">${k}</span><span class="v">${val}</span></div>`;
    }).join('');
    return `
      <div class="agent-demo-verdict agent-demo-verdict--warn"><b>${o.verdict}</b><small>${o.verdictSub}</small></div>
      <div class="agent-demo-card">${rows}</div>
      <div class="agent-demo-split">
        <div><b>${o.decideTitle}</b><ul>${o.decide.map((d) => `<li>${d}</li>`).join('')}</ul></div>
        <div><b>${o.byldTitle}</b><ul>${o.byld.map((d) => `<li>${d}</li>`).join('')}</ul></div>
      </div>
      <p class="agent-demo-muted">${o.priceNote}</p>
      <div class="agent-demo-tl">${t().steps.map((s, i) => `
        <div class="st ${s.status === 'done' ? 'done' : s.status === 'now' ? 'now' : ''}">
          <button type="button" data-step="${i + 1}">${s.title}</button>
          <span class="d">${t().status[s.status]} · ${s.who}</span>
        </div>`).join('')}
      </div>`;
  }

  function stepHtml(step, i) {
    return `
      <div class="agent-demo-muted">${t().stepOf(i, t().steps.length)}</div>
      <h3>${step.title}
        <span class="agent-demo-status ${step.status}">${t().status[step.status]}</span>
        <span class="agent-demo-lab ${step.label}">${t().labels[step.label]}</span>
      </h3>
      <p><span class="agent-demo-who">${step.who}</span></p>
      <p>${step.body}</p>
      <div class="agent-demo-home"><b>${t().home}</b>${step.home}</div>`;
  }

  function closingHtml() {
    const c = t().closing;
    return `
      <p>${c.body}</p>
      <div class="agent-demo-proof">
        <img src="https://gobyld.com/img/gallery/icon-2.jpg" alt="ICON in snow, Davos"
          loading="lazy" onerror="this.onerror=null;this.src='https://gobyld.com/img/icon-card.jpg'">
        <p class="agent-demo-muted">${c.proof}</p>
      </div>
      <div class="agent-demo-ctas">
        <a class="agent-demo-cta agent-demo-cta--primary" href="../icon/">${c.ctaIcon}</a>
        <a class="agent-demo-cta" href="../tortosa8/">${c.ctaTortosa}</a>
        <a class="agent-demo-cta" href="https://gobyld.com/" target="_blank" rel="noopener">${c.ctaTalk}</a>
      </div>`;
  }

  function render() {
    const closing = idx === total() - 1;
    const headTitle = closing ? t().closing.title : t().title;
    el.innerHTML = `
      <div class="agent-demo-head">
        <div>
          <div class="agent-demo-kick">${t().kicker}</div>
          <h2>${headTitle}</h2>
        </div>
        <div class="agent-demo-headbtns">
          <button type="button" class="agent-demo-lang">${curLang === 'en' ? 'ES' : 'EN'}</button>
          <button type="button" class="agent-demo-exit" aria-label="${t().exit}">✕</button>
        </div>
      </div>
      ${stageStrip()}
      <div class="agent-demo-body" aria-live="polite">
        ${idx === 0 ? overviewHtml() : closing ? closingHtml() : stepHtml(t().steps[idx - 1], idx)}
      </div>
      <div class="agent-demo-controls">
        <button type="button" class="agent-demo-btn agent-demo-prev" aria-label="${t().prev}">‹</button>
        <button type="button" class="agent-demo-btn agent-demo-play" aria-label="${playing ? t().pause : t().play}">${playing ? '❚❚' : '▶'}</button>
        <button type="button" class="agent-demo-btn agent-demo-next" aria-label="${t().next}">›</button>
        <div class="agent-demo-dots" role="tablist">
          ${Array.from({ length: total() }, (_, i) => `<button type="button" role="tab"
            aria-selected="${i === idx}" class="agent-demo-dot${i === idx ? ' active' : ''}"
            data-i="${i}" aria-label="${i === 0 ? t().title : i === total() - 1 ? t().closing.title : t().stepOf(i, t().steps.length)}"></button>`).join('')}
        </div>
      </div>
      <div class="agent-demo-progress"><div class="agent-demo-progress-fill"></div></div>`;

    el.querySelector('.agent-demo-exit').addEventListener('click', close);
    el.querySelector('.agent-demo-lang').addEventListener('click', () => {
      curLang = curLang === 'en' ? 'es' : 'en';
      try { localStorage.setItem('byld.lang', curLang); } catch { /* ignore */ }
      render();
    });
    el.querySelector('.agent-demo-prev').addEventListener('click', () => go(idx - 1));
    el.querySelector('.agent-demo-next').addEventListener('click', () => go(idx + 1));
    el.querySelector('.agent-demo-play').addEventListener('click', togglePlay);
    el.querySelectorAll('.agent-demo-dot').forEach((d) =>
      d.addEventListener('click', () => go(Number(d.dataset.i))));
    el.querySelectorAll('[data-step]').forEach((b) =>
      b.addEventListener('click', () => go(Number(b.dataset.step))));

    const [center, zoom] = CAMERAS[idx];
    map.flyTo(center, zoom, { duration: 1.6 });
    el.scrollTop = 0;
    restartProgress();
  }

  function restartProgress() {
    cancelAnimationFrame(raf);
    progressStart = performance.now();
    const fill = el.querySelector('.agent-demo-progress-fill');
    if (!fill) return;
    const tick = (now) => {
      if (!playing) return;
      const p = Math.min(1, (now - progressStart) / STEP_MS);
      fill.style.width = `${p * 100}%`;
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    if (playing) raf = requestAnimationFrame(tick);
    else fill.style.width = '0%';
  }

  function schedule() {
    clearTimeout(timer);
    if (!playing) return;
    timer = setTimeout(() => {
      if (idx < total() - 1) { idx += 1; render(); schedule(); }
      else { playing = false; render(); }
    }, STEP_MS);
  }

  function go(next) {
    idx = Math.max(0, Math.min(total() - 1, next));
    render(); schedule();
  }

  function togglePlay() {
    playing = !playing;
    if (playing && idx === total() - 1) idx = 0;
    render(); schedule();
  }

  function onKey(e) {
    if (e.key === 'ArrowRight') go(idx + 1);
    else if (e.key === 'ArrowLeft') go(idx - 1);
    else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'Escape') close();
  }

  function close() {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    document.removeEventListener('keydown', onKey);
    el.remove();
    if (onExit) onExit();
  }

  document.addEventListener('keydown', onKey);
  render();
  return { close };
}
