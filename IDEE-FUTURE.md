# Fuel — Archivio idee / cose aggiungibili

Elenco ragionato di tutto ciò che si può aggiungere, con stima di impegno.
Ispirato a: CoachMePlus/ProCoach (lato coach), HeavySet, Styrka, GymMe, FitNotes,
SmartWorkout, Gym Log+ (tracker allenamento).

**Legenda impegno:** ⚡ facile · 🔧 medio · 🏔️ grande · 🍎 limite Apple (serve app nativa/99€)

---

## 🏋️ Allenamento (sull'app iPhone, nostro stack)
- ⚡ **Timer di recupero automatico**: parte quando salvi una serie; conto alla rovescia grande + **suono/avviso** a fine (su iOS PWA la vibrazione è bloccata). Tempo preso dal campo "recupero".
- ⚡ **Cronometro** manuale.
- ⚡ **Spunta serie "fatta"** (checkbox per serie) per tenere il segno durante l'allenamento.
- ⚡ **Record personale (PR)**: evidenzia il peso massimo mai fatto per esercizio (icona 👑).
- ⚡ **Calcolatore dischi bilanciere** (plate calculator): dato il peso, quali dischi mettere per lato.
- ⚡ **Stima 1RM (e1RM)** per esercizio dal peso×ripetizioni.
- ⚡ **Durata stimata** dell'allenamento.
- 🔧 **Storico pesi per esercizio**: grafico/andamento nel tempo (abbiamo già i log per data nel cloud).
- 🔧 **RPE/RIR per serie** (quanto vicino al cedimento): campo extra + storico.
- 🔧 **Superset / dropset / giant set**: raggruppamento visivo degli esercizi collegati.
- 🔧 **Note personali per esercizio** salvabili (oltre alle note della scheda).
- 🔧 **Riordino/scelta esercizi** e libreria esercizi con immagini (ricerca).

## 🍎 Alimentazione
- ⚡ **Spunta pasti del giorno** (colazione/pranzo… fatti).
- ⚡ **Lista della spesa** generata dagli alimenti della dieta.
- 🔧 **Diario alimentare / acqua** con storico.
- 🔧 **Conteggio macro** per giorno A/B (se vuoi i numeri, non solo le alternative).
- 🔧 **Scanner codice a barre** per i cibi (come CoachMePlus) — richiede libreria esterna.

## ⌚ Apple Watch / Siri
- ⚡ **Icona workout sul quadrante** — FATTO (🍑/🦵/🔙/😴 via `/watch`).
- ⚡ **Comando "Peso Fuel" a lista** (scegli esercizio, niente dettatura) — pronto (`/lista`+`/set`).
- 🔧 **Complication "prossimo pasto"** (in base all'ora) o "giorno A/B".
- 🍎 **App nativa watchOS** con schermate, immagini esercizi, timer con **vibrazione** reale, uso autonomo → solo via TestFlight (account Apple 99€/anno).

## 👩‍🏫 Lato Coach (per distribuire ai clienti)
- 🏔️ **Multi-utente** (login codice+PIN, dati per-cliente) — FASE 1 FATTA.
- 🔧 **Pannello coach**: elenco clienti, crea/assegna scheda e dieta dal browser.
- 🔧 **Check-in settimanale** cliente: peso corporeo, foto, misure, con storico/grafici.
- 🔧 **Onboarding cliente via QR code** (come CoreCoach).
- 🏔️ **Chat coach–cliente** (serve backend tipo Supabase realtime).
- 🏔️ **Login vero / privacy** per-utente (oggi il PIN è un gate leggero su file pubblici).
- 🏔️ **Pagamenti/abbonamenti** per i clienti.

## ✨ Qualità / UX
- ⚡ **Cambio PIN** dall'app.
- ⚡ **Tema/colore** personalizzabile per cliente (white-label).
- 🔧 **Notifiche promemoria** (pasti/allenamento) — limitate su iOS PWA (meglio via Calendario, già fatto).
- 🔧 **Esporta/condividi** la scheda o lo storico in PDF.

---

## Priorità consigliata (quando riprendiamo)
1. ⚡ **Timer di recupero + cronometro** (lo usi ogni allenamento).
2. ⚡ **Record personale (PR)** + **stima 1RM** + **calcolatore dischi**.
3. 🔧 **Storico pesi con grafico** (vedere i progressi).
4. 🔧 **Pannello coach** + **check-in** (per i clienti paganti).
