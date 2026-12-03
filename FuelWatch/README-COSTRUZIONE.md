# FuelWatch — app nativa per Apple Watch ⌚🔴⚫

App watchOS (SwiftUI) con i colori Fuel. Mostra **da sola** l'allenamento del giorno
— foto esercizio, serie, peso, note — e ha il **timer di recupero con l'anello**.
Non devi configurare niente: legge i dati dal sito Fuel (GitHub Pages) già online.

> 👉 **SENZA MAC (la strada scelta da Cinzia):** compilazione gratis in cloud +
> TestFlight. Segui **`AL-RITORNO-99EURO.md`** (serve l'account Apple Developer 99€/anno).
>
> Questo file qui sotto serve invece se un giorno hai **un Mac fisico** e vuoi costruirla lì.

> Per **costruirla su un Mac** serve Xcode (gratis dal Mac App Store).
> L'iPad **non può** (lo abbiamo verificato: Xcode non esiste su iPad).

---

## 0) Cosa fa l'app
- All'apertura scarica `https://cinzia90.github.io/fuel/<codice>/siri/watchapp/<oggi>.json`
  (per Cinzia la cartella è `data/`, per un cliente `clienti/<codice>/`).
- Lista esercizi del giorno → tocchi un esercizio → vedi **foto + serie + peso + note**.
- Pulsante **"Avvia recupero"** → anello rosso che si svuota + **vibrazione** a fine.
- Giorno di riposo → schermata 😴. Il **codice cliente** si cambia dalla voce in fondo alla lista.

I dati sono già generati dalla PWA (script `scripts/rebuild.cjs`, cartella `siri/watchapp/`).

---

## 1) Prima cosa da farmi sapere
Dimmi la **versione di macOS** del Mac (🍎 → *Informazioni su questo Mac*) e l'**anno**.
Da lì so quale **Xcode** puoi installare:
- macOS **Sonoma/Ventura (2022+)** → Xcode 15/16 → perfetto.
- macOS **Monterey (2021)** → Xcode 14 → va bene (l'app è pensata per **watchOS 9**).
- Più vecchio → scrivimelo, **abbasso io il target** così compila lo stesso.

---

## 2) Metodo A — a mano dentro Xcode (consigliato, nessuna installazione extra)
1. Apri **Xcode** → **Create New Project** (o *File ▸ New ▸ Project*).
2. In alto scegli la linguetta **watchOS** → **App** → **Next**.
3. Compila:
   - **Product Name:** `Fuel`
   - **Team:** (lo imposti al punto 4, per ora anche vuoto)
   - **Interface:** *SwiftUI* · **Language:** *Swift*
   - Lascia **deselezionati** "Include Tests" / "Include Notification Scene".
   - **Next** → scegli una cartella → **Create**.
4. Nel pannello a sinistra Xcode ha creato alcuni file. **Elimina** (tasto destro ▸ *Delete ▸ Move to Trash*):
   - `FuelApp.swift` (o `<Nome>App.swift`)
   - `ContentView.swift`
5. Dal Finder, **trascina dentro Xcode** (nella cartella gialla del progetto) **tutti i file**
   dentro questa cartella `FuelWatch/Sources/`:
   `FuelWatchApp.swift, ContentView.swift, WorkoutView.swift, ExerciseDetailView.swift,
   RestView.swift, RestTimerView.swift, SettingsView.swift, Models.swift, Store.swift, Theme.swift`.
   Nella finestra che appare: **spunta "Copy items if needed"** e il target **Fuel** → *Finish*.
6. **Firma (importante, è gratis):** seleziona il progetto **Fuel** in alto a sinistra →
   scheda **Signing & Capabilities** →
   - spunta **Automatically manage signing**
   - **Team:** *Add an Account…* e accedi con il tuo **Apple ID** (quello dell'iPhone). Poi selezionalo.
   - Se dà errore sul **Bundle Identifier**, cambialo in qualcosa di unico, es. `com.cinzia.fuel.watch`.
7. **Collega il Watch:** l'Apple Watch dev'essere abbinato al tuo iPhone. In alto, dove c'è
   la destinazione, scegli **il tuo Apple Watch** (se non appare, apri l'app *Watch* sull'iPhone e
   abilita la *Modalità sviluppatore*, poi riavvia; te lo spiego a voce se serve).
8. Premi il tasto **▶︎ (Run)**. La prima volta il Watch chiede di **fidarti dello sviluppatore**:
   sul Watch/iPhone → *Impostazioni ▸ Generali ▸ VPN e gestione dispositivi* → **Fidati**.
9. 🎉 L'icona **Fuel** compare nella griglia app del Watch e si apre come su iPhone.

---

## 3) Metodo B — generazione automatica (se te la cavi col Terminale)
Nel Terminale del Mac:
```bash
brew install xcodegen          # una volta sola
cd .../FuelWatch
xcodegen                       # crea FuelWatch.xcodeproj
open FuelWatch.xcodeproj
```
Poi vai al **punto 6** (firma) e **8** (Run) del Metodo A.

---

## 4) Importante: gratis vs a pagamento
- **Apple ID gratuito:** l'app funziona benissimo ma **scade dopo 7 giorni** → basta ricollegare
  il Watch al Mac e premere di nuovo **Run** per rinnovarla. Solo per **te**, non distribuibile.
- **Apple Developer 99€/anno:** l'app **non scade** e puoi distribuirla ai **clienti paganti**
  via **TestFlight** (loro la installano dal telefono, senza Mac né cavo). Questa è la strada
  giusta quando vuoi vendere Fuel a più persone.

> Se il Mac non si accende, la via "99€ + Mac a noleggio nel cloud + TestFlight" ti fa comunque
> arrivare l'app sul Watch **senza** un Mac fisico. Chiedimelo e ti guido.

---

## 5) Se qualcosa non torna
Mandami lo **screenshot** dello schermo del Mac (anche fotografato col telefono) e ti dico
esattamente cosa toccare. L'app è scritta per essere semplice: 10 file, un solo target watchOS.
