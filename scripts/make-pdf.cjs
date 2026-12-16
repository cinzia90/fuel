// Fuel - genera i 3 PDF del piano (Alimentazione + Allenamento + Ciclizzazione)
// nello stile delle schede della coach ("Programma settimanale"), in GRIGIO.
// Uso: node scripts/make-pdf.cjs [dataDir] [outDir] [nome]
//   dataDir  cartella con i .json (default: ../data = Cinzia)
//   outDir   dove salvare gli .html (default: ../pdf)
//   nome     etichetta intestazione (default: Cinzia)
// Dopo gli .html si stampano in PDF con Chrome headless (--print-to-pdf).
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
const dd = n => String(n).padStart(2, '0');
const oggi = new Date();
const dataStr = `${dd(oggi.getDate())}/${dd(oggi.getMonth() + 1)}/${oggi.getFullYear()}`;

// ---------- STILE GRIGIO (antracite + argento), look "scheda coach" ----------
const CSS = `
:root{
  --head:#2E333B; --head2:#3C434D; --accent:#566270; --accent2:#7a8694;
  --ink:#232832; --mut:#6b7280; --line:#d8dbe0; --zebra:#f6f7f9; --soft:#eef0f3;
}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{font-family:-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--ink);font-size:11px;line-height:1.45;-webkit-print-color-adjust:exact;print-color-adjust:exact}
@page{size:A4;margin:13mm 12mm}
.doc-top{border-bottom:2.5px solid var(--head);padding-bottom:9px;margin-bottom:14px}
.doc-top .kick{font-size:9.5px;letter-spacing:3.5px;text-transform:uppercase;color:var(--accent2);font-weight:700}
.doc-top h1{margin:3px 0 0;font-size:23px;color:var(--head);letter-spacing:.2px}
.doc-top .dsub{margin-top:4px;color:var(--mut);font-size:11px}
.daytitle{margin:16px 0 1px;font-size:14px;color:var(--head);font-weight:800;letter-spacing:.2px;page-break-after:avoid}
.daysub{font-size:10px;color:var(--accent2);text-transform:uppercase;letter-spacing:1.4px;font-weight:700;margin-bottom:6px}
.sec{margin:20px 0 7px;font-size:13.5px;color:#fff;background:var(--head);font-weight:700;padding:7px 12px;border-radius:7px;letter-spacing:.3px}
table.t{width:100%;border-collapse:collapse;margin-bottom:6px;page-break-inside:auto}
table.t th{background:var(--head);color:#fff;font-size:9px;letter-spacing:.7px;text-transform:uppercase;padding:6px 8px;text-align:left;font-weight:700}
table.t td{border-bottom:1px solid var(--line);padding:6px 8px;vertical-align:top}
table.t tr{page-break-inside:avoid}
table.t tr:nth-child(even) td{background:var(--zebra)}
.exn{font-weight:700;color:var(--ink)}
.ss{color:var(--accent);font-weight:800}
.serie{font-weight:700;color:var(--accent);white-space:nowrap}
.pesi{font-size:9px;color:var(--accent);margin-top:3px;line-height:1.5}
.pesi b{color:var(--head)}
.note-lab{font-weight:700;color:var(--head);width:150px;white-space:nowrap}
.eaa{background:var(--soft);border-left:3px solid var(--accent);border-radius:6px;padding:7px 11px;margin:3px 0 4px;font-size:10.5px}
.eaa b{color:var(--head)}
.legend{display:flex;gap:10px;margin:2px 0 10px}
.legend .li{flex:1;border:1px solid var(--line);border-radius:8px;padding:8px 11px;background:var(--zebra)}
.legend .li b{color:var(--head)}
.legend .li small{color:var(--mut)}
table.cal{width:100%;border-collapse:collapse;margin-top:4px}
table.cal th{background:var(--head);color:#fff;padding:6px 2px;font-size:10px;width:14.28%;text-align:center;letter-spacing:.5px}
table.cal td{border:1px solid var(--line);height:44px;vertical-align:top;padding:5px 6px;text-align:center}
table.cal td.dom{background:#f0ece2}
.cal .date{color:var(--mut);font-size:9.5px}
.cal .ab{display:inline-block;margin-top:4px;font-weight:800;border-radius:5px;padding:1px 9px;font-size:11px}
.cal .ab.A{background:var(--head);color:#fff}
.cal .ab.B{background:#e7eaee;color:var(--accent)}
.note-im{background:var(--zebra);border:1px solid var(--line);border-radius:8px;padding:9px 12px;margin:6px 0;font-size:10.5px}
.note-im b{color:var(--head)}
.foot{margin-top:16px;padding-top:9px;border-top:1px solid var(--line);color:var(--mut);font-size:9.5px;text-align:center}
.foot b{color:var(--head)}
.nday{background:var(--head);color:#fff;font-weight:800;padding:7px 12px;border-radius:7px;margin:16px 0 8px;letter-spacing:.6px;font-size:13px;page-break-after:avoid}
.nex{margin:0 0 9px;padding:0 0 9px;border-bottom:1px solid var(--line);page-break-inside:avoid}
.nen{font-weight:700;color:var(--ink);font-size:12px}
.nult{color:var(--mut);font-size:10.5px;margin:2px 0}
.nsrow{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.ns{background:var(--zebra);border:1px solid var(--line);border-radius:6px;padding:2px 9px;font-size:10px}
.ns b{color:var(--accent)}
.ns.empty{color:var(--mut);font-style:italic}
`;

function page(kicker, title, sub, bodyHtml) {
  return `<!doctype html><html lang="it"><head><meta charset="utf-8">
<title>${esc(title)} - ${esc(nome)}</title><style>${CSS}</style></head>
<body><div class="doc-top"><div class="kick">${esc(kicker)} · Fuel · ${esc(nome)}</div>
<h1>${esc(title)}</h1>${sub ? `<div class="dsub">${esc(sub)}</div>` : ''}</div>
${bodyHtml}
<div class="foot"><b>Fuel</b> · ${esc(title)} di ${esc(nome)} · aggiornato il ${dataStr}</div>
</body></html>`;
}

function optList(arr) {
  if (!arr || !arr.length) return '—';
  return arr.map((o, i) => (i ? 'oppure ' : '') + esc(o)).join('<br>');
}

// ================= PDF 1: ALIMENTAZIONE =================
function giornoAli(g) {
  let rows = '';
  (g.pasti || []).forEach(p => {
    rows += `<tr><td class="exn">${esc(p.nome)}</td><td>${optList(p.proteine)}</td><td>${optList(p.carboidrati)}</td><td>${optList(p.grassi)}</td></tr>`;
  });
  return `<div class="daytitle">${esc(g.nome)}</div><div class="daysub">${esc(g.sottotitolo || '')}</div>
  <table class="t"><tr><th style="width:13%">Pasto</th><th style="width:30%">Proteine</th><th style="width:31%">Carboidrati</th><th style="width:26%">Grassi</th></tr>${rows}</table>`;
}
let aliBody = '';
aliBody += `<div class="note-im">Schema di ciclizzazione: <b>${esc(cic.schema || '')}</b></div>`;
aliBody += giornoAli(ali.giorni.A);
if (ali.eaa) aliBody += `<div class="eaa"><b>EAA</b> — ${esc(ali.eaa)}</div>`;
aliBody += giornoAli(ali.giorni.B);
if (ali.eaa) aliBody += `<div class="eaa"><b>EAA</b> — ${esc(ali.eaa)}</div>`;
if (ali.noteImportanti) {
  aliBody += `<div class="sec">Note importanti</div><table class="t">`;
  const map = { idratazione: 'Idratazione', sale: 'Sale', verdure: 'Verdure', dolcificantiEBevandeZero: 'Dolcificanti & bevande zero', approccio: 'Approccio' };
  for (const k of Object.keys(ali.noteImportanti)) {
    aliBody += `<tr><td class="note-lab">${esc(map[k] || k)}</td><td>${esc(ali.noteImportanti[k])}</td></tr>`;
  }
  aliBody += `</table>`;
}
aliBody += `<div class="sec">Integrazione consigliata</div><table class="t"><tr><th style="width:42%">Integratore</th><th>Dosaggio</th></tr>`;
integ.integratori.forEach(x => { aliBody += `<tr><td class="exn">${esc(x.nome)}</td><td>${esc(x.dosaggio)}</td></tr>`; });
aliBody += `</table><div class="note-im">Integratori su <b>Lifepro Nutrition</b> · codice sconto <b>SIMONE10</b> (10% di sconto).</div>`;
fs.writeFileSync(path.join(outDir, 'Fuel-Alimentazione.html'),
  page('Programma settimanale', 'Piano Alimentare', `Ciclizzazione: ${cic.schema || ''}`, aliBody));

// ================= PDF 2: ALLENAMENTO =================
function exRow(e) {
  const chips = [];
  if (e.ultimo) chips.push(`<b>Ult:</b> ${esc(e.ultimo)}`);
  if (e.settimane) for (const k of Object.keys(e.settimane).sort()) if (e.settimane[k]) chips.push(`<b>S${k}:</b> ${esc(e.settimane[k])}`);
  const pesi = chips.length ? `<div class="pesi">⚖︎ ${chips.join(' · ')}</div>` : '';
  const nome = e.superset ? `<span class="ss">◆ SUPERSET — </span>${esc(e.nome)}` : esc(e.nome);
  return `<tr><td><span class="exn">${nome}</span>${pesi}</td><td>${esc(e.note || '')}</td><td class="serie">${esc(e.serie || '')}</td></tr>`;
}
let allBody = '';
alle.giorni.forEach(g => {
  allBody += `<div class="daytitle">${esc(g.nome)}</div><div class="daysub">${esc(g.focus || '')}</div>`;
  allBody += `<table class="t"><tr><th style="width:30%">Esercizio</th><th style="width:55%">Note tecniche</th><th style="width:15%">Serie</th></tr>`;
  g.esercizi.forEach(e => { allBody += exRow(e); });
  allBody += `</table>`;
});
if (alle.complementare) {
  allBody += `<div class="daytitle">${esc(alle.complementare.titolo)}</div><div class="daysub">${esc(alle.complementare.sottotitolo || '')}</div>`;
  allBody += `<table class="t"><tr><th style="width:22%">Attività</th><th style="width:58%">Note</th><th style="width:20%">Volume</th></tr>`;
  alle.complementare.voci.forEach(v => { allBody += `<tr><td class="exn">${esc(v.nome)}</td><td>${esc(v.note || '')}</td><td class="serie">${esc(v.volume || '')}</td></tr>`; });
  allBody += `</table>`;
}
if (alle.noteEsecutive) {
  allBody += `<div class="sec">Note esecutive</div><table class="t">`;
  const map = { serieDiAvvicinamento: 'Serie di avvicinamento', caricoInterno: 'Carico interno', recupero: 'Recupero' };
  for (const k of Object.keys(alle.noteEsecutive)) allBody += `<tr><td class="note-lab">${esc(map[k] || k)}</td><td>${esc(alle.noteEsecutive[k])}</td></tr>`;
  allBody += `</table>`;
}
fs.writeFileSync(path.join(outDir, 'Fuel-Allenamento.html'),
  page('Programma settimanale', 'Piano di Allenamento', 'Pesi aggiornati (Ult · S1 → S4)', allBody));

// ================= PDF 3: CICLIZZAZIONE (calendario a griglia) =================
const alti = (cic.regola && Array.isArray(cic.regola.giorniAlti)) ? cic.regola.giorniAlti : [0];
const subA = (ali.giorni && ali.giorni.A && ali.giorni.A.sottotitolo) || 'Carboidrati alti';
const subB = (ali.giorni && ali.giorni.B && ali.giorni.B.sottotitolo) || 'Carboidrati bassi';
const dow = (oggi.getDay() + 6) % 7;                // 0 = lunedì
const startCal = new Date(oggi); startCal.setDate(oggi.getDate() - dow);
let cal = `<table class="cal"><tr>` + ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map(x => `<th>${x}</th>`).join('') + `</tr>`;
for (let w = 0; w < 8; w++) {
  cal += `<tr>`;
  for (let i = 0; i < 7; i++) {
    const d = new Date(startCal); d.setDate(startCal.getDate() + w * 7 + i);
    const tipo = alti.includes(d.getDay()) ? 'A' : 'B';
    cal += `<td${d.getDay() === 0 ? ' class="dom"' : ''}><div class="date">${dd(d.getDate())}/${dd(d.getMonth() + 1)}</div><span class="ab ${tipo}">${tipo}</span></td>`;
  }
  cal += `</tr>`;
}
cal += `</table>`;
let cicBody = '';
cicBody += `<div class="note-im">${esc(cic.descrizione || '')} Schema: <b>${esc(cic.schema || '')}</b>.</div>`;
cicBody += `<div class="legend"><div class="li"><b>A — Alto</b><br><small>${esc(subA)}</small></div><div class="li"><b>B — Basso</b><br><small>${esc(subB)}</small></div></div>`;
cicBody += `<div class="daytitle">Calendario (8 settimane)</div>`;
cicBody += cal;
cicBody += `<div class="note-im">💡 La <b>domenica</b> è l'unico giorno a carboidrati <b>alti</b> (A, refeed) ed è giorno di riposo dall'allenamento. Tutti gli altri giorni sono a carboidrati <b>bassi</b> (B).</div>`;
fs.writeFileSync(path.join(outDir, 'Fuel-Ciclizzazione.html'),
  page('Programma settimanale', 'Calendario Ciclizzazione', cic.schema || '', cicBody));

// ================= PDF 4: PESI SETTIMANALI (stile nota) =================
function dayHeader(nomeG) {
  return esc(nomeG.toUpperCase().replace(/^(G\d)\s+/, '$1 · ').replace(/\s*-\s*/g, ' · '));
}
function noteEx(e) {
  const nm = esc(e.nome) + (e.serie ? ` (${esc(e.serie)})` : '') + (e.superset ? ' · SS' : '');
  let h = `<div class="nex"><div class="nen">${nm}</div>`;
  if (e.ultimo) h += `<div class="nult">Ultimo: ${esc(e.ultimo)}</div>`;
  if (e.settimane) {
    h += `<div class="nsrow">`;
    for (const k of ['1', '2', '3', '4']) {
      const v = e.settimane[k];
      h += v ? `<span class="ns"><b>S${k}:</b> ${esc(v)}</span>` : `<span class="ns empty">S${k}: —</span>`;
    }
    h += `</div>`;
  }
  return h + `</div>`;
}
let pesiBody = '';
alle.giorni.forEach(g => {
  pesiBody += `<div class="nday">${dayHeader(g.nome)}</div>`;
  g.esercizi.forEach(e => { pesiBody += noteEx(e); });
});
if (alle.complementare) {
  pesiBody += `<div class="nday">COMPLEMENTARI</div>`;
  alle.complementare.voci.forEach(v => {
    pesiBody += `<div class="nex"><div class="nen">${esc(v.nome)}${v.volume ? ` (${esc(v.volume)})` : ''}</div>`;
    if (v.note) pesiBody += `<div class="nult">${esc(v.note)}</div>`;
    pesiBody += `</div>`;
  });
}
fs.writeFileSync(path.join(outDir, 'Fuel-Pesi-Settimanali.html'),
  page('Programma settimanale', 'Allenamento · Pesi settimanali', 'Ultimo · S1 → S4 (aggiornati)', pesiBody));

console.log('HTML generati in:', outDir);
console.log(' - Fuel-Alimentazione.html');
console.log(' - Fuel-Allenamento.html');
console.log(' - Fuel-Ciclizzazione.html');
console.log(' - Fuel-Pesi-Settimanali.html');
