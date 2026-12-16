// Genera una nota di testo con lo STORICO COMPLETO dei pesi (tutte le settimane valorizzate).
// Uso: node scripts/make-note-full.cjs [dataDir] [outFile]
const fs = require('fs');
const path = require('path');
const dataDir = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..', 'data');
const out = process.argv[3] ? path.resolve(process.argv[3]) : path.join(dataDir, 'Pesi-Settimanali-completo.txt');
const alle = JSON.parse(fs.readFileSync(path.join(dataDir, 'allenamento.json'), 'utf8'));
const H = n => n.toUpperCase().replace(/^(G\d)\s+/, '$1 · ').replace(/\s*-\s*/g, ' · ');
const DIV = '━━━━━━━━━━━━━━━';
const cnt = alle.settimaneCount || 4;
let t = 'ALLENAMENTO · PESI (storico completo)\n';
for (const g of alle.giorni) {
  t += `\n${DIV}\n${H(g.nome)}\n${DIV}\n`;
  for (const e of g.esercizi) {
    t += `\n${e.nome}${e.serie ? ` (${e.serie})` : ''}${e.superset ? ' · SS' : ''}\n`;
    if (e.ultimo) t += `Ultimo: ${e.ultimo}\n`;
    if (e.settimane) for (let k = 1; k <= cnt; k++) t += `S${k}: ${e.settimane[String(k)] || ''}\n`;
  }
}
fs.writeFileSync(out, t);
console.log('Nota completa salvata in:', out);
