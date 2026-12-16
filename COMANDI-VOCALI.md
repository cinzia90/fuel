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
| **Prossimo Fuel** | *"Ehi Siri, Prossimo Fuel"* | Dice il prossimo esercizio e a quanti kg ("Prossimo: Low row, 45 chili, serie 1 di 3") | `/prossimo` |
| **Pesi Fuel** | *"Ehi Siri, Pesi Fuel"* | Legge i pesi che stai usando oggi (quelli segnati; scheda come riserva) | `/pesi` |
| **Quanto peso Fuel** | *"…Quanto peso Fuel"* → detti *"leg curl"* | Dice a quanto vai su quell'esercizio | `/quanto?nome=<dettato>` |

## 🏋️ Allenamento — scrivere (salvare i pesi)

| Nome comando | Esempio / cosa dici dopo | Cosa fa | Indirizzo tecnico |
|---|---|---|---|
| **Inserisci peso** ⭐ | *"…Inserisci peso"* → detti *"40 alla leg curl"* **oppure** solo *"42"* | Se dici il nome lo cerca nella scheda e aggiorna; se dici solo il numero lo mette sull'esercizio in corso (serie giusta). Capisce "…alla serie 2" | `/fatto?t=<dettato>` |
| **Peso Fuel** (vecchio, uguale) | *"…Peso Fuel"* → *"40 alla leg curl"* | Come sopra ma vuole sempre il nome dell'esercizio | `/segna?t=<dettato>` |
| **Scegli peso** (senza dettare il nome) | *"…Scegli peso"* → scegli dalla lista → detti il peso | Mostra la lista degli esercizi di oggi, scegli col dito, poi detti solo il numero | `/lista` + `/set?nome=&w=` |

## ⏱️ Recupero

| Nome comando | Esempio | Cosa fa | Indirizzo tecnico |
|---|---|---|---|
| **Recupero Fuel** | *"Ehi Siri, Recupero Fuel"* | Avvia il timer di recupero del prossimo esercizio (di default 90 sec). Funziona anche dal Watch | `/recupero` (dà i secondi) → azione "Avvia timer" |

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

## ✏️ Da sistemare insieme
- [ ] Nomi definitivi dei comandi (scrivi a fianco quello che preferisci)
- [ ] Decidere quali creare come comando dedicato e quali no
- [ ] Nota: "segna" da solo su iOS apre una nota → per questo usiamo "Inserisci peso" / "Peso Fuel"

_Ultimo aggiornamento: generato automaticamente, modificabile a mano._
