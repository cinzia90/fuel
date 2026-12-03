# Al ritorno: da "ho pagato i 99€" a "Fuel sul mio Apple Watch" ⌚🔴

Questa è la **sequenza completa**. Non spaventarti dalla lista: **ogni passo lo facciamo
insieme**, tu mi mandi gli screenshot e io ti dico cosa toccare. Molti passi sono da
"clicca qui, copia questo".

> **Come funziona in 1 frase:** un "robot" gratis su GitHub **compila** l'app e la manda su
> **TestFlight**; tu dal tuo iPhone la **accetti** e Fuel si installa sul tuo **Apple Watch**.

---

## ✅ Cosa è GIÀ pronto (l'ho fatto io mentre eri via)
- L'app **FuelWatch** completa (schermate, foto, timer di recupero con anello, colori Fuel).
- L'**icona** dell'app (fulmine bianco su rosso Fuel).
- Il **robot di compilazione** gratis (`.github/workflows/testflight.yml`).
- Tutto già **online** su GitHub. Manca solo il tuo account Apple a pagamento + 4 "chiavi".

---

## 1) Attiva l'account Apple Developer — 99€/anno
- Vai su **developer.apple.com** → **Account** → **Enroll** (iscriviti).
- Paga i **99€/anno** con il tuo **ID Apple** (quello dell'iPhone).
- ⏳ Apple approva in genere in **1–2 giorni**. Finché non è approvato, i passi sotto non funzionano.

## 2) Crea la "chiave API" (serve al robot per consegnare l'app)
- Vai su **App Store Connect** (appstoreconnect.apple.com) → **Utenti e accessi** → **Integrazioni** / **Chiavi** → **App Store Connect API**.
- Genera una chiave con ruolo **App Manager**.
- Ti dà **3 cose** (le salviamo insieme):
  - **Key ID** (es. `A1B2C3D4E5`)
  - **Issuer ID** (una stringa lunga con trattini)
  - un file **.p8** da **scaricare** (si scarica **una volta sola** → tienilo da parte!)

## 3) Trova il tuo "Team ID"
- Su **developer.apple.com** → **Membership** (Appartenenza) → copia il **Team ID** (10 caratteri).

## 4) Crea la scheda dell'app su App Store Connect
- App Store Connect → **App** → **+** → nuova app.
- Nome: **Fuel** · Bundle ID: **com.cinzia.fuel.watch** (lo registriamo insieme se non c'è).
- Questo passo lo facciamo **a quattro mani**, è il più "tecnico".

## 5) Inserisci le 4 chiavi nei "segreti" di GitHub
Sul repository **github.com/cinzia90/fuel** → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. Ne crei 4, con questi nomi esatti:

| Nome del segreto | Cosa ci metti |
|---|---|
| `ASC_KEY_ID` | il **Key ID** del passo 2 |
| `ASC_ISSUER_ID` | l'**Issuer ID** del passo 2 |
| `ASC_KEY_P8` | **tutto il contenuto** del file **.p8** (si apre col Blocco note) |
| `APPLE_TEAM_ID` | il **Team ID** del passo 3 |

> 🔒 I "segreti" sono nascosti e sicuri: nessuno li vede, nemmeno nei log.

## 6) Premi "play" sul robot
- Su GitHub → scheda **Actions** → **FuelWatch TestFlight** → **Run workflow**.
- Aspetti ~**10–15 minuti**: il robot compila e carica l'app su TestFlight. ✅

## 7) Installa sul tuo Apple Watch
- Sul tuo **iPhone** scarica l'app gratuita **TestFlight** dall'App Store.
- Apri TestFlight: vedrai **Fuel** (sei tu il primo tester) → **Installa**.
- Apri l'app **Watch** sull'iPhone → scorri fino a **Fuel** → **Installa** sull'orologio.
- ⌚ **L'icona Fuel compare sul tuo Apple Watch.** Fatto! 🎉

---

## Risposta secca a "come lo deployo sul mio Watch?"
1. Paghi i 99€ (passo 1).
2. Mi dai le 4 chiavi → le mettiamo nei segreti di GitHub (passi 2–5).
3. Premi **Run workflow** su GitHub (passo 6).
4. Dal tuo iPhone, **TestFlight → Installa** → l'app va sul Watch (passo 7).

Da lì in poi, **ogni modifica** = premi di nuovo **Run workflow** e in 15 min hai la nuova
versione. Ogni **~90 giorni** si rilancia per tenerla viva. **Per i clienti**: stesso robot,
mando loro il **link TestFlight** e se la installano da soli.

> Nota onesta: la **primissima** volta è normale dover sistemare un dettaglio della
> compilazione — lo facciamo insieme in diretta, nessun problema. Il grosso è già pronto.
