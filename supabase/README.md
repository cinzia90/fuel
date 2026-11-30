# Cloud dei pesi (Supabase)

Serve a **sincronizzare i pesi** tra app, iPhone e Apple Watch, e in futuro a
**registrarli a voce** ("segna peso 40"). Finche non e configurato, l'app
funziona lo stesso salvando i pesi solo sul dispositivo.

## Attivazione (una volta, ~5 min)
1. Vai su **supabase.com** → accedi → **New project** (piano gratis).
   - Dai un nome (es. `fuel`), scegli una password del database, regione Europa.
2. Progetto creato → menu a sinistra **SQL Editor** → **New query** →
   incolla il contenuto di [`schema.sql`](./schema.sql) → **Run**.
3. Menu **Project Settings → API**: copia due valori:
   - **Project URL** (es. `https://xxxx.supabase.co`)
   - chiave **anon public**
4. Apri `config.js` (nella cartella principale di Fuel) e incolla i due valori:
   ```js
   supabaseUrl: "https://xxxx.supabase.co",
   supabaseAnonKey: "LA_CHIAVE_ANON",
   owner: "cinzia"
   ```
5. Commit + push. Da quel momento i pesi inseriti nell'app vanno nel cloud e si
   vedono su ogni dispositivo.

## Come lo usa l'app
`app.js` (oggetto `Store` + `cloudGet`/`cloudPut`) legge/scrive sulla tabella
`fuel_dati` via REST (`/rest/v1/fuel_dati`), upsert su `(owner, k)`. Se i campi
in `config.js` sono vuoti, usa solo il salvataggio locale.

## Prossimo passo: registrare i pesi a voce
Con il cloud attivo, un comando Siri potra fare una **POST** a
`.../rest/v1/fuel_dati` per salvare il peso detto a voce. Da costruire col
supporto di Claude quando il cloud e attivo.
