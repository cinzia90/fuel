# Comandi Siri — sorgenti (per firma su Mac)

iOS (dal 15 in poi) accetta l'installazione di un comando solo se è **firmato da
Apple**, e la firma si può fare **solo su un Mac** collegato a iCloud. Da
Windows non è possibile (verificato). Perciò qui ci sono i **sorgenti JSON** dei
comandi: se un giorno hai 5 minuti su un Mac, si firmano e diventano
installabili sull'iPhone/Apple Watch con un tocco.

## Cosa fanno
Ogni comando scarica il testo del giorno dal sito e lo fa **pronunciare a Siri**:
- `Cosa-alleno-oggi` → allenamento del giorno
- `Cosa-mangio-a-colazione` / `-a-pranzo` / `-per-lo-spuntino` / `-per-cena`
- `Qual-e-l-integrazione`

(I testi sono in `../data/siri/...` e si aggiornano quando aggiorno i dati.)

## Firmare su un Mac (una volta)
Su un Mac con Python 3:

```bash
# 1) scarica lo strumento
git clone https://github.com/Wuvomi/shortcut-cli.git
cd shortcut-cli

# 2) per ogni file JSON, crea il comando firmato (.shortcut)
python3 shortcut_cli.py compile /percorso/Cosa-alleno-oggi.json --name "Cosa alleno oggi"
# ...ripeti per gli altri 5 JSON
```

Il file `.shortcut` firmato che esce si apre sull'iPhone (AirDrop / iCloud Drive)
e si installa con un tocco, **senza** "comandi non attendibili". Poi: "Ehi Siri,
cosa alleno oggi".

> In alternativa, sul Mac si può aprire ogni comando nell'app Comandi e usare
> **Condividi → Copia link iCloud**: quel link si apre sull'iPhone con un tocco.

## Senza Mac
Usa il **Calendario** (tab "Voce" nell'app → Abbonati): fa la stessa cosa —
piano su iPhone e Apple Watch, e Siri legge "cosa ho in calendario oggi" — tutto
dal telefono, senza Mac e senza comandi.
