# 🇮🇹 MONTECITORIO 1.9.7 — Simulatore Politico, Parlamentare & Regionale

Simulatore politico e istituzionale italiano interamente client-side (HTML5, CSS3 ed ES Modules nativi, senza dipendenze esterne o build step obbligatori).

## ✨ Novità principali della Versione 1.9.7
La `1.9.7` interviene sull'ecologia dei partiti nel lungo periodo (nascita di forze estreme, età dei segretari e distribuzione dei sondaggi), preservando interfaccia, bilanciamento anti-deriva `1.9.4`, sistemi `1.9.5`, formazione del governo `1.9.6` e compatibilità con i salvataggi su `montecitorio_save_v6`:

- **Partiti di Estrema Sinistra ed Estrema Destra (Simmetrici e Rari)**: nuove famiglie `estrema_sinistra` (`ideo < 0.65`) ed `estrema_destra` (`ideo >= 3.45`) con cataloghi e nomi realistici italiani, frequenza rara (~1 nascita estrema ogni 6 nascite moderate) legata a crisi economica e vuoto di rappresentanza, copertura `20/20` regioni alla fondazione, isolamento dalle coalizioni moderate (con possibili cartelli radicali propri), esclusione dai governi di Unità Nazionale e repulsione strutturale dell'elettorato moderato che evita derive egemoniche.
- **Segretari Maturi nei Decenni (Stop ai 18enni)**: corretto il bug di coercizione `Number(null) === 0` in `generateNewPolitician`, introdotte fasce d'età realistiche da quadri politici (`30–61` anni, `1.5%` prodigi `28–33`, tecnici `48–67`), crescita annua dell'esperienza dei veterani, selezione canonica `selectBestPartyLeaderCandidate` con età minima `35` anni (`30–34` solo per prodigi eccezionali, divieto assoluto `< 30`) e migrazione automatica dei salvataggi pre-`1.9.7` con `birthYear` corrotti.
- **Distribuzione Realistica dei Sondaggi (Stop Uniformità)**: ricalibrati esponente di simpatia (`0.78`), scala di visibilità mediatica e premi di leadership/opposizione, soglia di buon governo e trasferimento asimmetrico di usura/crisi verso i principali sfidanti, bandwagon moderato quindicinale, effetto "voto utile" post-elettorale e confluenza/scioglimento dei micro-partiti cronici sotto soglia (preservando `SVP`, partito del giocatore e almeno un presidio per ciascun lato estremo).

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
