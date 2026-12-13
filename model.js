'use strict';

const STORE = 'homegym_v6_data_v1';
const newData = () => ({version: 3, gearRevision:1, programs: {A:PROGRAM.A.map(planItem),B:PROGRAM.B.map(planItem)}, sessions: [], drafts: {}, loads: {}, settings: {week: 1, rest: 90, autoRest: true}});
const emptySet = () => ({load: '', reps: '', done: false});
const isObject = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const numericLoad = /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;
const isBand = ex => ex.unit === 'bande(s)';
const defaultReps = ex => ex.target.match(/^\d+/)[0];
const hasLoad = value => typeof value === 'string' && value.trim() !== '';
const sortSessions = sessions => [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.created.localeCompare(a.created));

function localDate(date = new Date()) {
  const midnight = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return midnight.toISOString().slice(0, 10);
}

function isDate(value) {
  if (typeof value !== 'string' || !datePattern.test(value)) return false;
  const date = new Date(value + 'T12:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function textField(value) {
  if (value == null) return '';
  if (typeof value !== 'string' && typeof value !== 'number') throw Error('Valeur invalide');
  return String(value);
}

function knownLoads(value) {
  if (value === undefined) return {};
  if (!isObject(value)) throw Error('Charges invalides');
  return Object.fromEntries(TRACKED_EXERCISES.filter(ex => Object.hasOwn(value, ex.id)).map(ex => [ex.id, textField(value[ex.id])]));
}

function sessionShape(session) {
  if (!isObject(session) || !Object.hasOwn(PROGRAM, session.workout) || !isDate(session.date) || !isObject(session.exercises)) {
    throw Error('Séance invalide');
  }
  const exercises = Object.fromEntries(Object.entries(session.exercises).map(([id, sets]) => {
    if (!Array.isArray(sets)) throw Error('Séries invalides');
    return [id, sets.map(set => {
      if (!isObject(set)) throw Error('Série invalide');
      if(set.g && (typeof set.g!=='string'||set.g.length!==1||(!variants[id]?.includes(set.g) && set.g!=='u'))) throw Error('Matériel invalide');
      if(set.review&&(!isObject(set.review)||!catalog(id)||typeof set.review.g!=='string'||set.review.g.length!==1||!(variants[id]+'u').includes(set.review.g)||typeof set.review.load!=='string'))throw Error('Correction invalide');
      if(set.at!=null&&(typeof set.at!=='string'||!Number.isFinite(Date.parse(set.at))))throw Error('Heure invalide');
      return {...set,...(set.g||set.done?{g:set.g||'u'}:{}),load: textField(set.load), reps: textField(set.reps), done: set.done === true};
    })];
  }));
  if(session.plan&&validatePlan(session.plan).some(x=>!Object.hasOwn(exercises,x.id)))throw Error('Exercice absent');
  for(const key of ['startedAt','endedAt','created','id'])if(session[key]!=null&&typeof session[key]!=='string')throw Error('Séance invalide');
  return {
    ...session,comments:knownLoads(session.comments),
    plan:session.plan?validatePlan(session.plan):null,
    date: session.date, workout: session.workout, notes: textField(session.notes), exercises,
    loads: knownLoads(session.loads), skipped: knownLoads(session.skipped),
    ...(typeof session.id === 'string' ? {id: session.id} : {}),
    ...(typeof session.created === 'string' ? {created: session.created} : {})
  };
}

function normalizeData(raw) {
  if (!isObject(raw) || !Array.isArray(raw.sessions) || !isObject(raw.drafts) || !isObject(raw.settings)) {
    throw Error('Sauvegarde invalide');
  }
  if(raw.version>3)throw Error('Version inconnue');
  const data = newData();
  if(raw.version===3)data.programs={A:validatePlan(raw.programs.A),B:validatePlan(raw.programs.B)};
  data.sessions = raw.sessions.map((session, index) => {
    const parsed = sessionShape(session);
    return {...parsed, id: parsed.id || 'legacy-' + index, created: parsed.created || parsed.date};
  });
  if (new Set(data.sessions.map(session => session.id)).size !== data.sessions.length) throw Error('Identifiants en double');
  data.drafts = Object.fromEntries(Object.entries(raw.drafts).map(([key, session]) => {
    const parsed = sessionShape(session);
    const linked = parsed.id && data.sessions.some(saved => saved.id === parsed.id);
    return [linked ? 'edit_' + parsed.id : key, parsed];
  }));
  if(raw.version===3&&!raw.gearRevision){
    data.programs.B=data.programs.B.map(x=>x.id==='legext'?{...x,g:'m'}:x);
  }
  data.defaults={};
  for(const ex of EXERCISES){
    const g=raw.defaults?.[ex.id];
    if(typeof g==='string'&&g.length===1&&variants[ex.id].includes(g))data.defaults[ex.id]=g;
  }
  data.loads = knownLoads(raw.loads);
  data.settings = {
    week: raw.settings.week === 2 ? 2 : 1,
    rest: [60,90,120].includes(raw.settings.rest) ? raw.settings.rest : 90,
    autoRest: raw.settings.autoRest !== false
  };
  const selection = raw.selection;
  if (isObject(selection) && isDate(selection.date) && Object.hasOwn(PROGRAM, selection.workout)) {
    data.selection = {date: selection.date, workout: selection.workout};
  }
  if (isObject(raw.timer) && Number.isFinite(raw.timer.end) && Number.isFinite(raw.timer.duration)) {
    data.timer = {end: raw.timer.end, duration: raw.timer.duration};
  }
  return data;
}

function suggestedWorkout(data) {
  return sortSessions(data.sessions)[0]?.workout === 'A' ? 'B' : 'A';
}

function nextDateWorkout(data) {
  const today = localDate();
  const open = Object.values(data.drafts).find(draft => draft.date === today && !draft.id);
  const todayChoice = data.selection?.date === today ? data.selection.workout : null;
  return {date: today, workout: todayChoice || open?.workout || suggestedWorkout(data)};
}

function draftKey(selection, editId) {
  return editId ? 'edit_' + editId : selection.date + '_' + selection.workout;
}


function validatePlan(plan){
 if(!Array.isArray(plan)||!plan.length||new Set(plan.map(x=>x.id)).size!==plan.length)throw Error('Programme invalide');
 for(const x of plan){
  if(!catalog(x.id)||typeof x.g!=="string"||!variants[x.id].includes(x.g)||x.g.length!==1||
    ![x.sets,x.reps,x.rest].every(Number.isInteger)||x.sets<1||x.sets>30||x.reps<1||x.reps>999||x.rest<0||x.rest>900)throw Error('Paramètres invalides');
 }
 return plan;
}
function makeDraft(data,selection,editId){
 const source=data.drafts[draftKey(selection,editId)]||data.sessions.find(x=>x.id===editId);
 if(source){
  const copy=sessionShape(source);
  if(!copy.plan){
   copy.plan=Object.keys(copy.exercises).filter(catalog).map(id=>({...planItem(catalog(id)),sets:Math.min(30,Math.max(1,copy.exercises[id].length))}));
   copy.legacy=true;
   copy.legacyLoads=copy.loads;
   copy.loads={};copy.skipped={};
  }
  return copy;
 }
 const plan=data.programs[selection.workout].map(x=>({...x}));
 return {...selection,plan,notes:'',comments:{},loads:{},skipped:{},exercises:Object.fromEntries(plan.map(x=>[x.id,Array.from({length:x.sets},emptySet)]))};
}
function activeExercises(draft){
 return draft.plan.map(x=>({...equip(catalog(x.id),x.g),target:x.reps+side(x.id),rest:x.rest||data.settings.rest}));
}
function results(data,id,g){
 return [...Object.values(data.drafts).filter(x=>!x.id),...sortSessions(data.sessions)].flatMap(x=>[...(x.exercises[id]||[])].reverse().map(s=>interpreted(id,s,x)).filter(s=>s.done&&s.g===g)).sort((a,b)=>(b.at||'').localeCompare(a.at||''));
}
function exerciseLoad(data,draft,id,editing){
 const g=draft.plan.find(x=>x.id===id).g;
 return draft.loads[id]??(editing||draft.legacy?'':results(data,id,g).find(s=>s.load)?.load||'');
}

function countDone(session) {
  return Object.values(session.exercises).flat().filter(set => set.done).length;
}

function totalSets(session) {
  return Object.values(session.exercises).flat().length;
}

function parseLoad(ex, value) {
  const label = value.trim();
  if (!label || label.length > 60) return null;
  if (isBand(ex)) return label;
  if (!numericLoad.test(label)) return null;
  const kg = Number(label.replace(',', '.'));
  return Number.isFinite(kg) && kg <= 9999 ? String(kg).replace('.', ',') : null;
}

function displayLoad(ex, load) {
  if (!hasLoad(load)) return '—';
  if (isBand(ex)) return load;
  return load + (ex.unit === 'kg' ? ' kg' : ' kg/haltère');
}

// Vérifie tous les champs d'origine avant de remplacer le stockage V7.
// La V8 peut ajouter des métadonnées, jamais retirer une valeur historique.
function checkedData(raw) {
  const next = normalizeData(raw);
  if (raw.version !== 2) return next;
  function preserved(before, after) {
    if (before === null || typeof before !== 'object') return before === after;
    if (after === null || typeof after !== 'object') return false;
    if (Array.isArray(before) !== Array.isArray(after)) return false;
    if (Array.isArray(before) && before.length !== after.length) return false;
    return Object.keys(before).every(key => Object.hasOwn(after,key) && preserved(before[key],after[key]));
  }
  if (!preserved({...raw,version:3},next)) throw Error('Écart détecté dans les données V7');
  return next;
}

// Lecture des anciennes valeurs. Les déductions ne remplacent jamais les champs sauvegardés.
// Exceptions confirmées pour les séances V7 concernées, sans importer leur contenu.
const confirmedBands=new Set([1521691260, 710771676, 1321748748, 1724603949]);
function sessionKey(id){
 let k=2166136261;
 for(const c of id||'')k=Math.imul(k^c.charCodeAt(0),16777619);
 return k>>>0;
}
function interpreted(id,set,session){
 if(!set.done||set.g!=='u')return set;
 const original=set.load;
 const entry=(g,load,source)=>({...set,g,load,source,original});
 if(set.review)return entry(set.review.g,set.review.load,'confirmé');
 const raw=original.trim();
 if((id==='lateral'||id==='curl')&&raw==='8'&&confirmedBands.has(sessionKey(session.id)))
   return entry('b',id==='curl'?'Mauve':'Rouge','confirmé');
 if(id==='lateral'&&raw==='8'&&sessionKey(session.id)===1748507091){
   const index=session.exercises[id].indexOf(set);
   if(index===0)return entry('d','8','confirmé');
   if(index===1)return entry('b','11 kg nominal','confirmé');
 }
 if(id==='curl'&&sessionKey(session.id)===1748507091&&numericLoad.test(raw))return entry('d',raw,'estimé V7');
 const machine=raw.match(/^(\d+(?:[.,]\d+)?)\s*(?:kg\s*)?machine$/i);
 if(machine&&variants[id]?.includes('m'))return entry('m',machine[1],'mention explicite');
 if(/^(?:noire?|bleue?|jaune|rouge|mauve|verte?|violette?|orange|rose|grise?|blanche?)$/i.test(raw)&&variants[id]?.includes('b'))return entry('b',raw,'couleur');
 const oldGear={chest:'m',pulldown:'m',triceps:'m',crunch:'m',squat:'d',calves:'d'};
 if(oldGear[id]&&numericLoad.test(raw))return entry(oldGear[id],raw,'estimé V7');
 return entry('u',original,'à vérifier');
}
function interpretedSession(session){
 return {...session,exercises:Object.fromEntries(Object.entries(session.exercises).map(([id,sets])=>[id,sets.map(s=>interpreted(id,s,session))]))};
}
