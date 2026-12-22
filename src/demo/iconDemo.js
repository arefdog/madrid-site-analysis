import './iconDemo.css';

// ICON development-process demo — /icon route + entry from the ICON pin.
// Copy uses verified facts only (davos-icon-agent-data-pack 2026-12-21 +
// email curation 2026-12-22). Deliberately NOT used: "installed in 48
// hours / 200+ sqm" (unsubstantiated; the submitted operations concept
// plans phased assembly over December–January crane weeks), any AGENT
// spec (placeholder only), costs, or partner-confidential material.
// Media is referenced from gobyld.com (already public), lazy per step,
// with icon-card.jpg as fallback if a gallery URL ever moves.

const IMG = 'https://gobyld.com/img/gallery/';
const FALLBACK = 'https://gobyld.com/img/icon-card.jpg';
const FILM = 'https://gobyld.com/video/icon-film.mp4';

const ICON = [46.80217, 9.83179];
const AGENT = [46.80156, 9.83324];

// Camera per frame: [center, zoom]. Closing frame pulls back to show
// Davos and Madrid in one view — the process repeats anywhere.
const CAMERAS = [
  [ICON, 16], [ICON, 17], [ICON, 17], [[46.95, 9.2], 10],
  [ICON, 17], [ICON, 16], [ICON, 16], [[43.6, 3.0], 6],
];

const STR = {
  en: {
    kicker: 'BYLD · ICON · Davos',
    title: 'The development process, demonstrated',
    exit: 'Exit demo',
    play: 'Play', pause: 'Pause', prev: 'Previous step', next: 'Next step',
    stepOf: (i, n) => `Step ${i} of ${n}`,
    certainty: 'Certainty',
    housing: 'Same process, housing:',
    fullFilm: 'Watch the full ICON film',
    closingTitle: 'One process. Any plot.',
    closingBody: 'Site, design, approvals, manufacture, assembly, use, repeat. '
      + 'ICON has run the full cycle in Davos in 2025 and 2026 and returns in '
      + 'January 2027. The same process, applied to land, is how BYLD builds housing.',
    ctaPlots: 'See plots in Madrid',
    ctaAgent: 'Watch AGENT being built — live',
    ctaTalk: 'Talk to BYLD',
    stages: ['Brief', 'Design', 'Approved', 'Manufactured', 'Assembled', 'In use', 'Reused', 'Repeat'],
    steps: [
      {
        title: 'Site and brief',
        body: 'Symondsstrasse 7, Davos — between the Congress Center and the Ameron, '
          + 'inside the Hub Culture campus. Client, site and deadline fixed first: '
          + 'the building must stand for WEF week, every January.',
        housing: 'land identified, constraints and deadline fixed before design starts.',
        img: 'icon-2.jpg',
      },
      {
        title: 'Design and engineering',
        body: 'BYLD with SKREINSTUDIOS: 180 m² over two levels, demountable modular '
          + 'units, designed to be taken apart and improved each edition. A digital '
          + 'twin records fabrication, assembly and use.',
        housing: 'design to the parcel envelope, every step recorded.',
        img: 'icon-5.jpg',
      },
      {
        title: 'Approvals',
        body: 'Davos opens WEF building applications in July, due mid-September. '
          + 'The ICON package — building description, fire approval, energy proof, '
          + 'plans — was submitted in July 2026 for January 2027. Fully insulated '
          + 'envelope, floor and roof included, despite the temporary-structure exemption.',
        housing: 'cédula and licence secured before manufacture begins.',
        img: 'icon-1.jpg',
      },
      {
        title: 'Manufacture',
        body: 'Built offsite in Switzerland: Kühni AG in the Emmental, Künzli in Davos. '
          + 'Locally sourced Swiss timber, insulated modular timber-frame elements, '
          + 'wood-fibre insulation, cork, untreated timber shingle façade.',
        housing: 'a prefab supplier manufactures to a fixed spec and a fixed price.',
        img: 'icon-8.jpg',
      },
      {
        title: 'Assembly',
        body: 'Modules arrive by truck and are craned onto removable screw piles — '
          + 'no earthworks, terrain undisturbed. Assembly is planned in phases: '
          + 'ground structure before Christmas, two build weeks in January.',
        housing: 'assembly on prepared foundations; the site phase is measured in weeks, not seasons.',
        video: true, poster: 'icon-4.jpg', film: true,
      },
      {
        title: 'Operate',
        body: 'Davos 2025 debut with partners including S&P Global, Hedera, Imperial '
          + 'and Foreign Policy; back in January 2026 as the V-Lab, programmed back '
          + 'to back through WEF week. Natural ventilation, EV charging and edge '
          + 'computing integrated. Architizer A+Awards 2026, Popular Choice.',
        housing: 'handover, warranties, a building in use — not a building site.',
        img: 'icon-3.jpg',
      },
      {
        title: 'Demount and return',
        body: 'Demounted in the week after WEF, site restored, asset kept. Third '
          + 'edition January 2027, with AGENT — the next iteration — 130 m away '
          + 'on the Promenade.',
        housing: 'repeat on the next plot; the system improves and cost per use falls.',
        img: 'icon-6.jpg',
      },
    ],
  },
  es: {
    kicker: 'BYLD · ICON · Davos',
    title: 'El proceso de desarrollo, demostrado',
    exit: 'Salir de la demo',
    play: 'Reproducir', pause: 'Pausar', prev: 'Paso anterior', next: 'Paso siguiente',
    stepOf: (i, n) => `Paso ${i} de ${n}`,
    certainty: 'Certeza',
    housing: 'El mismo proceso, en vivienda:',
    fullFilm: 'Ver la película completa del ICON',
    closingTitle: 'Un proceso. Cualquier parcela.',
    closingBody: 'Parcela, diseño, licencias, fabricación, montaje, uso, repetir. '
      + 'El ICON ha completado el ciclo en Davos en 2025 y 2026 y vuelve en enero '
      + 'de 2027. El mismo proceso, aplicado al suelo, es como BYLD construye vivienda.',
    ctaPlots: 'Ver parcelas en Madrid',
    ctaAgent: 'Ver AGENT en construcción — en directo',
    ctaTalk: 'Hablar con BYLD',
    stages: ['Encargo', 'Diseño', 'Aprobado', 'Fabricado', 'Montado', 'En uso', 'Reutilizado', 'Repetir'],
    steps: [
      {
        title: 'Parcela y encargo',
        body: 'Symondsstrasse 7, Davos — entre el Congress Center y el Ameron, dentro '
          + 'del campus de Hub Culture. Cliente, parcela y plazo fijados primero: '
          + 'el edificio debe estar en pie la semana del WEF, cada enero.',
        housing: 'suelo identificado, condicionantes y plazo fijados antes de diseñar.',
        img: 'icon-2.jpg',
      },
      {
        title: 'Diseño e ingeniería',
        body: 'BYLD con SKREINSTUDIOS: 180 m² en dos niveles, unidades modulares '
          + 'desmontables, diseñado para desmontarse y mejorar en cada edición. Un '
          + 'gemelo digital registra fabricación, montaje y uso.',
        housing: 'diseño según la envolvente de la parcela, cada paso registrado.',
        img: 'icon-5.jpg',
      },
      {
        title: 'Licencias',
        body: 'Davos abre las solicitudes de obra del WEF en julio, con entrega a '
          + 'mediados de septiembre. El expediente del ICON — memoria, aprobación '
          + 'de incendios, justificación energética, planos — se presentó en julio '
          + 'de 2026 para enero de 2027. Envolvente totalmente aislada, suelo y '
          + 'cubierta incluidos, pese a la exención de estructura temporal.',
        housing: 'cédula y licencia aseguradas antes de fabricar.',
        img: 'icon-1.jpg',
      },
      {
        title: 'Fabricación',
        body: 'Construido fuera de la parcela, en Suiza: Kühni AG en el Emmental, '
          + 'Künzli en Davos. Madera suiza local, elementos modulares de entramado '
          + 'de madera aislados, fibra de madera, corcho, fachada de tejas de '
          + 'madera sin tratar.',
        housing: 'un fabricante prefabrica con especificación y precio cerrados.',
        img: 'icon-8.jpg',
      },
      {
        title: 'Montaje',
        body: 'Los módulos llegan en camión y se izan con grúa sobre pilotes '
          + 'atornillados desmontables — sin movimiento de tierras, el terreno '
          + 'queda intacto. El montaje se planifica por fases: estructura de suelo '
          + 'antes de Navidad, dos semanas de montaje en enero.',
        housing: 'montaje sobre cimentación preparada; la fase en parcela se mide en semanas.',
        video: true, poster: 'icon-4.jpg', film: true,
      },
      {
        title: 'Uso',
        body: 'Estreno en Davos 2025 con socios como S&P Global, Hedera, Imperial '
          + 'y Foreign Policy; de vuelta en enero de 2026 como V-Lab, con programa '
          + 'continuo durante la semana del WEF. Ventilación natural, carga de VE '
          + 'y computación edge integrados. Architizer A+Awards 2026, Popular Choice.',
        housing: 'entrega, garantías, un edificio en uso — no una obra.',
        img: 'icon-3.jpg',
      },
      {
        title: 'Desmontaje y retorno',
        body: 'Desmontado la semana siguiente al WEF, parcela restaurada, activo '
          + 'conservado. Tercera edición en enero de 2027, con AGENT — la siguiente '
          + 'iteración — a 130 m, en la Promenade.',
        housing: 'repetir en la siguiente parcela; el sistema mejora y el coste por uso baja.',
        img: 'icon-6.jpg',
      },
    ],
  },
};

const STEP_MS = 11000; // 7 steps + closing ≈ 88 s autoplay

export function openIconDemo(map, { lang = 'en', onExit, onSeePlots } = {}) {
  const frames = (s) => [...s.steps, null]; // null = closing frame
  let curLang = STR[lang] ? lang : 'en';
  let idx = 0;
  let playing = true;
  let timer = null;
  let progressStart = 0;
  let raf = null;

  const el = document.createElement('section');
  el.className = 'icon-demo';
  el.setAttribute('aria-label', 'ICON development process demo');
  document.body.appendChild(el);

  const s = () => STR[curLang];
  const total = () => frames(s()).length;

  function mediaHtml(step) {
    if (!step) {
      return `<img class="icon-demo-media" src="${IMG}icon-2.jpg" alt="ICON in snow, Davos"
        loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK}'">`;
    }
    if (step.video) {
      // Real process film (19.7 MB): click-to-play only, nothing downloads
      // until the viewer asks. The candy loop is a model render, not assembly.
      return `<video class="icon-demo-media" src="${FILM}" poster="${IMG}${step.poster}"
        controls playsinline preload="none"></video>`;
    }
    return `<img class="icon-demo-media" src="${IMG}${step.img}" alt="ICON, Davos"
      loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK}'">`;
  }

  function render() {
    const t = s();
    const step = frames(t)[idx];
    const closing = !step;
    el.innerHTML = `
      <div class="icon-demo-head">
        <div>
          <div class="icon-demo-kicker">${t.kicker}</div>
          <h2>${closing ? t.closingTitle : t.title}</h2>
        </div>
        <div class="icon-demo-headbtns">
          <button type="button" class="icon-demo-lang">${curLang === 'en' ? 'ES' : 'EN'}</button>
          <button type="button" class="icon-demo-exit" aria-label="${t.exit}">✕</button>
        </div>
      </div>
      <div class="icon-demo-cert" aria-hidden="true">
        <div class="icon-demo-cert-label"><span>${t.certainty}</span><span>${t.stages[idx]}</span></div>
        <div class="icon-demo-cert-track"><div class="icon-demo-cert-fill" style="width:${((idx + 1) / total()) * 100}%"></div></div>
      </div>
      <div class="icon-demo-mediawrap">${mediaHtml(step)}</div>
      <div class="icon-demo-body" aria-live="polite">
        ${closing
          ? `<p>${t.closingBody}</p>
             <div class="icon-demo-ctas">
               <a class="icon-demo-cta icon-demo-cta--primary" href="../agent/">${t.ctaAgent}</a>
               <button type="button" class="icon-demo-cta">${t.ctaPlots}</button>
               <a class="icon-demo-cta" href="https://gobyld.com/" target="_blank" rel="noopener">${t.ctaTalk}</a>
             </div>`
          : `<div class="icon-demo-stepno">${t.stepOf(idx + 1, t.steps.length)}</div>
             <h3>${step.title}</h3>
             <p>${step.body}</p>
             <p class="icon-demo-housing"><b>${t.housing}</b> ${step.housing}</p>`}
      </div>
      <div class="icon-demo-controls">
        <button type="button" class="icon-demo-btn icon-demo-prev" aria-label="${t.prev}">‹</button>
        <button type="button" class="icon-demo-btn icon-demo-play" aria-label="${playing ? t.pause : t.play}">${playing ? '❚❚' : '▶'}</button>
        <button type="button" class="icon-demo-btn icon-demo-next" aria-label="${t.next}">›</button>
        <div class="icon-demo-dots" role="tablist">
          ${frames(t).map((_, i) => `<button type="button" role="tab" aria-selected="${i === idx}"
            class="icon-demo-dot${i === idx ? ' active' : ''}" data-i="${i}"
            aria-label="${i < t.steps.length ? t.stepOf(i + 1, t.steps.length) : t.closingTitle}"></button>`).join('')}
        </div>
      </div>
      <div class="icon-demo-progress"><div class="icon-demo-progress-fill"></div></div>`;

    el.querySelector('.icon-demo-exit').addEventListener('click', close);
    el.querySelector('.icon-demo-lang').addEventListener('click', () => {
      curLang = curLang === 'en' ? 'es' : 'en';
      try { localStorage.setItem('byld.lang', curLang); } catch { /* ignore */ }
      render(); restartProgress();
    });
    el.querySelector('.icon-demo-prev').addEventListener('click', () => go(idx - 1));
    el.querySelector('.icon-demo-next').addEventListener('click', () => go(idx + 1));
    el.querySelector('.icon-demo-play').addEventListener('click', togglePlay);
    el.querySelectorAll('.icon-demo-dot').forEach((d) =>
      d.addEventListener('click', () => go(Number(d.dataset.i))));
    const cta = el.querySelector('.icon-demo-ctas button');
    if (cta) cta.addEventListener('click', () => { close(); if (onSeePlots) onSeePlots(); });

    const [center, zoom] = CAMERAS[idx];
    map.flyTo(center, zoom, { duration: 1.6 });
    restartProgress();
  }

  function restartProgress() {
    cancelAnimationFrame(raf);
    progressStart = performance.now();
    const fill = el.querySelector('.icon-demo-progress-fill');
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
  schedule();
  return { close };
}
