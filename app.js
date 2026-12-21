'use strict';

// ---------------------------------------------------------------------------
// STORAGE: localStorage + (se configurato) Supabase, cosi iPhone e Apple Watch
// condividono gli stessi valori. Modello generico: v["exId|campo"] = testo.
// campo = 'recupero' | 'ultimo' | 'w1'..'wN'. I valori iniziali (nota pesi)
// vivono nei dati; qui si salvano solo le MODIFICHE (override).
// ---------------------------------------------------------------------------
const CFG = window.FUEL_CONFIG || {};
const cloudOn = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
let LS = 'fuel.v2';
let USER = null;   // { code, nome, base } - impostato dopo il login

const Store = {
  v: {},
  load() { try { this.v = JSON.parse(localStorage.getItem(LS)) || {}; } catch { this.v = {}; } if (!this.v || typeof this.v !== 'object') this.v = {}; },
  persist() { try { localStorage.setItem(LS, JSON.stringify(this.v)); } catch {} },
  key(exId, field) { return exId + '|' + field; },
  has(exId, field) { return Object.prototype.hasOwnProperty.call(this.v, this.key(exId, field)); },
  raw(exId, field) { return this.v[this.key(exId, field)]; },
  set(exId, field, val) {
    this.v[this.key(exId, field)] = val;   // salva anche '' = override esplicito
    this.persist();
    if (cloudOn) cloudPut(this.key(exId, field), val).catch(() => {});
  },
  async syncFromCloud() {
    if (!cloudOn) return;
    try { const rows = await cloudGet(); for (const r of rows) this.v[r.k] = r.v ?? ''; this.persist(); } catch {}
  }
};

// valore da mostrare: override utente se presente, altrimenti il dato iniziale
function displayVal(ex, field) {
  if (Store.has(ex.id, field)) return Store.raw(ex.id, field) ?? '';
  if (field === 'recupero') return ex.recupero || '';
  if (field === 'ultimo') return ex.ultimo || '';
  if (field[0] === 'w') { const n = field.slice(1); return (ex.settimane && ex.settimane[n]) || ''; }
  return '';
}

function sbHeaders() { return { apikey: CFG.supabaseAnonKey, Authorization: 'Bearer ' + CFG.supabaseAnonKey, 'Content-Type': 'application/json' }; }
async function cloudGet() {
  const url = CFG.supabaseUrl + '/rest/v1/fuel_dati?owner=eq.' + encodeURIComponent(CFG.owner || 'me') + '&select=k,v';
  const r = await fetch(url, { headers: sbHeaders() }); return r.ok ? r.json() : [];
}
async function cloudPut(k, v) {
  const url = CFG.supabaseUrl + '/rest/v1/fuel_dati?on_conflict=owner,k';
  await fetch(url, { method: 'POST', headers: { ...sbHeaders(), Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify([{ owner: CFG.owner || 'me', k, v: (v === '' || v == null) ? null : String(v) }]) });
}

// ---------------------------------------------------------------------------
// DATI
// ---------------------------------------------------------------------------
const DATA = {};
async function loadData() {
  const names = ['ciclizzazione', 'alimentazione', 'allenamento', 'integrazione'];
  const res = await Promise.all(names.map(n => fetch(USER.base + n + '.json?v=' + Date.now()).then(r => r.json())));
  names.forEach((n, i) => DATA[n] = res[i]);
}
function dayType(date) {
  const r = DATA.ciclizzazione.regola;
  // Modo settimanale fisso: r.giorniAlti = elenco giorni ALTI (getDay, 0=domenica).
  if (Array.isArray(r.giorniAlti)) {
    return r.giorniAlti.includes(date.getDay()) ? 'A' : 'B';
  }
  // Modo ciclo mobile (vecchio schema B.B.B.A con dataAncora + pattern).
  const anc = new Date(r.dataAncora + 'T00:00:00');
  const g = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()) - anc) / 86400000);
  return r.pattern[((g % r.pattern.length) + r.pattern.length) % r.pattern.length];
}
function todayType() { return dayType(new Date()); }

const ESC = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const view = () => document.getElementById('view');

// ---- POPUP STILIZZATO (conferme/avvisi al posto dei dialoghi nativi) ----
function fuelPopup(msg, opts) {
  opts = opts || {};
  const okTxt = opts.okText || 'OK';
  const cancelTxt = opts.cancelText; // assente => avviso a un solo pulsante
  return new Promise(resolve => {
    const T = (typeof FUEL_T === 'function') ? FUEL_T : (s => s);
    const ov = document.createElement('div');
    ov.className = 'fuel-pop';
    ov.innerHTML = `<div class="pop-card" role="dialog" aria-modal="true">
      <img src="brand/logo.png" alt="" class="pop-logo" />
      <div class="pop-msg">${ESC(T(msg))}</div>
      <div class="pop-actions">
        ${cancelTxt ? `<button type="button" class="pop-cancel">${ESC(T(cancelTxt))}</button>` : ''}
        <button type="button" class="pop-ok">${ESC(T(okTxt))}</button>
      </div></div>`;
    document.body.appendChild(ov);
    const close = val => { ov.remove(); resolve(val); };
    ov.querySelector('.pop-ok').onclick = () => close(true);
    const c = ov.querySelector('.pop-cancel'); if (c) c.onclick = () => close(false);
    ov.addEventListener('click', e => { if (e.target === ov) close(false); });
  });
}
function fuelConfirm(msg) { return fuelPopup(msg, { okText: 'Esci', cancelText: 'Annulla' }); }
function fuelAlert(msg) { return fuelPopup(msg, { okText: 'OK' }); }

function setBadge() {
  const t = todayType(); const b = document.getElementById('day-badge');
  b.hidden = false; b.className = 'day-badge ' + t;
  b.textContent = 'Oggi \u00b7 Giorno ' + t;
}

// ---- CONTROLLO GIORNALIERO (acqua, cardio, passi) ----
const ACQUA_GOAL = 4000, PASSI_GOAL = 10000;
function isoDay(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function ctrlKey(name, iso) { return name + '|' + iso; }
function ctrlRaw(name, iso) { return Store.has('ctrl', ctrlKey(name, iso)) ? (Store.raw('ctrl', ctrlKey(name, iso)) ?? '') : ''; }
function ctrlNum(name, iso) { const v = parseFloat(ctrlRaw(name, iso)); return isNaN(v) ? 0 : v; }
function ctrlSet(name, val) { Store.set('ctrl', ctrlKey(name, isoDay(new Date())), val); }
function dayGoals(iso) {
  const acqua = ctrlNum('acqua', iso) >= ACQUA_GOAL;
  const cardio = ctrlRaw('cardioAM', iso) === '1';
  const passi = ctrlNum('passi', iso) >= PASSI_GOAL;
  return { acqua, cardio, passi, tutti: acqua && cardio && passi, qualche: acqua || cardio || passi };
}
// Acqua: card a se (va nella sezione Alimentazione)
function acquaCard() {
  const iso = isoDay(new Date());
  const ml = ctrlNum('acqua', iso), L = (ml / 1000).toFixed(1);
  const pct = Math.min(100, Math.round(ml / ACQUA_GOAL * 100));
  return `<div class="card ctrl"><h2>💧 Acqua</h2>` +
    `<div class="ctrl-row"><div class="ctrl-top"><span>Obiettivo giornaliero</span><b class="${ml >= ACQUA_GOAL ? 'ok' : ''}">${L} / 4 L${ml >= ACQUA_GOAL ? ' ✓' : ''}</b></div>` +
    `<div class="bar"><span style="width:${pct}%"></span></div>` +
    `<div class="ctrl-btns"><button data-w="250">+250</button><button data-w="500">+500 ml</button><button data-w="-250" class="minus">−250</button></div></div></div>`;
}
// Cardio + passi + aderenza settimanale (va nella sezione Allenamento)
function attivitaCard() {
  const iso = isoDay(new Date());
  const cAM = ctrlRaw('cardioAM', iso) === '1', cP = ctrlRaw('cardioPost', iso) === '1';
  const passi = ctrlNum('passi', iso), pOk = passi >= PASSI_GOAL;
  let h = `<div class="card ctrl"><h2>✅ Controllo di oggi</h2>`;
  h += `<div class="ctrl-row"><div class="ctrl-top"><span>🏃 Cardio</span></div>
    <div class="ctrl-btns"><button data-c="cardioAM" class="chk ${cAM ? 'on' : ''}">${cAM ? '✓ ' : ''}Mattutino 30'</button>
    <button data-c="cardioPost" class="chk ${cP ? 'on' : ''}">${cP ? '✓ ' : ''}Post 20'</button></div></div>`;
  h += `<div class="ctrl-row"><div class="ctrl-top"><span>👟 Passi</span><b class="${pOk ? 'ok' : ''}">${passi.toLocaleString('it-IT')} / 10.000${pOk ? ' ✓' : ''}</b></div>
    <div class="ctrl-btns"><input type="number" inputmode="numeric" class="passi-in" placeholder="segna i passi" value="${passi || ''}"><button data-pwatch="1" class="minus">dal Watch</button></div></div>`;
  h += `<div class="ctrl-week">`;
  const lab = ['D', 'L', 'M', 'M', 'G', 'V', 'S'];
  for (let i = 6; i >= 0; i--) { const d = new Date(Date.now() - i * 86400000); const g = dayGoals(isoDay(d)); h += `<div class="wd ${g.tutti ? 'full' : ''}"><span>${lab[d.getDay()]}</span><i>${g.tutti ? '●' : (g.qualche ? '◐' : '○')}</i></div>`; }
  h += `</div></div>`;
  return h;
}
function wireControllo() {
  const iso = () => isoDay(new Date());
  view().querySelectorAll('.ctrl [data-w]').forEach(b => b.onclick = () => { const nv = Math.max(0, ctrlNum('acqua', iso()) + parseInt(b.dataset.w, 10)); ctrlSet('acqua', String(nv)); renderOggi(); });
  view().querySelectorAll('.ctrl [data-c]').forEach(b => b.onclick = () => { const on = ctrlRaw(b.dataset.c, iso()) === '1'; ctrlSet(b.dataset.c, on ? '' : '1'); renderOggi(); });
  const pin = view().querySelector('.ctrl .passi-in');
  if (pin) pin.onchange = () => { ctrlSet('passi', String(parseInt(pin.value, 10) || 0)); renderOggi(); };
  const pw = view().querySelector('.ctrl [data-pwatch]');
  if (pw) pw.onclick = () => fuelAlert('Per leggere i passi in automatico dal tuo Apple Watch creeremo un Comando “Passi Fuel” (azione Salute). Per ora scrivili a mano qui. 👟');
}

// ---- OGGI ----
let oggiSel = null;
let oggiTab = 'alim';   // sotto-tab della pagina Oggi: 'alim' | 'allen'
function renderOggi() {
  const today = todayType();
  const type = oggiSel === 'domani' ? dayType(new Date(Date.now() + 86400000)) : (oggiSel || today);
  const g = DATA.alimentazione.giorni[type];

  // Cronometro in alto, poi due sotto-tab: Alimentazione / Allenamento
  let h = `<h1 class="page">Oggi</h1>`;
  h += `<div class="card tools"><h2>⏱ Cronometro</h2><div class="tool-btns"><button data-tool="chrono">▶ Avvia cronometro</button></div></div>`;
  h += `<div class="switcher oggitabs">` +
    `<button class="${oggiTab === 'alim' ? 'active' : ''}" data-otab="alim">Alimentazione</button>` +
    `<button class="${oggiTab === 'allen' ? 'active' : ''}" data-otab="allen">Allenamento</button></div>`;

  if (oggiTab === 'allen') {
    // allenamento di oggi (lun G1, mar G2, gio G3, ven G4) + controllo giornaliero
    const wmap = { 1: 'g1', 2: 'g2', 4: 'g3', 5: 'g4' };
    const gid = wmap[new Date().getDay()];
    const gw = gid ? DATA.allenamento.giorni.find(x => x.id === gid) : null;
    if (gw) {
      h += `<div class="card today-wk" data-gid="${gid}"><div class="tw-l"><div class="tw-lbl">Allenamento di oggi</div><div class="tw-name">${ESC(gw.nome)}</div></div><span class="tw-go">Apri &rsaquo;</span></div>`;
    } else {
      h += `<div class="card"><div class="meta">😴 Oggi riposo (nessun allenamento)</div></div>`;
    }
    h += attivitaCard();
  } else {
    // alimentazione del giorno (con selettore A / B / domani)
    const pills = [
      { id: null, label: 'Oggi (' + today + ')' },
      { id: today === 'A' ? 'B' : 'A', label: 'Giorno ' + (today === 'A' ? 'B' : 'A') },
      { id: 'domani', label: 'Domani (' + dayType(new Date(Date.now() + 86400000)) + ')' },
    ];
    h += `<div class="switcher daypills">` + pills.map(p =>
      `<button class="${(oggiSel || null) === p.id ? 'active' : ''}" data-sel="${p.id ?? ''}">${ESC(p.label)}</button>`).join('') + `</div>`;
    h += `<div class="card"><h2>${ESC(g.nome)}</h2><div class="meta">${ESC(g.sottotitolo)}</div></div>`;
    h += acquaCard();
    for (const pasto of g.pasti) {
      h += `<div class="card meal"><h2>${ESC(pasto.nome)}</h2>`;
      h += macroBlock('Proteine', pasto.proteine) + macroBlock('Carboidrati', pasto.carboidrati) + macroBlock('Grassi', pasto.grassi);
      h += `</div>`;
    }
    h += `<p class="eaa">${ESC(DATA.alimentazione.eaa)}</p>`;
  }

  view().innerHTML = h;
  view().querySelectorAll('[data-tool]').forEach(b => b.onclick = () => Timer.startChrono());
  view().querySelectorAll('[data-otab]').forEach(b => b.onclick = () => { oggiTab = b.dataset.otab; window.scrollTo(0, 0); renderOggi(); });
  wireControllo();   // acqua (Alimentazione) + cardio/passi (Allenamento)
  if (oggiTab === 'allen') {
    const tw = view().querySelector('.today-wk');
    if (tw) tw.onclick = () => { selGiorno = DATA.allenamento.giorni.find(x => x.id === tw.dataset.gid); window.scrollTo(0, 0); go('allenamento'); };
  } else {
    view().querySelectorAll('[data-sel]').forEach(b => b.onclick = () => { oggiSel = b.dataset.sel || null; renderOggi(); });
  }
}
function macroBlock(label, items) {
  if (!items || !items.length) return '';
  return `<div class="macro"><div class="label">${label}</div><ul>` + items.map(x => String(x).startsWith('ℹ️')
    ? `<li style="list-style:none;margin-left:-18px;margin-top:4px;color:var(--mute);font-size:12.5px;font-style:italic">${ESC(x)}</li>`
    : `<li>${ESC(x)}</li>`).join('') + `</ul></div>`;
}

// ---- ALLENAMENTO ----
// selGiorno: null = non inizializzato (apre su OGGI) · 'overview' = schermata Giorni/strumenti · oggetto = un giorno
let selGiorno = null;
// Allenamento di oggi, ordine lun=G1, mar=G2, gio=G3, ven=G4 (mer/sab/dom = riposo).
function todayGiornoApp() {
  const wmap = { 1: 'g1', 2: 'g2', 4: 'g3', 5: 'g4' };
  const gid = wmap[new Date().getDay()];
  return gid ? DATA.allenamento.giorni.find(x => x.id === gid) : null;
}
function renderAllenamento() {
  if (selGiorno === null || selGiorno === 'overview') selGiorno = todayGiornoApp() || DATA.allenamento.giorni[0];

  // ---- Vista di un giorno, con selettore per INVERTIRE il giorno ----
  const d = selGiorno;
  const tg = todayGiornoApp();
  let h = `<div class="switcher daysw">`;
  for (const g of DATA.allenamento.giorni) {
    const act = g.id === d.id ? 'active' : '';
    const star = tg && tg.id === g.id ? '<span class="today-dot"></span>' : '';
    h += `<button class="${act}" data-g="${g.id}">${ESC(g.nome.split(' ')[0])}${star}</button>`;
  }
  h += `</div>`;
  const oggiLbl = tg && tg.id === d.id ? ' · oggi' : (tg ? '' : '');
  h += `<h1 class="page">${ESC(d.nome)}</h1><p class="sub">${ESC(d.focus)}${oggiLbl}</p>`;
  for (const ex of d.esercizi) h += exerciseCard(ex);
  view().innerHTML = h;
  view().querySelectorAll('.daysw button').forEach(b => b.onclick = () => { selGiorno = DATA.allenamento.giorni.find(x => x.id === b.dataset.g); window.scrollTo(0, 0); renderAllenamento(); });
  wireExercise(view());
}

// ---- DATI (sezione a parte: tutto cio che si manda al coach + strumenti) ----
function renderDati() {
  let h = `<h1 class="page">Dati</h1><p class="sub">Tutto quello che puoi inviare al coach: allenamento, dieta, acqua, cardio, passi.</p>`;
  h += `<div class="card"><h2>📄 Invia al coach</h2><p class="meta" style="margin:4px 0 10px">Crea un PDF da inviare al coach.</p>` +
    `<button class="lg-btn" data-report="1" style="margin:0 0 8px">📋 Report completo (allenamento + dieta + acqua/cardio/passi)</button>` +
    `<button class="lg-btn ghost" data-export="1" style="margin:0">Solo pesi (PDF)</button></div>`;
  const c = DATA.allenamento.complementare;
  h += `<div class="card"><h2>${ESC(c.titolo)}</h2><div class="meta">${ESC(c.sottotitolo)}</div>`;
  for (const v of c.voci) h += `<div class="intg"><span class="n">${ESC(v.nome)}</span><span class="dose">${ESC(v.volume)} &middot; ${ESC(v.note)}</span></div>`;
  h += `</div>`;
  // Appunti vocali (salvati dal comando Siri "Segna", nel cloud)
  const note = Object.keys(Store.v).filter(k => k.startsWith('nota-')).map(k => ({ k, v: Store.v[k] })).filter(x => x.v);
  h += `<div class="card"><h2>🎙 Appunti vocali</h2>`;
  if (note.length) {
    h += `<ul class="nlist">`;
    for (const nt of note.reverse()) h += `<li><div class="t">${ESC(nt.v)}</div><button class="nota-del" data-k="${ESC(nt.k)}" aria-label="Elimina">✕</button></li>`;
    h += `</ul>`;
  } else {
    h += `<div class="meta">Vuoto. Di’ a Siri <b>“Segna…”</b> (es. “Segna leg curl 40”) e l’appunto compare qui.</div>`;
  }
  h += `</div>`;
  view().innerHTML = h;
  view().querySelectorAll('.nota-del').forEach(btn => btn.onclick = () => {
    const k = btn.dataset.k; delete Store.v[k]; Store.persist();
    if (cloudOn) cloudPut(k, '').catch(() => {});
    renderDati();
  });
  const expBtn = view().querySelector('[data-export]'); if (expBtn) expBtn.onclick = esportaPesi;
  const repBtn = view().querySelector('[data-report]'); if (repBtn) repBtn.onclick = esportaReportCoach;
}

const DUMBBELL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5v11M4 8.5v7M17.5 6.5v11M20 8.5v7M6.5 12h11"/></svg>`;
function serieCountApp(serie) { if (!serie) return 0; let n = 0; for (const p of serie.split('+')) { const m = p.match(/(\d+)\s*x/i); if (m) n += parseInt(m[1], 10); } return n; }
function oggiLocale() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function lastPopulatedWeek(ex) {
  let last = 0;
  const maxCheck = Math.max(DATA.allenamento.settimaneCount || 4, parseInt(Store.raw(ex.id, 'weeks') || '0', 10) || 0, 30);
  for (let w = 1; w <= maxCheck; w++) { if (displayVal(ex, 'w' + w)) last = w; }
  return last;
}
// Mostra fino all'ultima settimana popolata + 1 vuota; il pulsante "+ settimana" alza il minimo
function exWeeks(ex) {
  const stored = parseInt(Store.raw(ex.id, 'weeks') || '0', 10) || 0;
  return Math.max(lastPopulatedWeek(ex) + 1, stored, 1);
}
function exById(id) { for (const d of DATA.allenamento.giorni) { const f = d.esercizi.find(e => e.id === id); if (f) return f; } return null; }
// Ultimo peso inserito: settimana popolata piu recente, altrimenti "Ultimo".
function lastWeightFor(ex) {
  let last = displayVal(ex, 'ultimo') || '';
  const n = exWeeks(ex);
  for (let w = 1; w <= n; w++) { const v = displayVal(ex, 'w' + w); if (v) last = v; }
  return last;
}
function exerciseCard(ex) {
  const count = exWeeks(ex);
  const img = ex.immagine ? `<img src="${ESC(ex.immagine)}" alt="" />` : `<span class="ph">${DUMBBELL}</span>`;
  let h = `<div class="ex" data-ex="${ex.id}">`;
  h += `<div class="ex-top"><div class="ex-img">${img}</div><div class="ex-info">`;
  h += `<div class="name">${ESC(ex.nome)}</div>`;
  if (ex.serie) h += `<div class="serie">${ESC(ex.serie)}</div>`;
  const pr = exPR(ex);
  if (pr != null) h += `<div class="pr">👑 Record: ${pr} kg</div>`;
  h += `</div></div>`;
  // Sessione di oggi: pesi registrati a voce ("Segna ...")
  const today = oggiLocale();
  const nSer = serieCountApp(ex.serie);
  const sess = [];
  for (let i = 1; i <= nSer; i++) { const v = Store.v[`log|${today}|${ex.id}|s${i}`]; if (v) sess.push(`S${i} <b>${ESC(v)}</b>`); }
  if (sess.length) h += `<div class="sess-oggi">🎙 Oggi a voce: ${sess.join(' · ')}</div>`;
  if (ex.note) h += `<div class="ex-note">${ESC(ex.note)}</div>`;
  h += `<div class="ex-rec"><label>Recupero</label><input type="text" data-f="recupero" placeholder="es. 90s" value="${ESC(displayVal(ex, 'recupero'))}" /><button type="button" class="rec-go">⏱ Avvia</button></div>`;
  h += `<div class="grid-title">Pesi &middot; settimana per settimana</div>`;
  h += `<div class="wrow ultimo"><span class="wlab">Ultimo</span><input type="text" data-f="ultimo" class="winput ref" placeholder="&mdash;" value="${ESC(displayVal(ex, 'ultimo'))}" /></div>`;
  for (let w = 1; w <= count; w++)
    h += `<div class="wrow"><span class="wlab">S${w}</span><input type="text" data-f="w${w}" class="winput" placeholder="&mdash;" value="${ESC(displayVal(ex, 'w' + w))}" /></div>`;
  h += `<button type="button" class="add-week" data-ex="${ex.id}">+ settimana</button>`;
  const vals = exSerieVals(ex);
  if (vals.length >= 2) h += `<div class="grid-title">📈 Andamento</div>${sparkline(vals)}`;
  h += `<div class="saved-flash" data-flash="${ex.id}"></div></div>`;
  return h;
}
function wireExercise(root) {
  // Auto-popolamento: toccando una settimana VUOTA la riempie con l'ultimo peso inserito (poi la ritocchi).
  root.querySelectorAll('.ex input.winput[data-f^="w"]').forEach(inp => {
    inp.addEventListener('focus', () => {
      if (inp.value) return;
      const ex = exById(inp.closest('.ex').dataset.ex);
      const seed = ex ? lastWeightFor(ex) : '';
      if (seed) { inp.value = seed; try { inp.select(); } catch {} }
    });
  });
  root.querySelectorAll('.ex input[data-f]').forEach(inp => {
    inp.addEventListener('change', () => {
      const exEl = inp.closest('.ex');
      Store.set(exEl.dataset.ex, inp.dataset.f, inp.value.trim());
      flash(exEl.dataset.ex);
      // avvia il recupero automaticamente quando salvi il peso di una serie
      if (inp.dataset.f[0] === 'w' && inp.value.trim()) {
        const rec = exEl.querySelector('[data-f="recupero"]');
        const sec = parseSec(rec ? rec.value : '');
        if (sec > 0) Timer.startRest(sec);
      }
    });
  });
  root.querySelectorAll('.rec-go').forEach(btn => btn.onclick = () => {
    const rec = btn.closest('.ex').querySelector('[data-f="recupero"]');
    Timer.startRest(parseSec(rec ? rec.value : '') || 90);
  });
  root.querySelectorAll('.add-week').forEach(btn => btn.onclick = () => {
    const exId = btn.dataset.ex;
    let ex = null;
    for (const d of DATA.allenamento.giorni) { const f = d.esercizi.find(e => e.id === exId); if (f) { ex = f; break; } }
    const cur = ex ? exWeeks(ex) : (parseInt(Store.raw(exId, 'weeks') || '0', 10) || 0);
    Store.set(exId, 'weeks', String(cur + 1));
    renderAllenamento();
  });
}
function flash(exId) {
  const el = view().querySelector(`[data-flash="${exId}"]`);
  if (!el) return; el.textContent = cloudOn ? '✓ Salvato (sincronizzato)' : '✓ Salvato';
  clearTimeout(el._t); el._t = setTimeout(() => el.textContent = '', 1500);
}

// ---- TIMER (recupero automatico + cronometro) ----
function parseSec(s) {
  if (!s) return 0;
  s = String(s).toLowerCase().trim();
  let m = s.match(/(\d+)\s*[:'′]\s*(\d{1,2})/); if (m) return (+m[1]) * 60 + (+m[2]);
  m = s.match(/(\d+)\s*m(?:in)?\s*(\d+)?/); if (m) return (+m[1]) * 60 + (m[2] ? +m[2] : 0);
  m = s.match(/(\d+)\s*s/); if (m) return +m[1];
  m = s.match(/(\d+(?:[.,]\d+)?)/); if (m) { const n = parseFloat(m[1].replace(',', '.')); return n <= 10 ? Math.round(n * 60) : Math.round(n); }
  return 0;
}
const Timer = {
  mode: null, remaining: 0, elapsed: 0, running: false, _iv: null, ctx: null,
  _audio() { try { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch {} },
  startRest(sec) { if (!(sec > 0)) sec = 90; this._audio(); this.mode = 'rest'; this.remaining = sec; this.running = true; this._run(); },
  startChrono() { this._audio(); this.mode = 'chrono'; this.elapsed = 0; this.running = true; this._run(); },
  _run() { this.show(); clearInterval(this._iv); this._iv = setInterval(() => { if (!this.running) return; if (this.mode === 'rest') { this.remaining--; if (this.remaining <= 0) { this.remaining = 0; this._done(); } } else { this.elapsed++; } this._render(); }, 1000); this._render(); },
  _done() { this.running = false; clearInterval(this._iv); this.beep(); const b = document.getElementById('timerbar'); if (b) b.classList.add('done'); try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch {} setTimeout(() => { if (this.mode === 'rest' && !this.running) this.hide(); }, 6000); },
  pause() { this.running = !this.running; this._render(); },
  add(s) { if (this.mode === 'rest') { this.remaining += s; this.running = true; const b = document.getElementById('timerbar'); if (b) b.classList.remove('done'); clearInterval(this._iv); this._run(); } },
  stop() { this.running = false; clearInterval(this._iv); this.hide(); },
  beep() { try { this._audio(); const ac = this.ctx; if (!ac) return; [[0, 880], [0.25, 1175], [0.5, 880]].forEach(([t, f]) => { const o = ac.createOscillator(), g = ac.createGain(); o.connect(g); g.connect(ac.destination); o.type = 'sine'; o.frequency.value = f; const st = ac.currentTime + t; g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.35, st + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, st + 0.22); o.start(st); o.stop(st + 0.24); }); } catch {} },
  show() { let b = document.getElementById('timerbar'); if (!b) { b = document.createElement('div'); b.id = 'timerbar'; document.body.appendChild(b); } b.hidden = false; },
  hide() { const b = document.getElementById('timerbar'); if (b) { b.hidden = true; b.classList.remove('done'); } this.mode = null; clearInterval(this._iv); },
  _render() { const b = document.getElementById('timerbar'); if (!b || b.hidden) return; const v = this.mode === 'rest' ? this.remaining : this.elapsed; const mm = String(Math.floor(v / 60)).padStart(2, '0'); const ss = String(v % 60).padStart(2, '0'); b.innerHTML = `<div class="tb-l"><span class="tb-lab">${this.mode === 'rest' ? '⏱ Recupero' : '⏱ Cronometro'}</span><span class="tb-time">${mm}:${ss}</span></div><div class="tb-ctrl">${this.mode === 'rest' ? '<button data-act="add">+15s</button>' : ''}<button data-act="pause">${this.running ? '⏸' : '▶'}</button><button data-act="stop">✕</button></div>`; b.querySelectorAll('button').forEach(btn => btn.onclick = () => { const a = btn.dataset.act; if (a === 'add') this.add(15); else if (a === 'pause') this.pause(); else this.stop(); }); }
};

// ---- PROGRESSI (record personale + grafico) ----
function extractNums(t) { const o = []; if (t == null) return o; const m = String(t).match(/\d+(?:[.,]\d+)?/g); if (m) for (const x of m) { const v = parseFloat(x.replace(',', '.')); if (v > 0 && v < 1000) o.push(v); } return o; }
function exSerieVals(ex) { const count = exWeeks(ex); const fields = ['ultimo']; for (let w = 1; w <= count; w++) fields.push('w' + w); const vals = []; for (const f of fields) { const nums = extractNums(displayVal(ex, f)); if (nums.length) vals.push(Math.max(...nums)); } return vals; }
function exPR(ex) { const all = exSerieVals(ex).slice(); for (const k in Store.v) { if (k.startsWith('log|') && k.indexOf('|' + ex.id + '|') >= 0) all.push(...extractNums(Store.v[k])); } return all.length ? Math.max(...all) : null; }
function sparkline(vals) {
  if (!vals || vals.length < 2) return '';
  const w = 260, h = 44, pad = 7, mn = Math.min(...vals), mx = Math.max(...vals), rng = (mx - mn) || 1;
  const pts = vals.map((v, i) => [pad + i * (w - 2 * pad) / (vals.length - 1), h - pad - ((v - mn) / rng) * (h - 2 * pad)]);
  const line = pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ');
  const dots = pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6"/>`).join('');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${line}"/>${dots}</svg>`;
}

// ---- ESPORTA PESI (PDF per il coach) ----
function esportaPesi() {
  const oggi = new Date().toLocaleDateString('it-IT');
  let body = '';
  for (const d of DATA.allenamento.giorni) {
    let maxW = DATA.allenamento.settimaneCount || 4;
    for (const ex of d.esercizi) maxW = Math.max(maxW, exWeeks(ex));
    let head = `<th>Esercizio</th><th>Serie</th><th>Ultimo</th>`;
    for (let w = 1; w <= maxW; w++) head += `<th>S${w}</th>`;
    let rows = '';
    for (const ex of d.esercizi) {
      let r = `<tr><td class="ex">${ESC(ex.nome)}</td><td>${ESC(ex.serie || '')}</td><td>${ESC(displayVal(ex, 'ultimo'))}</td>`;
      for (let w = 1; w <= maxW; w++) r += `<td>${ESC(displayVal(ex, 'w' + w))}</td>`;
      rows += r + `</tr>`;
    }
    body += `<h2>${ESC(d.nome)}</h2><div class="sub">${ESC(d.focus || '')}</div><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
  }
  const css = `*{box-sizing:border-box}body{font-family:-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#141416;background:#fff}
.hd{background:#0b0b0c;color:#fff;padding:16px 20px;display:flex;align-items:center;justify-content:space-between}
.hd .logo{font-weight:800;font-style:italic;letter-spacing:1px;font-size:22px;color:#e11d38}
.hd .who{font-size:13px;color:#ddd;text-align:right}
h2{margin:18px 20px 2px;font-size:17px;color:#b30d27}
.sub{margin:0 20px 8px;color:#666;font-size:12px}
table{width:calc(100% - 40px);margin:0 20px 12px;border-collapse:collapse;font-size:12px}
th,td{border:1px solid #ddd;padding:5px 7px;text-align:center}
th{background:#f3f3f5;font-weight:700;-webkit-print-color-adjust:exact;print-color-adjust:exact}
td.ex{text-align:left;font-weight:600}
tbody tr:nth-child(even){background:#fafafa;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.ft{margin:16px 20px 26px;color:#999;font-size:11px;text-align:center}
@media print{.hd{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;
  const html = `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fuel — Pesi ${ESC(USER.nome)}</title><style>${css}</style></head><body><div class="hd"><div class="logo">FUEL</div><div class="who"><b>${ESC(USER.nome)}</b><br>Pesi aggiornati · ${ESC(oggi)}</div></div>${body}<div class="ft">Generato da Fuel — da inviare al coach</div><script>setTimeout(function(){try{window.print()}catch(e){}},500)<\/script></body></html>`;
  try {
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const w = window.open(url, '_blank');
    if (!w) location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch { fuelAlert('Export non riuscito su questo dispositivo.'); }
}

// ---- REPORT COMPLETO PER IL COACH (PDF) ----
function macroLineHTML(titolo, voci) {
  if (!voci || !voci.length) return '';
  return `<div class="ml"><span class="mt">${ESC(titolo)}</span> ${voci.map(v => ESC(v)).join(' &middot; ')}</div>`;
}
function esportaReportCoach() {
  const oggi = new Date().toLocaleDateString('it-IT');
  const tdy = todayType();

  // --- ALLENAMENTI (pesi settimana per settimana + record) ---
  let allen = '';
  for (const d of DATA.allenamento.giorni) {
    let maxW = DATA.allenamento.settimaneCount || 4;
    for (const ex of d.esercizi) maxW = Math.max(maxW, exWeeks(ex));
    let head = `<th>Esercizio</th><th>Serie</th><th>Ultimo</th>`;
    for (let w = 1; w <= maxW; w++) head += `<th>S${w}</th>`;
    head += `<th>Record</th>`;
    let rows = '';
    for (const ex of d.esercizi) {
      const pr = exPR(ex);
      let r = `<tr><td class="ex">${ESC(ex.nome)}</td><td>${ESC(ex.serie || '')}</td><td>${ESC(displayVal(ex, 'ultimo'))}</td>`;
      for (let w = 1; w <= maxW; w++) r += `<td>${ESC(displayVal(ex, 'w' + w))}</td>`;
      r += `<td>${pr != null ? pr + ' kg' : ''}</td>`;
      rows += r + `</tr>`;
    }
    allen += `<h2>${ESC(d.nome)}</h2><div class="sub">${ESC(d.focus || '')}</div><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
  }

  // --- ALIMENTAZIONE (giorno A e B) ---
  let dieta = '';
  for (const t of ['A', 'B']) {
    const g = DATA.alimentazione.giorni[t];
    if (!g) continue;
    dieta += `<h2>Alimentazione &mdash; ${ESC(g.nome)}</h2><div class="sub">${ESC(g.sottotitolo || '')}</div><div class="meals">`;
    for (const pasto of g.pasti) {
      dieta += `<div class="meal"><div class="mn">${ESC(pasto.nome)}</div>`;
      dieta += macroLineHTML('Proteine', pasto.proteine) + macroLineHTML('Carboidrati', pasto.carboidrati) + macroLineHTML('Grassi', pasto.grassi);
      dieta += `</div>`;
    }
    dieta += `</div>`;
  }
  if (DATA.alimentazione.eaa) dieta += `<div class="sub">${ESC(DATA.alimentazione.eaa)}</div>`;

  // --- CONTROLLO & ABITUDINI (acqua / cardio / passi, ultimi 14 giorni) ---
  const N = 14;
  let crows = '', sumA = 0, nA = 0, sumP = 0, nP = 0, nCardio = 0;
  for (let i = N - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const iso = isoDay(d);
    const aml = ctrlNum('acqua', iso), pas = ctrlNum('passi', iso);
    const cAM = ctrlRaw('cardioAM', iso) === '1', cP = ctrlRaw('cardioPost', iso) === '1';
    const cardio = [cAM ? 'Mattutino' : '', cP ? 'Post' : ''].filter(Boolean).join(' + ') || '\u2014';
    if (aml > 0) { sumA += aml; nA++; }
    if (pas > 0) { sumP += pas; nP++; }
    if (cAM || cP) nCardio++;
    const dlab = d.toLocaleDateString('it-IT', { weekday: 'short', day: '2-digit', month: '2-digit' });
    crows += `<tr><td class="ex">${ESC(dlab)}</td><td>${aml ? (aml / 1000).toFixed(1) + ' L' : '\u2014'}</td><td>${ESC(cardio)}</td><td>${pas ? pas.toLocaleString('it-IT') : '\u2014'}</td></tr>`;
  }
  const avgA = nA ? (sumA / nA / 1000).toFixed(1) : '\u2014';
  const avgP = nP ? Math.round(sumP / nP).toLocaleString('it-IT') : '\u2014';
  let controllo = `<h2>Controllo &amp; abitudini &mdash; ultimi ${N} giorni</h2>`;
  controllo += `<div class="sub">Media acqua: <b>${avgA} L/giorno</b> &middot; Media passi: <b>${avgP}/giorno</b> &middot; Giorni con cardio: <b>${nCardio}/${N}</b></div>`;
  controllo += `<table><thead><tr><th>Giorno</th><th>Acqua</th><th>Cardio</th><th>Passi</th></tr></thead><tbody>${crows}</tbody></table>`;

  const css = `*{box-sizing:border-box}body{font-family:-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;color:#141416;background:#fff}
.hd{background:#0b0b0c;color:#fff;padding:16px 20px;display:flex;align-items:center;justify-content:space-between}
.hd .logo{font-weight:800;font-style:italic;letter-spacing:1px;font-size:22px;color:#e11d38}
.hd .who{font-size:13px;color:#ddd;text-align:right}
.sec{margin-top:10px;page-break-inside:avoid}
h2{margin:16px 20px 2px;font-size:16px;color:#b30d27;border-top:2px solid #f0f0f2;padding-top:10px}
.sub{margin:0 20px 8px;color:#666;font-size:12px}
table{width:calc(100% - 40px);margin:0 20px 12px;border-collapse:collapse;font-size:11.5px}
th,td{border:1px solid #ddd;padding:5px 7px;text-align:center}
th{background:#f3f3f5;font-weight:700;-webkit-print-color-adjust:exact;print-color-adjust:exact}
td.ex{text-align:left;font-weight:600;white-space:nowrap}
tbody tr:nth-child(even){background:#fafafa;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.meals{margin:0 20px}
.meal{border:1px solid #eee;border-radius:8px;padding:8px 10px;margin-bottom:8px;page-break-inside:avoid}
.meal .mn{font-weight:700;font-size:13px;margin-bottom:3px;color:#222}
.ml{font-size:12px;margin:2px 0;color:#333}
.ml .mt{display:inline-block;min-width:92px;font-weight:700;color:#b30d27}
.ft{margin:16px 20px 26px;color:#999;font-size:11px;text-align:center}
@media print{.hd{-webkit-print-color-adjust:exact;print-color-adjust:exact}h2{page-break-after:avoid}}`;

  const html = `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fuel \u2014 Report ${ESC(USER.nome)}</title><style>${css}</style></head><body>` +
    `<div class="hd"><div class="logo">FUEL</div><div class="who"><b>${ESC(USER.nome)}</b><br>Report completo per il coach &middot; ${ESC(oggi)}<br>Oggi: giorno <b>${ESC(tdy)}</b> (${tdy === 'A' ? 'carbo alti' : 'carbo bassi'})</div></div>` +
    `<div class="sec">${allen}</div>` +
    `<div class="sec">${dieta}</div>` +
    `<div class="sec">${controllo}</div>` +
    `<div class="ft">Generato da Fuel &middot; dati allenamento, alimentazione e abitudini (acqua/cardio/passi)</div>` +
    `<script>setTimeout(function(){try{window.print()}catch(e){}},500)<\/script></body></html>`;
  try {
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const w = window.open(url, '_blank');
    if (!w) location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch { fuelAlert('Export non riuscito su questo dispositivo.'); }
}

// ---- NOTE ----
function renderNote() {
  const n = DATA.alimentazione.noteImportanti;
  const labels = { idratazione: 'Idratazione', sale: 'Sale', verdure: 'Verdure', dolcificantiEBevandeZero: 'Dolcificanti & bevande zero', approccio: 'Approccio' };
  let h = `<h1 class="page">Note & Integrazione</h1>`;
  h += `<div class="card"><h2>Note importanti</h2><ul class="nlist">`;
  for (const k in labels) if (n[k]) h += `<li><div class="t">${labels[k]}</div><div class="d">${ESC(n[k])}</div></li>`;
  h += `</ul></div>`;
  h += `<div class="card"><h2>Integrazione consigliata</h2>`;
  for (const it of DATA.integrazione.integratori) h += `<div class="intg"><span class="n">${ESC(it.nome)}</span><span class="dose">${ESC(it.dosaggio)}</span></div>`;
  h += `</div>`;
  const en = DATA.allenamento.noteEsecutive;
  h += `<div class="card"><h2>Note esecutive</h2><ul class="nlist">`;
  h += `<li><div class="t">Serie di avvicinamento</div><div class="d">${ESC(en.serieDiAvvicinamento)}</div></li>`;
  h += `<li><div class="t">Carico interno</div><div class="d">${ESC(en.caricoInterno)}</div></li>`;
  h += `<li><div class="t">Recupero</div><div class="d">${ESC(en.recupero)}</div></li>`;
  h += `</ul></div>`;
  view().innerHTML = h;
}

// ---- ZOOM immagine (lightbox) ----
function setupLightbox() {
  const lb = document.createElement('div');
  lb.id = 'lightbox'; lb.hidden = true;
  lb.innerHTML = '<img alt="Esercizio" /><button type="button" class="lb-close" aria-label="Chiudi">&times;</button>';
  document.body.appendChild(lb);
  const hide = () => { lb.hidden = true; };
  lb.addEventListener('click', hide);
  document.addEventListener('click', e => {
    const img = e.target.closest('.ex-img img');
    if (img && img.getAttribute('src')) { lb.querySelector('img').src = img.src; lb.hidden = false; }
  });
}

// ---- SIRI ----
function renderSiri() {
  const SIRI_BASE = 'https://cinzia90.github.io/fuel/' + USER.base + 'siri/';
  const dateItems = [
    ['Cosa alleno oggi', 'allenamento/'],
    ['Cosa mangio a colazione', 'colazione/'],
    ['Cosa mangio a pranzo', 'pranzo/'],
    ['Cosa mangio per lo spuntino', 'spuntino/'],
    ['Cosa mangio per cena', 'cena/'],
    ['Pesi di oggi', 'pesi/'],
  ];
  let h = `<h1 class="page">Voce & Calendario</h1><p class="sub">Due modi per avere il piano su iPhone e Apple Watch, anche a voce.</p>`;
  // ---- COMANDI SIRI PRONTI (un tocco, link iCloud firmati) ----
  const ICLOUD = [
    ['Cosa mangio a colazione', 'https://www.icloud.com/shortcuts/60bc154ede134003b21bf505e16958af'],
    ['Cosa mangio a pranzo', 'https://www.icloud.com/shortcuts/8b88289f184c4d6587b1827e7a470e48'],
    ['Cosa mangio per lo spuntino', 'https://www.icloud.com/shortcuts/d8a5f078f74a4cb3bb1f554f12e2d119'],
    ['Cosa mangio per cena', 'https://www.icloud.com/shortcuts/7f8a125ad9b644a4998e18f2c07b0a2a'],
    ['Cosa alleno oggi', 'https://www.icloud.com/shortcuts/e506811dff2048c8bd776edd34c309c4'],
    ['Pesi di oggi', 'https://www.icloud.com/shortcuts/086b23a192e34de891f6b6128d956a01'],
    ['Qual è l’integrazione', 'https://www.icloud.com/shortcuts/aa98a67f8c824cb093b0a259f0f95eab'],
    ['Segna un peso a voce', 'https://www.icloud.com/shortcuts/d6028cffd7e54f3fbb94c69123559296'],
  ];
  if (USER.code === 'cinzia') {
    h += `<div class="card"><h2>🎙 Comandi vocali (un tocco)</h2>
      <p class="meta" style="margin:4px 0 12px">Tocca per aggiungere il comando, poi di’: <b>“Ehi Siri, cosa mangio a colazione”</b> e Siri te lo legge. Funziona anche sull’Apple Watch.</p>
      <div class="siri-dl">`;
    for (const [name, url] of ICLOUD) h += `<a class="dl-btn" href="${url}"><span class="plus">+</span><span class="lbl">${ESC(name)}</span></a>`;
    h += `<p class="meta" style="margin:12px 0 0"><b>“Segna un peso a voce”</b>: di’ <b>“Ehi Siri, Segna”</b> poi detta <b>“40 alla leg curl”</b> (o “…alla serie 2”). Il peso finisce nell’esercizio di oggi, anche dall’Apple Watch.</p>`;
    h += `</div></div>`;
    // ---- PROMEMORIA comandi allenamento (cheat-sheet leggibile) ----
    h += `<div class="card"><h2>📋 I tuoi comandi vocali (esempi)</h2>
      <p class="meta" style="margin:4px 0 10px">Se li dimentichi, eccoli tutti. Di’ sempre <b>“Ehi Siri, …”</b></p>
      <div class="meta" style="font-weight:800;color:var(--accent,#e11d38);letter-spacing:.3px;margin:6px 0 4px">🏋️ ALLENAMENTO</div>
      <ul class="nlist">
        <li><div class="t">⏭️ <b>“Ehi Siri, Prossimo esercizio”</b></div><div class="meta">Ti dice qual è il prossimo e a quanti kg.</div></li>
        <li><div class="t">🔊 <b>“Ehi Siri, Quali sono i pesi di oggi”</b></div><div class="meta">Legge tutti i pesi che stai usando oggi.</div></li>
        <li><div class="t">❓ <b>“Ehi Siri, Quanto peso”</b> → poi detti <b>“leg curl”</b></div><div class="meta">A quanto vai su un singolo esercizio.</div></li>
        <li><div class="t">✍️ <b>“Ehi Siri, Inserisci peso”</b> → poi detti <b>“la leg curl 40”</b> (o solo <b>“42”</b>)</div><div class="meta">Salva il peso: col nome lo cerca in scheda, col solo numero lo mette sull’esercizio in corso.</div></li>
        <li><div class="t">⏱️ <b>“Ehi Siri, Inizia recupero”</b></div><div class="meta">Timer di recupero (1’30” di base; suona l’allarme a fine).</div></li>
      </ul>
      <div class="meta" style="font-weight:800;color:var(--accent,#e11d38);letter-spacing:.3px;margin:12px 0 4px">🍽️ ALIMENTAZIONE & PIANO</div>
      <ul class="nlist">
        <li><div class="t">🍳 <b>“Ehi Siri, Cosa mangio a colazione”</b></div><div class="meta">Legge la colazione del giorno (A/B).</div></li>
        <li><div class="t">🥗 <b>“Ehi Siri, Cosa mangio a pranzo”</b></div><div class="meta">Legge il pranzo del giorno.</div></li>
        <li><div class="t">🍎 <b>“Ehi Siri, Cosa mangio per lo spuntino”</b></div><div class="meta">Legge lo spuntino / pre-workout.</div></li>
        <li><div class="t">🍽️ <b>“Ehi Siri, Cosa mangio per cena”</b></div><div class="meta">Legge la cena del giorno.</div></li>
        <li><div class="t">💪 <b>“Ehi Siri, Cosa alleno oggi”</b></div><div class="meta">Dice l’allenamento del giorno.</div></li>
        <li><div class="t">💊 <b>“Ehi Siri, Qual è l’integrazione”</b></div><div class="meta">Legge gli integratori.</div></li>
      </ul>
      <p class="meta" style="margin:10px 0 0">🗣️ I comandi “a 2 fiati” (Inserisci peso, Quanto peso): prima dici il nome, aspetti il beep e dici il resto.</p></div>`;
  } else {
    h += `<div class="card"><h2>🎙 Comandi vocali</h2>
      <p class="meta">I comandi vocali già pronti del tuo piano te li fornisce il tuo coach. Qui sotto trovi comunque il <b>calendario</b> e la guida per creare i comandi Siri a mano, coi link del tuo piano.</p></div>`;
  }
  // ---- OPZIONE 1: CALENDARIO (consigliata) ----
  const ICS = 'cinzia90.github.io/fuel/' + USER.base + 'fuel.ics';
  h += `<div class="card"><h2>📅 Calendario (consigliato)</h2>
    <p class="meta" style="margin:4px 0 12px">Un tocco e il piano entra nel Calendario dell’iPhone <b>e dell’Apple Watch</b>: colazione, spuntino, pranzo, cena e allenamento del giorno. A Siri dici <b>“cosa ho in calendario oggi”</b>. Si aggiorna da solo.</p>
    <a class="dl-btn" href="webcal://${ICS}"><span class="plus">+</span><span class="lbl">Abbonati al calendario</span></a>
    <p class="eaa" style="margin-top:10px">Se il pulsante non apre il Calendario: Impostazioni → Calendario → Account → Aggiungi account → Altro → <b>Aggiungi calendario con sottoscrizione</b> → incolla:<br><span class="siri-url" style="display:inline-block;margin-top:6px">https://${ICS}</span></p>
  </div>`;
  // ---- OPZIONE 2: COMANDI SIRI (su misura) ----
  h += `<div class="card"><h2>🎙 Comandi Siri su misura</h2>
    <p class="meta" style="margin:4px 0 10px">Per frasi tipo “Ehi Siri, cosa alleno oggi”. Vanno creati <b>una volta</b> nell’app Comandi rapidi (iOS non accetta comandi fatti fuori dal telefono). Poi si duplicano.</p>
    <ul class="nlist">
    <li><div class="t">1. Comandi rapidi → <b>+</b> → Aggiungi azione</div></li>
    <li><div class="t">2. Aggiungi <b>Data</b> (lascia “Data corrente”)</div></li>
    <li><div class="t">3. Aggiungi <b>Formatta data</b> → Personalizzato → <b>yyyy-MM-dd</b></div></li>
    <li><div class="t">4. Aggiungi <b>Testo</b>: incolla il link sotto, inserisci la variabile <b>Data formattata</b>, poi <b>.txt</b></div></li>
    <li><div class="t">5. <b>Ottieni contenuti di URL</b> → 6. <b>Pronuncia testo</b> → 7. rinomina → Fine</div></li>
  </ul></div>`;
  h += `<h2 class="cs-day-title" style="font-size:15px;color:var(--mute);margin:4px 2px 8px">Link da copiare (per i comandi)</h2>`;
  for (const [name, sub] of dateItems) {
    h += siriRow(name, SIRI_BASE + sub, true);
  }
  h += siriRow('Qual e l’integrazione', SIRI_BASE + 'integrazione.txt', false);
  view().innerHTML = h;
  view().querySelectorAll('.copy-url').forEach(btn => btn.onclick = async () => {
    try { await navigator.clipboard.writeText(btn.dataset.url); btn.textContent = 'Copiato ✓'; setTimeout(() => btn.textContent = 'Copia', 1400); }
    catch { btn.textContent = 'Seleziona e copia'; }
  });
}
function siriRow(name, url, dated) {
  return `<div class="card" style="padding:12px 14px">
    <div style="font-weight:800;margin-bottom:6px">${ESC(name)}</div>
    <div class="siri-url">${ESC(url)}${dated ? '<span class="ph-date">[Data]</span>.txt' : ''}</div>
    <button class="copy-url" data-url="${ESC(url)}">Copia</button>
  </div>`;
}

// ---- ARCHIVIO (piani passati, sola lettura) ----
async function renderArchivio() {
  const base = USER.base + 'storico/';
  let h = `<h1 class="page">Archivio</h1><p class="sub">I tuoi piani precedenti, in sola lettura. Apri o scarica i PDF all’occorrenza.</p>`;
  let idx = null;
  try { const r = await fetch(base + 'index.json?x=' + Date.now()); if (r.ok) idx = await r.json(); } catch {}
  const snaps = (idx && idx.snapshots) || [];
  if (!snaps.length) {
    h += `<div class="card"><p class="meta">Ancora nessun piano archiviato. Quando aggiorniamo l’allenamento o l’alimentazione, la versione precedente viene salvata qui.</p></div>`;
    view().innerHTML = h; return;
  }
  const link = (base2, file, label) => file
    ? `<a class="dl-btn" href="${base2}${encodeURIComponent(file)}" target="_blank" rel="noopener"><span class="lbl">${ESC(label)}</span></a>` : '';
  for (const s of snaps) {
    const f = s.files || {};
    const sb = base + s.data + '/';
    h += `<div class="card"><h2>📅 ${ESC(s.titolo || s.data)}</h2>`;
    if (s.nota) h += `<p class="meta" style="margin:2px 0 10px">${ESC(s.nota)}</p>`;
    h += `<div class="siri-dl">`;
    h += link(sb, f.alimentazione, '🍽️ Alimentazione (PDF)');
    h += link(sb, f.allenamento, '🏋️ Allenamento (PDF)');
    h += link(sb, f.ciclizzazione, '🔄 Ciclizzazione (PDF)');
    h += link(sb, f.pesi, '📝 Pesi (storico)');
    h += `</div></div>`;
  }
  view().innerHTML = h;
}

// ---- NAV ----
const TABS = { oggi: renderOggi, allenamento: renderAllenamento, dati: renderDati, note: renderNote, siri: renderSiri, archivio: renderArchivio };
function go(tab) {
  document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-current', t.dataset.tab === tab ? 'true' : 'false'));
  (TABS[tab] || renderOggi)();
  try { localStorage.setItem('fuel.tab', tab); } catch {}
}
document.querySelectorAll('.tab').forEach(t => t.onclick = () => { if (t.dataset.tab === 'allenamento') selGiorno = null; go(t.dataset.tab); });

// ---- UTENTI / LOGIN ----
function userBase(code) { return code === 'cinzia' ? 'data/' : 'clienti/' + code + '/'; }
async function loadProfile(code) {
  code = (code || '').trim().toLowerCase();
  if (!code) return null;
  try {
    const r = await fetch(userBase(code) + 'profilo.json?x=' + Date.now());
    if (!r.ok) throw 0;
    const p = await r.json();
    return { code, nome: p.nome || code, pin: (p.pin != null ? String(p.pin) : null), base: userBase(code) };
  } catch { return null; }
}
function logout() { try { localStorage.removeItem('fuel.user'); } catch {} location.reload(); }
function mountUserBar() {
  const bar = document.querySelector('.topbar');
  let el = document.getElementById('user-chip');
  if (!el) { el = document.createElement('button'); el.id = 'user-chip'; el.className = 'user-chip'; bar.appendChild(el); }
  el.textContent = USER.nome;
  el.title = 'Cambia utente / esci';
  el.onclick = () => { fuelConfirm('Vuoi uscire e tornare alla schermata di accesso?').then(ok => { if (ok) logout(); }); };
}
function showLogin(err) {
  const tb = document.querySelector('.tabbar'); if (tb) tb.style.display = 'none';
  const uc = document.getElementById('user-chip'); if (uc) uc.remove();
  const badge = document.getElementById('day-badge'); if (badge) badge.hidden = true;
  view().innerHTML = `
    <div class="login">
      <div class="login-card">
        <img src="brand/logo.png" alt="" class="login-logo" />
        <h1 class="page" style="margin:0">Fuel</h1>
        <p class="sub" style="margin:2px 0 16px">Accedi al tuo piano</p>
        <label class="lg-lab">Codice</label>
        <input id="lg-code" class="lg-inp" type="text" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" placeholder="es. demo" />
        <label class="lg-lab">PIN</label>
        <input id="lg-pin" class="lg-inp" type="tel" inputmode="numeric" autocomplete="off" placeholder="4 cifre" />
        ${err ? `<div class="login-err">${ESC(err)}</div>` : ''}
        <button id="lg-go" class="lg-btn">Entra</button>
        <p class="login-hint">Vuoi solo dare un'occhiata? Prova la demo:<br>codice <b>demo</b> · PIN <b>0000</b></p>
      </div>
    </div>`;
  const submit = async () => {
    const code = document.getElementById('lg-code').value;
    const pin = document.getElementById('lg-pin').value;
    const btn = document.getElementById('lg-go'); btn.disabled = true; btn.textContent = 'Accesso…';
    const p = await loadProfile(code);
    if (!p) return showLogin('Codice non trovato. Controlla con il tuo coach.');
    if (p.pin && p.pin !== String(pin || '').trim()) return showLogin('PIN errato.');
    try { localStorage.setItem('fuel.user', p.code); } catch {}
    boot(p);
  };
  document.getElementById('lg-go').onclick = submit;
  document.getElementById('lg-pin').addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
}

async function boot(user) {
  USER = user;
  CFG.owner = user.code;
  LS = 'fuel.v2.' + user.code;
  const tb = document.querySelector('.tabbar'); if (tb) tb.style.display = '';
  mountUserBar();
  Store.load();
  try { await loadData(); } catch { view().innerHTML = '<div class="loading">Errore nel caricamento dei dati.</div>'; return; }
  setBadge();
  await Store.syncFromCloud();
  let tab = 'oggi'; try { tab = localStorage.getItem('fuel.tab') || 'oggi'; } catch {}
  go(tab);
  if (!window._lbDone) { setupLightbox(); window._lbDone = true; }
  // Service worker + AGGIORNAMENTO AUTOMATICO: quando esce una nuova versione,
  // l'app la installa e si ricarica da sola (niente piu reinstallazioni a mano).
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          // c'era gia un controller => e' un AGGIORNAMENTO (non la prima installazione)
          if (nw.state === 'installed' && navigator.serviceWorker.controller && !window._fuelReloaded) {
            window._fuelReloaded = true;
            location.reload();
          }
        });
      });
      // controlla se c'e' una versione nuova all'apertura e ogni ora
      reg.update().catch(() => {});
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    }).catch(() => {});
  }
}

// ===========================================================================
// i18n - TRADUZIONE INTERFACCIA (italiano / inglese).
// Traduce SOLO le etichette e i pulsanti dell'app. I contenuti del piano
// (cibi, esercizi, note del coach, comandi Siri in italiano) restano invariati.
// Lingua: auto dalla lingua del dispositivo + pulsante EN/IT in alto.
// Tecnica: un MutationObserver traduce i testi noti ad ogni render, cosi non
// serve modificare le funzioni di rendering (zero rischio di regressioni).
// ===========================================================================
let FUEL_T = s => s;   // helper per i messaggi JS (alert/confirm)
(function () {
  const KEY = 'fuel.lang';
  function detect() {
    try { const s = localStorage.getItem(KEY); if (s === 'it' || s === 'en') return s; } catch {}
    try { return (navigator.language || 'it').toLowerCase().indexOf('en') === 0 ? 'en' : 'it'; } catch {}
    return 'it';
  }
  const LANG = detect();
  window.FUEL_LANG = LANG;
  try { document.documentElement.lang = LANG; } catch {}

  // Testo italiano ESATTO -> inglese (match sull'intero nodo di testo)
  const MAP = {
    // tab bar + struttura
    'Oggi': 'Today', 'Allenamento': 'Workout', 'Note': 'Notes', 'Voce': 'Voice', 'Archivio': 'Archive',
    'Carico il piano\u2026': 'Loading your plan\u2026',
    'Errore nel caricamento dei dati.': 'Error loading data.',
    'Cambia utente / esci': 'Switch user / log out',
    // OGGI / alimentazione
    'Alimentazione': 'Nutrition',
    '\u2705 Controllo di oggi': '\u2705 Today\u2019s check',
    '\uD83D\uDCA7 Acqua': '\uD83D\uDCA7 Water', '\uD83C\uDFC3 Cardio': '\uD83C\uDFC3 Cardio', '\uD83D\uDC5F Passi': '\uD83D\uDC5F Steps',
    'Obiettivo giornaliero': 'Daily goal',
    'Mattutino 30\'': 'Morning 30\'', '\u2713 Mattutino 30\'': '\u2713 Morning 30\'',
    'Post 20\'': 'Post 20\'', '\u2713 Post 20\'': '\u2713 Post 20\'',
    'dal Watch': 'from Watch',
    'Allenamento di oggi': 'Today\u2019s workout',
    'Apri \u203a': 'Open \u203a',
    '\uD83D\uDE34 Oggi riposo (nessun allenamento)': '\uD83D\uDE34 Rest day (no workout)',
    'Proteine': 'Protein', 'Carboidrati': 'Carbs', 'Grassi': 'Fats',
    // ALLENAMENTO + sezione Dati
    'Dati': 'Data',
    'Tutto quello che puoi inviare al coach: allenamento, dieta, acqua, cardio, passi.': 'Everything you can send to your coach: workout, diet, water, cardio, steps.',
    '\u23f1 Cronometro': '\u23f1 Stopwatch', '\u25b6 Avvia cronometro': '\u25b6 Start stopwatch',
    '\uD83D\uDCC4 Invia al coach': '\uD83D\uDCC4 Send to coach',
    'Crea un PDF da inviare al coach.': 'Create a PDF to send to your coach.',
    '\uD83D\uDCCB Report completo (allenamento + dieta + acqua/cardio/passi)': '\uD83D\uDCCB Full report (workout + diet + water/cardio/steps)',
    'Solo pesi (PDF)': 'Weights only (PDF)',
    '\uD83C\uDF99 Appunti vocali': '\uD83C\uDF99 Voice notes',
    'Elimina': 'Delete', 'Chiudi': 'Close',
    // scheda esercizio
    'Recupero': 'Rest', '\u23f1 Avvia': '\u23f1 Start',
    'Pesi \u00b7 settimana per settimana': 'Weights \u00b7 week by week',
    'Ultimo': 'Last', '+ settimana': '+ week', '\uD83D\uDCC8 Andamento': '\uD83D\uDCC8 Trend',
    '\u2713 Salvato (sincronizzato)': '\u2713 Saved (synced)', '\u2713 Salvato': '\u2713 Saved',
    // timer
    '\u23f1 Recupero': '\u23f1 Rest',
    // NOTE
    'Note & Integrazione': 'Notes & Supplements',
    'Note importanti': 'Important notes',
    'Idratazione': 'Hydration', 'Sale': 'Salt', 'Verdure': 'Vegetables',
    'Dolcificanti & bevande zero': 'Sweeteners & zero drinks', 'Approccio': 'Approach',
    'Integrazione consigliata': 'Recommended supplements',
    'Note esecutive': 'Execution notes',
    'Serie di avvicinamento': 'Warm-up sets', 'Carico interno': 'Internal load',
    // VOCE (solo intestazioni: i comandi vocali restano in italiano)
    'Voce & Calendario': 'Voice & Calendar',
    'Due modi per avere il piano su iPhone e Apple Watch, anche a voce.': 'Two ways to get your plan on iPhone and Apple Watch, by voice too.',
    '\uD83C\uDF99 Comandi vocali (un tocco)': '\uD83C\uDF99 Voice commands (one tap)',
    '\uD83D\uDCCB I tuoi comandi vocali (esempi)': '\uD83D\uDCCB Your voice commands (examples)',
    '\uD83C\uDF99 Comandi vocali': '\uD83C\uDF99 Voice commands',
    '\uD83D\uDCC5 Calendario (consigliato)': '\uD83D\uDCC5 Calendar (recommended)',
    '\uD83C\uDF99 Comandi Siri su misura': '\uD83C\uDF99 Custom Siri commands',
    'Abbonati al calendario': 'Subscribe to calendar',
    'Link da copiare (per i comandi)': 'Links to copy (for the commands)',
    'Copia': 'Copy', 'Copiato \u2713': 'Copied \u2713', 'Seleziona e copia': 'Select and copy',
    // ARCHIVIO
    'I tuoi piani precedenti, in sola lettura. Apri o scarica i PDF all\u2019occorrenza.': 'Your previous plans, read-only. Open or download the PDFs as needed.',
    'Ancora nessun piano archiviato. Quando aggiorniamo l\u2019allenamento o l\u2019alimentazione, la versione precedente viene salvata qui.': 'No archived plan yet. When we update your workout or nutrition, the previous version is saved here.',
    '\uD83C\uDF7D\uFE0F Alimentazione (PDF)': '\uD83C\uDF7D\uFE0F Nutrition (PDF)', '\uD83C\uDFCB\uFE0F Allenamento (PDF)': '\uD83C\uDFCB\uFE0F Workout (PDF)',
    '\uD83D\uDD04 Ciclizzazione (PDF)': '\uD83D\uDD04 Cycling (PDF)', '\uD83D\uDCDD Pesi (storico)': '\uD83D\uDCDD Weights (history)',
    // LOGIN
    'Accedi al tuo piano': 'Sign in to your plan', 'Codice': 'Code',
    'Entra': 'Enter', 'Accesso\u2026': 'Signing in\u2026',
    'Codice non trovato. Controlla con il tuo coach.': 'Code not found. Check with your coach.',
    'PIN errato.': 'Wrong PIN.',
    'Vuoi solo dare un\'occhiata? Prova la demo:': 'Just want a look? Try the demo:',
    // placeholder / attributi
    'es. 90s': 'e.g. 90s', 'es. demo': 'e.g. demo', '4 cifre': '4 digits',
    'segna i passi': 'log your steps',
    // messaggi JS (alert/confirm) via FUEL_T
    'Vuoi uscire e tornare alla schermata di accesso?': 'Log out and go back to the sign-in screen?',
    'Esci': 'Log out', 'Annulla': 'Cancel', 'OK': 'OK',
    'Export non riuscito su questo dispositivo.': 'Export failed on this device.',
    'Per leggere i passi in automatico dal tuo Apple Watch creeremo un Comando \u201cPassi Fuel\u201d (azione Salute). Per ora scrivili a mano qui. \uD83D\uDC5F': 'To read steps automatically from your Apple Watch we\u2019ll create a \u201cPassi Fuel\u201d Shortcut (Health action). For now type them here. \uD83D\uDC5F',
  };
  // Sostituzioni PARZIALI per testi con valori dinamici (data, giorno, nomi)
  const SUB = [
    ['Oggi: Giorno ', 'Today: Day '],
    ['Oggi \u00b7 Giorno ', 'Today \u00b7 Day '],
    [' (alto)', ' (high)'],
    [' (basso)', ' (low)'],
    ['Giorno A', 'Day A'], ['Giorno B', 'Day B'],
    ['Oggi (', 'Today ('],
    ['Domani (', 'Tomorrow ('],
    [' \u00b7 oggi', ' \u00b7 today'],
    ['Vai all\u2019allenamento di oggi:', 'Go to today\u2019s workout:'],
    ['Oggi a voce:', 'Today by voice:'],
  ];
  const ATTRS = ['placeholder', 'title', 'aria-label'];

  FUEL_T = s => (LANG === 'en' && Object.prototype.hasOwnProperty.call(MAP, s)) ? MAP[s] : s;

  function tText(s) {
    const key = s.trim();
    if (!key) return s;
    if (Object.prototype.hasOwnProperty.call(MAP, key)) return s.replace(key, MAP[key]);
    let out = s;
    for (const [a, b] of SUB) if (out.indexOf(a) >= 0) out = out.split(a).join(b);
    return out;
  }

  function pass(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        const p = n.parentNode; if (!p) return NodeFilter.FILTER_REJECT;
        const tag = p.nodeName; if (tag === 'SCRIPT' || tag === 'STYLE') return NodeFilter.FILTER_REJECT;
        return (n.nodeValue && n.nodeValue.trim()) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) { const nv = tText(n.nodeValue); if (nv !== n.nodeValue) n.nodeValue = nv; }
    root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(el => ATTRS.forEach(a => {
      const v = el.getAttribute(a); if (!v) return;
      const k = v.trim();
      if (Object.prototype.hasOwnProperty.call(MAP, k)) el.setAttribute(a, v.replace(k, MAP[k]));
    }));
  }

  let busy = false, obs = null;
  function translateAll() {
    if (busy) return;
    busy = true;
    if (obs) obs.disconnect();
    try { pass(document.body); } catch {}
    if (obs) obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    busy = false;
  }

  function mountToggle() {
    const bar = document.querySelector('.topbar'); if (!bar) return;
    let b = document.getElementById('lang-toggle');
    if (!b) { b = document.createElement('button'); b.id = 'lang-toggle'; b.className = 'lang-toggle'; b.type = 'button'; bar.appendChild(b); }
    b.textContent = LANG === 'it' ? 'EN' : 'IT';
    b.setAttribute('aria-label', LANG === 'it' ? 'Switch to English' : 'Torna in italiano');
    b.onclick = () => { try { localStorage.setItem(KEY, LANG === 'it' ? 'en' : 'it'); } catch {} location.reload(); };
  }

  function start() {
    mountToggle();
    // il bottone utente/topbar viene (ri)montato dopo il login: assicura il toggle
    const mo = new MutationObserver(() => mountToggle());
    try { mo.observe(document.querySelector('.topbar'), { childList: true }); } catch {}
    if (LANG === 'en') {
      obs = new MutationObserver(() => translateAll());
      obs.observe(document.body, { childList: true, subtree: true, characterData: true });
      pass(document.body);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

(async function init() {
  let saved = null; try { saved = localStorage.getItem('fuel.user'); } catch {}
  if (saved) { const p = await loadProfile(saved); if (p) return boot(p); }
  showLogin();
})();
