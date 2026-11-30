# Fuel Worker — registrazione pesi a voce

Piccolo programma (Cloudflare Worker) che fa il "cervello" del comando Siri
**"Segna 40 alla leg curl"**: capisce peso + esercizio (+ serie opzionale),
trova l'esercizio di **oggi**, scrive il peso alla **prima serie libera** (o a
quella detta) su Supabase, e risponde a voce. Se l'esercizio non è in programma
oggi dice "non è in programma oggi".

Il peso registrato compare nell'app, in ogni esercizio: **"🎙 Oggi a voce: S1 … · S2 …"**.

## Attivazione (una volta)

### 1. (consigliato) Rigenera la service key Supabase
L'avevi incollata in chat: Supabase → **Settings → API** → rigenera la
**service_role / secret key**. Tienila a portata per il passo 3.

### 2. Crea il Worker (Cloudflare)
Dal **dashboard Cloudflare** → **Workers & Pages** → **Create** → **Worker**:
- Nome: `fuel-worker` → **Deploy** (crea un worker vuoto)
- **Edit code** → cancella tutto e **incolla** il contenuto di `src/index.js` → **Deploy**

### 3. Imposta le variabili segrete
Nel worker → **Settings → Variables and Secrets** → aggiungi due **Secret**:
- `SUPABASE_URL` = `https://gcpjlvdminiexzemqary.supabase.co`
- `SUPABASE_KEY` = la **service key** (quella rigenerata al passo 1)

Copia l'**indirizzo del worker** (es. `https://fuel-worker.<tuo>.workers.dev`).

### 4. Crea il comando Siri "Segna"
In Comandi rapidi → **+**, aggiungi:
1. **Detta testo** (quello che dirai, es. "40 alla leg curl")
2. **Codifica URL** (URL Encode) del testo dettato
3. **Testo**: `https://fuel-worker.<tuo>.workers.dev/segna?t=` + variabile **URL codificato**
4. **Ottieni contenuti di URL** (del Testo)
5. **Leggi testo** (i Contenuti dell'URL) → Siri legge la risposta
6. Rinomina **"Segna"**

Prova: *"Ehi Siri, Segna"* → detta "40 alla leg curl" → Siri conferma e il peso
compare nell'app (Allenamento → esercizio → "Oggi a voce").

> In alternativa al dashboard si può usare wrangler:
> `cd worker && npx wrangler deploy` poi
> `npx wrangler secret put SUPABASE_URL` e `npx wrangler secret put SUPABASE_KEY`.
