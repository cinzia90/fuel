# 🎙️ Comandi vocali Fuel — elenco da sistemare insieme

Qui ci sono **tutti i comandi** "Ehi Siri" di Fuel con un esempio.
La colonna **Nome comando** è quella che dici a Siri: possiamo **cambiarla** come vuoi
(basta che sia una frase che ti viene naturale). Dimmi quali nomi preferisci e li aggiorno.

> Worker (il "cervello"): `https://fuel-worker.cinzia-rosato.workers.dev`
> I comandi che SCRIVONO o leggono i pesi live passano dal worker; quelli che leggono
> il piano (pasti) leggono file già pronti.

---

## 🏋️ Allenamento — leggere

| Nome comando (lo dici a Siri) | Esempio / cosa dici dopo | Cosa fa | Indirizzo tecnico |
|---|---|---|---|
| **Prossimo esercizio** | *"Ehi Siri, Prossimo esercizio"* | Dice il prossimo esercizio e a quanti kg ("Prossimo: Low row, 45 chili, serie 1 di 3") | `/prossimo` |
| **Quali sono i pesi di oggi** | *"Ehi Siri, Quali sono i pesi di oggi"* | Legge tutti i pesi che stai usando oggi (quelli segnati; scheda come riserva) | `/pesi` |
| **Quanto peso** *(opzionale)* | *"…Quanto peso"* → 🔵 detti *"leg curl"* | A quanto vai su un singolo esercizio (a 2 fiati). Facoltativo: "Quali sono i pesi di oggi" li legge già tutti | `/quanto?nome=<dettato>` |

## 🏋️ Allenamento — scrivere (salvare i pesi)

| Nome comando | Esempio / cosa dici dopo | Cosa fa | Indirizzo tecnico |
|---|---|---|---|
| **Inserisci peso** ⭐ | *"…Inserisci peso"* → 🔵 detti *"la leg curl, 40"* **oppure** solo *"42"* | A 2 fiati: dici il comando, poi detti esercizio+peso (o solo il numero). Se dici il nome lo cerca nella scheda e aggiorna; se dici solo il numero lo mette sull'esercizio in corso (serie giusta). Capisce "…alla serie 2" e parole di troppo come "per/la/alla" | `/fatto?t=<dettato>` |
| **Peso Fuel** (vecchio, uguale) | *"…Peso Fuel"* → *"40 alla leg curl"* | Come sopra ma vuole sempre il nome dell'esercizio | `/segna?t=<dettato>` |
| **Scegli peso** (senza dettare il nome) | *"…Scegli peso"* → scegli dalla lista → detti il peso | Mostra la lista degli esercizi di oggi, scegli col dito, poi detti solo il numero | `/lista` + `/set?nome=&w=` |

## ⏱️ Recupero

| Nome comando | Esempio | Cosa fa | Indirizzo tecnico |
|---|---|---|---|
| **Inizia recupero** | *"Ehi Siri, Inizia recupero"* | Avvia un timer di recupero del prossimo esercizio (default 90 sec). A fine **suona l'allarme** (e vibra sul Watch) → non serve fermarlo. Funziona anche dal Watch | `/recupero` (dà i secondi) → azione "Avvia timer" |

> ⚠️ **"Finisci recupero" non si può fare**: iOS non ha un'azione per fermare un timer già partito (verificato: supporto Apple + community). Non serve comunque — il timer finisce da solo allo scadere; per tagliarlo corto, un tocco sul Watch.

---

## 🍽️ Alimentazione / piano — leggere (comandi che hai già)

| Nome comando | Cosa fa |
|---|---|
| **Dimmi la colazione** | Legge la colazione del giorno (A/B) |
| **Dimmi il pranzo** | Legge il pranzo del giorno |
| **Dimmi lo spuntino** | Legge lo spuntino / pre-workout del giorno |
| **Dimmi la cena** | Legge la cena del giorno |
| **Cosa alleno oggi** | Dice l'allenamento del giorno |
| **Integrazione** | Legge gli integratori |

---

## ✏️ Scelte fatte
- **Stile comandi "specifici" = a 2 fiati** 🔵: dici il nome del comando, Siri ascolta, poi detti esercizio+peso. (Niente comando-per-esercizio: la scheda cambia ogni mese.)
- Nomi scelti (frasi naturali, senza "Fuel"): **Prossimo esercizio**, **Quali sono i pesi di oggi**, **Inserisci peso**, **Inizia recupero** (niente "finisci", impossibile su iOS). "Quanto peso" resta opzionale.
- Nota: "segna" da solo su iOS apre una nota → per questo usiamo "Inserisci peso".

_Ultimo aggiornamento: generato automaticamente, modificabile a mano._
