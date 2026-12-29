# 🇮🇹 MONTECITORIO 1.9.9.4 — Simulatore Politico, Parlamentare & Regionale

Simulatore politico e istituzionale italiano interamente client-side (HTML5, CSS3 ed ES Modules nativi, senza dipendenze esterne o build step obbligatori).

## ✨ Novità principali della Versione 1.9.9.4
La patch `1.9.9.4 — Coalizioni ed ecologia` conclude la serie `1.9.9.x` rendendo dinamici e descrittivi i nomi delle coalizioni e rimuovendo i meccanismi di immortalità dei partiti regionali, mantenendo piena compatibilità con i salvataggi `montecitorio_save_v6`:

- **Nomi Coalizione Descrittivi e Dinamici (`Centrodestra` / `Centrosinistra`)**: classificazione live dei macro-blocchi (`classifyPartyMacroBloc`) su `ideoScore`, compass 2D e `regionalBase`; quando una coalizione copre quasi tutto il proprio blocco rilevante (`>= 78%` in acquisizione, isteresi `>= 70%` in mantenimento, senza grandi partiti rivali fuori né forze del blocco opposto), assume automaticamente il nome `Centrodestra` o `Centrosinistra`. A blocchi spaccati restano nomi specifici sempre distinti; larghe intese e governi tecnici mantengono etichette proprie; la storia dei governi passati (`governmentHistory`) resta invariata.
- **Nessun Partito Immortale & Modello Unificato `regionalBase`**: rimosse tutte le 9 esenzioni hardcoded su `svp` (pavimenti sondaggi, rigenerazione `blocSympathy`, seggi garantiti, esenzione da scioglimento/fusioni/usura). I partiti regionali (`SVP` in Trentino-Alto Adige, `ScN` in Sicilia ed eventuali scissioni autonomiste) accedono ai seggi solo rispettando la soglia territoriale reale del `20%` regionale (Rosatellum L. 165/2017) e possono prosperare se governano bene ma anche declinare, subire scissioni locali, fondersi o sciogliersi.
- **Ecologia di Lungo Periodo & Morte del Partito del Giocatore**: calibrazione della resilienza organizzativa su orizzonti di 60 anni, bonifica integrale dei riferimenti fantasma alla morte di un partito (`cleanupOrphanPartyReferences`) e modale decisionale (`player_party_extinction`) quando muore il partito del giocatore (confluenza in erede, passaggio a Indipendente dinamico o rifondazione d'emergenza una tantum), senza soft-lock.
- **Migrazione Salvataggi `1.9.9.3`**: compatibilità completa con ricalcolo coerente dei nomi coalizione live, iniezione `regionalBase` su `SVP`/`ScN`, pulizia di `Renzo Testolin` in Valle d'Aosta e integrità dello storico governi.

## 📁 Architettura & Moduli ES (`js/`)

`index.html` funge esclusivamente da guscio HTML + CSS e carica un unico entry point modulare:

```html
<script type="module" src="./js/main.js"></script>
```

La logica applicativa è suddivisa in 5 moduli ES nella cartella `js/`, collegati tramite import relativi (`./`):

| Modulo | Ruolo |
| :--- | :--- |
| `js/data.js` | Costanti, 24 partiti, 920 politici, 20 regioni + cartografia ISTAT, leggi, dossier, ministeri ed eventi |
| `js/state.js` | Stato reattivo della partita (`game`), selettori, gestione cariche e persistenza su `localStorage` (`saveGame`, `loadGame`, `hasSavedGame`) |
| `js/engine.js` | Motore di simulazione giornaliera, sondaggi, elezioni nazionali/regionali, crisi di governo, Quirinale, economia ed esteri |
| `js/ui.js` | Rendering DOM, tema dinamico, gestore finestre overlay, tooltip mappa, superfici polimorfiche, animazioni KPI/sondaggi e ricerca globale |
| `js/main.js` | Bootstrap dell'applicazione (`bootstrapApp`, `initSetupUI`, `startGame`) ed esposizione degli handler su `window` |

## 🚀 Avvio Locale via Server HTTP

> **Importante:** i browser bloccano per sicurezza (CORS) il caricamento di `<script type="module">` tramite protocollo `file://`. Avvia sempre il progetto tramite un server HTTP locale dalla root del repository.

### Opzione 1 — Python 3 (consigliata, già inclusa su macOS/Linux)
```bash
python3 -m http.server 8080
```
Poi apri nel browser: `http://localhost:8080`

### Opzione 2 — Node.js (`npx`)
```bash
npx serve -l 8080 .
```
Poi apri nel browser: `http://localhost:8080`

### Opzione 3 — VS Code Live Server
Apri la cartella del progetto in VS Code, clicca su **Go Live** (estensione *Live Server*) e visita l'URL locale indicato (es. `http://127.0.0.1:5500`).

## 🌐 Pubblicazione su GitHub Pages

Il progetto è pronto per il deploy statico diretto su **GitHub Pages** senza bundler:

1. Assicurati che nella root del branch `main` siano presenti:
   - `index.html` (con `<script type="module" src="./js/main.js"></script>`)
   - `js/` (`data.js`, `state.js`, `ui.js`, `engine.js`, `main.js`)
   - `.nojekyll` (disabilita l'elaborazione Jekyll su GitHub Pages)
2. Su GitHub vai in **Settings → Pages**.
3. In **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` / cartella `/ (root)` → clicca **Save**.
4. Tutti i percorsi (`./js/main.js` e gli `import './...'` interni a `js/`) sono **relativi**, quindi l'app funziona sia su dominio root sia su sottocartella di progetto (`https://<utente>.github.io/Montecitorio/`).

## ✅ Guida alla Verifica Visiva e Funzionale (6 Scenari)

Avvia il server HTTP (`http://localhost:8080`), apri i **DevTools** (`Cmd+Option+I` su macOS / `F12` su Windows/Linux) e verifica:

### 1. Tema Dinamico (Partito vs Indipendente)
- Nel setup seleziona un partito colorato (es. **Lega** o **PD**): sfondo, luci, accenti e pulsanti devono riflettere il colore del partito.
- Avvia la partita e verifica la coerenza del tema nelle barre e nelle finestre.
- Torna al setup (ricaricando) e seleziona **Crea Personaggio → Indipendente** (o **Sergio Mattarella**): deve attivarsi il tema neutro bianco/grigio istituzionale (`body.theme-ind`), senza colore dominante.

### 2. Mappa Grande al Centro, Confini Nazionali e Paesi Confinanti in Grigio
- All'avvio della partita la mappa dell'Italia riempie l'intera area centrale tra menu sinistro e colonna ANSA, delimitata da una linea di confine nazionale chiara e continua (arco alpino e coste) più confini marittimi, con i 14 paesi confinanti in grigio neutro separati da confini sottili leggibili.
- Passa il cursore su una regione: appare il tooltip live con Presidente, partito, gradimento e top 3 sondaggi regionali.
- Clicca una regione: si apre il **Dossier Regione** a tutto schermo nell'area di lavoro con pulsante `✕ Chiudi` in alto a destra.

### 3. Pannelli Menu a Tutto Spazio Centrale con Titolo Centrato e `✕`
- Clicca in sequenza ogni voce dei tre blocchi del menu a sinistra (**Istituzioni**: *Panoramica, Governo, Parlamento, Regioni, Referendum, Economia, Esteri*; **Partito**: *Il mio partito, Programma, Comunicazione, Congressi e primarie, Tesoreria, Alleanze* oppure da Indipendente *Fonda un partito, Affiliati a un partito, Tesoreria personale*; **Personale**: *Scheda personale, Carriera, Relazioni, Azioni*): il pannello occupa il 100% dello spazio della mappa centrale, lasciando sempre visibili e cliccabili le tre barre della cornice.
- Passa direttamente da una voce a un'altra senza chiudere, poi verifica tutti e 3 i modi di chiusura: pulsante **`✕`** in alto a destra, ri-click sulla voce attiva e tasto **`Escape`**, tornando alla mappa grande centrale.

### 4. Polimorfismo Visivo delle Superfici
- **Decreto / Legge** (da *Economia* → emana un Decreto o vota un DDL): superficie **Gazzetta Ufficiale** (carta avorio, serif, stemma, timbro Guardasigilli e firme).
- **Evento / Crisi**: superficie **Dispaccio d'Agenzia** (testata telescrivente, urgenza cromatica, scelte numerate `01`/`02` con `⚡ EFFETTI:`).
- **Scrutinio / Elezione** (regionale, politica o *Panoramica*): superficie **Tabellone Elettorale** (numeri monospace e barre nei colori dei partiti).
- **Referendum** (attivo in *Referendum* e cabina di voto): superficie **Scheda Elettorale** (riquadri fisici `SÌ`/`NO` ed etichette `SINISTRA`/`CENTRO`/`DESTRA`).
- **Scheda Politico / Partito** (ricerca globale, *Il mio partito* o *Albo* in *Relazioni*): **Dossier Tecnico** con tabelle dati e bussola cartesiana tecnica.
- **Governo / Parlamento**: **Palazzo Istituzionale Solenne** con organigramma gerarchico dei 15 dicasteri e delle alte cariche.

### 5. Pulsantiera Tempo in Basso al Centro, Variazioni e ANSA Persistente
- Premi **`+1 giorno`** e **`+7 giorni`** dalla pulsantiera ancorata in basso al centro: i 4 numeri in alto mostrano variazioni in verde/rosso, la data estesa si aggiorna, la colonna **ANSA — Notizie** si apre/chiude con stato salvato in `montecitorio_ui_ansa_open`, il click sulle notizie rilevanti apre la schermata collegata e la **Console** non mostra errori.

### 6. Salvataggio e Ricaricamento (`localStorage` — `montecitorio_save_v6`)
1. A partita avviata (es. al **Giorno 8**), esegui in Console:
   ```js
   saveGame() // deve restituire true
   hasSavedGame() // deve restituire true
   ```
2. Ricarica la pagina (`Cmd+R` / `F5`), poi esegui in Console:
   ```js
   loadGame() // deve restituire true
   document.getElementById('setupView').style.display = 'none';
   document.getElementById('appView').style.display = 'block';
   document.getElementById('floatingTimeDock').style.display = 'flex';
   closeOverlayWindow(false);
   updateAllUI();
   ```
3. Verifica che leader, partito, tema, giorno corrente, data, sondaggi e cariche coincidano esattamente con lo stato salvato, senza errori in Console.
