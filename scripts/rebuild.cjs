// Fuel - rigenera tutti i file derivati dai dati sorgente, PER OGNI CLIENTE.
// Uso: node scripts/rebuild.cjs
// Clienti: "cinzia" = cartella root (data/ + data/siri/ + fuel.ics);
//          ogni sottocartella di clienti/<slug>/ = un cliente separato.
// Rigenera per ciascuno: siri/* (testi per Siri) + pesi-json/* + fuel.ics.
// Esegui dopo ogni aggiornamento dei dati {alimentazione,allenamento,ciclizzazione,integrazione}.json
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const pad = n => String(n).padStart(2, '0');
const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const wmap = { 1: 'g1', 2: 'g2', 4: 'g3', 5: 'g4' };
const giorniSett = ['domenica', 'lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato'];
const macro = a => a.join(', oppure ');
const serieSpeak = s => (s || '').replace(/(\d)\s*x\s*(\d)/gi, '$1 per $2').replace(/\//g, ' a ').replace(/\+/g, 'piu');
const START = new Date(2026, 9, 26), END = new Date(2027, 3, 30);

function pesoOf(ex) {
  if (ex.settimane) { const ks = Object.keys(ex.settimane).filter(k => ex.settimane[k]).sort(); if (ks.length) return ex.settimane[ks[ks.length - 1]]; }
  return ex.ultimo || 'da impostare';
}

// genera tutti i derivati di UN cliente a partire dalle sue cartelle
function build(nome, dataDir, siriDir, icsPath) {
  const R = f => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));
  const cic = R('ciclizzazione.json').regola;
  const ali = R('alimentazione.json');
  const alle = R('allenamento.json');
  const integ = R('integrazione.json');

  // tipo(d) = 'A' (alto) o 'B' (basso).
  // Due modalita supportate:
  //  - settimanale fisso: regola.giorniAlti = elenco di giorni JS getDay() (0=dom) che sono ALTI.
  //  - ciclo mobile: regola.pattern + dataAncora (vecchio schema B.B.B.A che scorre).
  let tipo;
  if (Array.isArray(cic.giorniAlti)) {
    const alti = cic.giorniAlti;
    tipo = d => (alti.includes(d.getDay()) ? 'A' : 'B');
  } else {
    const anc = new Date(cic.dataAncora + 'T00:00:00');
    tipo = d => { const g = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - anc) / 86400000); return cic.pattern[((g % cic.pattern.length) + cic.pattern.length) % cic.pattern.length]; };
  }

  function pasto(t, id, etich) { const c = ali.giorni[t].pasti.find(p => p.id === id); if (!c) return `${etich}: non previsto.`; let s = `${etich}, giorno ${t}. Proteine: ${macro(c.proteine)}. Carboidrati: ${macro(c.carboidrati)}.`; if (c.grassi.length) s += ` Grassi: ${macro(c.grassi)}.`; return s; }
  function allenTxt(d) {
    const gid = wmap[d.getDay()], wd = giorniSett[d.getDay()];
    if (!gid) return `Oggi, ${wd}, e giorno di riposo. Nessun allenamento in programma.`;
    const g = alle.giorni.find(x => x.id === gid);
    if (!g) return `Oggi, ${wd}, e giorno di riposo. Nessun allenamento in programma.`;
    let s = `Oggi, ${wd}, alleni ${g.nome}. `;
    g.esercizi.forEach((e, i) => { s += `${i + 1}: ${e.nome}${e.serie ? ', ' + serieSpeak(e.serie) : ''}. `; });
    return s.trim();
  }
  function pesiTxt(d) {
    const gid = wmap[d.getDay()];
    if (!gid) return `Oggi e giorno di riposo, nessun peso da segnare.`;
    const g = alle.giorni.find(x => x.id === gid);
    if (!g) return `Oggi e giorno di riposo, nessun peso da segnare.`;
    let s = `Pesi di oggi, ${g.nome}. `;
    g.esercizi.forEach((e, i) => { s += `${i + 1}, ${e.nome}: ${pesoOf(e)}. `; });
    return s.trim();
  }
  function pesiJson(d) {
    const gid = wmap[d.getDay()];
    if (!gid) return { giorno: 'riposo', esercizi: [] };
    const g = alle.giorni.find(x => x.id === gid);
    if (!g) return { giorno: 'riposo', esercizi: [] };
    return { giorno: g.nome, gid, esercizi: g.esercizi.map(e => ({ id: e.id, nome: e.nome, serie: e.serie, peso: pesoOf(e), ultimo: e.ultimo || '', rec: recSec(e.recupero) })) };
  }
  const integTxt = 'Integrazione consigliata. ' + integ.integratori.map(x => `${x.nome}: ${x.dosaggio}.`).join(' ');

  // ---- SIRI ----
  fs.rmSync(siriDir, { recursive: true, force: true });
  for (const sub of ['colazione', 'pranzo', 'spuntino', 'cena', 'allenamento', 'pesi', 'pesi-json', 'watch', 'watchapp']) fs.mkdirSync(path.join(siriDir, sub), { recursive: true });
  // dati compatti per la complication (mini-API letta dal quadrante Apple Watch)
  function dayIcon(s) {
    const n = (s || '').toLowerCase();
    const has = (...k) => k.some(x => n.includes(x));
    if (!s || has('riposo')) return '😴';
    if (has('gluteo', 'glutei', 'hip thrust')) return '🍑';
    if (has('femoral', 'quadricip', 'gambe', 'leg', 'pressa', 'squat')) return '🦵';
    if (has('dorso', 'schiena', 'pull', 'row')) return '🔙';
    if (has('spalle', 'braccia', 'bicip', 'tricip', 'petto', 'push')) return '💪';
    if (has('cardio', 'corsa')) return '🏃';
    return '🏋️';
  }
  function watchJson(d) {
    const t = tipo(d), gid = wmap[d.getDay()], g = gid ? alle.giorni.find(x => x.id === gid) : null;
    const allen = g ? g.nome : 'Riposo';
    const ic = dayIcon(g ? (g.nome + ' ' + (g.focus || '')) : 'riposo');
    return { data: fmt(d), giorno: t, tipo: t === 'A' ? 'alto' : 'basso', allenamento: allen, riposo: !g, icona: ic, titolo: `${ic} ${allen}`, riga: `${ic} Giorno ${t} · ${allen}` };
  }
  // Payload COMPLETO per l'app nativa Apple Watch (FuelWatch):
  // tutto l'allenamento del giorno con foto, serie, peso, note e recupero.
  const SITE = 'https://cinzia90.github.io/fuel/';
  function recSec(txt) {
    const s = (txt || '').toLowerCase(); let m;
    if (m = s.match(/(\d+(?:[.,]\d+)?)\s*min/)) return Math.round(parseFloat(m[1].replace(',', '.')) * 60);
    if (m = s.match(/(\d+)\s*sec/)) return parseInt(m[1], 10);
    return 90; // default consigliato quando non indicato
  }
  function watchAppJson(d) {
    const t = tipo(d), gid = wmap[d.getDay()], g = gid ? alle.giorni.find(x => x.id === gid) : null;
    const wd = giorniSett[d.getDay()];
    if (!g) return { data: fmt(d), giornoSett: wd, tipoCarb: t, riposo: true, titolo: 'Riposo', icona: '😴', esercizi: [] };
    const ic = dayIcon(g.nome + ' ' + (g.focus || ''));
    return {
      data: fmt(d), giornoSett: wd, tipoCarb: t, riposo: false, titolo: g.nome, icona: ic,
      esercizi: g.esercizi.map(e => ({
        nome: e.nome, serie: e.serie || '', peso: pesoOf(e), note: e.note || '',
        recupero: recSec(e.recupero), immagine: e.immagine ? SITE + e.immagine : '', superset: !!e.superset
      }))
    };
  }
  let n = 0;
  for (let d = new Date(START); d <= END; d.setDate(d.getDate() + 1)) {
    const k = fmt(d), t = tipo(d), day = new Date(d);
    fs.writeFileSync(path.join(siriDir, 'colazione', k + '.txt'), pasto(t, 'colazione', 'Colazione'));
    fs.writeFileSync(path.join(siriDir, 'pranzo', k + '.txt'), pasto(t, 'pranzo', 'Pranzo'));
    fs.writeFileSync(path.join(siriDir, 'spuntino', k + '.txt'), pasto(t, 'spuntino', 'Spuntino'));
    fs.writeFileSync(path.join(siriDir, 'cena', k + '.txt'), pasto(t, 'cena', 'Cena'));
    fs.writeFileSync(path.join(siriDir, 'allenamento', k + '.txt'), allenTxt(day));
    fs.writeFileSync(path.join(siriDir, 'pesi', k + '.txt'), pesiTxt(day));
    fs.writeFileSync(path.join(siriDir, 'pesi-json', k + '.json'), JSON.stringify(pesiJson(day)));
    fs.writeFileSync(path.join(siriDir, 'watch', k + '.json'), JSON.stringify(watchJson(day)));
    fs.writeFileSync(path.join(siriDir, 'watchapp', k + '.json'), JSON.stringify(watchAppJson(day)));
    n++;
  }
  fs.writeFileSync(path.join(siriDir, 'integrazione.txt'), integTxt);

  // ---- CALENDARIO ----
  const esc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const dtloc = (d, hh, mm) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(hh)}${pad(mm)}00`;
  const macroCal = a => a.join(' / ');
  function mealDesc(t, id) { const c = ali.giorni[t].pasti.find(p => p.id === id); if (!c) return ''; let s = `PROTEINE: ${macroCal(c.proteine)}\nCARBOIDRATI: ${macroCal(c.carboidrati)}`; if (c.grassi.length) s += `\nGRASSI: ${macroCal(c.grassi)}`; return s; }
  const meals = [['colazione', 'Colazione', 7, 30], ['spuntino', 'Spuntino', 10, 30], ['pranzo', 'Pranzo', 13, 0], ['cena', 'Cena', 20, 0]];
  let ev = '', uid = 0; const U = () => `fuel-${nome}-${++uid}@cinzia90.github.io`; const stampz = '20261127T000000Z';
  for (let d = new Date(START); d <= END; d.setDate(d.getDate() + 1)) {
    const t = tipo(d), day = new Date(d);
    for (const [id, lbl, hh, mm] of meals) { const end = mm + 30 >= 60 ? [hh + 1, mm - 30] : [hh, mm + 30]; ev += `BEGIN:VEVENT\nUID:${U()}\nDTSTAMP:${stampz}\nDTSTART:${dtloc(day, hh, mm)}\nDTEND:${dtloc(day, end[0], end[1])}\nSUMMARY:${esc(lbl + ' \u00b7 Giorno ' + t)}\nDESCRIPTION:${esc(mealDesc(t, id))}\nEND:VEVENT\n`; }
    const gid = wmap[day.getDay()];
    if (gid) { const g = alle.giorni.find(x => x.id === gid); if (g) ev += `BEGIN:VEVENT\nUID:${U()}\nDTSTAMP:${stampz}\nDTSTART:${dtloc(day, 18, 0)}\nDTEND:${dtloc(day, 19, 30)}\nSUMMARY:${esc('\ud83c\udfcb ' + g.nome)}\nDESCRIPTION:${esc(g.esercizi.map(e => `- ${e.nome}${e.serie ? ' (' + e.serie + ')' : ''}`).join('\n'))}\nEND:VEVENT\n`; }
  }
  const icsStr = `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Fuel//IT\nCALSCALE:GREGORIAN\nMETHOD:PUBLISH\nX-WR-CALNAME:Fuel \u2013 ${nome}\nX-WR-TIMEZONE:Europe/Rome\nREFRESH-INTERVAL;VALUE=DURATION:PT12H\nX-PUBLISHED-TTL:PT12H\n${ev}END:VCALENDAR\n`;
  const icsOut = icsStr.replace(/\n/g, '\r\n');
  fs.writeFileSync(icsPath, icsOut);
  // Alias dentro la cartella dati (per Cinzia: data/fuel.ics), cosi il link del
  // pulsante nell'app (base + 'fuel.ics') funziona oltre a quello in root.
  const altIcs = path.join(dataDir, 'fuel.ics');
  if (path.resolve(altIcs) !== path.resolve(icsPath)) fs.writeFileSync(altIcs, icsOut);

  console.log(`[${nome}] ${n} giorni Siri + fuel.ics (${(icsStr.match(/BEGIN:VEVENT/g) || []).length} eventi)`);
}

// ---- elenco clienti: cinzia (root) + clienti/<slug> ----
const clients = [{ nome: 'cinzia', dataDir: path.join(ROOT, 'data'), siriDir: path.join(ROOT, 'data', 'siri'), icsPath: path.join(ROOT, 'fuel.ics') }];
const clientiRoot = path.join(ROOT, 'clienti');
if (fs.existsSync(clientiRoot)) {
  for (const slug of fs.readdirSync(clientiRoot)) {
    const dir = path.join(clientiRoot, slug);
    if (fs.statSync(dir).isDirectory() && fs.existsSync(path.join(dir, 'alimentazione.json'))) {
      clients.push({ nome: slug, dataDir: dir, siriDir: path.join(dir, 'siri'), icsPath: path.join(dir, 'fuel.ics') });
    }
  }
}
for (const c of clients) build(c.nome, c.dataDir, c.siriDir, c.icsPath);
console.log(`Fatto: ${clients.length} client(i) rigenerati.`);
