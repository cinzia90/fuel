// Fuel - rigenera tutti i file derivati dai dati sorgente.
// Uso: node scripts/rebuild.cjs
// Rigenera: data/siri/* (testi per Siri) + fuel.ics (calendario).
// Esegui dopo ogni aggiornamento mensile di data/{alimentazione,allenamento,ciclizzazione,integrazione}.json
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const R = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));
const cic = R('ciclizzazione.json').regola;
const ali = R('alimentazione.json');
const alle = R('allenamento.json');
const integ = R('integrazione.json');

const anc = new Date(2026, 9, 26); // ancora: aggiorna se cambia il calendario
const tipo = d => { const g = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - anc) / 86400000); return cic.pattern[((g % cic.pattern.length) + cic.pattern.length) % cic.pattern.length]; };
const pad = n => String(n).padStart(2, '0');
const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const wmap = { 1: 'g1', 2: 'g2', 4: 'g3', 5: 'g4' };
const giorniSett = ['domenica', 'lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato'];
const macro = a => a.join(', oppure ');
const serieSpeak = s => (s || '').replace(/(\d)\s*x\s*(\d)/gi, '$1 per $2').replace(/\//g, ' a ').replace(/\+/g, 'piu');

// peso di riferimento di un esercizio: ultima settimana valorizzata, altrimenti "ultimo"
function pesoOf(ex) {
  if (ex.settimane) { const ks = Object.keys(ex.settimane).filter(k => ex.settimane[k]).sort(); if (ks.length) return ex.settimane[ks[ks.length - 1]]; }
  return ex.ultimo || 'da impostare';
}
function pasto(t, id, etich) { const c = ali.giorni[t].pasti.find(p => p.id === id); let s = `${etich}, giorno ${t}. Proteine: ${macro(c.proteine)}. Carboidrati: ${macro(c.carboidrati)}.`; if (c.grassi.length) s += ` Grassi: ${macro(c.grassi)}.`; return s; }
function allenTxt(d) {
  const gid = wmap[d.getDay()], wd = giorniSett[d.getDay()];
  if (!gid) return `Oggi, ${wd}, e giorno di riposo. Nessun allenamento in programma.`;
  const g = alle.giorni.find(x => x.id === gid);
  let s = `Oggi, ${wd}, alleni ${g.nome}. `;
  g.esercizi.forEach((e, i) => { s += `${i + 1}: ${e.nome}${e.serie ? ', ' + serieSpeak(e.serie) : ''}. `; });
  return s.trim();
}
function pesiTxt(d) {
  const gid = wmap[d.getDay()];
  if (!gid) return `Oggi e giorno di riposo, nessun peso da segnare.`;
  const g = alle.giorni.find(x => x.id === gid);
  let s = `Pesi di oggi, ${g.nome}. `;
  g.esercizi.forEach((e, i) => { s += `${i + 1}, ${e.nome}: ${pesoOf(e)}. `; });
  return s.trim();
}
function pesiJson(d) {
  const gid = wmap[d.getDay()];
  if (!gid) return { giorno: 'riposo', esercizi: [] };
  const g = alle.giorni.find(x => x.id === gid);
  return { giorno: g.nome, gid, esercizi: g.esercizi.map(e => ({ id: e.id, nome: e.nome, serie: e.serie, peso: pesoOf(e), ultimo: e.ultimo || '' })) };
}
const integTxt = 'Integrazione consigliata. ' + integ.integratori.map(x => `${x.nome}: ${x.dosaggio}.`).join(' ');

// ---- SIRI ----
const S = path.join(ROOT, 'data', 'siri');
fs.rmSync(S, { recursive: true, force: true });
for (const sub of ['colazione', 'pranzo', 'spuntino', 'cena', 'allenamento', 'pesi', 'pesi-json']) fs.mkdirSync(path.join(S, sub), { recursive: true });
let n = 0;
const START = new Date(2026, 9, 26), END = new Date(2027, 3, 30);
for (let d = new Date(START); d <= END; d.setDate(d.getDate() + 1)) {
  const k = fmt(d), t = tipo(d), day = new Date(d);
  fs.writeFileSync(path.join(S, 'colazione', k + '.txt'), pasto(t, 'colazione', 'Colazione'));
  fs.writeFileSync(path.join(S, 'pranzo', k + '.txt'), pasto(t, 'pranzo', 'Pranzo'));
  fs.writeFileSync(path.join(S, 'spuntino', k + '.txt'), pasto(t, 'spuntino', 'Spuntino'));
  fs.writeFileSync(path.join(S, 'cena', k + '.txt'), pasto(t, 'cena', 'Cena'));
  fs.writeFileSync(path.join(S, 'allenamento', k + '.txt'), allenTxt(day));
  fs.writeFileSync(path.join(S, 'pesi', k + '.txt'), pesiTxt(day));
  fs.writeFileSync(path.join(S, 'pesi-json', k + '.json'), JSON.stringify(pesiJson(day)));
  n++;
}
fs.writeFileSync(path.join(S, 'integrazione.txt'), integTxt);

// ---- CALENDARIO ----
const esc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const dtloc = (d, hh, mm) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(hh)}${pad(mm)}00`;
const macroCal = a => a.join(' / ');
function mealDesc(t, id) { const c = ali.giorni[t].pasti.find(p => p.id === id); let s = `PROTEINE: ${macroCal(c.proteine)}\nCARBOIDRATI: ${macroCal(c.carboidrati)}`; if (c.grassi.length) s += `\nGRASSI: ${macroCal(c.grassi)}`; return s; }
function workoutDesc(gid) { const g = alle.giorni.find(x => x.id === gid); return g.esercizi.map(e => `- ${e.nome}${e.serie ? ' (' + e.serie + ')' : ''}`).join('\n'); }
const meals = [['colazione', 'Colazione', 7, 30], ['spuntino', 'Spuntino', 10, 30], ['pranzo', 'Pranzo', 13, 0], ['cena', 'Cena', 20, 0]];
let ev = '', uid = 0; const U = () => `fuel-${++uid}@cinzia90.github.io`; const stampz = '20261127T000000Z';
for (let d = new Date(START); d <= END; d.setDate(d.getDate() + 1)) {
  const t = tipo(d), day = new Date(d);
  for (const [id, lbl, hh, mm] of meals) { const end = mm + 30 >= 60 ? [hh + 1, mm - 30] : [hh, mm + 30]; ev += `BEGIN:VEVENT\nUID:${U()}\nDTSTAMP:${stampz}\nDTSTART:${dtloc(day, hh, mm)}\nDTEND:${dtloc(day, end[0], end[1])}\nSUMMARY:${esc(lbl + ' \u00b7 Giorno ' + t)}\nDESCRIPTION:${esc(mealDesc(t, id))}\nEND:VEVENT\n`; }
  const gid = wmap[day.getDay()];
  if (gid) { const g = alle.giorni.find(x => x.id === gid); ev += `BEGIN:VEVENT\nUID:${U()}\nDTSTAMP:${stampz}\nDTSTART:${dtloc(day, 18, 0)}\nDTEND:${dtloc(day, 19, 30)}\nSUMMARY:${esc('\ud83c\udfcb ' + g.nome)}\nDESCRIPTION:${esc(workoutDesc(gid))}\nEND:VEVENT\n`; }
}
const icsStr = `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Fuel//IT\nCALSCALE:GREGORIAN\nMETHOD:PUBLISH\nX-WR-CALNAME:Fuel \u2013 Dieta & Allenamento\nX-WR-TIMEZONE:Europe/Rome\nREFRESH-INTERVAL;VALUE=DURATION:PT12H\nX-PUBLISHED-TTL:PT12H\n${ev}END:VCALENDAR\n`;
fs.writeFileSync(path.join(ROOT, 'fuel.ics'), icsStr.replace(/\n/g, '\r\n'));

console.log(`Rigenerato: ${n} giorni di testi Siri (colazione/pranzo/spuntino/cena/allenamento/pesi/pesi-json) + integrazione.txt + fuel.ics (${(icsStr.match(/BEGIN:VEVENT/g) || []).length} eventi)`);
