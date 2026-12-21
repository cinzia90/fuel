// Fuel Worker - "cervello" per registrare i pesi a voce / da lista.
// Endpoint:
//   GET /segna?t=<frase>&u=<utente>   -> capisce peso+esercizio dalla frase dettata
//   GET /lista?u=<utente>             -> elenco esercizi di OGGI (uno per riga) per "Scegli dalla lista"
//   GET /set?u=<utente>&nome=<ex>&w=<peso>&s=<serie?>  -> scrive il peso all'esercizio scelto
// u (utente) opzionale: default "cinzia". Multi-cliente: cinzia=root, altri=clienti/<slug>/.
// Variabili d'ambiente richieste: SUPABASE_URL e SUPABASE_KEY (service key).

const SITE = 'https://cinzia90.github.io/fuel';

function baseFor(u) { return (!u || u === 'cinzia') ? 'data/' : 'clienti/' + u.toLowerCase().replace(/[^a-z0-9_-]/g, '') + '/'; }
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
function serieCount(serie) {
  if (!serie) return 1;
  let n = 0;
  for (const part of String(serie).split('+')) { const m = part.match(/(\d+)\s*x/i); if (m) n += parseInt(m[1], 10); }
  return n || 1;
}

// --- numeri detti a parole in italiano -> numero (0..199, con "e mezzo") ---
const UNI = { zero: 0, uno: 1, una: 1, un: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12, tredici: 13, quattordici: 14, quindici: 15, sedici: 16, diciassette: 17, diciotto: 18, diciannove: 19 };
const DEC = { venti: 20, trenta: 30, quaranta: 40, cinquanta: 50, sessanta: 60, settanta: 70, ottanta: 80, novanta: 90 };
const ROOTS = [['novant', 90], ['ottant', 80], ['settant', 70], ['sessant', 60], ['cinquant', 50], ['quarant', 40], ['trent', 30], ['vent', 20]];
function wordNum(w) {
  w = norm(w).replace(/\s+/g, '');
  if (w === '') return null;
  if (UNI[w] != null) return UNI[w];
  if (DEC[w] != null) return DEC[w];
  if (w === 'cento') return 100;
  for (const [r, base] of ROOTS) {
    if (w.startsWith(r)) {
      let rest = w.slice(r.length);
      if (rest === '' || rest === 'a' || rest === 'i') return base;
      if (rest === 'uno') return base + 1;
      if (rest === 'otto') return base + 8;
      if (rest[0] === 'a' || rest[0] === 'i') rest = rest.slice(1);
      if (UNI[rest] != null) return base + UNI[rest];
    }
  }
  if (w.startsWith('cento')) { const rest = w.slice(5).replace(/^e/, ''); if (rest === '') return 100; const n = wordNum(rest); if (n != null) return 100 + n; }
  if (w.startsWith('centoe')) { const n = wordNum(w.slice(6)); if (n != null) return 100 + n; }
  return null;
}
// estrae un peso da una frase: prima le cifre, poi le parole; gestisce "e mezzo"/"virgola 5"
function estraiPeso(s) {
  let mezzo = 0;
  let t = ' ' + norm(s) + ' ';
  if (/\be mezzo\b|\bmezzo\b/.test(t)) { mezzo = 0.5; t = t.replace(/\be mezzo\b|\bmezzo\b/g, ' '); }
  const virg = t.match(/virgola\s+(\w+)/); if (virg) { const d = wordNum(virg[1]); if (d != null) { mezzo = d / 10; } t = t.replace(virg[0], ' '); }
  const dm = t.match(/(\d+(?:[.,]\d+)?)/);
  if (dm) { let v = parseFloat(dm[1].replace(',', '.')); if (!/[.,]/.test(dm[1])) v += mezzo; return { peso: String(v), rest: t.replace(dm[0], ' ') }; }
  // parole: scorri i token e prova a comporre un numero (es. "quaranta cinque")
  const toks = t.trim().split(' ');
  for (let i = 0; i < toks.length; i++) {
    let n = wordNum(toks[i]);
    if (n == null) continue;
    let used = [i];
    if (DEC[norm(toks[i])] != null && i + 1 < toks.length) { const u = wordNum(toks[i + 1]); if (u != null && u < 10) { n += u; used.push(i + 1); } }
    const rest = toks.filter((_, idx) => !used.includes(idx)).join(' ');
    return { peso: String(n + mezzo), rest };
  }
  return null;
}

function matchEx(pj, nomeDetto) {
  const q = norm(nomeDetto);
  if (!q) return null;
  const cand = pj.esercizi.map(e => ({ e, n: norm(e.nome) }));
  let f = cand.find(c => c.n === q) || cand.find(c => c.n.includes(q) || q.includes(c.n));
  if (f) return f.e;
  const words = q.split(' ').filter(w => w.length > 2);
  f = cand.find(c => words.length && words.every(w => c.n.includes(w)));
  if (f) return f.e;
  // overlap parziale: l'esercizio con piu parole in comune
  let best = null, bestScore = 0;
  for (const c of cand) { const cw = c.n.split(' '); const score = words.filter(w => cw.some(x => x.startsWith(w.slice(0, 3)) || w.startsWith(x.slice(0, 3)))).length; if (score > bestScore) { bestScore = score; best = c.e; } }
  return bestScore > 0 ? best : null;
}

async function todayPj(u) {
  const oggi = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  let pj = null;
  try { const r = await fetch(`${SITE}/${baseFor(u)}siri/pesi-json/${oggi}.json`); if (r.ok) pj = await r.json(); } catch {}
  return { oggi, pj };
}

// --- LETTURA LIVE dei pesi gia segnati oggi (dal cloud Supabase) ---
// Ritorna { <ex.id>: { <numeroSerie>: peso } } con solo i log di OGGI.
async function loggedMap(owner, oggi, SUPA_URL, SUPA_KEY) {
  const hdr = { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY };
  let all = [];
  try { const r = await fetch(`${SUPA_URL}/rest/v1/fuel_dati?owner=eq.${owner}&select=k,v`, { headers: hdr }); if (r.ok) all = await r.json(); } catch {}
  const map = {};
  for (const x of all) {
    if (!x.v) continue;
    const m = String(x.k).match(/^log\|([^|]+)\|([^|]+)\|s(\d+)$/);
    if (m && m[1] === oggi) { (map[m[2]] = map[m[2]] || {})[parseInt(m[3], 10)] = x.v; }
  }
  return map;
}
// valori segnati per un esercizio, in ordine di serie (es. ["40","42","42"])
function loggedVals(map, ex) {
  const o = map[ex.id] || {};
  return Object.keys(o).map(Number).sort((a, b) => a - b).map(n => o[n]);
}

// "Prossimo esercizio": il primo di oggi con ancora una serie libera, + peso e serie.
async function prossimoEx(owner, SUPA_URL, SUPA_KEY) {
  const { oggi, pj } = await todayPj(owner);
  if (!pj || !pj.esercizi || !pj.esercizi.length) return 'Oggi e riposo, nessun allenamento in programma.';
  const map = await loggedMap(owner, oggi, SUPA_URL, SUPA_KEY);
  for (const ex of pj.esercizi) {
    const ns = serieCount(ex.serie);
    const vals = loggedVals(map, ex);
    if (vals.length < ns) {
      const peso = vals.length ? vals[vals.length - 1] : ex.peso;
      return `Prossimo esercizio: ${ex.nome}. ${peso} chili. Serie ${vals.length + 1} di ${ns}.`;
    }
  }
  return 'Hai completato tutti gli esercizi di oggi. Grande!';
}

// "Pesi di oggi" LIVE: legge i pesi che stai davvero usando (cloud), scheda come riserva.
async function pesiLive(owner, SUPA_URL, SUPA_KEY) {
  const { oggi, pj } = await todayPj(owner);
  if (!pj || !pj.esercizi || !pj.esercizi.length) return 'Oggi e riposo, nessun peso da leggere.';
  const map = await loggedMap(owner, oggi, SUPA_URL, SUPA_KEY);
  let s = `Pesi di oggi, ${pj.giorno}. `;
  for (const ex of pj.esercizi) {
    const vals = loggedVals(map, ex);
    s += vals.length ? `${ex.nome}: ${vals.join(', ')} chili. ` : `${ex.nome}: ${ex.peso} in scheda. `;
  }
  return s.trim();
}

// "A quanto vado sul [esercizio]": peso live di quell'esercizio, scheda come riserva.
async function quantoVado(owner, nome, SUPA_URL, SUPA_KEY) {
  const { oggi, pj } = await todayPj(owner);
  if (!pj || !pj.esercizi || !pj.esercizi.length) return 'Oggi e riposo.';
  const ex = matchEx(pj, nome);
  if (!ex) return `${nome} non e tra gli esercizi di oggi.`;
  const map = await loggedMap(owner, oggi, SUPA_URL, SUPA_KEY);
  const vals = loggedVals(map, ex);
  return vals.length ? `Su ${ex.nome} stai usando ${vals.join(', ')} chili.` : `Su ${ex.nome} in scheda hai ${ex.peso} chili.`;
}

// "Inserisci peso": comando unico e intelligente.
//  - "inserisci peso 40 alla leg curl" -> cerca leg curl nella scheda di oggi e lo aggiorna
//  - "inserisci peso 42" (solo numero)  -> lo mette sull'esercizio in corso (prima serie libera)
//  - "...alla serie 2" opzionale per scegliere la serie.
async function fattoSerie(owner, frase, SUPA_URL, SUPA_KEY) {
  if (!frase || !frase.trim()) return "Non ho capito. Di' il peso, ad esempio quaranta, oppure quaranta alla leg curl.";
  let s = ' ' + norm(frase) + ' ';
  let serie = null;
  const sm = s.match(/serie\s+(\w+)/);
  if (sm) { const sn = /^\d+$/.test(sm[1]) ? parseInt(sm[1], 10) : wordNum(sm[1]); if (sn != null) { serie = sn; s = s.replace(sm[0], ' '); } }
  const pe = estraiPeso(s);
  if (!pe) return "Non ho capito il peso. Di' solo il numero, ad esempio quaranta.";
  s = pe.rest.replace(/\b(segna|segno|inserisci|metti|aggiungi|kg|kilogrammi|chili|chilo|alla|allo|all|al|agli|ai|alle|a|della|dello|delle|degli|dei|del|di|la|il|lo|le|gli|i|un|una|con|per|serie|peso)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const { oggi, pj } = await todayPj(owner);
  if (!pj || !pj.esercizi || !pj.esercizi.length) return 'Oggi e riposo, niente da salvare.';
  const map = await loggedMap(owner, oggi, SUPA_URL, SUPA_KEY);
  let ex;
  if (s) {
    ex = matchEx(pj, s);
    if (!ex) return `Non trovo ${s} nella scheda di oggi. Riprova col nome dell'esercizio.`;
  } else {
    for (const e of pj.esercizi) { if (loggedVals(map, e).length < serieCount(e.serie)) { ex = e; break; } }
    if (!ex) return 'Hai gia completato tutte le serie di oggi. Grande!';
  }
  return scrivi(owner, oggi, ex, pe.peso, serie, SUPA_URL, SUPA_KEY);
}

// Secondi di recupero del prossimo esercizio (numero puro, per l'azione "Avvia timer").
async function recuperoSec(owner, SUPA_URL, SUPA_KEY) {
  const { oggi, pj } = await todayPj(owner);
  if (!pj || !pj.esercizi || !pj.esercizi.length) return '90';
  const map = await loggedMap(owner, oggi, SUPA_URL, SUPA_KEY);
  for (const ex of pj.esercizi) {
    const ns = serieCount(ex.serie);
    if (loggedVals(map, ex).length < ns) return String(ex.rec || 90);
  }
  const last = pj.esercizi[pj.esercizi.length - 1];
  return String((last && last.rec) || 90);
}

// scrive il peso dato un esercizio gia individuato
async function scrivi(owner, oggi, ex, peso, serie, SUPA_URL, SUPA_KEY) {
  const ns = serieCount(ex.serie);
  const hdr = { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json' };
  const base = `${SUPA_URL}/rest/v1/fuel_dati`;
  const pref = `log|${oggi}|${ex.id}|s`;
  let all = [];
  try { const r = await fetch(`${base}?owner=eq.${owner}&select=k,v`, { headers: hdr }); if (r.ok) all = await r.json(); } catch {}
  const filled = new Set(all.filter(x => x.v && x.k.startsWith(pref)).map(x => parseInt(x.k.slice(pref.length), 10)));
  let target = serie;
  if (target) { if (target < 1 || target > ns) return `${ex.nome} ha ${ns} serie, non la ${target}.`; }
  else { for (let i = 1; i <= ns; i++) if (!filled.has(i)) { target = i; break; } if (!target) return `Tutte le ${ns} serie di ${ex.nome} sono gia segnate.`; }
  try {
    await fetch(`${base}?on_conflict=owner,k`, { method: 'POST', headers: { ...hdr, Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ owner, k: `${pref}${target}`, v: peso }]) });
  } catch { return 'Errore nel salvataggio, riprova.'; }
  return `Segnato ${peso} alla serie ${target} di ${ex.nome}.`;
}

// "Passi di oggi": scrive ctrl|passi|<oggi> nel cloud (per lo Shortcut "Passi Fuel").
async function setPassi(owner, n, SUPA_URL, SUPA_KEY) {
  const passi = parseInt(String(n).replace(/[^0-9]/g, ''), 10);
  if (!passi || passi < 0) return 'Numero passi non valido.';
  const oggi = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  const hdr = { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json' };
  try {
    await fetch(`${SUPA_URL}/rest/v1/fuel_dati?on_conflict=owner,k`, { method: 'POST', headers: { ...hdr, Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ owner, k: `ctrl|passi|${oggi}`, v: String(passi) }]) });
  } catch { return 'Errore nel salvataggio dei passi, riprova.'; }
  return `OK: ${passi} passi salvati per oggi.`;
}

export async function processSegna(t, SUPA_URL, SUPA_KEY, u) {
  const owner = (u || 'cinzia').toLowerCase();
  if (!t || !t.trim()) return "Non ho capito. Di' ad esempio: quaranta alla leg curl.";
  let s = ' ' + norm(t) + ' ';
  let serie = null;
  const sm = s.match(/serie\s+(\w+)/);
  if (sm) { const sn = /^\d+$/.test(sm[1]) ? parseInt(sm[1], 10) : wordNum(sm[1]); if (sn != null) { serie = sn; s = s.replace(sm[0], ' '); } }
  const pe = estraiPeso(s);
  if (!pe) return "Non ho capito il peso. Di' ad esempio: quaranta alla leg curl.";
  s = pe.rest;
  s = s.replace(/\b(segna|segno|inserisci|metti|kg|kilogrammi|chili|chilo|alla|allo|all|al|agli|ai|alle|a|della|dello|delle|degli|dei|del|di|la|il|lo|le|gli|i|un|una|con|per|serie)\b/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return "Non ho capito quale esercizio. Di' ad esempio: quaranta alla leg curl.";
  const { oggi, pj } = await todayPj(owner);
  if (!pj || !pj.esercizi || !pj.esercizi.length) return 'Oggi e giorno di riposo, nessun allenamento in programma.';
  const ex = matchEx(pj, s);
  if (!ex) return `${s} non e in programma oggi.`;
  return scrivi(owner, oggi, ex, pe.peso, serie, SUPA_URL, SUPA_KEY);
}

export async function processSet(nome, w, serie, SUPA_URL, SUPA_KEY, u) {
  const owner = (u || 'cinzia').toLowerCase();
  if (!nome) return 'Non ho capito quale esercizio.';
  const pe = estraiPeso(w || '');
  if (!pe) return 'Non ho capito il peso.';
  const { oggi, pj } = await todayPj(owner);
  if (!pj || !pj.esercizi || !pj.esercizi.length) return 'Oggi e giorno di riposo.';
  const ex = matchEx(pj, nome) || pj.esercizi.find(e => norm(e.nome) === norm(nome));
  if (!ex) return `${nome} non e in programma oggi.`;
  let serN = null; if (serie) { serN = /^\d+$/.test(String(serie)) ? parseInt(serie, 10) : wordNum(serie); }
  return scrivi(owner, oggi, ex, pe.peso, serN, SUPA_URL, SUPA_KEY);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const u = url.searchParams.get('u') || 'cinzia';
    const H = { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*' };
    if (url.pathname === '/segna') {
      const msg = await processSegna(url.searchParams.get('t') || '', env.SUPABASE_URL, env.SUPABASE_KEY, u);
      return new Response(msg, { headers: H });
    }
    if (url.pathname === '/lista') {
      const { pj } = await todayPj(u);
      const txt = (pj && pj.esercizi && pj.esercizi.length) ? pj.esercizi.map(e => e.nome).join('\n') : 'Riposo';
      return new Response(txt, { headers: H });
    }
    if (url.pathname === '/set') {
      const msg = await processSet(url.searchParams.get('nome') || '', url.searchParams.get('w') || '', url.searchParams.get('s') || '', env.SUPABASE_URL, env.SUPABASE_KEY, u);
      return new Response(msg, { headers: H });
    }
    if (url.pathname === '/fatto') {
      const frase = url.searchParams.get('t') || url.searchParams.get('w') || '';
      return new Response(await fattoSerie(u.toLowerCase(), frase, env.SUPABASE_URL, env.SUPABASE_KEY), { headers: H });
    }
    if (url.pathname === '/prossimo') {
      return new Response(await prossimoEx(u.toLowerCase(), env.SUPABASE_URL, env.SUPABASE_KEY), { headers: H });
    }
    if (url.pathname === '/pesi') {
      return new Response(await pesiLive(u.toLowerCase(), env.SUPABASE_URL, env.SUPABASE_KEY), { headers: H });
    }
    if (url.pathname === '/quanto') {
      return new Response(await quantoVado(u.toLowerCase(), url.searchParams.get('nome') || '', env.SUPABASE_URL, env.SUPABASE_KEY), { headers: H });
    }
    if (url.pathname === '/recupero') {
      return new Response(await recuperoSec(u.toLowerCase(), env.SUPABASE_URL, env.SUPABASE_KEY), { headers: H });
    }
    if (url.pathname === '/passi') {
      const n = url.searchParams.get('n') || url.searchParams.get('t') || '';
      return new Response(await setPassi(u.toLowerCase(), n, env.SUPABASE_URL, env.SUPABASE_KEY), { headers: H });
    }
    if (url.pathname === '/watch') {
      // mini-API per le complication del quadrante Apple Watch: dati di OGGI
      const oggi = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
      let w = { data: oggi, giorno: '', tipo: '', allenamento: 'Riposo', riposo: true, icona: '😴', titolo: '😴 Riposo', riga: '😴 Riposo' };
      try { const r = await fetch(`${SITE}/${baseFor(u)}siri/watch/${oggi}.json`); if (r.ok) w = await r.json(); } catch {}
      if (url.searchParams.get('f') === 'txt') return new Response(w.riga || `Giorno ${w.giorno} · ${w.allenamento}`, { headers: H });
      return new Response(JSON.stringify(w), { headers: { ...H, 'content-type': 'application/json; charset=utf-8' } });
    }
    return new Response('Fuel worker attivo. /segna?t=  /fatto?t=  /lista  /set?nome=&w=  /prossimo  /pesi  /quanto?nome=  /recupero  /passi?n=  /watch', { headers: H });
  }
};
