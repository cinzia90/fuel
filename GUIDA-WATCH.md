# Fuel sull'Apple Watch — cosa si può fare (senza Mac, senza account Apple)

## In sintesi (verificato)
Un'app "vera" con **icona propria**, installata sul Watch, **NON si può fare dal solo Windows**:
Apple obbliga a compilare con Xcode (solo Mac) e a installare dai suoi canali
(App Store / TestFlight). Per il Watch **non esiste il sideload** di app non
certificate. L'unico modo per un'app con icona = **TestFlight** → account
sviluppatore Apple **99€/anno** (l'app si può scrivere e compilare "in cloud",
ma quel passaggio e il costo restano).

Senza quei 99€ ci sono però **3 strade reali** per avere Fuel al polso:

---

## 1) Dati di Fuel sul QUADRANTE (via mini-API) — consigliata
Alcune app di **complication** leggono un **indirizzo JSON** (una mini-API) e
mostrano quei dati sul quadrante, aggiornandosi da sole. Fuel ora espone:

- **Oggi (dinamico):** `https://fuel-worker.cinzia-rosato.workers.dev/watch`
  → restituisce es. `{"giorno":"B","tipo":"basso","allenamento":"G3 Focus Glutei","riposo":false}`
- Versione testo: `…/watch?f=txt` → `Giorno B · G3 Focus Glutei`
- (per un cliente: aggiungi `?u=<codice>`)

Campi disponibili nella mini-API `/watch`:
`giorno` (A/B) · `tipo` (alto/basso) · `allenamento` (es. "G3 Focus Glutei") ·
`titolo` (= allenamento) · `riga` ("Giorno B · G3 Focus Glutei") · `riposo` (true/false).

### Come si attiva (app consigliata: **Complica**)
1. Sull'iPhone installa **Complica** (App Store) — gratis per 1 fonte e 2 complication.
   Mappa qualsiasi chiave JSON ai campi della complication.
2. In Complica aggiungi una **fonte JSON** e incolla l'URL:
   `https://fuel-worker.cinzia-rosato.workers.dev/watch`
3. Mappa i campi: **Title** → `titolo` (o `riga`), **Value** → `giorno`. (I "path" sono i nomi dei campi, es. `titolo`.)
4. Sul Watch: tieni premuto il quadrante → **Modifica** → scorri alle complication →
   scegli lo slot → seleziona **Complica**. Vedrai es. **"G3 Focus Glutei"**, aggiornato ogni giorno.

> Alternative equivalenti: **Simple Complications** o **ComplicaJSON**.
> Richiede che il **worker v2** sia pubblicato (vedi `AL-RIENTRO.md` / `worker/README.md`).

---

## 2) Comando dal polso (pulsante Comandi + voce)
I comandi Siri girano anche sul Watch. Il più comodo è **un unico comando a lista**
("Peso Fuel") che non richiede di dettare il nome (che Siri sbaglia):

1. **Ottieni contenuti di URL**: `https://fuel-worker.cinzia-rosato.workers.dev/lista`
2. **Dividi testo** (per righe)
3. **Scegli dalla lista** → scegli l'esercizio (niente dettatura!)
4. **Chiedi input** (Numero): "Quanto peso?"
5. **Codifica URL** dell'esercizio scelto
6. **Testo**: `https://fuel-worker.cinzia-rosato.workers.dev/set?nome=[esercizio codificato]&w=[numero]`
7. **Ottieni contenuti di URL** → **Leggi testo**

Poi: quadrante → Modifica → complication **"Comandi rapidi"** → assegna "Peso Fuel".
Un tocco dal polso → scegli esercizio → dì/scrivi il peso → fatto.

I comandi di sola lettura (colazione, pranzo, allenamento…) hanno già i link iCloud
nel tab **Voce** dell'app e funzionano anche sul Watch.

---

## 3) Vedere l'app web sul Watch (browser)
App come **Parrity** o **µBrowser** aprono siti sul Watch (Parrity usa l'iPhone per
renderizzare). Puoi aprire `https://cinzia90.github.io/fuel/`. È la cosa più simile a
"vedere l'app", ma il rendering è limitato: va bene per dare un'occhiata, non per l'uso quotidiano.

---

## Per avere l'app NATIVA con icona (se un domani vorrai)
1. Io scrivo l'app watchOS (SwiftUI): logo, schermate, pesi.
2. Compilazione su **Mac in cloud** (non serve comprarlo).
3. Installazione via **TestFlight** → account sviluppatore Apple **99€/anno**.
