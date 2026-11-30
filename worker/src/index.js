// Fuel Worker - "cervello" per la registrazione pesi a voce.
// Endpoint: GET /segna?t=<frase dettata>
// Capisce peso + esercizio (+ serie opzionale), trova l'esercizio di OGGI,
// scrive il peso alla prima serie libera (o a quella detta) su Supabase.
// Richiede le variabili d'ambiente SUPABASE_URL e SUPABASE_KEY (service key).

const SITE = 'https://cinzia90.github.io/fuel';
const OWNER = 'cinzia';

const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
function serieCount(serie) {
  if (!serie) return 1;
  let n = 0;
  for (const part of serie.split('+')) { const m = part.match(/(\d+)\s*x/i); if (m) n += parseInt(m[1], 10); }
  return n || 1;
}

export async function processSegna(t, SUPA_URL, SUPA_KEY) {
  if (!t || !t.trim()) return "Non ho capito. Di' ad esempio: segna 40 alla leg curl.";
  let s = ' ' + norm(t) + ' ';
  // serie specificata? ("serie 2")
  let serie = null;
  const sm = s.match(/serie\s+(\d+)/);
  if (sm) { serie = parseInt(sm[1], 10); s = s.replace(sm[0], ' '); }
  // peso = primo numero rimasto
  const wm = s.match(/(\d+(?:[.,]\d+)?)/);
  if (!wm) return "Non ho capito il peso. Di' ad esempio: segna 40 alla leg curl.";
  const peso = wm[1].replace(',', '.');
  s = s.replace(wm[0], ' ');
  // togli parole di servizio
  s = s.replace(/\b(segna|segno|kg|kilogrammi|chili|chilo|alla|allo|all|al|agli|ai|alle|a|della|dello|delle|degli|dei|del|di|la|il|lo|le|gli|i|un|una|con|per)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const nomeDetto = s;
  if (!nomeDetto) return "Non ho capito quale esercizio. Di' ad esempio: segna 40 alla leg curl.";
  // esercizi di oggi
  const oggi = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
  let pj = null;
  try { const r = await fetch(`${SITE}/data/siri/pesi-json/${oggi}.json`); if (r.ok) pj = await r.json(); } catch {}
  if (!pj || !pj.esercizi || !pj.esercizi.length) return 'Oggi e giorno di riposo, nessun allenamento in programma.';
  // match esercizio
  const cand = pj.esercizi.map(e => ({ e, n: norm(e.nome) }));
  let found = cand.find(c => c.n.includes(nomeDetto) || nomeDetto.includes(c.n));
  if (!found) {
    const words = nomeDetto.split(' ').filter(w => w.length > 2);
    found = cand.find(c => words.length && words.every(w => c.n.includes(w))) || cand.find(c => words.some(w => c.n.includes(w)));
  }
  if (!found) return `${nomeDetto} non e in programma oggi.`;
  const ex = found.e, ns = serieCount(ex.serie);
  const hdr = { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json' };
  const base = `${SUPA_URL}/rest/v1/fuel_dati`;
  const pref = `log|${oggi}|${ex.id}|s`;
  let all = [];
  try { const r = await fetch(`${base}?owner=eq.${OWNER}&select=k,v`, { headers: hdr }); if (r.ok) all = await r.json(); } catch {}
  const filled = new Set(all.filter(x => x.v && x.k.startsWith(pref)).map(x => parseInt(x.k.slice(pref.length), 10)));
  let target = serie;
  if (target) { if (target < 1 || target > ns) return `${ex.nome} ha ${ns} serie, non la ${target}.`; }
  else { for (let i = 1; i <= ns; i++) if (!filled.has(i)) { target = i; break; } if (!target) return `Tutte le ${ns} serie di ${ex.nome} sono gia segnate.`; }
  const k = `${pref}${target}`;
  try {
    await fetch(`${base}?on_conflict=owner,k`, { method: 'POST', headers: { ...hdr, Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ owner: OWNER, k, v: peso }]) });
  } catch { return 'Errore nel salvataggio, riprova.'; }
  return `Segnato ${peso} alla serie ${target} di ${ex.nome}.`;
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/segna') {
      const t = u.searchParams.get('t') || '';
      const msg = await processSegna(t, env.SUPABASE_URL, env.SUPABASE_KEY);
      return new Response(msg, { headers: { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*' } });
    }
    return new Response('Fuel worker attivo. Usa /segna?t=...', { status: 200, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
};
