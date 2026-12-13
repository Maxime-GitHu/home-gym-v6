'use strict';

const ICONS = {
  logo: '<path d="M2 5v6m3-8v10m6-10v10m3-8v6M5 8h6"/>',
  workout: '<path d="M2 5v6m3-8v10m6-10v10m3-8v6M5 8h6"/>',
  history: '<rect x="2.5" y="4" width="11" height="9.5" rx="2"/><path d="M5 2.5v3m6-3v3M2.5 7h11m-8 3h2"/>',
  progress: '<path d="M2.5 2.5v11h11m-8-3 2.5-3 2 1 3-4"/>',
  guide: '<path d="M8 4v9.5M8 4c-1.5-1.4-3.2-1.7-5.5-1.5V12c2.2-.2 4 .2 5.5 1.5m0-9.5c1.5-1.4 3.2-1.7 5.5-1.5V12c-2.2-.2-4 .2-5.5 1.5"/>',
  settings: '<path d="M2.5 4h11m-11 4h11m-11 4h11"/><circle cx="6" cy="4" r="1.4"/><circle cx="10.5" cy="8" r="1.4"/><circle cx="6" cy="12" r="1.4"/>',
  edit: '<path d="m10.5 3 2.5 2.5M3 13l3.2-.7 7-7a1.8 1.8 0 0 0-2.5-2.5l-7 7L3 13Z"/>',
  check: '<path d="m3.5 8 3 3 6-6"/>',
  clock: '<circle cx="8" cy="8" r="5.5"/><path d="M8 4.7v3.5l2.2 1.1"/>',
  close: '<path d="m4 4 8 8m0-8-8 8"/>',
  down: '<path d="m4 6 4 4 4-4"/>',
  plus: '<path d="M8 3.5v9m-4.5-4.5h9"/>',
  minus: '<path d="M3.5 8h9"/>',
  play: '<path d="M5 3v10l8-5-8-5Z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M5.5 4v8m5-8v8" stroke-width="2.8"/>',
  download: '<path d="M8 2v8m-3-3 3 3 3-3m-8 4v2.5h10V11"/>'
};
const PAGES = {
  workout: 'Séance',
  history: 'Journal',
  progress: 'Progression',
  guide: 'Guide',
  settings: 'Réglages'
};
const app = document.querySelector('#app');
const editor = document.querySelector('#editor');
const BACKUP=STORE+'_before_v8';
let chartGear='',data;
let storageProblem = '';
try {
  const stored = localStorage.getItem(STORE);
  const raw = stored === null ? null : JSON.parse(stored);
  data = stored === null ? newData() : checkedData(raw);
  if (stored !== null && raw.version !== 3) {
    const serialized = JSON.stringify(data);
    localStorage.setItem(BACKUP, stored);
    if (localStorage.getItem(BACKUP) !== stored) throw Error('Copie non vérifiée');
    localStorage.setItem(STORE, serialized);
  }
} catch (error) {
  const cause = error.name === 'QuotaExceededError' ? 'Espace de stockage insuffisant.'
    : error.name === 'SecurityError' ? 'Accès au stockage refusé.'
    : error instanceof SyntaxError ? 'JSON local illisible.'
    : 'Les données ou la copie de sécurité n’ont pas pu être validées.';
  storageProblem = 'Échec de la migration ou de la lecture. ' + cause +
    ' Les données originales n’ont pas été remplacées. Enregistrement bloqué. Exporte le JSON original avant toute restauration.';
  data = newData();
}
let page = storageProblem ? 'settings' : 'workout';
let selection = nextDateWorkout(data);
let editId = null;
let workout = makeDraft(data, selection, editId);
let chartId = 'chest';
let editorTrigger = null;
let stopMotion = null;
let notifiedTimer = null;
let toastTimeout;

function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

function formatDate(value, options = {weekday:'long', day:'numeric', month:'long'}) {
  return new Date(value + 'T12:00:00').toLocaleDateString('fr-BE', options);
}

function toast(message) {
  const element = document.querySelector('#toast');
  element.textContent = message;
  element.classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => element.classList.remove('visible'), 3000);
}

function commit(next, replace = false) {
  if (storageProblem && !replace) {
    toast('Restaure une sauvegarde ou réinitialise le stockage dans Réglages.');
    return false;
  }
  try {
    localStorage.setItem(STORE, JSON.stringify(next));
  } catch {
    toast('Impossible d’enregistrer sur cet appareil.');
    return false;
  }
  data = next;
  storageProblem = '';
  return true;
}

function storeWorkout(next = workout, loads = data.loads, timer = data.timer) {
  const key = draftKey(selection, editId);
  if (!commit({...data, loads, timer, drafts: {...data.drafts, [key]: next}})) return false;
  workout = next;
  return true;
}

function navigation() {
  return `<nav class="navigation" aria-label="Navigation principale">
    ${Object.entries(PAGES).map(([id, label]) => `
      <button type="button" data-page="${id}" ${page === id ? 'aria-current="page"' : ''}>
        ${icon(id)}<span>${label}</span>
      </button>`).join('')}
  </nav>`;
}

function render({keepPosition = false, focusId = ''} = {}) {
  const top = window.scrollY;
  app.innerHTML = `<div class="frame">
    <header class="sidebar">
      <button class="wordmark" data-page="workout" aria-label="Home Gym, séance">
        <span class="brand-icon">${icon('logo', 23)}</span><span>HOME<span class="brand-space"> </span>GYM</span>
      </button>
      ${navigation()}
      <div class="sidebar-foot">Carnet d’entraînement</div>
    </header>
    <main id="content" tabindex="-1">
      ${storageProblem ? `<p class="notice warning" role="alert">${escapeHTML(storageProblem)}</p>` : ''}
      ${{workout: workoutPage, history: historyPage, progress: progressPage, guide: guidePage, settings: settingsPage}[page]()}
    </main>
    <div id="timer" class="timer-panel" hidden></div>
  </div>`;
  updateTimer(false);
  window.scrollTo(0, keepPosition ? top : 0);
  if (focusId) document.getElementById(focusId)?.focus({preventScroll: true});
}

function workoutPage() {
  const count = countDone(workout);
  const total = totalSets(workout);
  const exercises = activeExercises(workout);
  const next = exercises.find(ex => workout.exercises[ex.id].some(set => !set.done));
  const setWord = count === 1 ? 'série validée' : 'séries validées';
  return `
    <div class="page-heading">
      <div><p class="overline">${escapeHTML(formatDate(workout.date))}</p><h1>${editId ? 'Modifier la séance' : 'Ma séance'}</h1></div>
      ${editId ? '<button class="button secondary" data-action="exit-edit">Retour au journal</button>' :
        `<label class="date-field" title="Date de séance">${icon('history',18)}<span> Date</span><input id="workout-date" type="date" aria-label="Date de séance" value="${escapeHTML(selection.date)}"></label>`}
    </div>
    <section class="session-banner" aria-label="Progression de la séance">
      <div class="banner-content">
        ${editId ? `<span class="session-label">Séance ${workout.workout}</span>` :
          `<div class="segments banner-switch" role="group" aria-label="Choisir le programme">
            ${['A','B'].map(id => `<button type="button" id="workout-${id}" data-workout="${id}" aria-pressed="${selection.workout === id}">Séance ${id}</button>`).join('')}
          </div>`}
        <p class="banner-title">${count === total ? 'Séance complète' : 'Au programme'}</p>
        <p class="banner-meta">${exercises.length} exercices <span>·</span> ${total} séries</p>
      </div>
      <div class="banner-status">
        <p><strong>${count}<span> / ${total}</span></strong> ${setWord}</p>
        <progress max="${total}" value="${count}" aria-label="Séries validées"></progress>
        ${next ? `<a class="next-exercise" href="#exercise-${next.id}">${count ? 'Reprendre la séance' : 'Aller au premier exercice'}</a>` : ''}
      </div>
    </section>
    ${!editId&&!workout.startedAt&&!workout.legacy?'<button class="button primary launch" data-action="begin">Démarrer la séance</button>':''}
    ${workout.startedAt?`<p class="help-text">Début à ${new Date(workout.startedAt).toLocaleTimeString('fr-FR')}</p>`:''}
    ${workout.legacy?'<p class="notice">Les séries V7 sont détaillées sous chaque validation. Pour corriger le matériel, ouvre Réglages → Historique V7.</p>':''}
    <div class="session-shortcuts">
      ${!editId ? `<button class="button secondary" id="quick-rest" data-action="choose-rest">${icon('clock', 18)} Repos</button>` : ''}
      <a class="button secondary" href="#finish-session">${icon('check', 17)} Fin de séance</a>
    </div>
    <div class="workout-layout">
      <section class="exercise-list" aria-label="Exercices de la séance">
        <h2>Exercices</h2>
        ${exercises.map(exerciseCard).join('')}
      </section>
      <aside class="session-aside" aria-label="Enregistrement et repos">
        ${!editId ? restCard() : ''}
        <section class="card finish-card" id="finish-session">
          <h2>${editId ? 'Modifications' : 'Fin de séance'}</h2>
          <label class="field" for="session-notes">Note <span>facultative</span></label>
          <textarea id="session-notes" rows="2" maxlength="4000" placeholder="Comment s’est passée la séance ?">${escapeHTML(workout.notes)}</textarea>
          <button class="button primary" data-action="save-session" ${count ? '' : 'disabled'}>${icon('check',18)} ${editId ? 'Enregistrer les modifications' : 'Enregistrer la séance'}</button>
          <p class="save-hint">${count ? (count < total ? 'Le journal comptabilise les séries cochées.' : 'Tes séries sont prêtes pour le journal.') : 'Coche une série pour pouvoir enregistrer.'}</p>
        </section>
      </aside>
    </div>`;
}

function exerciseCard(ex) {
  const sets = workout.exercises[ex.id];
  const done = sets.filter(set => set.done).length;
  const load = exerciseLoad(data, workout, ex.id, Boolean(editId));
  const resistance = isBand(ex) ? 'Bandes' : 'Charge';
  const label = load ? displayLoad(ex, load) : workout.skipped[ex.id] ? 'Non renseignée' : '';
  return `<article class="card exercise ${done === sets.length ? 'complete' : ''}" id="exercise-${ex.id}">
    <div class="exercise-heading">
      <div class="exercise-name"><span class="exercise-group">${escapeHTML(EXPLAIN[ex.id].focus)}</span><h3>${escapeHTML(ex.name)}</h3>
        <p>${workout.legacy?sets.length+' séries':sets.length+' × '+escapeHTML(ex.target)}</p></div>
      <span class="set-count" aria-label="${done} séries validées sur ${sets.length}">${done === sets.length ? icon('check', 15) : ''}${done}/${sets.length}</span>
    </div>
    ${editId&&workout.legacy?`<div class="gearline"><small>Historique V7</small></div>`:`<div class="gearline"><strong>${ex.gear}</strong><small>Repos ${ex.rest} s</small></div>`}
    ${previousLine(ex)}
    <div class="exercise-controls">
      <button ${ex.g==="p"?"disabled":""} class="load-button ${label ? 'has-load' : ''}" id="load-${ex.id}" data-action="load" data-ex="${ex.id}" aria-label="${(label ? 'Modifier ' : 'Renseigner ') + resistance.toLowerCase()} – ${escapeHTML(ex.name)}${label ? ', ' + escapeHTML(label) : ''}">
        ${icon(label ? 'edit' : 'plus', 17)} <span>${ex.g==='p'?'Poids du corps':label ? escapeHTML(label) : (isBand(ex) ? 'Renseigner les bandes' : 'Renseigner la charge')}</span>
      </button>
      <button class="technique-button" id="tech-${ex.id}" data-action="technique" data-ex="${ex.id}" aria-label="Technique – ${escapeHTML(ex.name)}">${icon('guide', 17)}<span>Technique</span></button>
    </div>
    <div class="set-grid" style="--set-count:${Math.min(3,sets.length)}">
      ${sets.map((set, index) => setCell(ex, set, index, load)).join('')}
    </div>
    <div class="extras"><button data-action="extra" data-ex="${ex.id}">＋ Série</button>
    <details ${workout.comments[ex.id]?'open':''}><summary>Commentaire</summary><textarea aria-label="Note ${ex.name}" rows="2" data-note="${ex.id}">${escapeHTML(workout.comments[ex.id]||'')}</textarea></details></div>
  </article>`;
}

function setCell(ex, set, index, current) {
  const number = index + 1;
  const reps = set.reps || (set.done ? '—' : defaultReps(ex));
  const differentLoad = set.done;
  const actualLoad = set.done ? actual(interpreted(ex.id,set,workout)) : '';
  return `<div class="set-cell ${set.done ? 'checked' : ''}">
    <div class="set-info"><span>Série ${number}</span>
      <button class="reps-button" id="reps-${ex.id}-${index}" data-action="reps" data-ex="${ex.id}" data-set="${index}" aria-label="Modifier les répétitions de la série ${number}, ${escapeHTML(ex.name)}, ${escapeHTML(reps)}">${escapeHTML(reps)} <small>rép.</small></button>
    </div>
    <button class="set-check" id="set-${ex.id}-${index}" data-action="set" data-ex="${ex.id}" data-set="${index}" aria-label="${set.done ? 'Décocher' : 'Valider'} la série ${number}, ${escapeHTML(ex.name)}" aria-pressed="${set.done}">${icon('check', 19)}</button>
    ${differentLoad ? `<small class="set-load">${escapeHTML(actualLoad)}</small>` : ''}
  </div>`;
}

function restCard() {
  return `<section class="card rest-card">
    <h2>${icon('clock', 20)} Repos</h2>
    <div class="segments rest-options" role="group" aria-label="Lancer le repos">
      ${[[60, '1:00'], [90, '1:30'], [120, '2:00']].map(([seconds, label]) => `<button data-action="start-timer" data-seconds="${seconds}">${label}</button>`).join('')}
    </div>
    <p>${data.settings.autoRest ? `Départ automatique après une série · ${clockText(data.settings.rest)}` : 'Départ manuel'}</p>
  </section>`;
}

function historyPage() {
  const sessions = sortSessions(data.sessions);
  const drafts = Object.entries(data.drafts).filter(([key, draft]) => !key.startsWith('edit_') && (draft.startedAt || draft.plan || countDone(draft) || draft.notes || Object.keys(draft.loads).length || Object.values(draft.exercises).flat().some(set => set.reps)));
  return `<div class="page-heading"><div><h1>Journal</h1><p class="subtitle">${sessions.length} séance${sessions.length === 1 ? '' : 's'} enregistrée${sessions.length === 1 ? '' : 's'}</p></div></div>
    ${drafts.length ? `<h2>Séances en cours</h2><div class="record-grid">${[...drafts].reverse().map(([, draft]) => `
      <article class="card record"><p class="record-date">${escapeHTML(formatDate(draft.date))}</p><h3>Séance ${draft.workout}</h3><p>${countDone(draft)} / ${totalSets(draft)} séries</p>
        <button class="button secondary" data-action="resume" data-date="${draft.date}" data-workout="${draft.workout}">Reprendre</button></article>`).join('')}</div>` : ''}
    ${sessions.length ? `<div class="actions journal-export"><button class="button secondary" id="export-chatgpt" data-action="export-chatgpt">Exporter · ChatGPT</button></div>` : ''}
    <h2>Séances enregistrées</h2>
    ${sessions.length ? `<div class="record-grid">${sessions.map(session => `<article class="card record">
      <p class="record-date">${escapeHTML(formatDate(session.date, {weekday:'short', day:'numeric', month:'long', year:'numeric'}))}</p>
      <h3>Séance ${session.workout}</h3><p>${countDone(session)} / ${totalSets(session)} séries validées</p>
      <p>${session.durationSec!=null?clockText(session.durationSec)+' · ':''}${session.startedAt?new Date(session.startedAt).toLocaleTimeString('fr-FR'):''}</p>
      <details><summary>Détail des séries</summary><pre>${escapeHTML(journal([interpretedSession(session)]))}</pre></details>
      ${session.notes ? `<p class="record-note">${escapeHTML(session.notes)}</p>` : ''}
      <div class="actions"><button class="button secondary" data-action="edit-session" data-id="${escapeHTML(session.id)}">Ouvrir</button>
        <button class="button text-danger" data-action="delete-session" data-id="${escapeHTML(session.id)}">Supprimer</button></div></article>`).join('')}</div>`
      : '<div class="card empty"><h3>Le journal est encore vide</h3><p>Tes séances apparaîtront ici après leur enregistrement.</p><button class="button primary" data-page="workout">Ouvrir ma séance</button></div>'}`;
}

function chart(points, label) {
  if (!points.length) return '<p class="empty-chart">Les valeurs apparaîtront après une séance enregistrée.</p>';
  const max = Math.max(1, ...points.map(point => point.value));
  const xy = points.map((point, index) => [points.length === 1 ? 252 : 42 + index * 420 / (points.length - 1), 142 - point.value * 115 / max]);
  const format = value => new Intl.NumberFormat('fr-BE', {maximumFractionDigits: 2}).format(value);
  const dateLabel = point => formatDate(point.date, {day:'numeric', month:'short'});
  return `<svg class="chart" viewBox="0 0 496 172" role="img" aria-label="${escapeHTML(label)}">
    ${[0,1,2,3].map(index => `<line x1="42" x2="462" y1="${27 + index * 115 / 3}" y2="${27 + index * 115 / 3}"/><text x="2" y="${31 + index * 115 / 3}">${format(max * (3-index) / 3)}</text>`).join('')}
    <polyline points="${xy.map(point => point.join(',')).join(' ')}"/>
    ${xy.map(([x, y], index) => `<circle cx="${x}" cy="${y}" r="4"><title>${escapeHTML(dateLabel(points[index]))}, ${format(points[index].value)}</title></circle>`).join('')}
    <text text-anchor="${points.length === 1 ? 'middle' : 'start'}" x="${xy[0][0]}" y="165">${escapeHTML(dateLabel(points[0]))}</text>
    ${points.length > 1 ? `<text text-anchor="end" x="462" y="165">${escapeHTML(dateLabel(points.at(-1)))}</text>` : ''}
  </svg><p class="chart-last">Dernière valeur <strong>${format(points.at(-1).value)}</strong></p>`;
}

function progressPage() {
  const showCableCrunch = data.sessions.some(session => session.exercises.crunch?.some(set => set.done));
  const choices = showCableCrunch ? TRACKED_EXERCISES : EXERCISES;
  if (!choices.some(ex => ex.id === chartId)) chartId = choices[0].id;
  const history=sortSessions(data.sessions).map(interpretedSession);
  const used=[...new Set(history.flatMap(x=>(x.exercises[chartId]||[]).filter(s=>s.done).map(s=>s.g)))];
  if(!used.includes(chartGear))chartGear=used[0]||variants[chartId][0];
  const ex=equip(catalog(chartId),chartGear);
  const points = history.reverse().flatMap(session => {
    const sets = (session.exercises[chartId] || []).filter(set => set.done&&set.g===chartGear);
    if (!sets.length) return [];
    const loads = sets.filter(set => numericLoad.test(set.load)).map(set => Number(set.load.replace(',', '.'))).filter(Number.isFinite);
    const bands = [...new Set(sets.map(set => set.load).filter(hasLoad))];
    return [{date: session.date, reps: sets.reduce((sum, set) => sum + (Number(set.reps) || 0), 0), load: loads.length ? Math.max(...loads) : null, bands}];
  });
  return `<div class="page-heading"><div><h1>Progression</h1><p class="subtitle">À partir des séries validées dans le journal.</p></div></div>
    <div class="metrics"><div class="card"><strong>${data.sessions.length}</strong><span>Séances</span></div><div class="card"><strong>${data.sessions.reduce((count, session) => count + countDone(session), 0)}</strong><span>Séries validées</span></div></div>
    <section class="card settings-card">
      <label class="field" for="chart-ex">Exercice</label>
      <select id="chart-ex">${choices.map(item => `<option value="${item.id}" ${item.id === chartId ? 'selected' : ''}>${escapeHTML(item.name)}</option>`).join('')}</select>
      ${used.length?`<select aria-label="Matériel" id="filter">${used.map(g=>`<option value="${g}" ${g===chartGear?'selected':''}>${GEAR[g]}</option>`).join('')}</select>`:''}
      ${history.some(x=>x.exercises[chartId]?.some(s=>s.done&&s.g===chartGear&&s.source))?`<p class="help-text">Historique V7 inclus. Les estimations sont signalées dans le journal.</p><button class="button secondary" data-review="${chartId}">Vérifier le matériel V7</button>`:''}<h2>Répétitions par séance</h2>
      ${chart(points.map(point => ({date: point.date, value: point.reps})), 'Total des répétitions validées par séance')}
      ${isBand(ex) ? `<h2>Bandes utilisées</h2><ul class="band-history">${points.filter(point => point.bands.length).reverse().map(point => `<li>${escapeHTML(formatDate(point.date, {day:'numeric', month:'short', year:'numeric'}))}<strong>${escapeHTML(point.bands.join(' · '))}</strong></li>`).join('') || '<li>Aucune bande renseignée pour cet exercice.</li>'}</ul>`
          : !ex.unit?'': `<h2>Charge maximale <small>${escapeHTML(ex.unit)}</small></h2>${chart(points.flatMap(point => point.load === null ? [] : [{date: point.date, value: point.load}]), 'Charge maximale validée par séance')}`}
    </section>`;
}

function guidePage() {
  return `<div class="page-heading"><div><h1>Guide</h1><p class="subtitle">Ton programme A/B et les gestes, exercice par exercice.</p></div></div>
    <section class="card settings-card">
      <h2>Ton programme A/B</h2>
      <div class="segments" role="group" aria-label="Semaine du programme">${[1,2].map(week => `<button id="week-${week}" data-action="week" data-week="${week}" aria-pressed="${data.settings.week === week}">Semaine ${week}</button>`).join('')}</div>
      <div class="week">${['Dimanche','Mardi','Jeudi'].map((day, index) => `<div><span>${day}</span><strong>${(data.settings.week === 1 ? 'ABA' : 'BAB')[index]}</strong></div>`).join('')}</div>
      <ul class="guide-notes">
        <li>Échauffement prévu dans ton programme : 5 min de marche ou de vélo doux, puis une série légère du premier exercice.</li>
        <li>Comme repère, garde environ 1 à 2 répétitions possibles en fin de série. Quand toutes les séries atteignent le haut de la fourchette avec un geste maîtrisé, augmente légèrement la charge.</li>
        <li>Pour les élastiques, garde des bandes et une distance à l’ancrage comparables d’une séance à l’autre.</li>
        <li>Garde les exercices de rééducation du kiné séparés. Si un mouvement réveille la douleur près de l’omoplate, arrête-le et demande conseil à ton kiné. Les shrugs restent facultatifs, après son accord.</li>
      </ul>
    </section>
    <h2>Bibliothèque des exercices</h2>
    <div class="library-list">${EXERCISES.map(ex => `<button class="library-item card" id="guide-${ex.id}" data-action="technique" data-ex="${ex.id}">
      <span><strong>${escapeHTML(ex.name)}</strong><small>${escapeHTML(ex.gear)}</small></span>${icon('guide', 20)}
    </button>`).join('')}</div>`;
}

function settingsPage() {
  return `<div class="page-heading"><div><h1>Réglages</h1><p>Home Gym V8.2</p></div></div>
    ${materialSettings()}<section class="card settings-card"><h2>Programmes</h2><p>Les changements s’appliquent aux futures séances. Les brouillons restent inchangés.</p>
    <div class="actions">${['A','B'].map(k=>`<button class="button secondary" data-plan="${k}">Modifier ${k}</button>`).join('')}</div></section>
    <section class="card settings-card">
      <h2>Chronomètre de repos</h2>
      <label class="toggle"><input id="auto-rest" type="checkbox" ${data.settings.autoRest ? 'checked' : ''}><span>Lancer après chaque série validée</span></label>
      <label class="field" for="rest-duration">Durée par défaut</label>
      <select id="rest-duration">${[60,90,120].map(seconds => `<option value="${seconds}" ${data.settings.rest === seconds ? 'selected' : ''}>${clockText(seconds)}</option>`).join('')}</select>
    </section>
    <section class="card settings-card">
      <h2>Données et sauvegarde</h2>
      <p>Tes séances, tes brouillons et tes charges restent dans le stockage de cette app sur cet appareil. Pour les transférer vers une nouvelle adresse ou un autre appareil, exporte puis importe un JSON. Les sauvegardes Home Gym V6 et V7 sont compatibles.</p>
      <div class="actions"><button class="button primary" data-action="export-json">${icon('download',17)} Exporter JSON</button>
        <button class="button secondary" data-action="export-csv">Exporter CSV</button><button class="button secondary" data-action="original">Copie avant migration</button>
        <button class="button secondary" data-action="import">Importer JSON</button>
        <input hidden type="file" id="import-json" accept=".json,application/json"></div>
    </section>
    <section class="card settings-card">
      <h2>Installer sur iPhone</h2>
      <p>Ouvre cette adresse dans Safari. Dans le menu Partager, sélectionne « Sur l’écran d’accueil » puis « Ajouter ». Ouvre une première fois l’app avec une connexion pour préparer le mode hors ligne.</p>
    </section>
    <section class="card settings-card"><h2>Effacer les données</h2>
      <p>Cette action supprime les séances, les brouillons et les charges mémorisées de cette app sur l’appareil.</p>
      <button class="button text-danger" data-action="erase">Effacer les données locales</button>
    </section>`;
}

function openEditor(title, contents, trigger, className = '') {
  editorTrigger = trigger;
  editor.className = className;
  editor.innerHTML = `<div class="dialog-head"><h2 id="editor-title">${title}</h2>
    <button type="button" class="icon-button" data-action="close" aria-label="Fermer">${icon('close')}</button></div>${contents}`;
  if (!editor.open) editor.showModal();
}

editor.addEventListener('click', event => {
  if (event.target === editor) editor.close();
});
editor.addEventListener('close', () => {
  stopMotion?.();
  stopMotion = null;
  if (!editorTrigger) return;
  document.getElementById(editorTrigger)?.focus({preventScroll: true});
  editorTrigger = null;
});

function openLoad(ex, trigger, pendingIndex) {
  const current = exerciseLoad(data, workout, ex.id, Boolean(editId));
  const refs=!isBand(ex)?[]:[...new Set([...data.sessions,workout].flatMap(x=>Object.values(x.exercises).flat().filter(s=>s.g==='b'&&s.load).map(s=>s.load)))];
  const band = isBand(ex);
  openEditor(band ? 'Bandes utilisées' : 'Charge utilisée', `
    <p class="dialog-context">${escapeHTML(ex.name)} · ${ex.gear}</p>
    <form id="load-form">
      <label class="field" for="edit-load">${band ? 'Couleur ou combinaison' : escapeHTML(ex.unit)}</label>
      ${band?`<datalist id="bands">${refs.map(v=>`<option value="${escapeHTML(v)}"></option>`).join('')}</datalist>`:''}
      <input autofocus ${band?'list="bands"':''} id="edit-load" value="${escapeHTML(current)}" inputmode="${band ? 'text' : 'decimal'}" maxlength="60" placeholder="${band ? 'P. ex. rouge + noire' : 'P. ex. 12,5'}" autocomplete="off" required>
      <p class="help-text">${editId ? 'Appliquée aux prochaines séries cochées de cette séance.' : 'Mémorisée après validation pour ce matériel dans les séances A et B. Les séries déjà validées gardent leur charge.'}</p>
      <p class="form-error" id="load-error" role="alert" hidden></p>
      <div class="actions">
        <button class="button primary" type="submit">${pendingIndex === undefined ? 'Mémoriser' : 'Mémoriser et valider'}</button>
        <button class="button secondary" type="button" data-action="skip-load">${pendingIndex === undefined ? 'Sans charge notée' : 'Valider sans charge'}</button>
      </div>
    </form>`, trigger);
  const input = editor.querySelector('#edit-load');
  editor.querySelector('#load-form').onsubmit = event => {
    event.preventDefault();
    const load = parseLoad(ex, input.value);
    if (load === null) {
      const error = editor.querySelector('#load-error');
      error.textContent = band ? 'Indique une bande ou une combinaison.' : 'Entre un poids en kg, par exemple 12,5.';
      error.hidden = false;
      input.focus();
      return;
    }
    applyLoad(ex, load, pendingIndex, trigger);
  };
  editor.querySelector('[data-action="skip-load"]').onclick = () => applyLoad(ex, '', pendingIndex, trigger);
}

function applyLoad(ex, load, pendingIndex, trigger) {
  const skipped = {...workout.skipped};
  if (!load) skipped[ex.id] = 'yes';
  else delete skipped[ex.id];
  const next = {...workout, loads: {...workout.loads, [ex.id]: load}, skipped};
  const loads=data.loads;
  if (pendingIndex !== undefined) {
    if (!applySet(ex, pendingIndex, next, loads, trigger)) return;
  } else {
    if (!storeWorkout(next, loads)) return;
    render({keepPosition:true, focusId:trigger});
    if (load) toast(editId ? 'Charge modifiée pour cette séance.' : 'Charge mémorisée.');
  }
  editor.close();
}

function openReps(ex, index, trigger) {
  const saved = workout.exercises[ex.id][index];
  openEditor('Répétitions', `<p class="dialog-context">${escapeHTML(ex.name)} · Série ${index + 1}</p>
    <form id="reps-form">
      ${saved.done&&saved.g!=='u'?`<input type="hidden" id="correctGear" value="${saved.g}"><strong>${GEAR[saved.g]}</strong>
      <label for="correctLoad" class="field" id="correctLabel">${unit(saved.g)}</label><input id="correctLoad" maxlength="60" value="${escapeHTML(saved.load)}" ${saved.g==='p'?'hidden':''}>`:''}
      <label class="field" for="edit-reps">${ex.target.includes('/') ? 'Répétitions ' + escapeHTML(ex.target.split('/')[1].trim() === 'jambe' ? 'par jambe' : 'par côté') : 'Nombre de répétitions'}</label>
      <div class="stepper">
        <button type="button" class="button secondary" data-step="-1" aria-label="Retirer une répétition">${icon('minus')}</button>
        <input autofocus id="edit-reps" type="number" inputmode="numeric" min="0" max="999" step="1" required value="${escapeHTML(saved.reps || defaultReps(ex))}">
        <button type="button" class="button secondary" data-step="1" aria-label="Ajouter une répétition">${icon('plus')}</button>
      </div>
      <button class="button primary" type="submit">Enregistrer</button>
    </form>`, trigger);
  const input = editor.querySelector('#edit-reps');
  const g=editor.querySelector('#correctGear'),l=editor.querySelector('#correctLoad');
  if(g)g.onchange=()=>{l.value=g.value===saved.g?saved.load:'';l.hidden=g.value==='p';editor.querySelector('#correctLabel').textContent=unit(g.value)};
  editor.querySelectorAll('[data-step]').forEach(button => button.onclick = () => {
    input.value = Math.min(999, Math.max(0, Number(input.value) + Number(button.dataset.step)));
  });
  editor.querySelector('#reps-form').onsubmit = event => {
    event.preventDefault();
    const load=g&&l.value.trim()&&g.value!=='u'?parseLoad(equip(ex,g.value),l.value):l?.value||'';
    if(load===null){toast('Charge invalide');l.focus();return}
    const next = withSet(workout, ex, index, {...saved,...(g?{g:g.value,load}:{}), reps: String(Number(input.value))});
    if(g&&g.value===ex.g&&saved.g===ex.g&&workout.loads[ex.id]===saved.load&&!next.exercises[ex.id].some(s=>s.g===ex.g&&s.done&&s.at>saved.at)){
      next.loads={...next.loads,[ex.id]:load};
    }
    if (!storeWorkout(next)) return;
    render({keepPosition: true, focusId: trigger});
    editor.close();
  };
}

const motionTips={
 calves:['Soulève les talons, avant-pieds au sol.','Stabilise les chevilles en haut.','Repose les talons sans rebond.'],
 chest:['Pousse les poignées devant toi.','Garde les épaules basses.','Reviens en gardant le dos au dossier.'],
 pulldown:['Tire les coudes vers les côtes.','Garde la poitrine ouverte.','Laisse remonter les bras sans élan.'],
 press:['Pousse les deux mains vers le haut.','Garde le dos neutre.','Reviens à hauteur des épaules.'],
 curl:['Fléchis les deux coudes ensemble.','Garde les coudes près du corps.','Redescends les mains lentement.'],
 squat:['Recule les hanches et plie les genoux.','Garde les pieds à plat.','Pousse dans le sol pour remonter.'],
 lateral:['Écarte les bras, coudes souples.','Arrête-toi à hauteur des épaules.','Redescends sans laisser tomber les bras.'],
 row:['Tire les coudes vers l’arrière.','Rapproche les omoplates.','Tends les bras, buste stable.'],
 triceps:['Tends les bras vers le bas.','Garde les coudes au corps.','Replie les coudes lentement.'],
 bandcrunch:['Rapproche les côtes du bassin.','Garde les mains près du front.','Déroule le buste en contrôlant la tension.'],
 legext:['Tends la jambe devant toi.','Évite de verrouiller le genou.','Replie la jambe lentement.'],
 legcurl:['Ramène le talon vers la fesse.','Garde la cuisse stable.','Redescends sans relâcher la tension.'],
 kickback:['Pousse la jambe en arrière.','Garde le bassin fixe, sans cambrer.','Reviens lentement vers le sol.'],
 pallof:['Éloigne les mains du sternum.','Résiste à la rotation du buste.','Ramène les mains vers la poitrine.']
};
function playerMarkup(id,g){
 return `<figure class="movement">
  <div class="motion-stage">
   <video muted loop playsinline disablepictureinpicture preload="auto" aria-label="Démonstration 3D · ${GEAR[g]}" src="exercises/${id}-${g}.mp4"></video>
   <p class="motion-unavailable" hidden>Vidéo indisponible. Retrouve les étapes ci-dessous.</p>
  </div>
  <div class="motion-cue"><strong></strong><span></span></div>
  <figcaption class="motion-controls">
   <button type="button" class="motion-play icon-button" aria-label="Lire">${icon('play')}</button>
   <div class="motion-timeline">
    <input id="motion-position" aria-label="Position dans le mouvement" type="range" min="0" max="1000" value="0">
    <div class="motion-positions">
     <button type="button" data-position="0">Départ</button>
     <button type="button" data-position="1">Fin du geste</button>
    </div>
   </div>
   <button class="speed" type="button" aria-label="Ralenti" aria-pressed="false">× 1</button>
  </figcaption>
  <button type="button" class="hints">Masquer les consignes</button>
 </figure>`;
}
function connectMotion(id){
 const box=editor.querySelector('.movement'),video=box.querySelector('video');
 const play=box.querySelector('.motion-play'),slider=box.querySelector('input');
 const cue=box.querySelector('.motion-cue'),speed=box.querySelector('.speed'),hints=box.querySelector('.hints');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const original=id==='calves'&&video.getAttribute('src').endsWith('-d.mp4');
 const peak=original?1.7:56/30,back=original?2.5:78/30;
 let visible=false,wanted=!reduced.matches,closed=false,frame=0,last=-1,failed=false;
 video.muted=true;
 function paint(){
  const time=video.currentTime;
  const phase=time<peak?0:time<back?1:2;
  if(phase!==last){
   cue.querySelector('strong').textContent=(id==='squat'?['Descente','Maintien','Montée']:id==='calves'?['Montée','Maintien','Descente']:['Action','Maintien','Retour'])[phase];
   cue.querySelector('span').textContent=motionTips[id][phase];
   last=phase;
  }
  slider.value=Math.round(1000*time/(video.duration||128/30));
  slider.setAttribute('aria-valuetext',cue.querySelector("span").textContent);
 }
 function tick(){
  paint();
  if(!closed&&!video.paused)frame=requestAnimationFrame(tick);
 }
 function state(){
  cancelAnimationFrame(frame);
  play.innerHTML=icon(video.paused?'play':'pause');
  play.setAttribute('aria-label',video.paused?'Lire':'Pause');
  tick();
 }
 function sync(){
  if(!visible||!wanted||document.hidden||closed||failed){video.pause();return}
  video.play().catch(err=>{if(err.name!=='AbortError'&&!closed){wanted=false;state()}});
 }
 function seek(time){
  wanted=false;video.pause();video.currentTime=time;paint();
 }
 function fallback(){
  if(closed)return;
  failed=true;video.pause();video.hidden=true;
  cue.hidden=speed.hidden=hints.hidden=box.querySelector('.motion-controls').hidden=true;
  box.querySelector('.motion-unavailable').hidden=false;
 }
 play.onclick=()=>{wanted=video.paused;visible=true;sync()};
 slider.oninput=()=>seek(slider.value/1000*(video.duration||128/30));
 box.querySelectorAll('[data-position]').forEach(btn=>btn.onclick=()=>seek(+btn.dataset.position?peak+.12:0));
 speed.onclick=()=>{
  const slow=video.playbackRate===1;
  video.playbackRate=slow ? 0.5 : 1;
  speed.textContent=slow?'× 0,5':'× 1';speed.setAttribute('aria-pressed',String(slow));
 };
 hints.onclick=()=>{cue.hidden=!cue.hidden;hints.textContent=cue.hidden?'Afficher les consignes':'Masquer les consignes'};
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
 function onReduce(){if(reduced.matches){wanted=false;sync()}}
 video.onplay=video.onpause=state;video.onseeked=paint;video.onerror=fallback;
 observer.observe(video);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',onReduce);
 paint();if(video.error)fallback();
 return ()=>{
  closed=true;observer.disconnect();cancelAnimationFrame(frame);
  document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',onReduce);
  video.onplay=video.onpause=video.onerror=video.onseeked=null;
  video.pause();video.removeAttribute('src');video.load();
 };
}

function technique(ex, trigger) {
  const id=ex.id==='crunch'?'bandcrunch':ex.id;
  const guide = instructions(ex);
  openEditor(escapeHTML(ex.name), `<p class="dialog-context">Démonstration · ${escapeHTML(ex.gear)}</p>
    ${page==='guide'?gearSelect(ex.id,ex.g,'id="demo"'):''}
    ${playerMarkup(id,ex.g)}
    <p class="help-text">Rouge · muscles ciblés. Orange · muscles secondaires, lorsqu’ils sont indiqués.</p>
    <h3>Mise en place</h3><p>${escapeHTML(guide.setup)}</p>
    <h3>Mouvement</h3><ol class="technique-steps">${guide.steps.map(step => `<li>${escapeHTML(step)}</li>`).join('')}</ol>
    <p class="notice"><strong>À éviter</strong> ${escapeHTML(guide.avoid)}</p>
    <p class="help-text">${escapeHTML(ex.muscles)}</p>
    ${guide.source ? `<a class="technique-source" href="${escapeHTML(guide.source)}" target="_blank" rel="noopener noreferrer">Voir les photos de référence Bodylastics</a>` : ''}
  `, trigger, 'wide-dialog');
  stopMotion = connectMotion(id);
  if(page==='guide')editor.querySelector('#demo').onchange=e=>{stopMotion();technique(equip(ex,e.target.value),trigger)};
}

function withSet(draft, ex, index, value) {
  const sets = [...draft.exercises[ex.id]];
  sets[index] = value;
  return {...draft, exercises: {...draft.exercises, [ex.id]: sets}};
}

function applySet(ex, index, draft, loads, trigger) {
  const previous = draft.exercises[ex.id][index];
  const done = !previous.done;
  const set = done ? {
    ...previous,g:ex.g,exerciseId:ex.id,number:index+1,side:side(ex.id).trim()||null,
    ...(!editId&&!previous.at?{at:new Date().toISOString()}:{}),
    done: true, load: exerciseLoad(data, draft, ex.id, Boolean(editId)),
    reps: previous.reps || defaultReps(ex)
  } : {...previous, done: false, load: ''};
  const timer = done && !editId && data.settings.autoRest ? timerFor(ex.rest) : data.timer;
  const updated = withSet(draft, ex, index, set);
  if(done&&!editId&&!updated.startedAt&&!draft.legacy)updated.startedAt=set.at;
  if (done) updated.loads = {...updated.loads, [ex.id]: set.load};
  if (!storeWorkout(updated, loads, timer)) return false;
  render({keepPosition:true, focusId:trigger});
  return true;
}

function toggleSet(ex, index, trigger) {
  if (ex.g!=="p"&&!workout.exercises[ex.id][index].done && !exerciseLoad(data, workout, ex.id, Boolean(editId)) && !workout.skipped[ex.id]) {
    openLoad(ex, trigger, index);
    return;
  }
  applySet(ex, index, workout, data.loads, trigger);
}

function selectWorkout(next) {
  if (page === 'workout' && next.workout === selection.workout && next.date === selection.date && !editId) return;
  if (!commit({...data, selection: next})) return;
  selection = next;
  editId = null;
  workout = makeDraft(data, selection, editId);
  page = 'workout';
  render();
}

function saveSession() {
  const count = countDone(workout);
  if (!count) return;
  const existing = data.sessions.find(session => session.id === editId);
  const saved = {
    ...workout, id: existing?.id || (globalThis.crypto?.randomUUID?.() ?? 'session-' + Date.now() + '-' + Math.random().toString(36).slice(2)),
    created: existing?.created || new Date().toISOString()
  };
  if(!editId){
    saved.endedAt=saved.created;
    if(saved.startedAt)saved.durationSec=Math.max(0,Math.round((Date.parse(saved.endedAt)-Date.parse(saved.startedAt))/1000));
  }
  const drafts = {...data.drafts};
  delete drafts[draftKey(selection, editId)];
  const sessions = existing ? data.sessions.map(session => session.id === editId ? saved : session) : [...data.sessions, saved];
  const next = {...data, drafts, sessions};
  if (!editId) {
    delete next.selection;
    delete next.timer;
  }
  if (!commit(next)) return;
  closeSession('history');
  toast('Séance enregistrée.');
}

function closeSession(destination) {
  editId = null;
  selection = nextDateWorkout(data);
  workout = makeDraft(data, selection, editId);
  page = destination;
  render();
}

function editSession(id) {
  const session = data.sessions.find(item => item.id === id);
  if (!session) return;
  editId = id;
  selection = {date: session.date, workout: session.workout};
  workout = makeDraft(data, selection, editId);
  page = 'workout';
  render();
}

function deleteSession(id) {
  if (!confirm('Supprimer cette séance du journal ?')) return;
  const drafts = {...data.drafts};
  delete drafts['edit_' + id];
  if (!commit({...data, drafts, sessions: data.sessions.filter(session => session.id !== id)})) return;
  render({keepPosition: true});
  toast('Séance supprimée.');
}

function clockText(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function timerFor(duration) {
  return {end: Date.now() + duration * 1000, duration};
}

function timerAction(seconds) {
  const timer = seconds ? timerFor(seconds) : undefined;
  if (commit({...data, timer})) updateTimer(false);
}

function updateTimer(notify = true) {
  const panel = document.querySelector('#timer');
  const timer = data.timer;
  if (!timer) {
    panel.hidden = true;
    delete panel.dataset.end;
    return;
  }
  const left = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000));
  if (!left && Date.now() - timer.end > 4 * 60 * 1000) {
    panel.hidden = true;
    return;
  }
  panel.hidden = false;
  if (panel.dataset.end !== String(timer.end)) {
    panel.dataset.end = timer.end;
    panel.innerHTML = `<span class="timer-icon">${icon('clock',20)}</span><div><span id="timer-label">Repos</span><strong id="timer-time"></strong></div>
      <button class="button timer-add" data-action="add-time">+15 s</button>
      <button class="icon-button" data-action="stop-timer" aria-label="Fermer le chronomètre">${icon('close')}</button>`;
  }
  panel.querySelector('#timer-time').textContent = clockText(left);
  panel.querySelector('#timer-label').textContent = left ? 'Repos' : 'Repos terminé';
  if (!left && notify && notifiedTimer !== timer.end) {
    notifiedTimer = timer.end;
    if (navigator.vibrate) navigator.vibrate(140);
    toast('Temps de repos terminé.');
  }
}

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], {type: type + ';charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function exportJson() {
  if (storageProblem) {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) download('home-gym-donnees-locales-' + localDate() + '.json', raw, 'application/json');
      else toast('Aucune donnée locale à exporter.');
    } catch { toast('Stockage indisponible.'); }
    return;
  }
  download('home-gym-sauvegarde-' + localDate() + '.json',
    JSON.stringify({app: 'Home Gym', exported: new Date().toISOString(), data}, null, 2), 'application/json');
}

function csvCell(value) {
  let field = String(value ?? '');
  if (/^[\s]*[=+\-@]|^[\t\r\n]/.test(field)) field = "'" + field;
  return '"' + field.replace(/"/g, '""') + '"';
}

function gearSelect(id,g,attr,unknown=false){
 return `<select aria-label="Matériel · ${catalog(id).name}" ${attr}>${[...(variants[id]+(unknown?'u':''))].map(k=>`<option value="${k}" ${k===g?'selected':''}>${GEAR[k]}</option>`).join('')}</select>`;
}
function unit(g){return {m:'kg',d:'kg/haltère',p:'Sans charge',b:'Couleur ou référence',u:'Valeur historique'}[g]}
function actual(s){
 return GEAR[s.g]+(s.g==='p'?'':s.load?' · '+s.load+('md'.includes(s.g)?' '+unit(s.g):''):' · non renseigné')+(s.source==='estimé V7'?' (estimé V7)':'');
}
function previousLine(ex){
 const last=sortSessions(data.sessions).filter(x=>x.id!==editId).map(x=>x.exercises[ex.id]?.map(s=>interpreted(ex.id,s,x)).filter(s=>s.done&&s.g===ex.g)).find(x=>x?.length);
 return last?`<p class="help-text">Dernière séance · ${escapeHTML(last.map(s=>(s.reps||'—')+' rép.'+(s.load?' à '+displayLoad(ex,s.load):'')).join(' / '))}</p>`:'';
}
function materialSettings(){
 const legacy=TRACKED_EXERCISES.map(ex=>{
  const sets=data.sessions.flatMap(x=>(x.exercises[ex.id]||[]).filter(s=>s.done&&s.g==='u').map(s=>interpreted(ex.id,s,x)));
  const count=sets.filter(s=>s.g==='u').length;
  return {ex,sets,count};
 }).filter(x=>x.sets.length).sort((a,b)=>b.count-a.count);
 return `<section class="card settings-card"><h2>Matériel par exercice</h2>
 <p>Pour les prochaines séances A et B. Les séances déjà commencées gardent leurs réglages.</p>
 <button class="button primary launch" data-action="defaults">Choisir mon matériel</button></section>
 ${legacy.length?`<section class="card settings-card"><h2>Historique V7</h2>
 <p>Les couleurs et les mentions de machine sont reprises des valeurs saisies. « Estimé V7 » indique une hypothèse fondée sur le matériel prévu à l’époque. Vérifie les exceptions ici.</p>
 ${legacy.map(({ex,sets,count})=>`<button class="reviewRow" data-review="${ex.id}">${ex.name}<small>${count?count+' à vérifier':sets.length+' séries'} ›</small></button>`).join('')}</section>`:''}`;
}
function chooseDefaults(){
 const current=ex=>data.programs.A.concat(data.programs.B).find(x=>x.id===ex.id)?.g||data.defaults?.[ex.id]||ex.g;
 openEditor('Matériel par exercice',`<form id="defaults"><p>Un changement s’applique aux deux programmes pour les futures séances. Tu peux conserver des choix différents dans Modifier A ou B.</p>
 ${EXERCISES.map(ex=>{
  const gears=new Set([...data.programs.A,...data.programs.B].filter(x=>x.id===ex.id).map(x=>x.g));
  const select=gearSelect(ex.id,current(ex),'name="'+ex.id+'"');
  return `<label class="pref">${ex.name}${gears.size>1?select.replace(' selected','').replace('><option','><option selected value="">Selon le programme</option><option'):select}</label>`;
 }).join('')}<button class="button primary launch">Enregistrer</button></form>`,'','wide-dialog');
 const form=editor.querySelector('form');
 form.onsubmit=e=>{
  e.preventDefault();
  const defaults={...data.defaults};
  const programs={A:[...data.programs.A],B:[...data.programs.B]};
  for(const [id,g] of new FormData(form)){
   if(!g)continue;
   defaults[id]=g;
   for(const k of ['A','B'])programs[k]=programs[k].map(x=>x.id===id?{...x,g}:x);
  }
  if(commit({...data,defaults,programs})){
   workout=makeDraft(data,selection,editId);editor.close();toast('Matériel enregistré pour les prochaines séances.');
  }
 };
}
function reviewGear(id){
 const ex=catalog(id),rows=[];
 const blocks=sortSessions(data.sessions).map(x=>{
  const lines=(x.exercises[id]||[]).map((s,i)=>{
   if(!s.done||s.g!=='u')return '';
   const value=interpreted(id,s,x);
   const key=rows.push({x,i,s,value})-1;
   return `<div class="fix" data-index="${key}"><small>Série ${i+1} · V7 : ${escapeHTML(s.load||'—')} · ${value.source}</small>
   ${gearSelect(id,value.g,'class="fixGear"',true)}<input aria-label="Résistance" maxlength="60" value="${escapeHTML(value.load)}" ${value.g==='p'?'hidden':''}></div>`;
  }).join('');
  return lines?`<fieldset><strong>${escapeHTML(formatDate(x.date,{day:'numeric',month:'long',year:'numeric'}))}</strong>
  ${x.notes?`<p class="help-text">${escapeHTML(x.notes)}</p>`:''}${lines}</fieldset>`:'';
 }).join('');
 openEditor(ex.name,`<form id="review"><p>Corrige uniquement les séries concernées. Le journal conserve la valeur V7 d’origine.</p>
 <details><summary>Appliquer à plusieurs séries</summary>
 ${gearSelect(id,'u','id="bulk"',true)}
 <input id="bulkLoad" placeholder="Résistance facultative" maxlength="60">
 <label class="pref">À partir du<input type="date" id="since"></label>
 <button type="button" class="button secondary" id="fill">Remplir les champs</button></details>
 ${blocks}<div class="actions"><button class="button primary">Enregistrer les corrections</button>
 <button type="button" class="button secondary" id="resetReview">Annuler les corrections de cet exercice</button></div></form>`,'','wide-dialog');
 const form=editor.querySelector('form');
 const fields=[...form.querySelectorAll('.fix')];
 function update(el,g,load){
  const input=el.querySelector('input'),{value}=rows[el.dataset.index];
  el.querySelector('select').value=g;
  input.hidden=g==='p';
  input.value=g==='p'?'':load||(g===value.g||('md'.includes(g)&&numericLoad.test(value.load))?value.load:'');
  el.dataset.changed='1';
 }
 fields.forEach(el=>{
  el.querySelector('select').onchange=e=>update(el,e.target.value,'');
  el.querySelector('input').oninput=()=>el.dataset.changed='1';
 });
 form.querySelector('#fill').onclick=()=>{
  const g=form.querySelector('#bulk').value;
  if(g==='u')return;
  fields.forEach((el,k)=>{if(rows[k].x.date>=form.querySelector('#since').value)update(el,g,form.querySelector('#bulkLoad').value.trim())});
 };
 function save(reset){
  const changes=new Map();
  for(const [k,el] of fields.entries()){
   if(!reset&&!el.dataset.changed)continue;
   const {x,i,s}=rows[k],g=el.querySelector('select').value,input=el.querySelector('input');
   const load=reset||g==='u'||g==='p'||!input.value.trim()?'':parseLoad(equip(ex,g),input.value);
   if(load===null){input.focus();alert('Indique une charge en kg ou laisse le champ vide.');return}
   const updated={...s};
   if(reset)delete updated.review;
   else updated.review={g,load:load|| (g==='u'?s.load:'')};
   if(!changes.has(x.id))changes.set(x.id,new Map());
   changes.get(x.id).set(i,updated);
  }
  if(!changes.size){editor.close();return}
  if([...changes.keys()].some(key=>data.drafts['edit_'+key])){alert('Enregistre les modifications en cours dans le journal avant de corriger ces séances.');return}
  const sessions=data.sessions.map(x=>changes.has(x.id)?{...x,exercises:{...x.exercises,[id]:x.exercises[id].map((s,i)=>changes.get(x.id).get(i)||s)}}:x);
  if(commit({...data,sessions})){
   workout=makeDraft(data,selection,editId);chartGear='';editor.close();render({keepPosition:true});toast('Historique mis à jour.');
  }
 }
 form.onsubmit=e=>{e.preventDefault();save(false)};
 form.querySelector('#resetReview').onclick=()=>{if(confirm('Rétablir la lecture initiale des séries V7 de cet exercice ?'))save(true)};
}


function editPlan(key){
 const list=data.programs[key].map(x=>({...x}));
 function draw(){
  const top=editor.scrollTop;
  const more=EXERCISES.filter(x=>!list.some(y=>y.id===x.id));
  openEditor('Programme '+key,`<form id="plan"><small>Repos en secondes. 0 reprend le réglage général.</small>
   ${list.map((x,i)=>`<fieldset data-row="${i}"><strong>${i+1}. ${catalog(x.id).name}</strong>
    ${gearSelect(x.id,x.g,'name="g"')}
    <div class="numbers">${[['sets','Séries',30],['reps','Rép.',999],['rest','Repos',900]].map(([k,title,max])=>`<label>${title}<input type="number" required inputmode="numeric" name="${k}" min="${k==='rest'?0:1}" max="${max}" value="${x[k]}"></label>`).join('')}</div>
    <div class="actions">${['↑','↓','Retirer'].map((a,j)=>`<button class="button secondary" type="button" data-move="${j}" ${[!i,i===list.length-1,list.length===1][j]?'disabled':''}>${a}</button>`).join('')}</div>
   </fieldset>`).join('')}
   ${more.length?`<select aria-label="Ajouter un exercice" id="append"><option value="">＋ Ajouter un exercice</option>${more.map(x=>`<option value="${x.id}">${x.name}</option>`).join('')}</select>`:''}
   <button class="button primary launch">Enregistrer le programme</button></form>`,'','wide-dialog');
  editor.scrollTop=top;
  const form=editor.querySelector('form');
  form.oninput=e=>{
   const row=e.target.closest('fieldset');
   if(row)list[row.dataset.row][e.target.name]=e.target.name==='g'?e.target.value:e.target.valueAsNumber;
  };
  form.onclick=e=>{
   const b=e.target.closest('[data-move]');if(!b)return;
   const i=+b.closest('fieldset').dataset.row,j=+b.dataset.move;
   const [item]=list.splice(i,1);
   if(j!==2)list.splice(i+(j?1:-1),0,item);
   draw();
  };
  form.onchange=e=>{if(e.target.id==='append'&&e.target.value){list.push(planItem(equip(catalog(e.target.value),data.defaults?.[e.target.value]||catalog(e.target.value).g)));draw();editor.scrollTop=editor.scrollHeight}};
  form.onsubmit=e=>{
   e.preventDefault();
   if(commit({...data,programs:{...data.programs,[key]:validatePlan(list)}})){
    workout=makeDraft(data,selection,editId);editor.close();toast('Programme '+key+' enregistré.');
   }
  };
 }
 draw();
}
function journal(sessions){
 const lines=['Journal Home Gym · heures ISO en UTC'];
 for(const x of sessions){
  lines.push('',x.date+' — Séance '+x.workout);
  if(x.startedAt)lines.push('Début '+x.startedAt);
  if(x.endedAt)lines.push('Fin '+x.endedAt);
  if(x.durationSec!=null)lines.push('Durée '+clockText(x.durationSec));
  for(const [id,sets] of Object.entries(x.exercises)){
   if(!sets.some(s=>s.done)&&!x.comments?.[id])continue;
   lines.push(catalog(id)?.name||id);
   sets.forEach((s,i)=>{if(s.done)lines.push(`${i+1}. ${s.reps||'—'} rép.${side(id)} | ${actual(s)}${s.at?' | '+s.at:''}`)});
   if(x.comments?.[id])lines.push('Note · '+x.comments[id]);
  }
  if(x.notes)lines.push('Note générale · '+x.notes);
 }
 return lines.join('\n');
}
function report(range,notes,times,start,end){
 let sessions=sortSessions(data.sessions).map(interpretedSession);
 if(range==='last')sessions=sessions.slice(0,1);
 else if(range!=='all'){
  if(range!=='custom'){
   const d=new Date();end=localDate(d);d.setDate(d.getDate()-Number(range)+1);start=localDate(d);
  }
  sessions=sessions.filter(x=>x.date>=start&&x.date<=end);
 }
 return JSON.parse(JSON.stringify(sessions,(key,v)=>!notes&&['comments','notes'].includes(key)||!times&&key==='at'?undefined:v));
}
function openChatExport(trigger){
 openEditor('Exporter le journal',`<select id="range" aria-label="Période"><option value="last">Dernière séance</option>${[7,14,30].map(n=>`<option value="${n}">${n} derniers jours</option>`).join('')}<option value="all">Historique complet</option><option value="custom">Période personnalisée</option></select>
 <div id="bounds" hidden>Du <input type="date" value="${sortSessions(data.sessions).at(-1)?.date||localDate()}"> au <input type="date" value="${localDate()}"></div>
 <label class="toggle"><input type="checkbox" checked>Commentaires</label>
 <label class="toggle"><input type="checkbox" checked>Horodatages des séries</label>
 <textarea readonly rows="8" aria-label="Aperçu"></textarea>
 <div class="actions">${['Copier','TXT','JSON','CSV'].map(k=>`<button class="button ${k==='Copier'?'primary':'secondary'}" data-file="${k}">${k}</button>`).join('')}</div>`,trigger,'wide-dialog');
 const range=editor.querySelector('#range'),bounds=editor.querySelector('#bounds'),area=editor.querySelector('textarea');
 const [a,b,n,t]=editor.querySelectorAll('input');
 let rows;
 function update(){
  editor.querySelector('[data-file=Copier]').textContent='Copier';
  bounds.hidden=range.value!=='custom';
  rows=report(range.value,n.checked,t.checked,a.value,b.value);
  area.value=rows.length?journal(rows)+'\n\nSéances du '+rows.at(-1).date+' au '+rows[0].date:'Aucune séance sur cette période.';
  editor.querySelectorAll('[data-file]').forEach(x=>x.disabled=!rows.length);
 }
 for(const x of [range,a,b,n,t])x.onchange=update;
 update();
 editor.querySelectorAll('[data-file]').forEach(btn=>btn.onclick=async()=>{
  switch(btn.dataset.file){
   case 'Copier':
    try{await navigator.clipboard.writeText(area.value);btn.textContent='Copié'}catch{area.select();btn.textContent=document.execCommand('copy')?'Copié':'Copie manuelle'}break;
   case 'TXT':download('journal.txt',area.value,'text/plain');break;
   case 'JSON':download('journal.json',JSON.stringify({version:3,exercises:Object.fromEntries(TRACKED_EXERCISES.map(x=>[x.id,{name:x.name,side:side(x.id)||null}])),gear:GEAR,units:Object.fromEntries(Object.keys(GEAR).map(g=>[g,unit(g)])),sessions:rows},null,2),'application/json');break;
   case 'CSV':exportCsv(rows);
  }
 });
}
function exportCsv(sessions=sortSessions(data.sessions).map(interpretedSession)){
 const rows=[['Date','Séance','Début','Fin','Durée (s)','ID','Exercice','Série','Matériel','Valeur','Unité','Répétitions','Côté','Validée','Horodatage','Note exercice','Note séance','Origine du matériel','Valeur originale V7']];
 for(const x of sessions)for(const [id,sets] of Object.entries(x.exercises))
  sets.forEach((s,i)=>rows.push([x.date,x.workout,x.startedAt,x.endedAt,x.durationSec,id,catalog(id)?.name||id,i+1,GEAR[s.g],s.load,s.g?unit(s.g):'',s.reps,side(id),s.done?'Oui':'Non',s.at,x.comments?.[id],x.notes,s.source,s.original]));
 download('home-gym-journal-'+localDate()+'.csv','\ufeff'+rows.map(row=>row.map(csvCell).join(';')).join('\r\n'),'text/csv');
}

async function importJson(input) {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  let imported;
  try {
    const document = JSON.parse(await file.text());
    imported = checkedData(document.data || document);
    delete imported.timer;
  } catch {
    alert('Échec de l’importation. Fichier illisible, incompatible ou données non conservées. Les données locales restent inchangées.');
    return;
  }
  if (!confirm(`Importer ${imported.sessions.length} séance(s) ? Les données locales actuelles seront remplacées.`)) return;
  if(storageProblem){
    try{const raw=localStorage.getItem(STORE);if(raw)localStorage.setItem(BACKUP,raw)}catch{toast('Copie de sécurité impossible.');return}
  }
  if (!commit(imported, true)) return;
  closeSession('settings');
  toast('Sauvegarde importée.');
}

function setSettings(values) {
  return commit({...data, settings: {...data.settings, ...values}});
}

app.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const {action, ex: exId, set, seconds, id, week} = button.dataset;
  if (button.dataset.page) {
    if (button.dataset.page === page) return;
    page = button.dataset.page;
    render({focusId: 'content'});
    return;
  }
  const ex = page==='guide'?catalog(exId):activeExercises(workout).find(x=>x.id===exId);
  if(action==='defaults')chooseDefaults();
  if(button.dataset.review)reviewGear(button.dataset.review);
  if(button.dataset.plan)editPlan(button.dataset.plan);
  if(action==='begin'&&storeWorkout({...workout,startedAt:new Date().toISOString()}))render({keepPosition:true});
  if(action==='extra'&&storeWorkout(withSet(workout,ex,workout.exercises[ex.id].length,emptySet())))render({keepPosition:true});
  if(action==='original'){
    let original;try{original=localStorage.getItem(BACKUP)}catch{toast('Stockage indisponible.');return}
    if(original)download('home-gym-avant-v8.json',original,'application/json');else toast('Aucune copie avant migration.');
  }
  if (!action && button.dataset.workout) selectWorkout({...selection, workout: button.dataset.workout});
  if (action === 'load') openLoad(ex, button.id);
  if (action === 'reps') openReps(ex, Number(set), button.id);
  if (action === 'set') toggleSet(ex, Number(set), button.id);
  if (action === 'technique') technique(ex, button.id);
  if (action === 'choose-rest') openEditor('Chronomètre de repos', `<div class="segments dialog-rest" role="group" aria-label="Lancer le repos">
    ${[60,90,120].map(delay => `<button data-seconds="${delay}">${clockText(delay)}</button>`).join('')}
  </div>`, button.id);
  if (action === 'start-timer') timerAction(Number(seconds));
  if (action === 'stop-timer') timerAction(0);
  if (action === 'add-time') {
    const end = Math.max(data.timer.end, Date.now()) + 15000;
    if (commit({...data, timer: {...data.timer, end}})) {
      updateTimer(false);
      document.querySelector('[data-action="add-time"]').focus({preventScroll: true});
    }
  }
  if (action === 'save-session') saveSession();
  if (action === 'edit-session') editSession(id);
  if (action === 'exit-edit') closeSession('history');
  if (action === 'delete-session') deleteSession(id);
  if (action === 'resume') selectWorkout({date: button.dataset.date, workout: button.dataset.workout});
  if (action === 'week' && setSettings({week: Number(week)})) render({keepPosition:true, focusId:button.id});
  if (action === 'export-json') exportJson();
  if (action === 'export-csv') exportCsv();
  if (action === 'export-chatgpt') openChatExport(button.id);
  if (action === 'import') document.querySelector('#import-json').click();
  if (action === 'erase' && confirm('Effacer toutes les données Home Gym, y compris la copie avant migration, de cet appareil ?') && commit(newData(), true)) {
    localStorage.removeItem(BACKUP);closeSession('settings');
    toast('Données locales effacées.');
  }
});

editor.addEventListener('click', event => {
  const delay = event.target.closest('[data-seconds]')?.dataset.seconds;
  if (delay) {
    timerAction(Number(delay));
    editor.close();
  }
  if (event.target.closest('[data-action="close"]')) editor.close();
});

app.addEventListener('input', event => {
  const key=event.target.dataset.note;
  if(key&&!storeWorkout({...workout,comments:{...workout.comments,[key]:event.target.value}}))event.target.value=workout.comments[key]||'';
  if (event.target.id === 'session-notes' && !storeWorkout({...workout, notes: event.target.value})) {
    event.target.value = workout.notes;
  }
});

app.addEventListener('change', event => {
  const {id, value, checked} = event.target;
  if(id==='filter'){chartGear=value;render({keepPosition:true})}
  if (id === 'workout-date') {
    if (isDate(value)) selectWorkout({...selection, date: value});
    else event.target.value = selection.date;
  }
  if (id === 'chart-ex') {
    chartGear='';chartId = value;
    render({keepPosition:true, focusId:id});
  }
  if (id === 'auto-rest' && !setSettings({autoRest: checked})) event.target.checked = data.settings.autoRest;
  if (id === 'rest-duration' && !setSettings({rest: Number(value)})) event.target.value = data.settings.rest;
  if (id === 'import-json') importJson(event.target);
});

window.addEventListener('storage', event => {
  if (event.key !== STORE || storageProblem) return;
  try {
    data = event.newValue !== null ? checkedData(JSON.parse(event.newValue)) : newData();
  } catch { return; }
  if (editId && !data.sessions.some(session => session.id === editId)) {
    editId = null;
    selection = nextDateWorkout(data);
  }
  workout = makeDraft(data, selection, editId);
  if (editor.open) editor.close();
  render({keepPosition: true});
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateTimer();
});
render();
setInterval(updateTimer, 350);

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'}).then(reg=>{
    const observe=()=>{const worker=reg.installing;
      worker?.addEventListener('statechange',()=>{
        if(worker.state==='redundant')toast('Mise en cache incomplète. Vérifie la connexion et l’espace disponible.');
        if(worker.state==='installed'&&navigator.serviceWorker.controller)toast('Mise à jour prête. Ferme l’app après ta séance.');
      });
    };
    observe();reg.addEventListener('updatefound',observe);
  }).catch(()=>toast('Mode hors ligne indisponible.'));
}
