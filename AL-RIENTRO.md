# Fuel — da fare al rientro (per averla sull'Apple Watch)

Tutto il codice è pronto e committato. Restano solo i tocchi che vanno fatti
sul tuo iPhone/Cloudflare (io dal PC non posso). Sono veloci — ti guido io.

---

## ✅ Già pronto, zero setup: Fuel sul Watch via CALENDARIO
Se non l'hai già fatto: nell'app, tab **Voce** → **Abbonati al calendario**.
Da subito, sul quadrante/Calendario del Watch vedi colazione, pranzo, cena e
allenamento del giorno, e a Siri puoi dire *"cosa ho in calendario oggi"*.
**Questo funziona già, senza altro.**

---

## 1) Ripubblicare il Worker v2 (sblocca Watch-complication + voce migliorata)
Su **dash.cloudflare.com** → Workers → **fuel-worker** → **Edit code**:
- Seleziona tutto (Ctrl+A) → cancella → **incolla** il contenuto aggiornato di
  `worker/src/index.js` → **Deploy**.
- I due secret (SUPABASE_URL / SUPABASE_KEY) restano, non li tocchi.

Novità che si attivano: numeri detti a parole ("quaranta"=40), `/lista`, `/set`, `/watch`.

## 2) Fuel sul QUADRANTE (complication)
1. iPhone: installa **Complica** (App Store, gratis 1 fonte).
2. Aggiungi una fonte JSON con URL:
   `https://fuel-worker.cinzia-rosato.workers.dev/watch`
3. Mappa **Title** → `titolo` (o `riga`).
4. Watch: tieni premuto il quadrante → **Modifica** → slot complication → **Complica**.
   → vedrai es. "G3 Focus Glutei", aggiornato ogni giorno.

## 3) Segnare i pesi dal polso (voce/lista) — affidabile
Crea UN comando **"Peso Fuel"** (niente dettatura del nome esercizio):
1. **Ottieni contenuti di URL**: `https://fuel-worker.cinzia-rosato.workers.dev/lista`
2. **Dividi testo** (per righe)
3. **Scegli dalla lista** → scegli l'esercizio
4. **Chiedi input** (Numero): "Quanto peso?"
5. **Codifica URL** dell'esercizio scelto
6. **Testo**: `https://fuel-worker.cinzia-rosato.workers.dev/set?nome=[esercizio codificato]&w=[numero]`
7. **Ottieni contenuti di URL** → **Leggi testo**

Poi: quadrante → Modifica → complication **"Comandi rapidi"** → assegna "Peso Fuel".
Un tocco dal polso → scegli esercizio → scrivi il peso → fatto.

> Il vecchio comando "Segna" via Siri crea una NOTA (in italiano "segna"="prendi nota"):
> se lo usi, **rinominalo** in **"Peso Fuel"**.

---

Dettagli e alternative: vedi `GUIDA-WATCH.md`.
