// Fuel - genera i 2 PDF del piano (Alimentazione + Allenamento) in stile "blu notte".
// Uso: node scripts/make-pdf.cjs [dataDir] [outDir] [nome]
//   dataDir  cartella con i .json (default: ../data  = Cinzia)
//   outDir   dove salvare i .html (default: ../pdf)
//   nome     etichetta intestazione (default: Cinzia)
// Dopo aver generato gli .html, si stampano in PDF con Chrome headless (--print-to-pdf).
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const dataDir = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'data');
const outDir = process.argv[3] ? path.resolve(process.argv[3]) : path.join(ROOT, 'pdf');
const nome = process.argv[4] || 'Cinzia';
fs.mkdirSync(outDir, { recursive: true });

const R = f => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));
const ali = R('alimentazione.json');
const alle = R('allenamento.json');
const integ = R('integrazione.json');
const cic = R('ciclizzazione.json');

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const oggi = new Date();
const dataStr = `${String(oggi.getDate()).padStart(2, '0')}/${String(oggi.getMonth() + 1).padStart(2, '0')}/${oggi.getFullYear()}`;

// ---------- STILE "GRIGIO" (antracite + argento) ----------
const CSS = `
:root{
  --navy:#2E333B; --navy2:#3C434D; --steel:#566270; --gold:#9AA4B2;
  --ink:#1b2130; --mut:#5b6476; --line:#e4e6ea; --soft:#f6f7f9; --softB:#eef0f3;
}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{font-family:-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--ink);font-size:12px;line-height:1.5;-webkit-print-color-adjust:exact;print-color-adjust:exact}
@page{size:A4;margin:14mm 13mm}
.hero{background:linear-gradient(135deg,var(--navy),var(--navy2));color:#fff;border-radius:14px;padding:20px 22px;margin-bottom:16px;position:relative;overflow:hidden}
.hero::after{content:"";position:absolute;right:-40px;top:-40px;width:160px;height:160px;border-radius:50%;background:rgba(200,162,75,.14)}
.brand{font-size:11px;letter-spacing:3px;font-weight:700;color:var(--gold);text-transform:uppercase;margin-bottom:6px}
.hero h1{margin:0;font-size:26px;letter-spacing:.3px}
.hero .sub{margin-top:6px;color:#c6d0e8;font-size:12px}
.badge{display:inline-block;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);color:#fff;border-radius:999px;padding:4px 12px;font-size:11px;font-weight:600;margin-top:12px}
h2.sec{font-size:15px;margin:20px 0 10px;padding:8px 14px;background:var(--navy);color:#fff;border-radius:9px;letter-spacing:.3px;display:flex;justify-content:space-between;align-items:center}
h2.sec .tag{font-size:11px;font-weight:600;color:var(--gold)}
.card{border:1px solid var(--line);border-radius:11px;padding:0;margin-bottom:12px;overflow:hidden;page-break-inside:avoid}
.card .ch{background:var(--softB);padding:9px 14px;font-weight:700;color:var(--navy);border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center}
.card .ch small{font-weight:600;color:var(--mut);font-size:10.5px}
.pasto{padding:9px 14px;border-bottom:1px dashed var(--line)}
.pasto:last-child{border-bottom:0}
.pasto .pn{font-weight:700;color:var(--steel);margin-bottom:4px;font-size:12px}
.mrow{display:flex;gap:8px;margin:2px 0}
.mlab{flex:0 0 78px;font-weight:700;font-size:10px;text-transform:uppercase;letter-spacing:.4px;padding-top:1px}
.mlab.p{color:#c0392b}.mlab.c{color:#1f7a4d}.mlab.g{color:#b8860b}
.mval{flex:1;color:var(--ink)}
.note-im{background:var(--soft);border-left:3px solid var(--gold);border-radius:8px;padding:10px 14px;margin:4px 0}
.note-im b{color:var(--navy)}
.ex{padding:9px 0;border-bottom:1px solid var(--line);page-break-inside:avoid}
.ex:last-child{border-bottom:0}
.ex .eh{display:flex;align-items:baseline;gap:8px}
.ex .num{flex:0 0 22px;height:22px;width:22px;background:var(--navy);color:#fff;border-radius:6px;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center}
.ex .en{font-weight:700;color:var(--ink);font-size:12.5px}
.ex .srt{margin-left:auto;background:var(--softB);color:var(--navy);border-radius:999px;padding:2px 9px;font-size:10.5px;font-weight:700;white-space:nowrap}
.ex .enote{color:var(--mut);font-size:11px;margin:3px 0 5px 30px;font-style:italic}
.wk{display:flex;flex-wrap:wrap;gap:5px;margin-left:30px}
.wk .w{background:var(--soft);border:1px solid var(--line);border-radius:7px;padding:3px 8px;font-size:10.5px}
.wk .w b{color:var(--steel)}
.wk .w.ult{background:#fff;border-style:dashed}
.wk .w.ult b{color:var(--mut)}
.ss-wrap{border:1px dashed var(--gold);border-radius:9px;padding:4px 8px;margin:6px 0}
.ss-lab{font-size:10px;font-weight:700;color:var(--gold);text-transform:uppercase;letter-spacing:.5px;margin:2px 0 2px 2px}
table.integ{width:100%;border-collapse:collapse;font-size:11px}
table.integ td{padding:6px 10px;border-bottom:1px solid var(--line);vertical-align:top}
table.integ tr:nth-child(even){background:var(--soft)}
table.integ .n{font-weight:700;color:var(--navy);width:42%}
.compl{display:flex;flex-wrap:wrap;gap:8px}
.compl .ci{flex:1 1 44%;background:var(--soft);border:1px solid var(--line);border-radius:9px;padding:9px 12px}
.compl .ci b{color:var(--navy)}
.compl .ci small{color:var(--mut)}
.foot{margin-top:16px;padding-top:10px;border-top:1px solid var(--line);color:var(--mut);font-size:10px;text-align:center}
.foot b{color:var(--navy)}
`;

function heroBlock(title, sub, badge) {
  return `<div class="hero"><div class="brand">⚡ Fuel · ${esc(nome)}</div><h1>${esc(title)}</h1>
  <div class="sub">${esc(sub)}</div>${badge ? `<div class="badge">${esc(badge)}</div>` : ''}</div>`;
}

function page(title, bodyHtml, badge, sub) {
  return `<!doctype html><html lang="it"><head><meta charset="utf-8">
<title>${esc(title)} - ${esc(nome)}</title><style>${CSS}</style></head>
<body>${heroBlock(title, sub || `Piano personalizzato · aggiornato il ${dataStr}`, badge)}
${bodyHtml}
<div class="foot"><b>Fuel</b> · ${esc(title)} di ${esc(nome)} · ${dataStr} · documento generato automaticamente dai dati del piano</div>
</body></html>`;
}

// ---------- PDF 1: ALIMENTAZIONE ----------
function macroRows(p) {
  let h = '';
  if (p.proteine && p.proteine.length) h += `<div class="mrow"><div class="mlab p">Proteine</div><div class="mval">${esc(p.proteine.join('  ·  '))}</div></div>`;
  if (p.carboidrati && p.carboidrati.length) h += `<div class="mrow"><div class="mlab c">Carboidrati</div><div class="mval">${esc(p.carboidrati.join('  ·  '))}</div></div>`;
  if (p.grassi && p.grassi.length) h += `<div class="mrow"><div class="mlab g">Grassi</div><div class="mval">${esc(p.grassi.join('  ·  '))}</div></div>`;
  return h;
}
function giornoCard(g) {
  let h = `<div class="card"><div class="ch">${esc(g.nome)} <small>${esc(g.sottotitolo)}</small></div>`;
  g.pasti.forEach(p => { h += `<div class="pasto"><div class="pn">${esc(p.nome)}</div>${macroRows(p)}</div>`; });
  return h + `</div>`;
}
let aliBody = '';
aliBody += `<h2 class="sec">Ciclizzazione dei carboidrati <span class="tag">${esc(cic.schema || '')}</span></h2>`;
aliBody += `<div class="note-im">${esc(cic.descrizione || '')} Schema attuale: <b>${esc(cic.schema || '')}</b>.</div>`;
aliBody += `<h2 class="sec">I pasti</h2>`;
aliBody += giornoCard(ali.giorni.A);
aliBody += giornoCard(ali.giorni.B);
if (ali.eaa) aliBody += `<div class="note-im"><b>EAA:</b> ${esc(ali.eaa)}</div>`;
// note importanti
if (ali.noteImportanti) {
  aliBody += `<h2 class="sec">Note importanti</h2>`;
  const map = { idratazione: 'Idratazione', sale: 'Sale', verdure: 'Verdure', dolcificantiEBevandeZero: 'Dolcificanti e bevande zero', approccio: 'Approccio' };
  for (const k of Object.keys(ali.noteImportanti)) {
    aliBody += `<div class="note-im"><b>${esc(map[k] || k)}:</b> ${esc(ali.noteImportanti[k])}</div>`;
  }
}
// integrazione
aliBody += `<h2 class="sec">Integrazione consigliata</h2>`;
aliBody += `<div class="card"><table class="integ">`;
integ.integratori.forEach(x => { aliBody += `<tr><td class="n">${esc(x.nome)}</td><td>${esc(x.dosaggio)}</td></tr>`; });
aliBody += `</table></div>`;
aliBody += `<div class="note-im">Integratori di riferimento su <b>Lifepro Nutrition</b> · codice sconto <b>SIMONE10</b> (10% di sconto).</div>`;

fs.writeFileSync(path.join(outDir, 'Fuel-Alimentazione.html'),
  page('Alimentazione', aliBody, cic.schema || 'Ciclizzazione B · B · B · A', `Piano alimentare · aggiornato il ${dataStr}`));

// ---------- PDF 2: ALLENAMENTO ----------
function wkStrip(e) {
  let h = `<div class="wk">`;
  if (e.ultimo) h += `<span class="w ult"><b>Ultimo:</b> ${esc(e.ultimo)}</span>`;
  if (e.settimane) {
    for (const k of Object.keys(e.settimane).sort()) {
      const v = e.settimane[k];
      if (v) h += `<span class="w"><b>S${esc(k)}:</b> ${esc(v)}</span>`;
    }
  }
  return h + `</div>`;
}
function exBlock(e, i) {
  return `<div class="ex"><div class="eh"><div class="num">${i}</div><div class="en">${esc(e.nome)}</div>${e.serie ? `<div class="srt">${esc(e.serie)}</div>` : ''}</div>
  ${e.note ? `<div class="enote">${esc(e.note)}</div>` : ''}${wkStrip(e)}</div>`;
}
let allBody = '';
alle.giorni.forEach(g => {
  allBody += `<h2 class="sec">${esc(g.nome)} <span class="tag">${esc(g.focus || '')}</span></h2>`;
  allBody += `<div class="card" style="padding:4px 14px">`;
  // raggruppa i superset consecutivi
  let i = 0;
  while (i < g.esercizi.length) {
    const e = g.esercizi[i];
    if (e.superset) {
      // trova il blocco superset consecutivo
      allBody += `<div class="ss-wrap"><div class="ss-lab">◆ Superset</div>`;
      while (i < g.esercizi.length && g.esercizi[i].superset) { allBody += exBlock(g.esercizi[i], i + 1); i++; }
      allBody += `</div>`;
    } else { allBody += exBlock(e, i + 1); i++; }
  }
  allBody += `</div>`;
});
// complementare
if (alle.complementare) {
  allBody += `<h2 class="sec">${esc(alle.complementare.titolo)} <span class="tag">${esc(alle.complementare.sottotitolo || '')}</span></h2>`;
  allBody += `<div class="compl">`;
  alle.complementare.voci.forEach(v => {
    allBody += `<div class="ci"><b>${esc(v.nome)}</b> — ${esc(v.volume || '')}<br><small>${esc(v.note || '')}</small></div>`;
  });
  allBody += `</div>`;
}
// note esecutive
if (alle.noteEsecutive) {
  allBody += `<h2 class="sec">Note esecutive</h2>`;
  const map = { serieDiAvvicinamento: 'Serie di avvicinamento', caricoInterno: 'Carico interno', recupero: 'Recupero' };
  for (const k of Object.keys(alle.noteEsecutive)) {
    allBody += `<div class="note-im"><b>${esc(map[k] || k)}:</b> ${esc(alle.noteEsecutive[k])}</div>`;
  }
}

fs.writeFileSync(path.join(outDir, 'Fuel-Allenamento.html'),
  page('Allenamento', allBody, 'Pesi S1 → S4', `Scheda allenamento · aggiornato il ${dataStr}`));

// ---------- PDF 3: CICLIZZAZIONE ----------
const giorniLabel = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato']; // index = getDay()
const settimanaOrder = [1, 2, 3, 4, 5, 6, 0]; // Lun -> Dom
const wmapPdf = { 1: 'g1', 2: 'g2', 4: 'g3', 5: 'g4' };
const alti = (cic.regola && Array.isArray(cic.regola.giorniAlti)) ? cic.regola.giorniAlti : [0];
const subA = (ali.giorni && ali.giorni.A && ali.giorni.A.sottotitolo) || 'Carboidrati alti';
const subB = (ali.giorni && ali.giorni.B && ali.giorni.B.sottotitolo) || 'Carboidrati bassi';

let cicBody = '';
cicBody += `<h2 class="sec">La regola <span class="tag">${esc(cic.schema || '')}</span></h2>`;
cicBody += `<div class="note-im">${esc(cic.descrizione || '')}</div>`;
cicBody += `<div class="compl" style="margin-top:4px">
  <div class="ci"><b>Giorno A — Alto</b><br><small>${esc(subA)}</small></div>
  <div class="ci"><b>Giorno B — Basso</b><br><small>${esc(subB)}</small></div></div>`;
cicBody += `<h2 class="sec">La tua settimana</h2>`;
cicBody += `<div class="card"><table class="integ"><tr>
  <td class="n" style="width:30%"><b>Giorno</b></td><td style="width:34%"><b>Carboidrati</b></td><td><b>Allenamento</b></td></tr>`;
for (const d of settimanaOrder) {
  const tipo = alti.includes(d) ? 'A' : 'B';
  const carb = tipo === 'A' ? 'ALTI (Giorno A)' : 'Bassi (Giorno B)';
  const gid = wmapPdf[d];
  const allen = gid ? ((alle.giorni.find(x => x.id === gid) || {}).nome || '—') : 'Riposo';
  const hi = tipo === 'A' ? ' style="background:var(--softB)"' : '';
  cicBody += `<tr${hi}><td class="n">${esc(giorniLabel[d])}</td><td><b>${esc(carb)}</b></td><td>${esc(allen)}</td></tr>`;
}
cicBody += `</table></div>`;
cicBody += `<div class="note-im">💡 La <b>domenica</b> è l'unico giorno a carboidrati alti (refeed), ed è giorno di riposo dall'allenamento. Tutti gli altri giorni sono a carboidrati bassi.</div>`;
if (cic.fonte) cicBody += `<div class="foot" style="margin-top:8px">Fonte: ${esc(cic.fonte)}</div>`;

fs.writeFileSync(path.join(outDir, 'Fuel-Ciclizzazione.html'),
  page('Ciclizzazione', cicBody, cic.schema || 'Domenica ALTA', `Ciclizzazione carboidrati · aggiornato il ${dataStr}`));

console.log('HTML generati in:', outDir);
console.log(' - Fuel-Alimentazione.html');
console.log(' - Fuel-Allenamento.html');
console.log(' - Fuel-Ciclizzazione.html');
