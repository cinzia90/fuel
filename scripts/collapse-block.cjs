// Collassa la scheda a un NUOVO BLOCCO di tracciamento pesi.
// Per ogni esercizio: S1 = peso di partenza (piu alto/usato nel blocco precedente),
// S2..S5 = vuote, ultimo = stesso peso di partenza, settimaneCount = 5.
// Esercizio senza storico (nuovo) -> S1 vuota, nessun peso.
// Uso: node scripts/collapse-block.cjs
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'data', 'allenamento.json');
const d = JSON.parse(fs.readFileSync(f, 'utf8'));

// Override picco per i casi con riduzione isolata (il piu alto, non l'ultimo).
// Aggiornare a mano solo se un nuovo blocco presenta riduzioni analoghe.
const PEAK_OVERRIDE = {
  'g2-e1': '61/54',        // Lat Machine (back-off piu alto)
  'g2-e5': '25 (shoulder)',// Lento avanti al Multipower
  'g4-e1': '26'            // Alzate laterali al cavo G4
};
function lastNonEmpty(s) {
  if (s) for (const k of ['5', '4', '3', '2', '1']) if (s[k] && String(s[k]).trim()) return s[k];
  return '';
}
d.settimaneCount = 5;
let n = 0;
for (const g of d.giorni) for (const e of g.esercizi) {
  const peak = PEAK_OVERRIDE[e.id] || lastNonEmpty(e.settimane) || (e.ultimo || '');
  e.ultimo = peak;
  e.settimane = { '1': peak, '2': '', '3': '', '4': '', '5': '' };
  n++;
}
fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n');
console.log(`Collassato: ${n} esercizi -> S1 = peso di partenza, S2-S5 vuote, 5 settimane.`);
